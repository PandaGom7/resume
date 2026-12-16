import { useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { clearAuth, getStoredUser, getToken, type StoredUser } from './api/client'
import { PublicLayout } from './components/layout/PublicLayout'
import { AuthPage } from './pages/AuthPage'
import { HomePage } from './pages/HomePage'
import { WorkspacePage } from './pages/WorkspacePage'

export default function App() {
  const [user, setUser] = useState<StoredUser | null>(() => (getToken() ? getStoredUser() : null))

  const handleLogout = () => {
    clearAuth()
    setUser(null)
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/"
          element={
            <PublicLayout user={user} onLogout={handleLogout}>
              <HomePage user={user} />
            </PublicLayout>
          }
        />
        <Route
          path="/auth"
          element={
            user ? (
              <Navigate to="/workspace" replace />
            ) : (
              <PublicLayout user={user} onLogout={handleLogout}>
                <AuthPage
                  onSuccess={(auth) =>
                    setUser({ userId: auth.userId, email: auth.email, nickname: auth.nickname })
                  }
                />
              </PublicLayout>
            )
          }
        />
        <Route
          path="/workspace"
          element={
            user ? (
              <WorkspacePage user={user} onLogout={handleLogout} />
            ) : (
              <Navigate to="/auth" replace />
            )
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
