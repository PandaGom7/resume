import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import {
  Bot,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  FileSearch,
  Loader2,
  RotateCcw,
  Send,
  User as UserIcon,
} from 'lucide-react'
import { api } from '../api/client'
import type { ChatMessage, DocumentStatus } from '../types/api'
import { MarkdownMessage } from './MarkdownMessage'

interface ChatPanelProps {
  documentId: number
  documentStatus: DocumentStatus
  prefillQuestion: string | null
  onPrefillConsumed: () => void
}

export function ChatPanel({
  documentId,
  documentStatus,
  prefillQuestion,
  onPrefillConsumed,
}: ChatPanelProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [loadingHistory, setLoadingHistory] = useState(false)
  const [sending, setSending] = useState(false)
  const [pollingReply, setPollingReply] = useState(false)
  const [clearing, setClearing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [openSources, setOpenSources] = useState<Record<number, boolean>>({})
  const [copiedId, setCopiedId] = useState<number | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    let active = true
    setLoadingHistory(true)
    setSending(false)
    setPollingReply(false)
    setError(null)
    setOpenSources({})
    api
      .getChatHistory(documentId)
      .then((history) => {
        if (!active) return
        setMessages(history)
        const last = history[history.length - 1]
        if (last && last.role === 'USER') {
          setPollingReply(true)
        }
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : '대화 내역을 불러오지 못했습니다.')
      })
      .finally(() => {
        if (active) setLoadingHistory(false)
      })
    return () => {
      active = false
    }
  }, [documentId])

  // 다른 탭/문서로 이동했다 돌아왔을 때 백그라운드에서 생성 중인 답변 자동 폴링 (최대 3분)
  useEffect(() => {
    if (!pollingReply || sending) return

    let cancelled = false
    let attempts = 0
    const maxAttempts = 60
    let timerId: number | undefined

    const poll = async () => {
      attempts += 1
      try {
        const history = await api.getChatHistory(documentId)
        if (cancelled) return
        setMessages(history)
        const last = history[history.length - 1]
        if (!last || last.role === 'ASSISTANT' || attempts >= maxAttempts) {
          setPollingReply(false)
          return
        }
      } catch {
        // 일시적 네트워크 오류는 다음 폴링에서 재시도
      }
      if (!cancelled) {
        timerId = window.setTimeout(poll, 3000)
      }
    }

    timerId = window.setTimeout(poll, 3000)
    return () => {
      cancelled = true
      if (timerId) window.clearTimeout(timerId)
    }
  }, [documentId, pollingReply, sending])

  const sendQuestion = useCallback(
    async (rawQuestion: string) => {
      const question = rawQuestion.trim()
      if (!question || sending || documentStatus !== 'COMPLETED') return

      setError(null)
      setInput('')
      setSending(true)

      const tempUserId = Date.now()
      const optimisticUser: ChatMessage = {
        id: tempUserId,
        role: 'USER',
        content: question,
        createdAt: new Date().toISOString(),
      }
      setMessages((prev) => [...prev, optimisticUser])

      try {
        const res = await api.askChat(documentId, question)
        const assistantMsg: ChatMessage = {
          id: tempUserId + 1,
          role: 'ASSISTANT',
          content: res.answer,
          createdAt: new Date().toISOString(),
          sources: res.sources,
        }
        setMessages((prev) => [...prev, assistantMsg])
      } catch (err) {
        setError(err instanceof Error ? err.message : '답변 생성 중 오류가 발생했습니다.')
      } finally {
        setSending(false)
        inputRef.current?.focus()
      }
    },
    [documentId, documentStatus, sending],
  )

  useEffect(() => {
    if (prefillQuestion) {
      onPrefillConsumed()
      void sendQuestion(prefillQuestion)
    }
  }, [prefillQuestion, onPrefillConsumed, sendQuestion])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, sending, pollingReply])

  const handleSend = async (e: FormEvent) => {
    e.preventDefault()
    await sendQuestion(input)
  }

  const handleCopy = async (id: number, content: string) => {
    try {
      await navigator.clipboard.writeText(content)
      setCopiedId(id)
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev))
      }, 2000)
    } catch {
      setError('클립보드 복사에 실패했습니다.')
    }
  }

  const handleClear = async () => {
    if (messages.length === 0 || sending || clearing) return
    if (!window.confirm('이 문서의 대화 내역을 모두 초기화할까요?')) return

    setClearing(true)
    setError(null)
    try {
      await api.clearChatHistory(documentId)
      setMessages([])
      setOpenSources({})
    } catch (err) {
      setError(err instanceof Error ? err.message : '대화 초기화에 실패했습니다.')
    } finally {
      setClearing(false)
    }
  }

  const isBusy = sending || pollingReply
  const disabled = documentStatus !== 'COMPLETED' || isBusy

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/70 dark:shadow-none">
      <div className="mb-4 flex shrink-0 items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Bot className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            문서 근거 기반 RAG Q&amp;A 챗봇
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <span className="hidden rounded-full bg-slate-100 px-2.5 py-0.5 text-xs text-slate-600 sm:inline dark:bg-slate-800 dark:text-slate-400">
            pgvector Top-K=3
          </span>
          <button
            type="button"
            onClick={() => void handleClear()}
            disabled={messages.length === 0 || sending || clearing}
            title="대화 내역 초기화"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700/80 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:border-slate-600 dark:hover:text-white"
          >
            {clearing ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <RotateCcw className="h-3.5 w-3.5" />
            )}
            대화 초기화
          </button>
        </div>
      </div>

      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto pr-1">
        {loadingHistory ? (
          <div className="flex items-center justify-center py-12 text-slate-400">
            <Loader2 className="h-5 w-5 animate-spin" />
          </div>
        ) : messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center py-12 text-center text-sm text-slate-500 dark:text-slate-400">
            <p>업로드한 문서 내용을 바탕으로 무엇이든 질문해 보세요.</p>
            <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
              왼쪽의 면접 예상 질문 카드에서 &lsquo;챗봇에 질문&rsquo; 버튼을 눌러 바로 물어볼 수도 있습니다.
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            const isUser = msg.role === 'USER'
            const hasSources = !isUser && msg.sources && msg.sources.length > 0
            const expanded = !!openSources[msg.id]
            const isCopied = copiedId === msg.id

            return (
              <div key={msg.id} className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}>
                {!isUser && (
                  <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-300">
                    <Bot className="h-4 w-4" />
                  </div>
                )}

                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    isUser
                      ? 'bg-indigo-600 text-white'
                      : 'border border-slate-200 bg-slate-50/90 text-slate-800 dark:border-slate-800 dark:bg-slate-950/80 dark:text-slate-100'
                  }`}
                >
                  {isUser ? (
                    <p className="whitespace-pre-wrap">{msg.content}</p>
                  ) : (
                    <MarkdownMessage content={msg.content} />
                  )}

                  {!isUser && (
                    <div className="mt-3 border-t border-slate-200 pt-2.5 dark:border-slate-800/90">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        {hasSources ? (
                          <button
                            type="button"
                            onClick={() =>
                              setOpenSources((prev) => ({ ...prev, [msg.id]: !prev[msg.id] }))
                            }
                            className="inline-flex items-center gap-1.5 rounded-md bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-700 transition hover:bg-emerald-500/20 dark:text-emerald-300"
                          >
                            <FileSearch className="h-3.5 w-3.5" />
                            참고한 문서 근거 보기 ({msg.sources!.length}건)
                            {expanded ? (
                              <ChevronUp className="h-3.5 w-3.5" />
                            ) : (
                              <ChevronDown className="h-3.5 w-3.5" />
                            )}
                          </button>
                        ) : (
                          <span className="text-[11px] text-slate-500">문서 근거 기반 답변</span>
                        )}

                        <button
                          type="button"
                          onClick={() => void handleCopy(msg.id, msg.content)}
                          className="inline-flex items-center gap-1 rounded-md bg-white px-2.5 py-1 text-xs font-medium text-slate-700 ring-1 ring-slate-200 transition hover:bg-slate-100 dark:bg-slate-800/80 dark:text-slate-300 dark:ring-0 dark:hover:bg-slate-700 dark:hover:text-white"
                        >
                          {isCopied ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                              <span className="text-emerald-700 dark:text-emerald-300">복사됨</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" />
                              답변 복사
                            </>
                          )}
                        </button>
                      </div>

                      {hasSources && expanded && (
                        <div className="mt-2.5 space-y-2">
                          {msg.sources!.map((src, i) => (
                            <div
                              key={i}
                              className="rounded-lg border border-slate-200 bg-white p-3 text-xs leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-900/90 dark:text-slate-300"
                            >
                              <span className="mb-1 block font-semibold text-emerald-600 dark:text-emerald-400">
                                근거 청크 #{i + 1}
                              </span>
                              <p className="whitespace-pre-wrap">{src}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {isUser && (
                  <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-500/15 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-300">
                    <UserIcon className="h-4 w-4" />
                  </div>
                )}
              </div>
            )
          })
        )}

        {isBusy && (
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-300">
              <Bot className="h-4 w-4" />
            </div>
            <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-950/80 dark:text-slate-300">
              <Loader2 className="h-4 w-4 animate-spin text-emerald-600 dark:text-emerald-400" />
              {pollingReply && !sending
                ? '백그라운드에서 생성 중인 답변을 불러오고 있습니다...'
                : '문서 근거를 검색하고 Gemini 3.5 Flash-Lite 답변을 생성 중입니다...'}
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {error && (
        <div className="mt-3 rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-600 dark:border-rose-500/40 dark:bg-rose-500/10 dark:text-rose-300">
          {error}
        </div>
      )}

      <form
        onSubmit={handleSend}
        className="mt-4 flex shrink-0 gap-2 border-t border-slate-200 pt-4 dark:border-slate-800"
      >
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={disabled}
          placeholder={
            documentStatus === 'COMPLETED'
              ? '문서 내용에 대해 질문해 보세요...'
              : '문서 인덱싱이 완료된 후 질문할 수 있습니다.'
          }
          className="flex-1 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 placeholder-slate-400 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-950/90 dark:text-white dark:placeholder-slate-400"
        />
        <button
          type="submit"
          disabled={disabled || !input.trim()}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Send className="h-4 w-4" />
          전송
        </button>
      </form>
    </div>
  )
}
