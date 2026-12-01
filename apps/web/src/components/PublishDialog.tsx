import moment from 'moment'
import { useEffect, useState } from 'react'
import type { Doc } from '../types'

interface Props {
  docId: number
  onClose: () => void
  onChange: (published: boolean) => void
}

export default function PublishDialog({ docId, onClose, onChange }: Props) {
  const [doc, setDoc] = useState<Doc | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isBusy, setIsBusy] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    fetch(`${import.meta.env.VITE_API_URL}/api/docs/${docId}`, { credentials: 'include' })
      .then((res) => res.json())
      .then(setDoc)
      .catch(() => setError('Could not load the doc'))
      .finally(() => setIsLoading(false))
  }, [docId])

  async function toggle() {
    if (!doc) return
    setIsBusy(true)
    setError('')
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/api/docs/${docId}/${doc.published ? 'unpublish' : 'publish'}`, {
        method: 'POST',
        credentials: 'include',
      })
      if (!res.ok) throw new Error()
      const next: Doc = await res.json()
      setDoc(next)
      onChange(!!next.published)
    } catch {
      setError('Something went wrong, try again')
    } finally {
      setIsBusy(false)
    }
  }

  const link = doc?.slug ? `${window.location.origin}/p/${doc.slug}` : ''

  async function copyLink() {
    await navigator.clipboard.writeText(link)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div
      role="dialog"
      aria-label="Publish"
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/40"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl dark:bg-gray-800"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="mb-1 text-lg font-semibold">Publish</h2>
        {isLoading && <p className="text-sm text-gray-500">Loading...</p>}
        {doc && (
          <>
            <p className="mb-4 text-sm text-gray-600 dark:text-gray-300">
              {doc.published
                ? `This doc is public. Last updated ${moment(doc.updatedAt).fromNow()}.`
                : 'Publishing makes this doc readable by anyone with the link.'}
            </p>
            {doc.published && link && (
              <div className="mb-4 flex items-center gap-2">
                <input
                  readOnly
                  value={link}
                  aria-label="Public link"
                  className="min-w-0 flex-1 rounded border border-gray-300 px-2 py-1 text-sm dark:border-gray-600 dark:bg-gray-900"
                />
                <button
                  onClick={copyLink}
                  style={{ background: '#f3f4f6', color: '#374151', padding: '6px 12px', borderRadius: 4, border: '1px solid #d1d5db', fontSize: 14, cursor: 'pointer' }}
                >
                  {copied ? 'Copied' : 'Copy link'}
                </button>
              </div>
            )}
            {error && <p className="mb-3 text-sm text-red-600">{error}</p>}
            <div className="flex justify-end gap-2">
              <button
                onClick={onClose}
                style={{ background: 'transparent', color: '#6b7280', padding: '6px 12px', border: 'none', fontSize: 14, cursor: 'pointer' }}
              >
                Close
              </button>
              <button
                onClick={toggle}
                disabled={isBusy}
                style={{
                  background: doc.published ? '#dc2626' : '#2563eb',
                  color: '#fff',
                  padding: '6px 16px',
                  borderRadius: 4,
                  border: 'none',
                  fontSize: 14,
                  cursor: 'pointer',
                  opacity: isBusy ? 0.6 : 1,
                }}
              >
                {doc.published ? 'Unpublish' : 'Publish'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
