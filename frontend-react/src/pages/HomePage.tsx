import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Bot,
  CloudUpload,
  Database,
  Eye,
  HelpCircle,
  Lock,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import type { StoredUser } from '../api/client'

interface HomePageProps {
  user: StoredUser | null
}

const FEATURES = [
  {
    icon: CloudUpload,
    title: '빠르고 안전한 문서 업로드',
    description:
      '이력서(PDF)나 프로젝트 README.md를 드래그해 올리면 안전하게 저장되고, 기다림 없이 백그라운드에서 즉시 분석이 시작됩니다.',
    color: 'text-sky-600 bg-sky-500/10 dark:text-sky-400 dark:bg-sky-500/15',
  },
  {
    icon: Sparkles,
    title: '실무 관점의 맞춤형 꼬리 질문 5개',
    description:
      '내 경력과 프로젝트 내용을 바탕으로 면접관이 실제로 파고들 아키텍처·트러블슈팅·보안 관점의 핵심 질문 5개를 자동으로 도출합니다.',
    color: 'text-indigo-600 bg-indigo-500/10 dark:text-indigo-400 dark:bg-indigo-500/15',
  },
  {
    icon: Bot,
    title: '내 이력서 근거 기반의 모의 면접 챗봇',
    description:
      '질문 의도와 답변 전략부터 실제 면접장에서 바로 말할 수 있는 2~3분 실전 답변 스크립트까지 내 문서 내용에 맞춰 연습할 수 있습니다.',
    color: 'text-emerald-600 bg-emerald-500/10 dark:text-emerald-400 dark:bg-emerald-500/15',
  },
]

const SAMPLE_QUESTIONS = [
  {
    badge: 'Q1 · 보안 / 설계',
    question:
      'Presigned URL로 클라이언트가 S3에 직접 업로드할 때, 허용되지 않은 파일 형식이나 악성 업로드, URL 재사용을 서버 측에서 어떻게 방지하셨나요?',
    intent: '직접 업로드 구조의 보안 경계와 메타데이터 검증 설계 역량 확인',
  },
  {
    badge: 'Q2 · 장애 대응 / 일관성',
    question:
      '비동기 AI 인덱싱 중 외부 API 지연이나 장애가 발생하면 문서 상태와 벡터 데이터 불일치를 어떻게 복구하고 멱등성을 보장할 수 있을까요?',
    intent: '비동기 분산 처리의 부분 실패 대응 및 재시도·상태 관리 이해도 확인',
  },
]

const FLOW_STEPS = [
  {
    step: '01',
    label: 'S3 Presigned URL 직전송',
    detail:
      'Spring Boot 3.4(Java 21)가 서명된 URL을 발급하고, 브라우저가 서버 디스크를 거치지 않고 AWS S3로 직접 업로드합니다.',
    tags: ['Spring Boot 3.4', 'AWS S3 Presigned'],
  },
  {
    step: '02',
    label: '비동기 구조 청킹 & CPU 임베딩',
    detail:
      'FastAPI(Python 3.14) 워커가 S3에서 문서를 메모리로 내려받아 헤더·불릿 단위로 청킹하고 한국어 임베딩 모델로 벡터화합니다.',
    tags: ['FastAPI', 'Python 3.14', 'ko-sroberta'],
  },
  {
    step: '03',
    label: 'pgvector 적재 & 질문 5개 생성',
    detail:
      'PostgreSQL pgvector에 document_id 메타데이터와 함께 벡터를 저장하고, Gemini 3.5 Flash-Lite API로 예상 질문 5개를 생성해 DB에 반영합니다.',
    tags: ['PostgreSQL pgvector', 'Gemini 3.5 Flash-Lite'],
  },
  {
    step: '04',
    label: '문서 격리 RAG 질의응답',
    detail:
      'Spring Security(JWT) 권한 검증 후 document_id 필터 기반 Top-K=3 유사도 검색으로 근거 청크를 추출해 답변과 출처를 제공합니다.',
    tags: ['JWT Stateless', 'Top-K=3 RAG'],
  },
]

