import { useEffect } from 'react'
import { NavLink } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '../store'
import { fetchDocs } from '../store/docsSlice'

export default function Sidebar() {
  const dispatch = useAppDispatch()
  const { items: docs, status } = useAppSelector((s) => s.docs)
  const open = useAppSelector((s) => s.ui.sidebarOpen)

  useEffect(() => {
    if (status === 'idle') dispatch(fetchDocs())
  }, [dispatch, status])

  if (!open) return null

  return (
    <aside className="hidden w-56 shrink-0 border-r border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-gray-800 md:block">
      <NavLink to="/" end className="mb-3 block text-sm font-medium text-gray-900 dark:text-gray-100">
        All docs
      </NavLink>
      <ul className="space-y-1">
        {docs.slice(0, 12).map((d) => (
          <li key={d.id}>
            <NavLink
              to={`/docs/${d.id}`}
              className={({ isActive }) =>
                `block truncate rounded px-2 py-1 text-sm ${
                  isActive
                    ? 'bg-blue-50 text-blue-700 dark:bg-gray-700 dark:text-blue-300'
                    : 'text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700'
                }`
              }
            >
              {d.title}
            </NavLink>
          </li>
        ))}
      </ul>
    </aside>
  )
}
