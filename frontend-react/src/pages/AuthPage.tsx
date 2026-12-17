import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Check, Eye, EyeOff, FileText, Loader2, Sparkles } from 'lucide-react'
import { api, saveAuth } from '../api/client'
import type { AuthResponse } from '../types/api'

interface AuthPageProps {
  onSuccess: (auth: AuthResponse) => void
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function AuthPage({ onSuccess }: AuthPageProps) {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const [mode, setMode] = useState<'login' | 'signup'>(
    searchParams.get('mode') === 'signup' ? 'signup' : 'login',
  )
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirm, setPasswordConfirm] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showPasswordConfirm, setShowPasswordConfirm] = useState(false)
  const [nickname, setNickname] = useState('')
  const [touched, setTouched] = useState({
    nickname: false,
    email: false,
    password: false,
    passwordConfirm: false,
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const nicknameInputRef = useRef<HTMLInputElement>(null)
  const emailInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setMode(searchParams.get('mode') === 'signup' ? 'signup' : 'login')
    setPasswordConfirm('')
    setTouched({ nickname: false, email: false, password: false, passwordConfirm: false })
    setError(null)
  }, [searchParams])

  useEffect(() => {
    if (mode === 'signup') {
      nicknameInputRef.current?.focus()
    } else {
      emailInputRef.current?.focus()
    }
  }, [mode])

  const nicknameError =
    mode === 'signup' && touched.nickname && nickname.trim().length < 2
      ? '닉네임은 2자 이상 입력해 주세요.'
      : null

  const emailError =
    touched.email && !EMAIL_REGEX.test(email.trim())
      ? '올바른 이메일 형식을 입력해 주세요. (예: dev@example.com)'
      : null

  const isPasswordLongEnough = password.length >= 6
  const passwordError =
    touched.password && !isPasswordLongEnough ? '비밀번호는 최소 6자 이상 입력해 주세요.' : null

  const isPasswordMismatch =
    mode === 'signup' &&
    (touched.passwordConfirm || passwordConfirm.length > 0) &&
    passwordConfirm.length > 0 &&
    password !== passwordConfirm
  const isPasswordMatched =
    mode === 'signup' && passwordConfirm.length > 0 && password === passwordConfirm

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setTouched({ nickname: true, email: true, password: true, passwordConfirm: true })

    if (mode === 'signup' && nickname.trim().length < 2) return
    if (!EMAIL_REGEX.test(email.trim())) return
    if (password.length < 6) return
    if (mode === 'signup' && password !== passwordConfirm) return

    setLoading(true)
    try {
      const auth =
        mode === 'login'
          ? await api.login(email.trim(), password)
          : await api.signup(email.trim(), password, nickname.trim())
      saveAuth(auth)
      onSuccess(auth)
      navigate('/workspace', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : '인증 처리 중 오류가 발생했습니다.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-1 items-center justify-center bg-gradient-to-br from-slate-50 via-white to-indigo-50/70 px-4 py-14 dark:from-slate-950 dark:via-slate-900 dark:to-indigo-950/60">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-xl backdrop-blur dark:border-slate-800 dark:bg-slate-900/80 dark:shadow-2xl">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-600 ring-1 ring-indigo-500/30 dark:bg-indigo-500/20 dark:text-indigo-400 dark:ring-indigo-500/40">
            <FileText className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Dev-Doc Q&amp;A
          </h1>
          <p className="mt-1.5 flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400">
            <Sparkles className="h-3.5 w-3.5 text-indigo-500 dark:text-indigo-400" />
            이력서·README 기반 면접 예상 질문 &amp; RAG 챗봇
          </p>
        </div>

        <div className="mb-6 grid grid-cols-2 rounded-lg bg-slate-100 p-1 text-sm font-medium dark:bg-slate-800/80">
          <button
            type="button"
            onClick={() => {
              setMode('login')
              setPasswordConfirm('')
              setTouched({ nickname: false, email: false, password: false, passwordConfirm: false })
              setError(null)
            }}
            className={`rounded-md py-2 transition ${
              mode === 'login'
                ? 'bg-indigo-600 text-white shadow'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            로그인
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signup')
              setPasswordConfirm('')
              setTouched({ nickname: false, email: false, password: false, passwordConfirm: false })
              setError(null)
            }}
            className={`rounded-md py-2 transition ${
              mode === 'signup'
                ? 'bg-indigo-600 text-white shadow'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            회원가입
          </button>
        </div>

        <form noValidate onSubmit={handleSubmit} className="space-y-4">
          {mode === 'signup' && (
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                닉네임
              </label>
              <input
                ref={nicknameInputRef}
                type="text"
                autoFocus
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                onBlur={() => setTouched((prev) => ({ ...prev, nickname: true }))}
                placeholder="개발자 닉네임 (2자 이상)"
                className={`w-full rounded-lg border bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 outline-none focus:ring-1 dark:bg-slate-950/70 dark:text-white dark:placeholder-slate-500 ${
                  nicknameError
                    ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500'
                    : 'border-slate-300 focus:border-indigo-500 focus:ring-indigo-500 dark:border-slate-700'
                }`}
              />
              {nicknameError && (
                <p className="mt-1.5 text-xs text-rose-500 dark:text-rose-400">{nicknameError}</p>
              )}
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              이메일
            </label>
            <input
              ref={emailInputRef}
              type="email"
              autoFocus={mode === 'login'}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onBlur={() => setTouched((prev) => ({ ...prev, email: true }))}
              placeholder="developer@example.com"
              className={`w-full rounded-lg border bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 outline-none focus:ring-1 dark:bg-slate-950/70 dark:text-white dark:placeholder-slate-500 ${
                emailError
                  ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500'
                  : 'border-slate-300 focus:border-indigo-500 focus:ring-indigo-500 dark:border-slate-700'
              }`}
            />
            {emailError && (
              <p className="mt-1.5 text-xs text-rose-500 dark:text-rose-400">{emailError}</p>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              비밀번호
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onBlur={() => setTouched((prev) => ({ ...prev, password: true }))}
                placeholder="비밀번호를 입력하세요"
                className={`w-full rounded-lg border bg-slate-50 py-2.5 pr-10 pl-3.5 text-sm text-slate-900 placeholder-slate-400 outline-none focus:ring-1 dark:bg-slate-950/70 dark:text-white dark:placeholder-slate-500 ${
                  passwordError
                    ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500'
                    : 'border-slate-300 focus:border-indigo-500 focus:ring-indigo-500 dark:border-slate-700'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? '비밀번호 숨기기' : '비밀번호 표시'}
                className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-500 transition hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <p
              className={`mt-1.5 flex items-center gap-1 text-xs ${
                passwordError
                  ? 'text-rose-500 dark:text-rose-400'
                  : isPasswordLongEnough
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {isPasswordLongEnough && <Check className="h-3.5 w-3.5" />}
              {passwordError ?? '최소 6자 이상 입력해 주세요.'}
            </p>
          </div>

          {mode === 'signup' && (
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                비밀번호 확인
              </label>
              <div className="relative">
                <input
                  type={showPasswordConfirm ? 'text' : 'password'}
                  value={passwordConfirm}
                  onChange={(e) => setPasswordConfirm(e.target.value)}
                  onBlur={() => setTouched((prev) => ({ ...prev, passwordConfirm: true }))}
                  placeholder="비밀번호를 한 번 더 입력하세요"
                  className={`w-full rounded-lg border bg-slate-50 py-2.5 pr-10 pl-3.5 text-sm text-slate-900 placeholder-slate-400 outline-none focus:ring-1 dark:bg-slate-950/70 dark:text-white dark:placeholder-slate-500 ${
                    isPasswordMismatch || (touched.passwordConfirm && !passwordConfirm)
                      ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500'
                      : 'border-slate-300 focus:border-indigo-500 focus:ring-indigo-500 dark:border-slate-700'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPasswordConfirm((prev) => !prev)}
                  aria-label={showPasswordConfirm ? '비밀번호 확인 숨기기' : '비밀번호 확인 표시'}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-500 transition hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                >
                  {showPasswordConfirm ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {isPasswordMismatch ? (
                <p className="mt-1.5 text-xs text-rose-500 dark:text-rose-400">
                  비밀번호가 일치하지 않습니다.
                </p>
              ) : touched.passwordConfirm && !passwordConfirm ? (
                <p className="mt-1.5 text-xs text-rose-500 dark:text-rose-400">
                  비밀번호를 한 번 더 입력해 주세요.
                </p>
              ) : isPasswordMatched ? (
                <p className="mt-1.5 flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400">
                  <Check className="h-3.5 w-3.5" />
                  비밀번호가 일치합니다.
                </p>
              ) : null}
            </div>
          )}

          {error && (
            <div className="rounded-lg border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-600 dark:border-rose-500/40 dark:bg-rose-500/10 dark:text-rose-300">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {mode === 'login' ? '로그인' : '계정 만들기'}
          </button>
        </form>
      </div>
    </div>
  )
}
