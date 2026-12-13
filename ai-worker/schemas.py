from typing import Literal
from pydantic import BaseModel, Field


class ProcessDocumentRequest(BaseModel):
    document_id: int = Field(..., description="Spring Boot DB의 documents.id")
    s3_key: str = Field(..., description="AWS S3에 저장된 파일 객체 키")
    file_type: Literal["PDF", "MARKDOWN", "MD", "TXT"] = Field(
        default="PDF", description="문서 형식 (PDF 또는 MARKDOWN)"
    )


class InterviewQuestionItem(BaseModel):
    question_text: str = Field(..., description="채용 담당자 관점의 면접 예상 질문")
    intent_summary: str = Field(..., description="질문 의도 요약")


class ProcessDocumentResponse(BaseModel):
    document_id: int
    chunks_count: int
    questions: list[InterviewQuestionItem]


class ChatRequest(BaseModel):
    document_id: int = Field(..., description="질의응답 대상 문서의 document_id")
    question: str = Field(..., min_length=1, description="사용자 질문")


class ChatResponse(BaseModel):
    document_id: int
    answer: str
    sources: list[str] = Field(default_factory=list, description="답변 근거로 사용된 문서 청크")
