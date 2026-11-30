import { FormEvent, useMemo, useState } from 'react'
import { buildThreads, createAnchor } from './anchoring'
import CommentThread from './CommentThread'
import type { CommentsState } from './useComments'
import type { Comment, TextRange } from './types'

interface Props {
  comments: CommentsState
  content: string
  selection: TextRange | null
  activeId: Comment['id'] | null
  onActivate: (comment: Comment) => void
}

export default function CommentsPanel({ comments, content, selection, activeId, onActivate }: Props) {
  const [draft, setDraft] = useState('')
  const [error, setError] = useState('')
  const [showResolved, setShowResolved] = useState(true)

  const threads = useMemo(() => buildThreads(content, comments.comments), [content, comments.comments])
  const visible = threads.filter((t) => showResolved || t.root.status === 'open')
  const anchor = selection ? createAnchor(content, selection) : null

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!selection || !draft.trim()) return
    try {
      const created = await comments.addComment(content, selection, draft)
      setDraft('')
      setError('')
      onActivate(created)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add the comment')
    }
  }

  return (
    <div className="flex h-full flex-col">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">Comments</h2>
        <label className="flex items-center gap-1 text-xs text-gray-500">
          <input type="checkbox" checked={showResolved} onChange={(e) => setShowResolved(e.target.checked)} />
          Show resolved
        </label>
      </div>

      <form onSubmit={submit} className="mb-4 space-y-2 rounded-lg bg-gray-50 p-3 dark:bg-gray-900">
        {anchor ? (
          <blockquote className="line-clamp-3 border-l-2 border-blue-400 pl-2 text-xs italic text-gray-600 dark:text-gray-300">
            {anchor.anchorQuote}
          </blockquote>
        ) : (
          <p className="text-xs text-gray-500">Select text in the editor to comment on it.</p>
        )}
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Add a comment"
          rows={2}
          disabled={!anchor}
          className="w-full rounded border border-gray-300 px-2 py-1 text-sm disabled:opacity-50 dark:border-gray-600 dark:bg-gray-800"
        />
        {error && <p className="text-xs text-red-600">{error}</p>}
        <button
          type="submit"
          disabled={!anchor || !draft.trim()}
          className="rounded bg-blue-600 px-3 py-1 text-xs text-white hover:bg-blue-700 disabled:opacity-50"
        >
          Comment
        </button>
      </form>

      {comments.isLoading && <p className="text-sm text-gray-500">Loading comments...</p>}
      {comments.error && <p className="text-sm text-red-600">{comments.error}</p>}
      {!comments.isLoading && visible.length === 0 && <p className="text-sm text-gray-500">No comments yet.</p>}

      <ul className="min-h-0 flex-1 space-y-3 overflow-auto">
        {visible.map((thread) => (
          <CommentThread
            key={thread.root.id}
            thread={thread}
            active={activeId != null && String(activeId) === String(thread.root.id)}
            onSelect={onActivate}
            onReply={comments.reply}
            onSetStatus={comments.setStatus}
          />
        ))}
      </ul>
    </div>
  )
}
