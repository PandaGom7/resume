import { AlertTriangle, HelpCircle, Loader2, MessageSquarePlus, Sparkles } from 'lucide-react'
import type { DocumentDetail } from '../types/api'

interface QuestionPanelProps {
  document: DocumentDetail
  onAskQuestion: (questionText: string) => void
}

export function QuestionPanel({ document, onAskQuestion }: QuestionPanelProps) {
  const isProcessing = document.status === 'PENDING' || document.status === 'PROCESSING'

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/70 dark:shadow-none">
      <div className="mb-4 flex shrink-0 items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            면접 예상 꼬리 질문 5개
          </h2>
        </div>
        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-400">
          Gemini 3.5 Flash-Lite
        </span>
      </div>

      {isProcessing ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 py-12 text-center">
          <Loader2 className="h-8 w-8 animate-spin text-indigo-600 dark:text-indigo-400" />
          <div>
            <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
              AI가 문서를 벡터화하고 면접 예상 질문을 생성 중입니다...
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              상태:{' '}
              <span className="font-mono text-indigo-600 dark:text-indigo-300">
                {document.status}
              </span>{' '}
              (완료 시 자동 갱신됩니다)
            </p>
          </div>
        </div>
      ) : document.status === 'FAILED' ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 py-12 text-center">
          <AlertTriangle className="h-8 w-8 text-rose-500 dark:text-rose-400" />
          <p className="text-sm font-medium text-rose-600 dark:text-rose-300">
            문서 처리에 실패했습니다.
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            파일 형식이나 서버 로그를 확인한 뒤 다시 업로드해 주세요.
          </p>
        </div>
      ) : document.questions.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center py-12 text-center text-sm text-slate-500 dark:text-slate-400">
          생성된 예상 질문이 없습니다.
        </div>
      ) : (
        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto pr-1">
          {document.questions.map((q, idx) => (
            <div
              key={q.id}
              className="group rounded-xl border border-slate-200 bg-slate-50/80 p-4 transition hover:border-indigo-400 dark:border-slate-800 dark:bg-slate-950/60 dark:hover:border-indigo-500/50"
            >
              <div className="mb-2 flex items-start justify-between gap-3">
                <span className="inline-flex items-center gap-1 rounded-md bg-indigo-500/10 px-2 py-0.5 text-xs font-semibold text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
                  <HelpCircle className="h-3.5 w-3.5" />
                  Q{idx + 1}
                </span>
                <button
                  type="button"
                  onClick={() => onAskQuestion(q.questionText)}
                  className="inline-flex items-center gap-1 rounded-md bg-white px-2.5 py-1 text-xs font-medium text-slate-700 ring-1 ring-slate-200 transition hover:bg-indigo-600 hover:text-white hover:ring-indigo-600 dark:bg-slate-800 dark:text-slate-300 dark:ring-0 dark:hover:bg-indigo-600 dark:hover:text-white"
                  title="이 질문을 RAG 챗봇에 바로 물어보기"
                >
                  <MessageSquarePlus className="h-3.5 w-3.5" />
                  챗봇에 질문
                </button>
              </div>
              <p className="text-sm leading-relaxed text-slate-800 dark:text-slate-100">
                {q.questionText}
              </p>
              {q.intentSummary && (
                <p className="mt-2.5 rounded-lg bg-white px-3 py-1.5 text-xs text-slate-600 ring-1 ring-slate-200/70 dark:bg-slate-900 dark:text-slate-400 dark:ring-0">
                  <span className="font-semibold text-indigo-600 dark:text-indigo-300">
                    출제 의도:
                  </span>{' '}
                  {q.intentSummary}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
