from contextlib import asynccontextmanager
import logging
from fastapi import FastAPI, File, Form, HTTPException, UploadFile

logger = logging.getLogger("ai-worker")

from rag_service import (
    answer_question_rag,
    chunk_and_index,
    download_from_s3,
    extract_text_from_bytes,
    generate_interview_questions,
    get_embeddings,
)
from schemas import (
    ChatRequest,
    ChatResponse,
    ProcessDocumentRequest,
    ProcessDocumentResponse,
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    # 컨테이너 기동 시 임베딩 모델을 미리 메모리에 로드해 첫 요청 타임아웃 방지
    get_embeddings()
    yield


app = FastAPI(
    title="Dev-Doc Q&A AI Worker",
    description="이력서·기술 문서 벡터 임베딩, 면접 예상 질문 5개 생성 및 RAG Q&A API",
    version="0.2.0",
    lifespan=lifespan,
)


@app.get("/health")
def health_check():
    return {"status": "ok"}


@app.post("/api/v1/documents/process", response_model=ProcessDocumentResponse)
def process_document(request: ProcessDocumentRequest):
    """[운영/Spring 연동용] S3에서 문서를 내려받아 pgvector 적재 후 면접 질문 5개를 반환합니다."""
    try:
        file_bytes = download_from_s3(request.s3_key)
        text = extract_text_from_bytes(file_bytes, request.file_type)
        if not text:
            raise HTTPException(status_code=400, detail="문서에서 추출된 텍스트가 없습니다.")

        chunks_count = chunk_and_index(request.document_id, text, request.file_type)
        questions = generate_interview_questions(text)
        return ProcessDocumentResponse(
            document_id=request.document_id,
            chunks_count=chunks_count,
            questions=questions,
        )
    except HTTPException:
        raise
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        logger.exception("[API] /api/v1/documents/process 처리 실패")
        raise HTTPException(status_code=500, detail=f"문서 처리 중 오류가 발생했습니다: {e}")


@app.post("/api/v1/documents/process-upload", response_model=ProcessDocumentResponse)
async def process_document_upload(
    document_id: int = Form(..., description="테스트용 임의 document_id (예: 1)"),
    skip_questions: bool = Form(
        default=False,
        description="EXAONE_API_KEY 없이 임베딩/pgvector 저장만 먼저 테스트하려면 true",
    ),
    file: UploadFile = File(..., description="PDF 또는 Markdown(.md) 파일"),
):
    """[2단계 Swagger 단독 검증용] S3 없이 파일을 메모리에서 바로 읽어 임베딩 및 질문 생성을 테스트합니다."""
    try:
        file_bytes = await file.read()
        filename = (file.filename or "").lower()
        file_type = "PDF" if filename.endswith(".pdf") else "MARKDOWN"

        text = extract_text_from_bytes(file_bytes, file_type)
        if not text:
            raise HTTPException(status_code=400, detail="파일에서 추출된 텍스트가 없습니다.")

        chunks_count = chunk_and_index(document_id, text, file_type)
        questions = [] if skip_questions else generate_interview_questions(text)
        return ProcessDocumentResponse(
            document_id=document_id,
            chunks_count=chunks_count,
            questions=questions,
        )
    except HTTPException:
        raise
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        logger.exception("[API] /api/v1/documents/process 처리 실패")
        raise HTTPException(status_code=500, detail=f"문서 처리 중 오류가 발생했습니다: {e}")


@app.post("/api/v1/chat", response_model=ChatResponse)
def chat_with_document(request: ChatRequest):
    """[RAG 질의응답] document_id 기준 pgvector Top-K=3 검색 후 K-엑사원 2.5 답변을 반환합니다."""
    try:
        return answer_question_rag(request.document_id, request.question)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        logger.exception("[API] /api/v1/chat 처리 실패: document_id=%d", request.document_id)
        raise HTTPException(status_code=500, detail=f"RAG 질의응답 중 오류가 발생했습니다: {e}")
