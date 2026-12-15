import { Link, Outlet, useNavigate } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '../store'
import { logout } from '../store/authSlice'
import { toggleSidebar } from '../store/uiSlice'
import Sidebar from './Sidebar'

export default function Layout() {
  const user = useAppSelector((s) => s.auth.user)
  const dispatch = useAppDispatch()
  const navigate = useNavigate()

  async function onLogout() {
    await dispatch(logout())
    navigate('/login')
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex h-12 items-center justify-between border-b border-gray-200 bg-white px-4 dark:border-gray-700 dark:bg-gray-800">
        <div className="flex items-center gap-3">
          <button onClick={() => dispatch(toggleSidebar())} aria-label="Toggle sidebar" className="text-gray-500 hover:text-gray-900">
            ☰
          </button>
          <Link to="/" className="font-semibold text-gray-900 dark:text-gray-100">
            powerdocs
          </Link>
        </div>
        <div className="flex items-center gap-4 text-sm text-gray-600 dark:text-gray-300">
          <Link to="/settings" className="hover:text-gray-900 dark:hover:text-white">
            {user?.avatar} {user?.name}
          </Link>
          <button onClick={onLogout} className="hover:text-gray-900 dark:hover:text-white">
            Log out
          </button>
        </div>
      </header>
      <div className="flex flex-1">
        <Sidebar />
        <main className="min-w-0 flex-1">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
