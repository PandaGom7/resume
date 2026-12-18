import { useCallback, useEffect, useState } from 'react'
import {
  CheckCircle2,
  Clock,
  FileText,
  Loader2,
  PanelLeftClose,
  PanelLeftOpen,
  RefreshCw,
  Trash2,
  XCircle,
} from 'lucide-react'
import { api, type StoredUser } from '../api/client'
import { ChatPanel } from '../components/ChatPanel'
import { Header } from '../components/layout/Header'
import { QuestionPanel } from '../components/QuestionPanel'
import { UploadCard } from '../components/UploadCard'
import type { DocumentDetail, DocumentStatus, DocumentSummary } from '../types/api'

interface WorkspacePageProps {
  user: StoredUser
  onLogout: () => void
}

function StatusBadge({ status }: { status: DocumentStatus }) {
  switch (status) {
    case 'COMPLETED':
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="h-3 w-3" />
          완료
        </span>
      )
    case 'FAILED':
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2 py-0.5 text-[11px] font-medium text-rose-700 dark:text-rose-300">
          <XCircle className="h-3 w-3" />
          실패
        </span>
      )
    case 'PROCESSING':
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/15 px-2 py-0.5 text-[11px] font-medium text-indigo-700 dark:text-indigo-300">
          <Loader2 className="h-3 w-3 animate-spin" />
          분석 중
        </span>
      )
    default:
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-300">
          <Clock className="h-3 w-3" />
          대기
        </span>
      )
  }
}

