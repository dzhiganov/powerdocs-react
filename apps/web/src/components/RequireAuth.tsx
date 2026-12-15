import { useEffect } from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '../store'
import { fetchMe } from '../store/authSlice'

export default function RequireAuth() {
  const dispatch = useAppDispatch()
  const { user, checked } = useAppSelector((s) => s.auth)

  useEffect(() => {
    if (!checked) dispatch(fetchMe())
  }, [dispatch, checked])

  if (!checked) return <div className="p-8 text-gray-500">Loading...</div>
  if (!user) return <Navigate to="/login" replace />
  return <Outlet />
}
