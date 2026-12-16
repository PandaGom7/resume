import { Link, NavLink } from 'react-router-dom'
import { FileText, LogOut } from 'lucide-react'
import type { StoredUser } from '../../api/client'

interface HeaderProps {
  user: StoredUser | null
  onLogout: () => void
}

export function Header({ user, onLogout }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between border-b border-slate-800 bg-slate-900/85 px-6 backdrop-blur">
      <div className="flex items-center gap-6">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/20 text-indigo-400 ring-1 ring-indigo-500/30">
            <FileText className="h-4 w-4" />
          </div>
          <span className="text-base font-bold tracking-tight text-white">Dev-Doc Q&amp;A</span>
        </Link>

        <nav className="flex items-center gap-1 text-sm">
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              `rounded-lg px-3 py-1.5 font-medium transition ${
                isActive ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
              }`
            }
          >
            홈
          </NavLink>
          <NavLink
            to="/workspace"
            className={({ isActive }) =>
              `rounded-lg px-3 py-1.5 font-medium transition ${
                isActive ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
              }`
            }
          >
            워크스페이스
          </NavLink>
        </nav>
      </div>

      <div className="flex items-center gap-3">
        {user ? (
          <>
            <div className="hidden text-right text-xs sm:block">
              <p className="font-semibold text-slate-200">{user.nickname}</p>
              <p className="text-slate-400">{user.email}</p>
            </div>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-slate-600 hover:text-white"
            >
              <LogOut className="h-3.5 w-3.5" />
              로그아웃
            </button>
          </>
        ) : (
          <>
            <Link
              to="/auth"
              className="rounded-lg px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:text-white"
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
      </div>
    </header>
  )
}