export function HomePage({ user }: HomePageProps) {
  return (
    <div className="flex-1 bg-gradient-to-b from-slate-50 via-white to-slate-50 dark:from-slate-950 dark:via-slate-900/60 dark:to-slate-950">
      {/* Hero Section */}
      <section className="mx-auto max-w-6xl px-6 pt-14 pb-10 text-center">
        <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-1 text-xs font-medium text-indigo-600 dark:text-indigo-300">
          <ShieldCheck className="h-3.5 w-3.5" />
          AI 기반 개발자 맞춤형 기술 면접 코치
        </div>

        <h1 className="mx-auto max-w-3xl text-4xl font-bold leading-snug tracking-normal text-slate-900 sm:text-5xl sm:leading-snug dark:text-white">
          내 이력서와 README로
          <br />
          <span className="bg-gradient-to-r from-indigo-600 via-sky-500 to-emerald-500 bg-clip-text text-transparent dark:from-indigo-400 dark:via-sky-400 dark:to-emerald-400">
            실전 기술 면접
          </span>
          을 준비하세요
        </h1>

        <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-600 dark:text-slate-400">
          PDF 이력서나 프로젝트 문서를 올리면 AI가 채용 담당자 관점의 꼬리 질문 5개를 뽑아주고,
          내 문서 내용을 바탕으로 실전 모의 면접 답변까지 함께 연습할 수 있습니다.
        </p>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Link
            to={user ? '/workspace' : '/auth?mode=signup'}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-500"
          >
            이력서 올리고 질문 받기
            <ArrowRight className="h-4 w-4" />
          </Link>
          <a
            href="#sample-preview"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:border-indigo-500/60 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Eye className="h-4 w-4 text-indigo-500 dark:text-indigo-400" />
            샘플 결과 미리보기
          </a>
        </div>

        <p className="mt-4 inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
          <Lock className="h-3.5 w-3.5 text-emerald-500 dark:text-emerald-400" />
          PDF, README.md 지원 · 업로드한 문서는 본인 워크스페이스에만 안전하게 격리됩니다
        </p>
      </section>

      {/* Core Features */}
      <section className="mx-auto max-w-6xl px-6 pt-4 pb-16">
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, description, color }) => (
            <div
              key={title}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/70 dark:shadow-none dark:hover:border-slate-700"
            >
              <div className={`mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl ${color}`}>
                <Icon className="h-5 w-5" />
              </div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">{title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                {description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Sample Result Preview */}
      <section id="sample-preview" className="mx-auto max-w-6xl scroll-mt-20 px-6 py-10">
        <div className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-6 sm:p-8 dark:border-indigo-500/25 dark:bg-slate-900/60">
          <div className="mb-6 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                <Eye className="h-3.5 w-3.5" />
                실제 생성 결과 미리보기
              </span>
              <h2 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
                문서를 올리면 이런 꼬리 질문과 답변 코칭이 생성됩니다
              </h2>
            </div>
            <Link
              to={user ? '/workspace' : '/auth?mode=signup'}
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 transition hover:text-indigo-500 dark:text-indigo-300 dark:hover:text-indigo-200"
            >
              내 문서로 바로 해보기
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {/* Left: Sample Questions */}
            <div className="space-y-3">
              {SAMPLE_QUESTIONS.map((item) => (
                <div
                  key={item.badge}
                  className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-950/70 dark:shadow-none"
                >
                  <span className="inline-flex items-center gap-1 rounded-md bg-indigo-500/10 px-2 py-0.5 text-xs font-semibold text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
                    <HelpCircle className="h-3.5 w-3.5" />
                    {item.badge}
                  </span>
                  <p className="mt-2 text-sm leading-relaxed text-slate-800 dark:text-slate-100">
                    {item.question}
                  </p>
                  <p className="mt-2 rounded-lg bg-slate-50 px-3 py-1.5 text-xs text-slate-600 dark:bg-slate-900 dark:text-slate-400">
                    <span className="font-semibold text-indigo-600 dark:text-indigo-300">
                      출제 의도:
                    </span>{' '}
                    {item.intent}
                  </p>
                </div>
              ))}
            </div>

            {/* Right: Sample Coach Answer */}
            <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-950/70 dark:shadow-none">
              <div>
                <div className="mb-3 flex items-center gap-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  <Bot className="h-4 w-4" />
                  모의 면접 코치 답변 예시 (Q1 클릭 시)
                </div>

                <div className="space-y-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-900/90">
                    <p className="font-semibold text-slate-900 dark:text-white">1. 핵심 답변 전략</p>
                    <p className="mt-1 text-slate-600 dark:text-slate-400">
                      클라이언트 직전송의 성능 이점을 먼저 짚고, 발급 시점의 만료 시간·Content-Type 제한과
                      업로드 후 메타데이터 검증 절차를 순서대로 설명하는 것이 핵심입니다.
                    </p>
                  </div>

                  <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-900/90">
                    <p className="font-semibold text-slate-900 dark:text-white">
                      2. 2~3분 실전 답변 스크립트
                    </p>
                    <p className="mt-1 text-slate-700 dark:text-slate-300">
                      &ldquo;서버 트래픽 병목을 없애기 위해 Presigned PUT URL로 S3 직접 업로드를
                      구현했습니다. URL 발급 시 만료 시간을 10분으로 제한하고 허용된 MIME 타입만 서명에
                      포함했으며,{' '}
                      <span className="rounded border border-amber-400/50 bg-amber-100 px-1.5 py-0.5 font-medium text-amber-800 dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-300">
                        [직접 보완: 최대 파일 크기 제한 및 S3 버킷 정책 수치]
                      </span>
                      로 비정상 업로드를 차단하도록 설계했습니다.&rdquo;
                    </p>
                  </div>
                </div>
              </div>

              <p className="mt-3 text-[11px] text-slate-500">
                * 문서에 없는 정량 지표·세부 수치는 [직접 보완]으로 표시되어 면접 전 점검 포인트로 활용할 수
                있습니다.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Architecture Pipeline */}
      <section className="mx-auto max-w-6xl px-6 pt-6 pb-20">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900/50 dark:shadow-none">
          <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-200">
            <Database className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            아키텍처 &amp; 시스템 데이터 흐름
          </div>
          <p className="mb-6 text-xs text-slate-500 dark:text-slate-400">
            Spring Boot와 FastAPI의 DB 소유권을 분리하고 AWS S3 Presigned URL로 Stateless 서버 구조를 구현했습니다.
          </p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {FLOW_STEPS.map((item) => (
              <div
                key={item.step}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800/80 dark:bg-slate-950/60"
              >
                <div>
                  <span className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400">
                    STEP {item.step}
                  </span>
                  <p className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-white">
                    {item.label}
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {item.detail}
                  </p>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {item.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-md bg-white px-2 py-0.5 text-[10px] font-medium text-indigo-600 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-indigo-300 dark:ring-slate-800"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
