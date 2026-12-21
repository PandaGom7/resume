# Dev-Doc Q&A

> **개발자 이력서(PDF) 및 프로젝트 `README.md` 기반 면접 예상 꼬리 질문 생성 & 문서 근거 기반 모의 면접 RAG 챗봇**

이력서나 기술 문서를 업로드하면 AI가 문서를 구조 단위로 분석해 채용 담당자 관점의 맞춤형 꼬리 질문 5개를 생성하고, 업로드한 문서 근거만을 활용해 2~3분 실전 면접 답변 스크립트까지 연습할 수 있는 클라우드 네이티브 풀스택 서비스입니다.

- **Live Demo (AWS S3 Static Hosting):** http://devdoc-qa-web-mj.s3-website-ap-southeast-2.amazonaws.com

---

## 1. 핵심 기능

1. **AWS S3 Presigned URL 직접 업로드 (Stateless 서버)**
   - Spring Boot가 서명된 Presigned PUT URL만 발급하고, 브라우저가 서버 디스크를 거치지 않고 Private S3 버킷으로 파일을 직접 업로드합니다.
   - EC2 내부 로컬 디스크에 사용자 파일을 영구 저장하지 않는 Stateless 구조를 유지합니다.
2. **비동기 문서 인덱싱 & 맞춤형 꼬리 질문 5개 자동 생성**
   - 메타데이터 등록 즉시 `PENDING` 상태로 응답하고, Spring `@Async` 스레드 풀이 내부 `ai-worker`를 비동기로 호출해 `PENDING → PROCESSING → COMPLETED / FAILED` 상태를 관리합니다.
   - 문서 형식에 맞춰 **구조 기반 청킹**(Markdown Header / PDF 이력서 불릿·한국어 문장 경계) 후 `pgvector`에 적재하고, **K-EXAONE 2.5**로 아키텍처·트러블슈팅·보안·성능·트레이드오프 관점의 꼬리 질문 5개를 생성합니다.
3. **문서 근거 기반 모의 면접 코치 RAG 챗봇**
   - Spring Security(JWT) 소유권 검증 후 `pgvector`에서 `document_id` 필터 기반 **Top-K=3** 유사 청크를 검색합니다.
   - **핵심 답변 전략 → 2~3분 실전 구어체 스크립트 → 면접 전 체크포인트** 형식으로 코칭하며, 문서에 없는 수치·지표는 `[직접 보완]` 뱃지로 표시해 환각(Hallucination)을 통제합니다.
   - 검색된 근거 청크(Top-K=3)를 `chat_messages.sources_json`에 영구 저장해 새로고침 후에도 접이식 출처 아코디언으로 확인할 수 있습니다.
4. **사용자 중심 워크스페이스 UI**
   - 다크/라이트 모드 전환, 좌측 사이드바 접기/펼치기, 마크다운 렌더링(`react-markdown` + `remark-gfm`), 답변 원클릭 복사, 대화 초기화, 백그라운드 답변 생성 자동 폴링을 지원합니다.

---

## 2. 시스템 아키텍처

```mermaid
flowchart LR
    User["Browser / React 19 (AWS S3 Static Hosting)"]
    S3["AWS S3 Private Bucket (PDF / README.md)"]
    Spring["Spring Boot 3.4 (EC2 Ubuntu, :8080, JWT / @Async)"]
    AI["FastAPI AI Worker (Docker Internal :8000, Python 3.14)"]
    RDS["AWS RDS PostgreSQL 16 + pgvector (Private Subnet)"]
    LLM["LG AI Research K-EXAONE 2.5 API"]

    User -- "1. Presigned URL 요청 / REST API" --> Spring
    User -- "2. Presigned PUT 직전송" --> S3
    Spring -- "3. 비동기 인덱싱 / RAG 요청" --> AI
    AI -- "4. 메모리 다운로드" --> S3
    AI -- "5. CPU 임베딩 & Top-K=3 검색" --> RDS
    AI -- "6. 질문 5개 / RAG 답변 생성" --> LLM
    Spring -- "JPA (users, documents, questions, chat)" --> RDS
```

---

## 3. 기술 스택

