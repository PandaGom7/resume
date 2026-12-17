import { useRef, useState } from 'react'
import { CheckCircle2, CloudUpload, Loader2 } from 'lucide-react'
import { api } from '../api/client'
import type { DocumentSummary } from '../types/api'

interface UploadCardProps {
  onUploaded: (doc: DocumentSummary) => void
}

type UploadStage = 'idle' | 'presign' | 's3' | 'register' | 'done'

export function UploadCard({ onUploaded }: UploadCardProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [stage, setStage] = useState<UploadStage>('idle')
  const [error, setError] = useState<string | null>(null)
  const [dragging, setDragging] = useState(false)

  const handleFile = async (file: File) => {
    const lower = file.name.toLowerCase()
    const isPdf = lower.endsWith('.pdf')
    const isMd = lower.endsWith('.md') || lower.endsWith('.markdown') || lower.endsWith('.txt')

    if (!isPdf && !isMd) {
      setError('PDF(.pdf) 또는 Markdown(.md) 파일만 업로드할 수 있습니다.')
      return
    }

    const contentType = isPdf ? 'application/pdf' : 'text/markdown'
    const fileType = isPdf ? 'PDF' : 'MARKDOWN'

    setError(null)
    try {
      setStage('presign')
      const { uploadUrl, s3Key } = await api.getPresignedUrl(file.name, contentType)

      setStage('s3')
      await api.uploadFileToS3(uploadUrl, file, contentType)

      setStage('register')
      const created = await api.registerDocument(file.name, s3Key, fileType)

      setStage('done')
      onUploaded(created)
      setTimeout(() => setStage('idle'), 1500)
    } catch (err) {
      setStage('idle')
      setError(err instanceof Error ? err.message : '파일 업로드 중 오류가 발생했습니다.')
    }
  }

  const stageLabel: Record<UploadStage, string> = {
    idle: '이력서(PDF) 또는 README.md 업로드',
    presign: '1/3 · S3 Presigned URL 발급 중...',
    s3: '2/3 · AWS S3로 파일 직접 업로드 중...',
    register: '3/3 · AI 비동기 인덱싱 및 질문 생성 요청 중...',
    done: '업로드 완료! AI 분석이 시작되었습니다.',
  }

  const busy = stage !== 'idle' && stage !== 'done'

  return (
    <div className="space-y-2">
      <div
        onClick={() => !busy && inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragging(false)
          const file = e.dataTransfer.files?.[0]
          if (file && !busy) void handleFile(file)
        }}
        className={`cursor-pointer rounded-xl border-2 border-dashed p-5 text-center transition ${
          dragging
            ? 'border-indigo-500 bg-indigo-50 dark:border-indigo-400 dark:bg-indigo-500/10'
            : 'border-slate-300 bg-slate-50 hover:border-indigo-400 hover:bg-indigo-50/40 dark:border-slate-700 dark:bg-slate-900/70 dark:hover:border-indigo-500/60 dark:hover:bg-slate-900'
        } ${busy ? 'pointer-events-none opacity-80' : ''}`}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.md,.markdown,.txt"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) void handleFile(file)
            e.target.value = ''
          }}
        />

        <div className="flex flex-col items-center gap-2">
          {busy ? (
            <Loader2 className="h-7 w-7 animate-spin text-indigo-600 dark:text-indigo-400" />
          ) : stage === 'done' ? (
            <CheckCircle2 className="h-7 w-7 text-emerald-600 dark:text-emerald-400" />
          ) : (
            <CloudUpload className="h-7 w-7 text-indigo-600 dark:text-indigo-400" />
          )}

          <p className="text-sm font-medium text-slate-800 dark:text-slate-200">{stageLabel[stage]}</p>
          {stage === 'idle' && (
            <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              클릭하거나 파일을 드래그하세요
              <span className="mt-0.5 block text-[11px] text-slate-400 dark:text-slate-500">
                PDF · README.md 지원
              </span>
            </p>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-600 dark:border-rose-500/40 dark:bg-rose-500/10 dark:text-rose-300">
          {error}
        </div>
      )}
    </div>
  )
}
