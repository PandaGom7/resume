import io
import json
import logging
import re
from functools import lru_cache

import boto3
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
    llm = get_llm()
    # 토큰 초과 방지를 위해 앞부분 핵심 텍스트 기준으로 요약 전달
    excerpt = text[:6000]

    system_prompt = (
        "당신은 시니어 백엔드/풀스택 기술 면접관입니다. "
        "지원자의 이력서 또는 프로젝트 기술 문서를 읽고, 채용 담당자 관점에서 "
        "실무 이해도와 트러블슈팅 역량을 검증할 수 있는 날카로운 꼬리 질문 5개를 작성하세요. "
        "반드시 아래 JSON 배열 형식으로만 응답하고 다른 설명은 덧붙이지 마세요:\n"
        '[{"question_text": "질문 내용", "intent_summary": "질문 의도 한 줄 요약"}]'
    )
    user_prompt = f"다음 문서를 기반으로 면접 예상 질문 5개를 생성해 주세요:\n\n{excerpt}"

    logger.info("[LLM] K-엑사원 2.5 면접 예상 질문 5개 생성 요청 시작")
    response = llm.invoke([SystemMessage(content=system_prompt), HumanMessage(content=user_prompt)])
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

    llm = get_llm()
    system_prompt = (
        "당신은 개발자 포트폴리오 및 기술 문서 전문 Q&A 어시스턴트입니다. "
        "반드시 아래 [문서 근거]에 포함된 내용만을 사용해 정확하게 답변하세요. "
        "근거에 없는 내용은 추측하지 말고 '제공된 문서에서 해당 내용을 찾을 수 없습니다.'라고 답하세요."
    )
    user_prompt = f"[문서 근거]\n{context}\n\n[질문]\n{question}"

    response = llm.invoke([SystemMessage(content=system_prompt), HumanMessage(content=user_prompt)])
    return ChatResponse(
        document_id=document_id,
        answer=str(response.content).strip(),
        sources=sources,
    )
