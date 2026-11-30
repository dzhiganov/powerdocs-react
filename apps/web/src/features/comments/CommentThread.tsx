import { FormEvent, useState } from 'react'
import CommentItem from './CommentItem'
import type { Comment, Thread } from './types'

interface Props {
  thread: Thread
  active: boolean
  onSelect: (comment: Comment) => void
  onReply: (comment: Comment, body: string) => Promise<void>
  onSetStatus: (comment: Comment, status: Comment['status']) => Promise<void>
}

export default function CommentThread({ thread, active, onSelect, onReply, onSetStatus }: Props) {
  const { root, replies, orphaned } = thread
  const [replying, setReplying] = useState(false)
  const [draft, setDraft] = useState('')
  const [error, setError] = useState('')
  const resolved = root.status === 'resolved'

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!draft.trim()) return
    try {
      await onReply(root, draft)
      setDraft('')
      setReplying(false)
      setError('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send the reply')
    }
  }

  return (
    <li
      data-testid="comment-thread"
      className={`rounded-lg border p-3 ${
        active ? 'border-blue-400 bg-blue-50 dark:bg-gray-700' : 'border-gray-200 dark:border-gray-700'
      } ${resolved ? 'opacity-70' : ''}`}
    >
      <button onClick={() => onSelect(root)} className="mb-2 block w-full text-left">
        <blockquote className="line-clamp-2 border-l-2 border-gray-300 pl-2 text-xs italic text-gray-500">
          {root.anchorQuote}
        </blockquote>
        <span className="mt-1 flex gap-1">
          {orphaned && (
            <span className="rounded bg-amber-100 px-1.5 py-0.5 text-xs text-amber-800">Orphaned: the text was changed</span>
          )}
          {resolved && <span className="rounded bg-green-100 px-1.5 py-0.5 text-xs text-green-800">Resolved</span>}
        </span>
      </button>

      <div className="space-y-3">
        <CommentItem comment={root} />
        {replies.map((r) => (
          <div key={r.id} className="ml-4">
            <CommentItem comment={r} />
          </div>
        ))}
      </div>

      {replying && (
        <form onSubmit={submit} className="mt-3 space-y-2">
          <textarea
            autoFocus
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Write a reply"
            rows={2}
            className="w-full rounded border border-gray-300 px-2 py-1 text-sm dark:border-gray-600 dark:bg-gray-900"
          />
          {error && <p className="text-xs text-red-600">{error}</p>}
          <div className="flex gap-2">
            <button type="submit" className="rounded bg-blue-600 px-3 py-1 text-xs text-white hover:bg-blue-700">
              Reply
            </button>
            <button type="button" onClick={() => setReplying(false)} className="text-xs text-gray-500">
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="mt-3 flex gap-3 text-xs">
        {!replying && (
          <button onClick={() => setReplying(true)} className="text-blue-600 hover:underline">
            Reply
          </button>
        )}
        <button
          onClick={() => onSetStatus(root, resolved ? 'open' : 'resolved')}
          className="text-gray-500 hover:text-gray-900 dark:hover:text-white"
        >
          {resolved ? 'Reopen' : 'Resolve'}
        </button>
      </div>
    </li>
  )
}
