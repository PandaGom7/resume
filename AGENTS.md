# Project Specification & Agent Guidelines: Dev-Doc Q&A

## 1. 프로젝트 개요 및 목적
- **프로젝트명:** Dev-Doc Q&A (개발자 포트폴리오·기술 문서 기반 면접 예상 질문 생성 및 RAG 챗봇)
- **핵심 목표:**
  1. 개인 이력서(PDF) 및 프로젝트 `README.md`를 S3 Presigned URL로 안전하게 분리 저장하고 비동기로 벡터 임베딩을 수행한다.
  2. 문서 내용을 바탕으로 채용 담당자 관점의 꼬리 질문(면접 예상 질문) 5개를 자동 생성한다.
  3. 업로드된 문서 근거만을 활용해 질의응답하는 RAG 기반 Q&A 챗봇을 제공한다.
  4. **인프라 목표:** AWS(EC2, RDS PostgreSQL, S3), Docker Compose, GitHub Actions 기반의 클라우드 네이티브 아키텍처와 Stateless 서버 구조를 증명한다.

## 2. 기술 스택 및 버전 제약 (Strict Constraints)
- **Frontend:** React (Vite), TypeScript, Tailwind CSS (AWS S3 정적 웹 호스팅 배포)
- **Main Backend:** Java 21, Spring Boot 3.4.x, Spring Data JPA, Spring Security (JWT), AWS SDK v2 (`s3`)
- **AI Worker:** **Python 3.14**, FastAPI, LangChain, `langchain-postgres`, PyTorch (CPU-only, `>=2.9.0`)
- **Embedding Model:** `jhgan/ko-sroberta-multitask` (컨테이너 내 CPU 추론, 외부 API 비용 0원)
- **LLM API:** LG AI연구원 `k-exaone_v2.5` (OpenAI 호환 엔드포인트: `https://api.exaone.ai/v1`)
- **Database:** PostgreSQL 16 + `pgvector` (로컬 Docker `pgvector/pgvector:pg16` / 운영 AWS RDS)
- **금지 사항:** MyBatis 사용 금지, Thymeleaf 사용 금지, EC2 내부 로컬 디스크에 사용자 업로드 파일 영구 저장 금지, GPU(CUDA) 버전 PyTorch 설치 금지, 로컬 `.venv` 폴더를 Docker 볼륨에 마운트해 덮어쓰기 금지.

## 3. 단계별 개발 및 빌드 순서 (Build Order)
1. **1단계 (DB):** `docker compose up -d postgres`로 PostgreSQL 16 및 `pgvector` 확장 초기화 검증.
2. **2단계 (AI Worker):** Python 3.14 기반 `ai-worker` 빌드 및 `/docs`(Swagger)에서 문서 임베딩·K-엑사원 2.5 질문 생성 단독 검증.
3. **3단계 (Spring Boot & S3):** `backend-spring` 구축, AWS S3 Presigned URL 발급 및 `ai-worker` 비동기 호출 연동.
4. **4단계 (Frontend & AWS 이관):** React 3개 핵심 화면 연동 후 AWS RDS·EC2·S3·GitHub Actions 배포.

## 4. 시스템 아키텍처 및 데이터 흐름
1. **[파일 업로드]** Frontend가 Spring Boot에 S3 Presigned URL 요청 → Frontend가 AWS S3로 파일 직접 업로드 → 업로드 완료 후 Spring Boot에 메타데이터 등록 요청.
2. **[비동기 인덱싱]** Spring Boot가 DB(`documents` 테이블)에 `status = PENDING`으로 저장 후 FastAPI 내부 API(`POST http://ai-worker:8000/api/v1/documents/process`) 호출.
3. **[임베딩 및 질문 생성]** FastAPI가 S3에서 파일을 내려받아 텍스트 청킹 후 `pgvector`에 적재하고, K-엑사원 2.5를 호출해 면접 예상 질문 5개를 반환하여 Spring Boot가 DB에 저장 후 `status = COMPLETED`로 변경.
4. **[RAG 질의응답]** 사용자 질문 입력 시 Spring Boot가 권한 검증 후 FastAPI(`POST http://ai-worker:8000/api/v1/chat`)로 전달 → `pgvector` 유사도 검색(`document_id` 필터, Top-K=3) → K-엑사원 2.5로 문서 근거 기반 답변 반환.

## 5. 데이터베이스 소유권 분리 규칙 (매우 중요)
Spring Boot와 FastAPI는 동일한 PostgreSQL 인스턴스를 공유하되, **관리 테이블 영역을 철저히 분리**한다.
- **Spring Boot (JPA 전담 테이블):**
  - `users`: `id`, `email`, `password`, `nickname`, `created_at`
  - `documents`: `id`, `user_id`, `file_name`, `s3_key`, `file_type`, `status` (`PENDING`, `PROCESSING`, `COMPLETED`, `FAILED`), `created_at`
  - `interview_questions`: `id`, `document_id`, `question_text`, `intent_summary`, `created_at`
  - `chat_messages`: `id`, `document_id`, `role` (`USER`, `ASSISTANT`), `content`, `sources_json`, `created_at`
- **FastAPI (`langchain-postgres` 전담 테이블):**
  - `langchain_pg_collection`, `langchain_pg_embedding` (메타데이터 `document_id` 필터링 필수)
  - *주의:* Spring Boot의 `ddl-auto` 설정이 LangChain 테이블을 변경하거나 삭제하지 않도록 절대 엔티티로 매핑하지 않는다.

## 6. 디렉터리 구조
```text
demo/
├── .github/workflows/
│   └── deploy.yml            # GitHub Actions (Frontend S3 + Backend EC2 배포)
├── backend-spring/           # Java 21 + Spring Boot 3.4.5 (Gradle 8.14)
│   ├── Dockerfile            # Multi-stage build (Temurin 21 JDK -> JRE)
│   └── src/main/java/com/example/demo/
│       ├── global/           # Security(JWT/CORS), S3Config, RestClient, Async, Exception
│       └── domain/           # user, document, chat
├── ai-worker/                # Python 3.14 + FastAPI + LangChain (CPU-only PyTorch)
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── config.py
│   ├── schemas.py
│   ├── rag_service.py        # 구조 기반 청킹(MD Header/PDF Separator), pgvector, K-EXAONE 2.5
│   └── main.py
├── frontend-react/           # React 19 + Vite 6 + TypeScript + Tailwind CSS v4 (다크/라이트 모드)
│   └── src/
│       ├── api/client.ts
│       ├── components/       # layout(Header/Footer), UploadCard, QuestionPanel, ChatPanel, MarkdownMessage
│       └── pages/            # HomePage, AuthPage, WorkspacePage
├── init-db/
│   └── 01-init.sql           # CREATE EXTENSION IF NOT EXISTS vector;
├── docker-compose.yml        # 로컬 개발용 (postgres + ai-worker + backend-spring)
├── docker-compose.prod.yml   # 운영 AWS EC2용 (RDS 연동, ai-worker 내부 격리, JVM 메모리 제한)
├── .env.example              # 필수 환경변수 템플릿
├── .gitignore                # 보안 키, 빌드 산출물, .vscode 및 모델 캐시 제외
└── AGENTS.md                 # 본 프로젝트 기준서
```