| 영역 | 기술 스택 |
| :--- | :--- |
| **Frontend** | React 19, Vite 6, TypeScript, Tailwind CSS v4, React Router, `react-markdown`, `remark-gfm`, Lucide Icons |
| **Main Backend** | Java 21, Spring Boot 3.4.5, Spring Data JPA, Spring Security (JWT `jjwt`), AWS SDK v2 (`s3`), Gradle 8.14 |
| **AI Worker** | Python 3.14, FastAPI, LangChain, `langchain-postgres`, PyTorch (CPU-only `>=2.9.0`), `pypdf`, `boto3` |
| **Embedding & LLM** | `jhgan/ko-sroberta-multitask` (컨테이너 CPU 추론, 외부 API 비용 0원), LG AI연구원 `k-exaone_v2.5` |
| **Database** | PostgreSQL 16 + `pgvector` (로컬 Docker `pgvector/pgvector:pg16` / 운영 AWS RDS Private Subnet) |
| **Infra & CI/CD** | AWS VPC (Public/Private Subnet 분리), EC2 (Ubuntu 24.04), RDS, S3, Docker Compose, GitHub Actions |

---

## 4. 데이터베이스 소유권 분리 전략

단일 PostgreSQL 16 인스턴스를 공유하되 **Spring Boot와 FastAPI의 관리 테이블 영역을 철저히 분리**했습니다.

- **Spring Boot (JPA 전담):** `users`, `documents`, `interview_questions`, `chat_messages` (`sources_json` 포함)
- **FastAPI (`langchain-postgres` 전담):** `langchain_pg_collection`, `langchain_pg_embedding` (`cmetadata->>'document_id'` 필터링 격리)
- Spring Boot의 `ddl-auto: update`가 LangChain 벡터 테이블을 변경하거나 삭제하지 않도록 절대 JPA 엔티티로 매핑하지 않습니다.

---

## 5. 주요 트러블슈팅 및 기술적 의사결정

### ① 단순 글자 수 청킹의 문맥 단절 → 문서 구조 기반 청킹 개선
- **문제:** 기본 `RecursiveCharacterTextSplitter`로 청킹한 결과를 DB(`langchain_pg_embedding`)에서 직접 확인한 결과, 프로젝트 섹션과 불릿 항목이 중간에 잘려 RAG 검색 정확도가 떨어졌습니다.
- **해결:** 파일 유형에 따라 청킹 파이프라인을 이원화했습니다.
  - **Markdown:** `MarkdownHeaderTextSplitter`로 `#`, `##`, `###` 섹션 단위로 1차 분리(`strip_headers=False`) 후 코드 블록·불릿 경계로 2차 분할
  - **PDF:** 섹션(`\n\n\n`) → 문단(`\n\n`) → 이력서 불릿(`\n• `, `\n- `) → 한국어 문장 끝(`다. `, `요. `) 우선순위 `separators` 적용

### ② Docker CPU 환경 PyTorch/Tokenizers 데드락 및 첫 요청 타임아웃 해결
- **문제:** Linux Docker 컨테이너에서 FastAPI 스레드풀로 임베딩 모델 로딩 및 추론을 수행할 때 스레드 데드락과 `SocketTimeoutException: Read timed out`이 발생했습니다.
- **해결:**
  - 컨테이너 환경변수 `TOKENIZERS_PARALLELISM=false`, `OMP_NUM_THREADS=1`, `MKL_NUM_THREADS=1` 적용
  - FastAPI `lifespan`에서 기동 시 임베딩 모델을 사전 워밍업하고 `hf_cache` Named Volume으로 재시작 시 모델 재다운로드 제거
  - 추론 모델(`k-exaone_v2.5`) 특성을 고려해 `ChatOpenAI` 및 Spring `RestClient` 타임아웃을 300초로 튜닝

### ③ AWS S3 리전 불일치 301 CORS 차단 & Private RDS 네트워크 격리
- **문제:** 브라우저에서 S3 Presigned PUT 업로드 시 `Failed to fetch`와 `HTTP 403`이 발생하고, EC2 Spring 부팅 시 `HikariPool-1 - Starting...`에서 무한 재시작이 발생했습니다.
- **해결:**
  - EC2 `.env`의 `AWS_REGION`을 버킷 실제 리전(`ap-southeast-2`)으로 일치시켜 301 리다이렉트 CORS 차단 해소
  - `nc -zv` 포트 점검으로 EC2(`10.0.x.x`) → Private Subnet RDS(`5432`) 차단을 확인하고, RDS 보안 그룹 인바운드를 `0.0.0.0/0` 대신 **EC2 보안 그룹 ID(`sg-ec2`)**만 허용하도록 최소 권한 구성

