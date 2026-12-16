export type DocumentStatus = 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED'

export interface AuthResponse {
  userId: number
  email: string
  nickname: string
  accessToken: string
}

export interface PresignedUrlResponse {
  uploadUrl: string
  s3Key: string
}

export interface DocumentSummary {
  id: number
  fileName: string
  fileType: string
  status: DocumentStatus
  createdAt: string
}

export interface InterviewQuestion {
  id: number
  questionText: string
  intentSummary: string
}

export interface DocumentDetail {
  id: number
  fileName: string
  s3Key: string
  fileType: string
  status: DocumentStatus
  createdAt: string
  questions: InterviewQuestion[]
}

export type ChatRole = 'USER' | 'ASSISTANT'

export interface ChatMessage {
  id: number
  role: ChatRole
  content: string
  createdAt: string
  sources?: string[]
}

export interface ChatResponse {
  documentId: number
  answer: string
  sources: string[]
}
