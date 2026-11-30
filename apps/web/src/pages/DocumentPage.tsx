import _ from 'lodash'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { api } from '../api'
import Button from '../components/Button'
import { FolderBadge } from '../components/DocCard'
import { DocMeta, SaveIndicator } from '../components/EditorStatus'
import MarkdownEditor, { Selection } from '../components/MarkdownEditor'
import MarkdownPreview from '../components/MarkdownPreview'
import PublishDialog from '../components/PublishDialog'
import RevisionsPanel from '../components/RevisionsPanel'
import { buildHighlights, CommentsPanel, useComments } from '../features/comments'
import type { Comment, CommentColor } from '../features/comments'
import { useStore } from '../store'
import { useToast } from '../hooks/useToast'
import type { Doc, Folder } from '../types'

type Mode = 'edit' | 'preview'
type SidePanel = 'comments' | 'history' | null

export default function DocumentPage() {
  const { id } = useParams()
  const docId = Number(id)
  const navigate = useNavigate()
  const { toast } = useToast()

  const [doc, setDoc] = useState<Doc | null>(null)
  const [folders, setFolders] = useState<Folder[]>([])
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [folderId, setFolderId] = useState<number | null>(null)
  const [mode, setMode] = useState<Mode>('edit')
  const [sidePanel, setSidePanel] = useState<SidePanel>('comments')
  const [showPublish, setShowPublish] = useState(false)
  const [isPublished, setIsPublished] = useState(false)
  const [selection, setSelection] = useState<Selection | null>(null)
  const [activeCommentId, setActiveCommentId] = useState<Comment['id'] | null>(null)
  const [jumpTo, setJumpTo] = useState<{ from: number; to: number; nonce: number } | null>(null)
  const commentsState = useComments(docId)
  const commentColor = (useStore((s) => s.user?.commentColor) ?? 'yellow') as CommentColor
  const [revisionsKey, setRevisionsKey] = useState(0)

  const [isLoading, setIsLoading] = useState(true)
  const [isError, setIsError] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [isDirty, setIsDirty] = useState(false)
  const [saveError, setSaveError] = useState(false)
  const [savedAt, setSavedAt] = useState<Date | null>(null)

  // the debounced save reads the latest values from here
  const latest = useRef({ title, content, folderId })
  latest.current = { title, content, folderId }

  useEffect(() => {
    setIsLoading(true)
    setIsError(false)
    Promise.all([
      fetch(`${import.meta.env.VITE_API_URL}/api/docs/${docId}`, { credentials: 'include' }).then((res) => {
        if (!res.ok) throw new Error('not found')
        return res.json() as Promise<Doc>
      }),
      api<Folder[]>('/folders'),
    ])
      .then(([d, f]) => {
        setDoc(d)
        setTitle(d.title)
        setContent(d.content)
        setFolderId(d.folderId ?? null)
        setIsPublished(!!d.published)
        setFolders(f)
      })
      .catch(() => setIsError(true))
      .finally(() => setIsLoading(false))
  }, [docId])

  const save = useCallback(async () => {
    setIsSaving(true)
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/api/docs/${docId}`, {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(latest.current),
      })
      if (!res.ok) throw new Error('save failed')
      const saved: Doc = await res.json()
      setDoc(saved)
      setSavedAt(new Date())
      setRevisionsKey((k) => k + 1)
      setSaveError(false)
      setIsDirty(false)
    } catch (err) {
      console.error(err)
      setSaveError(true)
    } finally {
      setIsSaving(false)
    }
  }, [docId])

  const debouncedSave = useMemo(() => _.debounce(save, 1500), [save])

  // write pending changes when leaving the page
  useEffect(() => {
    return () => {
      debouncedSave.flush()
    }
  }, [debouncedSave])

  function changeContent(next: string) {
    setContent(next)
    setIsDirty(true)
    debouncedSave()
  }

  function changeTitle(next: string) {
    setTitle(next)
    setIsDirty(true)
    debouncedSave()
  }

  function changeFolder(next: number | null) {
    setFolderId(next)
    setIsDirty(true)
    debouncedSave()
  }

  function restoreRevision(rev: { title: string; content: string }) {
    setTitle(rev.title)
    setContent(rev.content)
    latest.current = { ...latest.current, title: rev.title, content: rev.content }
    debouncedSave.cancel()
    setIsDirty(true)
    save()
  }

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault()
        debouncedSave.cancel()
        save()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [debouncedSave, save])

  const highlights = useMemo(
    () => buildHighlights(content, commentsState.comments, activeCommentId),
    [content, commentsState.comments, activeCommentId],
  )

  function activateComment(comment: Comment) {
    setActiveCommentId(comment.id)
    setSidePanel('comments')
    const range = highlights.find((h) => String(h.commentId) === String(comment.id))
    if (range) {
      setMode('edit')
      setJumpTo({ from: range.from, to: range.to, nonce: Date.now() })
    }
  }

  async function deleteDoc() {
    if (!window.confirm('Delete this doc?')) return
    try {
      await api(`/docs/${docId}`, { method: 'DELETE' })
      debouncedSave.cancel()
      navigate('/')
    } catch {
      toast('Could not delete the doc', 'error')
    }
  }

  if (isLoading) return <div className="p-8 text-gray-500">Loading doc...</div>
  if (isError || !doc) return <div className="p-8 text-red-600">This doc could not be loaded.</div>

  const folder = folders.find((f) => f.id === folderId)

  return (
    <div className="flex h-[calc(100vh-3rem)] flex-col">
      <div className="flex items-center justify-between gap-4 border-b border-gray-200 bg-white px-6 py-3 dark:border-gray-700 dark:bg-gray-800">
        <div className="min-w-0 flex-1">
          <input
            value={title}
            onChange={(e) => changeTitle(e.target.value)}
            aria-label="Title"
            className="w-full bg-transparent text-xl font-semibold text-gray-900 outline-none dark:text-gray-100"
          />
          <div className="mt-1 flex items-center gap-2">
            <FolderBadge folder={folder} />
            <DocMeta doc={{ ...doc, content }} />
          </div>
        </div>
        <div className="flex items-center gap-3">
          <SaveIndicator isSaving={isSaving} isDirty={isDirty} hasError={saveError} savedAt={savedAt} />
          <select
            aria-label="Folder"
            value={folderId ?? ''}
            onChange={(e) => changeFolder(e.target.value ? Number(e.target.value) : null)}
            className="rounded border border-gray-300 px-2 py-1.5 text-sm dark:border-gray-600 dark:bg-gray-900"
          >
            <option value="">No folder</option>
            {folders.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
          <Button onClick={() => setMode(mode === 'edit' ? 'preview' : 'edit')}>
            {mode === 'edit' ? 'Preview' : 'Edit'}
          </Button>
          <Button onClick={() => setSidePanel(sidePanel === 'comments' ? null : 'comments')}>Comments</Button>
          <Button onClick={() => setSidePanel(sidePanel === 'history' ? null : 'history')}>History</Button>
          <Button onClick={() => setShowPublish(true)}>{isPublished ? 'Published' : 'Publish'}</Button>
          <button onClick={deleteDoc} className="text-sm text-red-600 hover:text-red-800">
            Delete
          </button>
        </div>
      </div>

      <div className="flex min-h-0 flex-1">
        <div className="min-w-0 flex-1 overflow-auto px-6">
          {mode === 'edit' ? (
            <MarkdownEditor
              value={content}
              onChange={changeContent}
              onSelectionChange={setSelection}
              highlights={highlights}
              highlightColor={commentColor}
              onHighlightClick={(id) => setActiveCommentId(commentsState.comments.find((c) => String(c.id) === id)?.id ?? null)}
              jumpTo={jumpTo}
            />
          ) : (
            <div className="py-6">
              <MarkdownPreview source={content} />
            </div>
          )}
        </div>
        {sidePanel && (
          <aside className="w-[372px] shrink-0 overflow-auto border-l border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800">
            {sidePanel === 'comments' && (
              <CommentsPanel
                comments={commentsState}
                content={content}
                selection={mode === 'edit' ? selection : null}
                activeId={activeCommentId}
                onActivate={activateComment}
              />
            )}
            {sidePanel === 'history' && (
              <RevisionsPanel docId={docId} refreshKey={revisionsKey} onRestore={restoreRevision} />
            )}
          </aside>
        )}
      </div>
      {showPublish && (
        <PublishDialog docId={docId} onClose={() => setShowPublish(false)} onChange={setIsPublished} />
      )}
    </div>
  )
}