### ④ GitHub Actions CI/CD SSH 보안 강화 (동적 보안 그룹 개방/회수)
- **문제:** EC2 SSH `22`번 포트를 개인 IP로 제한하자 GitHub-hosted Runner가 `dial tcp :22: i/o timeout`으로 배포에 실패했습니다.
- **해결:** `22`번 포트를 `0.0.0.0/0`으로 상시 개방하는 대신, [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml)에서 **배포 직전 현재 Runner IP(`/32`)만 임시 개방하고, `if: always()` 단계에서 성공·실패 여부와 무관하게 규칙을 즉시 회수**하도록 구현했습니다. (IAM 정책도 `AuthorizeSecurityGroupIngress`/`RevokeSecurityGroupIngress` 2개 권한만 부여)

---

## 6. 주요 API 명세

| 도메인 | Method | Endpoint | 설명 |
| :--- | :---: | :--- | :--- |
| **Health** | `GET` | `/api/health` | 서버 헬스체크 (인증 불필요) |
| **Auth** | `POST` | `/api/auth/signup` | 회원가입 및 JWT 발급 |
| **Auth** | `POST` | `/api/auth/login` | 로그인 및 JWT 발급 |
| **Document** | `POST` | `/api/documents/presigned-url` | AWS S3 업로드용 Presigned PUT URL 발급 |
| **Document** | `POST` | `/api/documents` | 문서 메타데이터 등록 (`PENDING`) 및 비동기 AI 인덱싱 트리거 |
| **Document** | `GET` | `/api/documents` | 내 문서 목록 조회 |
| **Document** | `GET` | `/api/documents/{id}` | 문서 상세 상태 및 면접 예상 질문 5개 조회 |
| **Document** | `DELETE` | `/api/documents/{id}` | 문서 및 연관 질문·대화 내역 삭제 |
| **Chat** | `GET` | `/api/documents/{id}/chat` | 대화 내역 및 참고 문서 근거(`sources`) 조회 |
| **Chat** | `POST` | `/api/documents/{id}/chat` | RAG 모의 면접 질의응답 생성 및 저장 |
| **Chat** | `DELETE` | `/api/documents/{id}/chat` | 해당 문서의 대화 내역 초기화 |

---

## 7. 프로젝트 구조

```text
demo/
├── .github/workflows/
│   └── deploy.yml            # GitHub Actions (Frontend S3 + Backend EC2 동적 SSH 배포)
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
│   ├── rag_service.py        # 구조 기반 청킹, pgvector, K-EXAONE 2.5
│   └── main.py
├── frontend-react/           # React 19 + Vite 6 + TypeScript + Tailwind CSS v4
│   └── src/
│       ├── api/client.ts
│       ├── hooks/useTheme.ts
│       ├── components/       # layout(Header/Footer), UploadCard, QuestionPanel, ChatPanel, MarkdownMessage
│       └── pages/            # HomePage, AuthPage, WorkspacePage
├── init-db/
│   └── 01-init.sql           # CREATE EXTENSION IF NOT EXISTS vector;
├── docker-compose.yml        # 로컬 개발용 (postgres + ai-worker + backend-spring)
├── docker-compose.prod.yml   # 운영 AWS EC2용 (RDS 연동, ai-worker 내부 격리, JVM 메모리 제한)
├── .env.example              # 필수 환경변수 템플릿
└── AGENTS.md                 # 프로젝트 아키텍처 및 에이전트 기준서
```

---

## 8. 로컬 실행 방법

### 1) 환경변수 설정
```bash
cp .env.example .env
# .env에 PostgreSQL, AWS S3, EXAONE_API_KEY, JWT_SECRET 입력
```

### 2) 백엔드 · AI Worker · PostgreSQL 실행
```bash
docker compose up -d --build
docker compose ps
```
- Spring Boot API: `http://localhost:8080/api/health`
- FastAPI Swagger UI: `http://localhost:8000/docs`

### 3) 프론트엔드 실행
```bash
cd frontend-react
npm install
npm run dev
```
- 브라우저 접속: `http://localhost:5173`
