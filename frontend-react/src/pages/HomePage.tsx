import { Link } from 'react-router-dom'
import { ArrowRight, Bot, CloudUpload, Database, ShieldCheck, Sparkles } from 'lucide-react'
import type { StoredUser } from '../api/client'

interface HomePageProps {
  user: StoredUser | null
}

const FEATURES = [
  {
    icon: CloudUpload,
    title: 'AWS S3 Presigned URL 직전송',
    description:
      '이력서(PDF)와 README.md를 서버 디스크를 거치지 않고 브라우저에서 AWS S3로 안전하게 직접 업로드합니다.',
    color: 'text-sky-400 bg-sky-500/15',
  },
  {
    icon: Sparkles,
    title: '채용 담당자 관점 꼬리 질문 5개',
    description:
      '비동기 AI 워커가 문서 구조를 청킹·임베딩한 뒤 K-엑사원 2.5로 실무 검증용 면접 예상 질문 5개를 자동 생성합니다.',
    color: 'text-indigo-400 bg-indigo-500/15',
  },
  {
    icon: Bot,
    title: '문서 근거 기반 RAG Q&A 챗봇',
    description:
      'PostgreSQL pgvector에서 문서별 Top-K=3 유사 청크만 검색해 환각 없이 실제 문서 내용에 근거해 답변합니다.',
    color: 'text-emerald-400 bg-emerald-500/15',
  },
]

const FLOW_STEPS = [
  { step: '01', label: 'S3 Presigned 업로드', detail: 'Spring Boot URL 발급 → S3 직전송' },
  { step: '02', label: '비동기 인덱싱', detail: 'FastAPI(Python 3.14) 청킹 · CPU 임베딩' },
  { step: '03', label: 'pgvector 저장 & 질문 생성', detail: 'K-엑사원 2.5 예상 질문 5개 DB 저장' },
  { step: '04', label: 'RAG 질의응답', detail: 'document_id 격리 검색 · 근거 청크 제공' },
]

export function HomePage({ user }: HomePageProps) {
  return (
    <div className="flex-1 bg-gradient-to-b from-slate-950 via-slate-900/60 to-slate-950">
      {/* Hero Section */}
      <section className="mx-auto max-w-6xl px-6 pt-20 pb-16 text-center">
        <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-1 text-xs font-medium text-indigo-300">
          <ShieldCheck className="h-3.5 w-3.5" />
          Stateless Cloud-Native RAG Portfolio
        </div>

        <h1 className="mx-auto max-w-3xl text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
          내 이력서와 README로
          <br />
          <span className="bg-gradient-to-r from-indigo-400 via-sky-400 to-emerald-400 bg-clip-text text-transparent">
            실전 기술 면접
          </span>
          을 준비하세요
        </h1>

        <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-400">
          PDF 이력서나 프로젝트 문서를 올리면 AI가 문서를 구조 단위로 분석해 채용 담당자 관점의
          꼬리 질문 5개를 뽑아주고, 업로드한 문서 근거만을 활용해 RAG 챗봇으로 질의응답을 도와줍니다.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          {user ? (
            <Link
              to="/workspace"
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-500"
            >
              워크스페이스로 이동
              <ArrowRight className="h-4 w-4" />
            </Link>
          ) : (
            <>
              <Link
                to="/auth?mode=signup"
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-500"
              >
                지금 시작하기
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/auth"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-6 py-3 text-sm font-semibold text-slate-200 transition hover:border-slate-600 hover:bg-slate-800"
              >
                로그인
              </Link>
            </>
          )}
        </div>
      </section>

      {/* Core Features */}
      <section className="mx-auto max-w-6xl px-6 py-12">
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, description, color }) => (
            <div
              key={title}
              className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 transition hover:border-slate-700"
            >
              <div className={`mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl ${color}`}>
                <Icon className="h-5 w-5" />
              </div>
              <h2 className="text-base font-semibold text-white">{title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">{description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Architecture Pipeline */}
      <section className="mx-auto max-w-6xl px-6 pt-6 pb-20">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6 sm:p-8">
          <div className="mb-6 flex items-center gap-2 text-sm font-semibold text-slate-200">
            <Database className="h-4 w-4 text-indigo-400" />
            시스템 데이터 흐름
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {FLOW_STEPS.map((item) => (
              <div
                key={item.step}
                className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-4"
              >
                <span className="font-mono text-xs font-bold text-indigo-400">STEP {item.step}</span>
                <p className="mt-1.5 text-sm font-semibold text-white">{item.label}</p>
                <p className="mt-1 text-xs text-slate-400">{item.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
