import clsx from 'clsx'
import _ from 'lodash'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { api } from '../api'
import Button from '../components/Button'
import { FolderBadge } from '../components/DocCard'
import { DocMeta, SaveIndicator } from '../components/EditorStatus'
import MarkdownEditor, { EditorHandle, FormatKind, Selection } from '../components/MarkdownEditor'
import MarkdownPreview from '../components/MarkdownPreview'
import PrimaryButton from '../components/PrimaryButton'
import PublishDialog from '../components/PublishDialog'
import RevisionsPanel from '../components/RevisionsPanel'
import { buildHighlights, CommentsPanel, useComments } from '../features/comments'
import type { Comment, CommentColor } from '../features/comments'
import { useToast } from '../hooks/useToast'
import { useStore } from '../store'
import type { Doc, Folder } from '../types'
import { countWords } from '../utils'

type Mode = 'edit' | 'split' | 'preview'
type SidePanel = 'comments' | 'history' | null

const FORMAT_BUTTONS: { kind: FormatKind; label: string; title: string; className?: string }[] = [
  { kind: 'bold', label: 'B', title: 'Bold', className: 'font-bold' },
  { kind: 'italic', label: 'I', title: 'Italic', className: 'italic' },
  { kind: 'code', label: '</>', title: 'Inline code', className: 'font-mono text-xs' },
  { kind: 'link', label: 'Link', title: 'Link' },
  { kind: 'heading', label: 'H2', title: 'Heading' },
  { kind: 'list', label: 'List', title: 'Bullet list' },
  { kind: 'quote', label: 'Quote', title: 'Quote' },
]

function FormatToolbar({ onFormat, disabled }: { onFormat: (kind: FormatKind) => void; disabled: boolean }) {
  return (
    <div className="flex items-center gap-1" role="toolbar" aria-label="Formatting">
      {FORMAT_BUTTONS.map((b) => (
        <button
          key={b.kind}
          type="button"
          title={b.title}
          disabled={disabled}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => onFormat(b.kind)}
          className={clsx(
            'rounded px-2 py-1 text-sm text-gray-600 hover:bg-gray-100 disabled:opacity-40 dark:text-gray-300 dark:hover:bg-gray-700',
            b.className,
          )}
        >
          {b.label}
        </button>
      ))}
    </div>
  )
}