export function WorkspacePage({ user, onLogout }: WorkspacePageProps) {
  const [documents, setDocuments] = useState<DocumentSummary[]>([])
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [selectedDetail, setSelectedDetail] = useState<DocumentDetail | null>(null)
  const [loadingDocs, setLoadingDocs] = useState(false)
  const [deletingId, setDeletingId] = useState<number | null>(null)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [prefillQuestion, setPrefillQuestion] = useState<string | null>(null)

  const handleDeleteDocument = async (doc: DocumentSummary) => {
    if (deletingId !== null) return
    if (!window.confirm(`"${doc.fileName}" 문서를 삭제할까요? (질문과 대화 내역도 함께 삭제됩니다)`)) {
      return
    }
    setDeletingId(doc.id)
    try {
      await api.deleteDocument(doc.id)
      setDocuments((prev) => {
        const next = prev.filter((item) => item.id !== doc.id)
        if (selectedId === doc.id) {
          setSelectedId(next[0]?.id ?? null)
        }
        return next
      })
    } catch {
      window.alert('문서 삭제에 실패했습니다.')
    } finally {
      setDeletingId(null)
    }
  }

  const fetchDocuments = useCallback(async () => {
    setLoadingDocs(true)
    try {
      const list = await api.getDocuments()
      setDocuments(list)
      setSelectedId((prev) => prev ?? list[0]?.id ?? null)
    } catch {
      // ignore on initial load
    } finally {
      setLoadingDocs(false)
    }
  }, [])

  useEffect(() => {
    void fetchDocuments()
  }, [fetchDocuments])

  useEffect(() => {
    if (selectedId === null) {
      setSelectedDetail(null)
      return
    }

    let cancelled = false
    let timerId: number | undefined

    const loadDetail = async () => {
      try {
        const detail = await api.getDocumentDetail(selectedId)
        if (cancelled) return
        setSelectedDetail(detail)
        setDocuments((prev) =>
          prev.map((d) => (d.id === detail.id ? { ...d, status: detail.status } : d)),
        )
        if (detail.status === 'PENDING' || detail.status === 'PROCESSING') {
          timerId = window.setTimeout(loadDetail, 3000)
        }
      } catch {
        // ignore transient polling error
      }
    }

    void loadDetail()
    return () => {
      cancelled = true
      if (timerId) window.clearTimeout(timerId)
    }
  }, [selectedId])

  return (
    <div className="flex h-screen flex-col bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
      <Header user={user} onLogout={onLogout} />

      <div className="flex min-h-0 flex-1 overflow-hidden">
        <aside
          className={`flex shrink-0 flex-col border-r border-slate-200 bg-white/80 transition-all duration-200 dark:border-slate-800 dark:bg-slate-900/40 ${
            sidebarCollapsed ? 'w-12 items-center py-4' : 'w-80 p-4'
          }`}
        >
          {sidebarCollapsed ? (
            <button
              type="button"
              onClick={() => setSidebarCollapsed(false)}
              title="문서 목록 펼치기"
              aria-label="문서 목록 펼치기"
              className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          ) : (
            <>
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400">
                  문서 관리
                </span>
                <button
                  type="button"
                  onClick={() => setSidebarCollapsed(true)}
                  title="사이드바 접기"
                  aria-label="사이드바 접기"
                  className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                >
                  <PanelLeftClose className="h-4 w-4" />
                </button>
              </div>

              <UploadCard
                onUploaded={(doc) => {
                  setDocuments((prev) => [doc, ...prev])
                  setSelectedId(doc.id)
                }}
              />

              <div className="mt-5 mb-2 flex items-center justify-between">
                <h3 className="text-xs font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400">
                  내 문서 목록 ({documents.length})
                </h3>
                <button
                  type="button"
                  onClick={() => void fetchDocuments()}
                  className="rounded p-1 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                  title="목록 새로고침"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loadingDocs ? 'animate-spin' : ''}`} />
                </button>
              </div>

              <div className="flex-1 space-y-2 overflow-y-auto pr-1">
                {documents.length === 0 ? (
                  <p className="py-8 text-center text-xs text-slate-500">
                    아직 업로드한 문서가 없습니다.
                    <br />
                    위 영역에 PDF 또는 README.md를 올려보세요.
                  </p>
                ) : (
                  documents.map((doc) => {
                    const active = doc.id === selectedId
                    return (
                      <div
                        key={doc.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => setSelectedId(doc.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault()
                            setSelectedId(doc.id)
                          }
                        }}
                        className={`group relative w-full cursor-pointer rounded-xl border p-3 text-left transition ${
                          active
                            ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-500/10'
                            : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/60 dark:hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p
                            title={doc.fileName}
                            className="truncate text-sm font-medium text-slate-900 dark:text-slate-100"
                          >
                            {doc.fileName}
                          </p>
                          <div className="flex shrink-0 items-center gap-1.5">
                            <StatusBadge status={doc.status} />
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation()
                                void handleDeleteDocument(doc)
                              }}
                              disabled={deletingId === doc.id}
                              title="문서 삭제"
                              aria-label={`${doc.fileName} 삭제`}
                              className="rounded p-1 text-slate-400 opacity-0 transition group-hover:opacity-100 hover:bg-rose-500/15 hover:text-rose-600 focus:opacity-100 disabled:opacity-50 dark:hover:bg-rose-500/20 dark:hover:text-rose-300"
                            >
                              {deletingId === doc.id ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Trash2 className="h-3.5 w-3.5" />
                              )}
                            </button>
                          </div>
                        </div>
                        <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                          <span>{doc.fileType}</span>
                          <span>{new Date(doc.createdAt).toLocaleDateString('ko-KR')}</span>
                        </div>
                      </div>
                    )
                  })
                )}
              </div>
            </>
          )}
        </aside>

        <main className="min-w-0 flex-1 overflow-hidden p-5">
          {!selectedDetail ? (
            <div className="flex h-full flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 text-center dark:border-slate-800">
              <FileText className="mb-3 h-10 w-10 text-slate-400 dark:text-slate-600" />
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                문서를 선택하거나 새로 업로드해 주세요
              </p>
              <p className="mt-1 text-xs text-slate-500">
                업로드된 이력서·README에서 면접 예상 질문 5개를 자동 생성하고 RAG 챗봇으로 질의응답할 수
                있습니다.
              </p>
            </div>
          ) : (
            <div className="grid h-full min-h-0 grid-cols-1 gap-5 lg:grid-cols-2">
              <QuestionPanel
                document={selectedDetail}
                onAskQuestion={(q) => setPrefillQuestion(q)}
              />
              <ChatPanel
                documentId={selectedDetail.id}
                documentStatus={selectedDetail.status}
                prefillQuestion={prefillQuestion}
                onPrefillConsumed={() => setPrefillQuestion(null)}
              />
            </div>
          )}
        </main>
      </div>
    </div>
  )
}
