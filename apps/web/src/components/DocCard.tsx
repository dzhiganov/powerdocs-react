import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { Doc, Folder } from '../types'
import { excerpt } from '../utils'
import { DocMeta } from './EditorStatus'

export function FolderBadge({ folder }: { folder?: Folder }) {
  if (!folder) return null
  return (
    <span className="rounded bg-gray-100 px-1.5 py-0.5 text-xs text-gray-600 dark:bg-gray-700 dark:text-gray-300">
      {folder.name}
    </span>
  )
}

interface Props {
  doc: Doc
  folders: Folder[]
  onRename: (doc: Doc, title: string) => void
  onDelete: (doc: Doc) => void
  onMove: (doc: Doc, folderId: number | null) => void
}

export default function DocCard({ doc, folders, onRename, onDelete, onMove }: Props) {
  const [editing, setEditing] = useState(false)
  const [title, setTitle] = useState(doc.title)
  const folder = folders.find((f) => f.id === doc.folderId)

  function submitRename() {
    setEditing(false)
    if (title.trim() && title !== doc.title) onRename(doc, title.trim())
    else setTitle(doc.title)
  }

  return (
    <li className="flex items-start justify-between gap-4 rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800">
      <div className="min-w-0 flex-1">
        {editing ? (
          <input
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={submitRename}
            onKeyDown={(e) => e.key === 'Enter' && submitRename()}
            className="w-full rounded border border-gray-300 px-2 py-1 text-sm dark:border-gray-600 dark:bg-gray-900"
          />
        ) : (
          <Link
            to={`/docs/${doc.id}`}
            className="font-medium text-gray-900 hover:text-blue-600 dark:text-gray-100"
          >
            {doc.title}
          </Link>
        )}
        <p className="mt-1 truncate text-sm text-[#4a5568] dark:text-gray-400">{excerpt(doc.content)}</p>
        <div className="mt-2 flex items-center gap-2">
          {!!doc.unreadComments && (
            <span className="rounded-full bg-blue-600 px-2 py-0.5 text-xs text-white" title="Unread comments">
              {doc.unreadComments} new {doc.unreadComments === 1 ? 'comment' : 'comments'}
            </span>
          )}
          <FolderBadge folder={folder} />
          <DocMeta doc={doc} />
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2 text-sm">
        <select
          aria-label="Folder"
          value={doc.folderId ?? ''}
          onChange={(e) => onMove(doc, e.target.value ? Number(e.target.value) : null)}
          className="rounded border border-gray-300 px-1 py-1 text-xs dark:border-gray-600 dark:bg-gray-900"
        >
          <option value="">No folder</option>
          {folders.map((f) => (
            <option key={f.id} value={f.id}>
              {f.name}
            </option>
          ))}
        </select>
        <button onClick={() => setEditing(true)} className="text-gray-500 hover:text-gray-900 dark:hover:text-white">
          Rename
        </button>
        <button onClick={() => onDelete(doc)} className="text-red-600 hover:text-red-800">
          Delete
        </button>
      </div>
    </li>
  )
}
