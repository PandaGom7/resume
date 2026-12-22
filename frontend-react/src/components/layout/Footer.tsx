import { FileText } from 'lucide-react'

const STACK_TAGS = [
  'Java 21 · Spring Boot 3.4',
  'Python 3.14 · FastAPI',
  'PostgreSQL · pgvector',
  'Gemini 3.5 Flash-Lite',
  'AWS S3 · EC2 · RDS',
]

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white px-6 py-8 text-slate-500 transition-colors dark:border-slate-800/80 dark:bg-slate-950/90 dark:text-slate-400">
      <div className="mx-auto flex max-w-6xl flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-200">
            <FileText className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            Dev-Doc Q&amp;A
          </div>
          <p className="mt-1 text-xs text-slate-500">
            개발자 이력서·기술 문서 기반 면접 예상 질문 생성 및 RAG Q&amp;A 서비스
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {STACK_TAGS.map((tag) => (
            <span
              key={tag}
              className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400"
            >
              {tag}
            </span>
          ))}
        </div>
      </div>

      <div className="mx-auto mt-6 flex max-w-6xl items-center justify-between border-t border-slate-100 pt-4 text-[11px] text-slate-500 dark:border-slate-900">
        <span>© {new Date().getFullYear()} Dev-Doc Q&amp;A. All rights reserved.</span>
        <a
          href="https://github.com/PandaGom7/resume"
          target="_blank"
          rel="noreferrer"
          className="transition hover:text-slate-800 dark:hover:text-slate-300"
        >
          GitHub Repository →
        </a>
      </div>
    </footer>
  )
}
