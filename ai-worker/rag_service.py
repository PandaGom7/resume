import io
import json
import logging
import re
import time
from functools import lru_cache

import boto3
from openai import RateLimitError
from langchain_core.documents import Document
from langchain_core.messages import HumanMessage, SystemMessage
from langchain_huggingface import HuggingFaceEmbeddings
from langchain_openai import ChatOpenAI
from langchain_postgres import PGVector
from langchain_text_splitters import (
    MarkdownHeaderTextSplitter,
    RecursiveCharacterTextSplitter,
)
from pypdf import PdfReader

from config import get_settings
from schemas import ChatResponse, InterviewQuestionItem

logger = logging.getLogger("ai-worker")
logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")


@lru_cache
def get_embeddings() -> HuggingFaceEmbeddings:
    """컨테이너 내 CPU로 한국어 임베딩 모델(jhgan/ko-sroberta-multitask)을 로드합니다."""
    settings = get_settings()
    return HuggingFaceEmbeddings(
        model_name=settings.EMBEDDING_MODEL,
        model_kwargs={"device": "cpu"},
        encode_kwargs={"normalize_embeddings": True},
    )


def get_vector_store() -> PGVector:
    """PostgreSQL(pgvector)의 LangChain 전담 테이블에 연결합니다."""
    settings = get_settings()
    return PGVector(
        embeddings=get_embeddings(),
        collection_name=settings.COLLECTION_NAME,
        connection=settings.postgres_connection_url,
        use_jsonb=True,
    )


def get_llm() -> ChatOpenAI:
    """LG AI연구원 k-exaone_v2.5 (OpenAI 호환 엔드포인트) 클라이언트를 생성합니다."""
    settings = get_settings()
    if not settings.EXAONE_API_KEY or settings.EXAONE_API_KEY == "your-exaone-api-key":
        raise ValueError("EXAONE_API_KEY가 .env에 설정되어 있지 않습니다.")
    return ChatOpenAI(
        base_url=settings.EXAONE_API_BASE,
        api_key=settings.EXAONE_API_KEY,
        model=settings.EXAONE_MODEL,
        temperature=0.3,
        timeout=300,
        max_retries=0,
    )


def invoke_llm_with_retry(messages: list, max_attempts: int = 4):
    """429 (service is busy / RateLimitError) 발생 시에만 지수 백오프(5s -> 10s -> 15s)로 재시도합니다."""
    llm = get_llm()
    for attempt in range(1, max_attempts + 1):
        try:
            return llm.invoke(messages)
        except RateLimitError as e:
            if attempt >= max_attempts:
                logger.error("[LLM] 429 재시도 한도 초과 (%d회): %s", max_attempts, e)
                raise
            wait_sec = attempt * 5
            logger.warning(
                "[LLM] 429 혼잡 응답 수신 -> %d초 후 재시도 (%d/%d)",
                wait_sec,
                attempt,
                max_attempts - 1,
            )
            time.sleep(wait_sec)
        except Exception as e:
            if "429" in str(e) and attempt < max_attempts:
                wait_sec = attempt * 5
                logger.warning(
                    "[LLM] 429 응답 감지 -> %d초 후 재시도 (%d/%d)",
                    wait_sec,
                    attempt,
                    max_attempts - 1,
                )
                time.sleep(wait_sec)
                continue
            raise


def download_from_s3(s3_key: str) -> bytes:
    """AWS S3에서 파일을 메모리(bytes)로 바로 내려받습니다 (로컬 디스크 영구 저장 금지)."""
    settings = get_settings()
    if not settings.AWS_S3_BUCKET or settings.AWS_S3_BUCKET == "your-s3-bucket-name":
        raise ValueError("AWS_S3_BUCKET이 .env에 설정되어 있지 않습니다.")

    logger.info("[S3] 파일 다운로드 시작: bucket=%s, key=%s", settings.AWS_S3_BUCKET, s3_key)
    s3_client = boto3.client(
        "s3",
        region_name=settings.AWS_REGION,
        aws_access_key_id=settings.AWS_ACCESS_KEY_ID or None,
        aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY or None,
    )
    response = s3_client.get_object(Bucket=settings.AWS_S3_BUCKET, Key=s3_key)
    data = response["Body"].read()
    logger.info("[S3] 파일 다운로드 완료: %d bytes", len(data))
    return data


