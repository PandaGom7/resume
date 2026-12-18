import type {
  AuthResponse,
  ChatMessage,
  ChatResponse,
  DocumentDetail,
  DocumentSummary,
  PresignedUrlResponse,
} from '../types/api'

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080').replace(/\/$/, '')

const TOKEN_KEY = 'devdoc_access_token'
const USER_KEY = 'devdoc_user'

export interface StoredUser {
  userId: number
  email: string
  nickname: string
}

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function getStoredUser(): StoredUser | null {
  const raw = localStorage.getItem(USER_KEY)
  if (!raw) return null
  try {
    return JSON.parse(raw) as StoredUser
  } catch {
    return null
  }
}

export function saveAuth(auth: AuthResponse): void {
  localStorage.setItem(TOKEN_KEY, auth.accessToken)
  localStorage.setItem(
    USER_KEY,
    JSON.stringify({ userId: auth.userId, email: auth.email, nickname: auth.nickname }),
  )
}

export function clearAuth(): void {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
}

async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken()
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  }
  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  })

  if (!res.ok) {
    let message = `요청에 실패했습니다. (HTTP ${res.status})`
    try {
      const errJson = (await res.json()) as { message?: string; detail?: string }
      if (errJson.message) message = errJson.message
      else if (errJson.detail) message = errJson.detail
    } catch {
      // ignore json parse error
    }
    throw new Error(message)
  }

  if (res.status === 204) {
    return undefined as T
  }

  return (await res.json()) as T
}

export const api = {
  signup(email: string, password: string, nickname: string): Promise<AuthResponse> {
    return apiRequest<AuthResponse>('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify({ email, password, nickname }),
    })
  },

  login(email: string, password: string): Promise<AuthResponse> {
    return apiRequest<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    })
  },

  getDocuments(): Promise<DocumentSummary[]> {
    return apiRequest<DocumentSummary[]>('/api/documents')
  },

  getDocumentDetail(documentId: number): Promise<DocumentDetail> {
    return apiRequest<DocumentDetail>(`/api/documents/${documentId}`)
  },

  getPresignedUrl(fileName: string, contentType: string): Promise<PresignedUrlResponse> {
    return apiRequest<PresignedUrlResponse>('/api/documents/presigned-url', {
      method: 'POST',
      body: JSON.stringify({ fileName, contentType }),
    })
  },

  async uploadFileToS3(uploadUrl: string, file: File, contentType: string): Promise<void> {
    const res = await fetch(uploadUrl, {
      method: 'PUT',
      headers: {
        'Content-Type': contentType,
      },
      body: file,
    })
    if (!res.ok) {
      throw new Error(`AWS S3 직접 업로드에 실패했습니다. (HTTP ${res.status})`)
    }
  },

  registerDocument(fileName: string, s3Key: string, fileType: string): Promise<DocumentSummary> {
    return apiRequest<DocumentSummary>('/api/documents', {
      method: 'POST',
      body: JSON.stringify({ fileName, s3Key, fileType }),
    })
  },

  deleteDocument(documentId: number): Promise<void> {
    return apiRequest<void>(`/api/documents/${documentId}`, {
      method: 'DELETE',
    })
  },

  getChatHistory(documentId: number): Promise<ChatMessage[]> {
    return apiRequest<ChatMessage[]>(`/api/documents/${documentId}/chat`)
  },

  clearChatHistory(documentId: number): Promise<void> {
    return apiRequest<void>(`/api/documents/${documentId}/chat`, {
      method: 'DELETE',
    })
  },

  askChat(documentId: number, question: string): Promise<ChatResponse> {
    return apiRequest<ChatResponse>(`/api/documents/${documentId}/chat`, {
      method: 'POST',
      body: JSON.stringify({ question }),
    })
  },
}
