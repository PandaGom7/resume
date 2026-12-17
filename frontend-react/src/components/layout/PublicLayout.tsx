import type { ReactNode } from 'react'
import type { StoredUser } from '../../api/client'
import { Footer } from './Footer'
import { Header } from './Header'

interface PublicLayoutProps {
  user: StoredUser | null
  onLogout: () => void
  children: ReactNode
}

export function PublicLayout({ user, onLogout, children }: PublicLayoutProps) {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
      <Header user={user} onLogout={onLogout} />
      <main className="flex flex-1 flex-col">{children}</main>
      <Footer />
    </div>
  )
}
