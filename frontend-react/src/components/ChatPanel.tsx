import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { Bot, ChevronDown, ChevronUp, Loader2, Send, User as UserIcon } from 'lucide-react'
import { api } from '../api/client'
import type { ChatMessage, DocumentStatus } from '../types/api'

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
  const [error, setError] = useState<string | null>(null)
  const [openSources, setOpenSources] = useState<Record<number, boolean>>({})
  const bottomRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    let active = true
    setLoadingHistory(true)
    setError(null)
    api
      .getChatHistory(documentId)
      .then((history) => {
        if (active) setMessages(history)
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
  }, [messages, sending])

  const handleSend = async (e: FormEvent) => {
    e.preventDefault()
    await sendQuestion(input)
  }

  const disabled = documentStatus !== 'COMPLETED' || sending

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
      <div className="mb-4 flex shrink-0 items-center justify-between">
        <div className="flex items-center gap-2">
          <Bot className="h-5 w-5 text-emerald-400" />
          <h2 className="text-base font-semibold text-white">문서 근거 기반 RAG Q&amp;A 챗봇</h2>
        </div>
        <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-xs text-slate-400">
          pgvector Top-K=3
        </span>
      </div>

      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto pr-1">
        {loadingHistory ? (
          <div className="flex items-center justify-center py-12 text-slate-400">
            <Loader2 className="h-5 w-5 animate-spin" />
          </div>
        ) : messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center py-12 text-center text-sm text-slate-400">
            <p>업로드한 문서 내용을 바탕으로 무엇이든 질문해 보세요.</p>
            <p className="mt-1 text-xs text-slate-500">
              왼쪽의 면접 예상 질문 카드에서 &lsquo;챗봇에 질문&rsquo; 버튼을 눌러 바로 물어볼 수도 있습니다.
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            const isUser = msg.role === 'USER'
            const hasSources = !isUser && msg.sources && msg.sources.length > 0
            const expanded = !!openSources[msg.id]

            return (
              <div key={msg.id} className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}>
                {!isUser && (
                  <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-300">
                    <Bot className="h-4 w-4" />
                  </div>
                )}

                <div
                  className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    isUser
                      ? 'bg-indigo-600 text-white'
                      : 'border border-slate-800 bg-slate-950/80 text-slate-100'
                  }`}
                >
                  <p className="whitespace-pre-wrap">{msg.content}</p>

                  {hasSources && (
                    <div className="mt-3 border-t border-slate-800 pt-2">
                      <button
                        type="button"
                        onClick={() =>
                          setOpenSources((prev) => ({ ...prev, [msg.id]: !prev[msg.id] }))
                        }
                        className="flex items-center gap-1 text-xs font-medium text-emerald-400 hover:text-emerald-300"
                      >
                        {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                        참고한 문서 근거 청크 ({msg.sources!.length}개)
                      </button>
                      {expanded && (
                        <div className="mt-2 space-y-2">
                          {msg.sources!.map((src, i) => (
                            <div
                              key={i}
                              className="rounded-lg bg-slate-900 p-2.5 text-xs leading-relaxed text-slate-300"
                            >
                              <span className="mb-1 block font-semibold text-slate-400">
                                근거 #{i + 1}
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
                  <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-500/20 text-indigo-300">
                    <UserIcon className="h-4 w-4" />
                  </div>
                )}
              </div>
            )
          })
        )}

        {sending && (
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-300">
              <Bot className="h-4 w-4" />
            </div>
            <div className="flex items-center gap-2 rounded-2xl border border-slate-800 bg-slate-950/80 px-4 py-3 text-xs text-slate-300">
              <Loader2 className="h-4 w-4 animate-spin text-emerald-400" />
              문서 근거를 검색하고 K-엑사원 2.5 답변을 생성 중입니다...
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {error && (
        <div className="mt-3 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
          {error}
        </div>
      )}

      <form onSubmit={handleSend} className="mt-4 flex shrink-0 gap-2 border-t border-slate-800 pt-4">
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
          className="flex-1 rounded-xl border border-slate-700 bg-slate-950/90 px-4 py-2.5 text-sm text-white placeholder-slate-400 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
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
