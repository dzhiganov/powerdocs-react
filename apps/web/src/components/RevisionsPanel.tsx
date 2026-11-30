import moment from 'moment'
import { useEffect, useState } from 'react'
import type { Doc, Revision } from '../types'
import { formatDateTime } from '../utils'
import Button from './Button'
import PrimaryButton from './PrimaryButton'

interface Props {
  docId: number
  // bumped by the page after each save so the list stays current
  refreshKey: number
  onRestore: (revision: { title: string; content: string }) => void
}

export default function RevisionsPanel({ docId, refreshKey, onRestore }: Props) {
  const [current, setCurrent] = useState<Doc | null>(null)
  const [revisions, setRevisions] = useState<Revision[]>([])
  const [selected, setSelected] = useState<Revision | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isError, setIsError] = useState(false)

  useEffect(() => {
    setIsLoading(true)
    Promise.all([
      fetch(`${import.meta.env.VITE_API_URL}/api/docs/${docId}`, { credentials: 'include' }).then((r) => r.json()),
      fetch(`${import.meta.env.VITE_API_URL}/api/docs/${docId}/revisions`, { credentials: 'include' }).then((r) => r.json()),
    ])
      .then(([doc, list]) => {
        setCurrent(doc)
        setRevisions(list)
      })
      .catch(() => setIsError(true))
      .finally(() => setIsLoading(false))
  }, [docId, refreshKey])

  async function open(rev: Revision) {
    const res = await fetch(`${import.meta.env.VITE_API_URL}/api/docs/${docId}/revisions/${rev.id}`, {
      credentials: 'include',
    })
    if (res.ok) setSelected(await res.json())
  }

  if (selected) {
    const same = selected.content === current?.content && selected.title === current?.title
    return (
      <div className="flex h-full flex-col">
        <div className="mb-3 flex items-center justify-between">
          <button onClick={() => setSelected(null)} className="text-sm text-blue-600 hover:underline">
            ← All versions
          </button>
          <span className="text-xs text-gray-500">{formatDateTime(selected.createdAt)}</span>
        </div>
        <h3 className="mb-2 font-medium">{selected.title}</h3>
        <pre className="min-h-0 flex-1 overflow-auto whitespace-pre-wrap rounded bg-gray-50 p-3 text-xs text-gray-800 dark:bg-gray-900 dark:text-gray-200">
          {selected.content}
        </pre>
        <div className="mt-3 flex gap-2">
          <PrimaryButton
            disabled={same}
            onClick={() => {
              onRestore({ title: selected.title, content: selected.content ?? '' })
              setSelected(null)
            }}
          >
            Restore this version
          </PrimaryButton>
          <Button onClick={() => setSelected(null)}>Cancel</Button>
        </div>
        {same && <p className="mt-2 text-xs text-gray-500">This is the current version.</p>}
      </div>
    )
  }

  return (
    <div>
      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-gray-500">Versions</h2>
      {isLoading && <p className="text-sm text-gray-500">Loading...</p>}
      {isError && <p className="text-sm text-red-600">Could not load versions.</p>}
      {current && (
        <p className="mb-3 text-xs text-gray-500">Current version saved {moment(current.updatedAt).fromNow()}</p>
      )}
      <ul className="space-y-1">
        {revisions.map((rev) => (
          <li key={rev.id}>
            <button
              onClick={() => open(rev)}
              className="w-full rounded px-2 py-1.5 text-left text-sm hover:bg-gray-100 dark:hover:bg-gray-700"
            >
              <span className="block truncate">{rev.title}</span>
              <span className="text-xs text-gray-500">{formatDateTime(rev.createdAt)}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
