import { Link, NavLink, useLocation } from 'react-router-dom'
import { FileText, LogOut, Moon, Sun } from 'lucide-react'
import type { StoredUser } from '../../api/client'
import { useTheme } from '../../hooks/useTheme'

interface HeaderProps {
  user: StoredUser | null
  onLogout: () => void
}

export function Header({ user, onLogout }: HeaderProps) {
  const { pathname } = useLocation()
  const { theme, toggleTheme } = useTheme()
  const isAuthPage = pathname === '/auth'

  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between border-b border-slate-200 bg-white/85 px-6 backdrop-blur transition-colors dark:border-slate-800 dark:bg-slate-900/85">
      <div className="flex items-center gap-6">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-600 ring-1 ring-indigo-500/30 dark:bg-indigo-500/20 dark:text-indigo-400">
            <FileText className="h-4 w-4" />
          </div>
          <span className="text-base font-bold tracking-tight text-slate-900 dark:text-white">
            Dev-Doc Q&amp;A
          </span>
        </Link>

        {!isAuthPage && (
          <nav className="flex items-center gap-1 text-sm">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `rounded-lg px-3 py-1.5 font-medium transition ${
                  isActive
                    ? 'bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`
              }
            >
              홈
            </NavLink>
            <NavLink
              to="/workspace"
              className={({ isActive }) =>
                `rounded-lg px-3 py-1.5 font-medium transition ${
                  isActive
                    ? 'bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`
              }
            >
              워크스페이스
            </NavLink>
          </nav>
        )}
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={toggleTheme}
          title={theme === 'dark' ? '라이트 모드로 전환' : '다크 모드로 전환'}
          aria-label={theme === 'dark' ? '라이트 모드로 전환' : '다크 모드로 전환'}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-slate-100 text-slate-600 transition hover:bg-slate-200 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:border-slate-600 dark:hover:text-white"
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        {!isAuthPage && (
          <>
            {user ? (
              <>
                <div className="hidden text-right text-xs sm:block">
                  <p className="font-semibold text-slate-800 dark:text-slate-200">{user.nickname}</p>
                  <p className="text-slate-500 dark:text-slate-400">{user.email}</p>
                </div>
                <button
                  type="button"
                  onClick={onLogout}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:border-slate-600 dark:hover:text-white"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  로그아웃
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/auth"
                  className="rounded-lg px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
                >
                  로그인
                </Link>
                <Link
                  to="/auth?mode=signup"
                  className="rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-500"
                >
                  시작하기
                </Link>
              </>
            )}
          </>
        )}
      </div>
    </header>
  )
}