def extract_text_from_bytes(file_bytes: bytes, file_type: str) -> str:
    """PDF 또는 Markdown/TXT 바이트 데이터에서 텍스트를 추출합니다."""
    normalized = file_type.upper()
    if normalized == "PDF":
        reader = PdfReader(io.BytesIO(file_bytes))
        pages = [page.extract_text() or "" for page in reader.pages]
        return "\n\n".join(pages).strip()
    return file_bytes.decode("utf-8", errors="ignore").strip()


def split_text_by_structure(document_id: int, text: str, file_type: str = "PDF") -> list[Document]:
    """문서 형식(Markdown / PDF)에 맞춰 의미 단위(헤더·불릿·한국어 문장 경계)로 청킹합니다."""
    normalized = file_type.upper()

    if normalized in ("MARKDOWN", "MD"):
        # 1차: Markdown 헤더(#, ##, ###) 기준 섹션 분할 (헤더 텍스트도 청크에 유지)
        header_splitter = MarkdownHeaderTextSplitter(
            headers_to_split_on=[
                ("#", "h1"),
                ("##", "h2"),
                ("###", "h3"),
            ],
            strip_headers=False,
        )
        section_docs = header_splitter.split_text(text)

        # 2차: 긴 섹션만 코드 블록·문단·불릿·한국어 문장 경계 우선으로 추가 분할
        md_splitter = RecursiveCharacterTextSplitter(
            chunk_size=600,
            chunk_overlap=100,
            separators=[
                "\n```\n",
                "\n\n",
                "\n- ",
                "\n* ",
                "\n",
                "다. ",
                "요. ",
                ". ",
                "? ",
                "! ",
                " ",
                "",
            ],
        )
        split_docs = md_splitter.split_documents(section_docs)
        for idx, doc in enumerate(split_docs):
            doc.metadata.update(
                {
                    "document_id": document_id,
                    "chunk_index": idx,
                    "file_type": normalized,
                }
            )
        return split_docs

    # PDF / TXT: 과도한 공백 줄 정리 후 이력서 섹션·불릿·한국어 문장 끝 우선순위로 분할
    cleaned = re.sub(r"\n{4,}", "\n\n\n", text)
    pdf_splitter = RecursiveCharacterTextSplitter(
        chunk_size=550,
        chunk_overlap=100,
        separators=[
            "\n\n\n",
            "\n\n",
            "\n• ",
            "\n- ",
            "\n▪ ",
            "\n● ",
            "\n",
            "다. ",
            "요. ",
            ". ",
            "? ",
            "! ",
            " ",
            "",
        ],
    )
    chunks = pdf_splitter.split_text(cleaned)
    return [
        Document(
            page_content=chunk,
            metadata={
                "document_id": document_id,
                "chunk_index": idx,
                "file_type": normalized,
            },
        )
        for idx, chunk in enumerate(chunks)
    ]


def chunk_and_index(document_id: int, text: str, file_type: str = "PDF") -> int:
    """구조 기반으로 청킹한 뒤 document_id 메타데이터와 함께 pgvector에 저장합니다."""
    docs = split_text_by_structure(document_id=document_id, text=text, file_type=file_type)
    if not docs:
        return 0

    logger.info("[PGVector] 임베딩 및 벡터 저장 시작: document_id=%d, chunks=%d", document_id, len(docs))
    vector_store = get_vector_store()
    vector_store.add_documents(docs)
    logger.info("[PGVector] 벡터 저장 완료: document_id=%d", document_id)
    return len(docs)


def generate_interview_questions(text: str) -> list[InterviewQuestionItem]:
    """문서 내용을 바탕으로 채용 담당자 관점의 꼬리 질문 5개를 생성합니다."""
    # 토큰 초과 방지를 위해 앞부분 핵심 텍스트 기준으로 요약 전달
    excerpt = text[:6000]

    system_prompt = (
        "당신은 시니어 백엔드/풀스택 기술 면접관입니다. "
        "지원자의 이력서 또는 프로젝트 기술 문서를 읽고, 채용 담당자 관점에서 "
        "실무 이해도와 문제 해결 역량을 검증할 수 있는 날카로운 꼬리 질문 5개를 작성하세요.\n"
        "규칙:\n"
        "1. 5개 질문은 서로 주제가 겹치지 않도록 [아키텍처/설계 의도, 트러블슈팅/장애 대응, "
        "보안/데이터 무결성, 성능/확장성, 기술 선택 트레이드오프] 관점을 골고루 반영하세요.\n"
        "2. 각 질문(question_text)은 핵심만 담아 1~2문장으로 간결하고 명확하게 작성하세요.\n"
        "3. intent_summary는 면접관이 이 질문으로 확인하려는 핵심 의도를 한 줄로 요약하세요.\n"
        "4. 반드시 아래 JSON 배열 형식으로만 응답하고 다른 설명은 덧붙이지 마세요:\n"
        '[{"question_text": "질문 내용", "intent_summary": "질문 의도 한 줄 요약"}]'
    )
    user_prompt = f"다음 문서를 기반으로 면접 예상 질문 5개를 생성해 주세요:\n\n{excerpt}"

    logger.info("[LLM] K-엑사원 2.5 면접 예상 질문 5개 생성 요청 시작")
    response = invoke_llm_with_retry(
        [SystemMessage(content=system_prompt), HumanMessage(content=user_prompt)]
    )
    logger.info("[LLM] K-엑사원 2.5 면접 예상 질문 응답 수신 완료")
    raw_content = str(response.content).strip()

    # 코드 블록(```json ... ```)이 포함된 경우 제거
    match = re.search(r"\[.*\]", raw_content, re.DOTALL)
    json_str = match.group(0) if match else raw_content
    parsed = json.loads(json_str)

    return [
        InterviewQuestionItem(
            question_text=item["question_text"],
            intent_summary=item.get("intent_summary", ""),
        )
        for item in parsed[:5]
    ]


