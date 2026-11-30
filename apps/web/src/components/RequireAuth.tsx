import { useEffect, useState } from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import { api } from '../api'
import { useStore } from '../store'
import type { User } from '../types'

export default function RequireAuth() {
  const user = useStore((s) => s.user)
  const setUser = useStore((s) => s.setUser)
  const [checking, setChecking] = useState(!user)

  useEffect(() => {
    if (user) return
    api<User>('/auth/me')
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setChecking(false))
  }, [user, setUser])

  if (checking) return <div className="p-8 text-gray-500">Loading...</div>
  if (!user) return <Navigate to="/login" replace />
  return <Outlet />
}