function ModeSwitch({ mode, onChange }: { mode: Mode; onChange: (mode: Mode) => void }) {
  const options: { value: Mode; label: string }[] = [
    { value: 'edit', label: 'Edit' },
    { value: 'split', label: 'Split' },
    { value: 'preview', label: 'Preview' },
  ]
  return (
    <div className="inline-flex overflow-hidden rounded border border-gray-300 dark:border-gray-600">
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          aria-pressed={mode === o.value}
          className={clsx(
            'px-3 py-1.5 text-sm',
            mode === o.value
              ? 'bg-gray-900 text-white dark:bg-gray-100 dark:text-gray-900'
              : 'bg-white text-gray-700 hover:bg-gray-100 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

function DeleteConfirm({ title, onCancel, onConfirm }: { title: string; onCancel: () => void; onConfirm: () => void }) {
  return (
    <div role="alertdialog" className="fixed inset-0 z-40 flex items-center justify-center bg-black/40" onClick={onCancel}>
      <div
        className="w-full max-w-sm rounded-lg bg-white p-6 shadow-xl dark:bg-gray-800"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="mb-2 text-lg font-semibold">Delete this doc?</h2>
        <p className="mb-5 text-sm text-gray-600 dark:text-gray-300">
          &ldquo;{title || 'Untitled'}&rdquo; and its comments and versions will be removed. This cannot be undone.
        </p>
        <div className="flex justify-end gap-2">
          <Button onClick={onCancel}>Cancel</Button>
          <button
            onClick={onConfirm}
            className="rounded bg-red-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-red-700"
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  )
}

export default function DocumentPage() {
  const { id } = useParams()
  const docId = Number(id)
  const navigate = useNavigate()
  const { toast } = useToast()
  const editorRef = useRef<EditorHandle>(null)

  // the doc and what is being edited
  const [doc, setDoc] = useState<Doc | null>(null)
  const [folders, setFolders] = useState<Folder[]>([])
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [folderId, setFolderId] = useState<number | null>(null)
  const [isPublished, setIsPublished] = useState(false)
  const [slug, setSlug] = useState<string | null>(null)

  // what is on screen
  const [mode, setMode] = useState<Mode>('edit')
  const [sidePanel, setSidePanel] = useState<SidePanel>('comments')
  const [showPublish, setShowPublish] = useState(false)
  const [showDelete, setShowDelete] = useState(false)
  const [renaming, setRenaming] = useState(false)
  const [revisionsKey, setRevisionsKey] = useState(0)
  const [restoredFrom, setRestoredFrom] = useState<{ title: string; content: string } | null>(null)

  // comments
  const [selection, setSelection] = useState<Selection | null>(null)
  const [activeCommentId, setActiveCommentId] = useState<Comment['id'] | null>(null)
  const [jumpTo, setJumpTo] = useState<{ from: number; to: number; nonce: number } | null>(null)
  const commentsState = useComments(docId)
  const commentColor = (useStore((s) => s.user?.commentColor) ?? 'yellow') as CommentColor

  // loading and saving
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
        setSlug(d.slug ?? null)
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

  function saveNow() {
    debouncedSave.cancel()
    return save()
  }

  function finishRenaming() {
    setRenaming(false)
    if (!title.trim()) {
      setTitle(doc?.title ?? 'Untitled')
    }
  }

  function restoreRevision(rev: { title: string; content: string }) {
    setRestoredFrom({ title: latest.current.title, content: latest.current.content })
    setTitle(rev.title)
    setContent(rev.content)
    latest.current = { ...latest.current, title: rev.title, content: rev.content }
    debouncedSave.cancel()
    setIsDirty(true)
    save()
  }

  function undoRestore() {
    if (!restoredFrom) return
    setTitle(restoredFrom.title)
    setContent(restoredFrom.content)
    latest.current = { ...latest.current, ...restoredFrom }
    setRestoredFrom(null)
    debouncedSave.cancel()
    setIsDirty(true)
    save()
  }

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (!(e.ctrlKey || e.metaKey)) return
      if (e.key === 's') {
        e.preventDefault()
        debouncedSave.cancel()
        save()
      } else if (e.key === 'b' && mode !== 'preview') {
        e.preventDefault()
        editorRef.current?.format('bold')
      } else if (e.key === 'i' && mode !== 'preview') {
        e.preventDefault()
        editorRef.current?.format('italic')
      } else if (e.key === 'k' && mode !== 'preview') {
        e.preventDefault()
        editorRef.current?.format('link')
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [debouncedSave, save, mode])

  // warn before closing the tab while a save is pending
  useEffect(() => {
    function onBeforeUnload(e: BeforeUnloadEvent) {
      if (isDirty || isSaving) {
        e.preventDefault()
        e.returnValue = ''
      }
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [isDirty, isSaving])

  // try again when the connection comes back after a failed save
  useEffect(() => {
    function onOnline() {
      if (saveError) save()
    }
    window.addEventListener('online', onOnline)
    return () => window.removeEventListener('online', onOnline)
  }, [saveError, save])

  // comments
  const highlights = useMemo(
    () => buildHighlights(content, commentsState.comments, activeCommentId),
    [content, commentsState.comments, activeCommentId],
  )

  function activateComment(comment: Comment) {
    setActiveCommentId(comment.id)
    setSidePanel('comments')
    const range = highlights.find((h) => String(h.commentId) === String(comment.id))
    if (range) {
      if (mode === 'preview') setMode('edit')
      setJumpTo({ from: range.from, to: range.to, nonce: Date.now() })
    }
  }

  function onHighlightClick(commentId: string) {
    const found = commentsState.comments.find((c) => String(c.id) === commentId)
    setActiveCommentId(found?.id ?? null)
    setSidePanel('comments')
  }

  // step through the open comments with the buttons in the comments header
  function jumpToComment(direction: 1 | -1) {
    const open = commentsState.comments.filter((c) => c.parentId == null && c.status === 'open')
    const located = open.filter((c) => highlights.some((h) => String(h.commentId) === String(c.id)))
    if (located.length === 0) return
    const current = located.findIndex((c) => String(c.id) === String(activeCommentId))
    const next = located[(current + direction + located.length) % located.length]
    activateComment(next)
  }

  async function copyMarkdown() {
    try {
      await navigator.clipboard.writeText(content)
      toast('Markdown copied')
    } catch {
      toast('Could not copy', 'error')
    }
  }

  function toggleSidePanel(panel: Exclude<SidePanel, null>) {
    setSidePanel(sidePanel === panel ? null : panel)
  }

  // publishing
  async function copyPublicLink() {
    if (!slug) return
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/p/${slug}`)
      toast('Link copied')
    } catch {
      toast('Could not copy the link', 'error')
    }
  }

  async function unpublish() {
    try {
      const next = await api<Doc>(`/docs/${docId}/unpublish`, { method: 'POST' })
      setIsPublished(!!next.published)
      toast('The doc is no longer public')
    } catch {
      toast('Could not unpublish', 'error')
    }
  }

  function onPublishChange(published: boolean) {
    setIsPublished(published)
    // the slug is made when a doc is first published
    api<Doc>(`/docs/${docId}`)
      .then((d) => setSlug(d.slug ?? null))
      .catch(() => {})
  }

  // other actions
  async function duplicateDoc() {
    try {
      const copy = await api<Doc>('/docs', {
        method: 'POST',
        body: { title: `${title} (copy)`, content, folderId },
      })
      navigate(`/docs/${copy.id}`)
    } catch {
      toast('Could not duplicate the doc', 'error')
    }
  }

  async function deleteDoc() {
    try {
      debouncedSave.cancel()
      await api(`/docs/${docId}`, { method: 'DELETE' })
      navigate('/')
    } catch {
      toast('Could not delete the doc', 'error')
      setShowDelete(false)
    }
  }

  if (isLoading) return <div className="p-8 text-gray-500">Loading doc...</div>
  if (isError || !doc) return <div className="p-8 text-red-600">This doc could not be loaded.</div>

  const folder = folders.find((f) => f.id === folderId)
  const words = countWords(content)
  const readingMinutes = Math.max(1, Math.round(words / 200))
  const openThreads = commentsState.comments.filter((c) => c.parentId == null && c.status === 'open').length
  const showEditor = mode === 'edit' || mode === 'split'
  const showPreview = mode === 'preview' || mode === 'split'

  return (
    <div className="flex h-[calc(100vh-3rem)] flex-col">
      <div className="flex items-center justify-between gap-4 border-b border-gray-200 bg-white px-6 py-3 dark:border-gray-700 dark:bg-gray-800">
        <div className="min-w-0 flex-1">
          <input
            value={title}
            onChange={(e) => changeTitle(e.target.value)}
            onFocus={() => setRenaming(true)}
            onBlur={finishRenaming}
            onKeyDown={(e) => {
              if (e.key === 'Enter') (e.target as HTMLInputElement).blur()
              if (e.key === 'Escape') {
                setTitle(doc.title)
                ;(e.target as HTMLInputElement).blur()
              }
            }}
            aria-label="Title"
            placeholder="Untitled"
            className={clsx(
              'w-full rounded bg-transparent px-1 text-xl font-semibold text-gray-900 outline-none dark:text-gray-100',
              renaming && 'ring-2 ring-blue-300',
            )}
          />
          <div className="mt-1 flex items-center gap-2 px-1">
            <FolderBadge folder={folder} />
            {isPublished && (
              <span className="rounded bg-green-100 px-1.5 py-0.5 text-xs text-green-800">Published</span>
            )}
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
          {sidePanel === 'comments' && openThreads > 1 && (
            <span className="flex items-center gap-1 text-xs text-gray-500">
              <button onClick={() => jumpToComment(-1)} aria-label="Previous comment" className="px-1 hover:text-gray-900">
                ↑
              </button>
              <button onClick={() => jumpToComment(1)} aria-label="Next comment" className="px-1 hover:text-gray-900">
                ↓
              </button>
            </span>
          )}
          <Button onClick={() => toggleSidePanel('comments')}>
            Comments{openThreads > 0 ? ` (${openThreads})` : ''}
          </Button>
          <Button onClick={() => toggleSidePanel('history')}>History</Button>
          <PrimaryButton onClick={() => setShowPublish(true)}>{isPublished ? 'Published' : 'Publish'}</PrimaryButton>
        </div>
      </div>

      <div className="flex items-center justify-between border-b border-gray-200 bg-gray-50 px-6 py-1.5 dark:border-gray-700 dark:bg-gray-800">
        <FormatToolbar onFormat={(kind) => editorRef.current?.format(kind)} disabled={!showEditor} />
        <div className="flex items-center gap-3">
          <ModeSwitch mode={mode} onChange={setMode} />
          <button onClick={copyMarkdown} className="text-sm text-gray-500 hover:text-gray-900 dark:hover:text-white">
            Copy markdown
          </button>
          <button onClick={duplicateDoc} className="text-sm text-gray-500 hover:text-gray-900 dark:hover:text-white">
            Duplicate
          </button>
          <button onClick={() => setShowDelete(true)} className="text-sm text-red-600 hover:text-red-800">
            Delete
          </button>
        </div>
      </div>

      {restoredFrom && (
        <div className="flex items-center justify-between bg-blue-50 px-6 py-2 text-sm text-blue-800 dark:bg-blue-950 dark:text-blue-200">
          <span>An earlier version was restored. It is saved as the newest version.</span>
          <span className="flex gap-3">
            <button onClick={undoRestore} className="font-medium underline">
              Undo
            </button>
            <button onClick={() => setRestoredFrom(null)} aria-label="Dismiss">
              ×
            </button>
          </span>
        </div>
      )}

      <div className="flex min-h-0 flex-1">
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex min-h-0 flex-1">
            {showEditor && (
              <div className={clsx('min-w-0 overflow-auto px-6', showPreview ? 'w-1/2 border-r border-gray-200 dark:border-gray-700' : 'flex-1')}>
                <MarkdownEditor
                  ref={editorRef}
                  value={content}
                  onChange={changeContent}
                  onSelectionChange={setSelection}
                  highlights={highlights}
                  highlightColor={commentColor}
                  onHighlightClick={onHighlightClick}
                  jumpTo={jumpTo}
                />
              </div>
            )}
            {showPreview && (
              <div className={clsx('min-w-0 overflow-auto px-6 py-6', showEditor ? 'w-1/2' : 'flex-1')}>
                <MarkdownPreview source={content} />
              </div>
            )}
          </div>

          <div className="flex items-center justify-between border-t border-gray-200 bg-white px-6 py-1.5 text-xs text-gray-500 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400">
            <span>
              {words} {words === 1 ? 'word' : 'words'} · {content.length} characters · {readingMinutes} min read
            </span>
            {isPublished && slug ? (
              <span className="flex items-center gap-3">
                <a
                  href={`/p/${slug}`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-blue-600 hover:underline"
                >
                  /p/{slug}
                </a>
                <button onClick={copyPublicLink} className="hover:text-gray-900 dark:hover:text-white">
                  Copy link
                </button>
                <button onClick={unpublish} className="hover:text-red-700">
                  Unpublish
                </button>
              </span>
            ) : (
              <button onClick={saveNow} className="hover:text-gray-900 dark:hover:text-white">
                Save now (Ctrl+S)
              </button>
            )}
          </div>
        </div>

        {sidePanel && (
          <aside className="w-[372px] shrink-0 overflow-auto border-l border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800">
            {sidePanel === 'comments' && (
              <CommentsPanel
                comments={commentsState}
                content={content}
                selection={showEditor ? selection : null}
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
        <PublishDialog docId={docId} onClose={() => setShowPublish(false)} onChange={onPublishChange} />
      )}
      {showDelete && <DeleteConfirm title={title} onCancel={() => setShowDelete(false)} onConfirm={deleteDoc} />}
    </div>
  )
}