def answer_question_rag(document_id: int, question: str) -> ChatResponse:
    """pgvector에서 document_id 기준 Top-K=3 유사 청크를 검색해 문서 근거 기반 답변을 생성합니다."""
    logger.info("[RAG] 유사도 검색 시작: document_id=%d", document_id)
    vector_store = get_vector_store()
    docs = vector_store.similarity_search(
        query=question,
        k=3,
        filter={"document_id": document_id},
    )
    logger.info("[RAG] 유사 청크 검색 완료: %d건", len(docs))

    if not docs:
        return ChatResponse(
            document_id=document_id,
            answer="해당 문서에서 질문과 관련된 근거 내용을 찾지 못했습니다.",
            sources=[],
        )

    sources = [doc.page_content for doc in docs]
    context = "\n\n---\n\n".join(sources)

    system_prompt = (
        "[역할]\n"
        "너는 IT/AI 직무 지원자의 면접 답변 코치다.\n"
        "제공된 [참고 문서]를 기반으로, 면접관의 심화 질문에 대해 지원자가 실제로 2~3분 안에 말할 수 있는 자연스러운 구어체 답변을 작성하라.\n\n"
        "[문서 활용 및 환각 통제 규칙]\n"
        "1. [참고 문서]에 명시된 프로젝트명, 기술 스택, 구현 기능은 사실(Fact)로 반드시 포함한다.\n"
        '2. 질문이 [참고 문서]에 없는 세부 설계 기준, 트러블슈팅, 정량 지표를 요구할 경우, "문서에서 찾을 수 없다"고 답하지 마라.\n'
        "3. 대신 문서의 기술 스택과 맥락에 맞는 가장 합리적인 실무적 접근 방식을 기반으로 답변 초안을 구성하되, "
        "지원자가 실제 경험에 맞게 채워야 할 부분은 [직접 보완: 예) 구체적 임계값이나 수치] 형태로 대괄호 표시를 남겨라.\n"
        '4. "제공된 문서에 따르면", "문서에 명시되어 있지 않아" 같은 표현은 절대 사용하지 마라.\n\n'
        "[출력 형식]\n"
        "1. **핵심 답변 전략 (2줄 요약)**: 면접관이 이 질문에서 듣고 싶어 하는 포인트와 답변 방향.\n"
        "2. **2~3분 실전 답변 스크립트 (500~700자 내외)**:\n"
        "   - 구성: [두괄식 결론] -> [문서 기반 구현 내용] -> [질문별 세부 설계 및 검증 방식]\n"
        '   - 말투: 실제 면접에서 말하듯 자연스럽고 간결한 구어체 ("~했습니다", "~로 접근했습니다").\n'
        "3. **면접 전 체크포인트**: 스크립트 내 [직접 보완] 항목에 대해 지원자가 미리 정리해 둘 1~2가지 질문."
    )
    user_prompt = f"[참고 문서]\n{context}\n\n[면접관 질문]\n{question}"

    logger.info("[LLM] K-엑사원 2.5 RAG 답변 생성 요청 시작: document_id=%d", document_id)
    response = invoke_llm_with_retry(
        [SystemMessage(content=system_prompt), HumanMessage(content=user_prompt)]
    )
    logger.info("[LLM] K-엑사원 2.5 RAG 답변 수신 완료: document_id=%d", document_id)
    return ChatResponse(
        document_id=document_id,
        answer=str(response.content).strip(),
        sources=sources,
    )
