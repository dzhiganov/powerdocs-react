import classNames from 'classnames'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api'
import Button from '../components/Button'
import DocCard from '../components/DocCard'
import PrimaryButton from '../components/PrimaryButton'
import { useToast } from '../hooks/useToast'
import { useStore } from '../store'
import type { Doc, Folder } from '../types'

export default function DocsPage() {
  const navigate = useNavigate()
  const { toast } = useToast()
  const docs = useStore((s) => s.docs)
  const setDocs = useStore((s) => s.setDocs)
  const [folders, setFolders] = useState<Folder[]>([])
  const [activeFolder, setActiveFolder] = useState<number | 'none' | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isError, setIsError] = useState(false)
  const [newFolder, setNewFolder] = useState('')
  const [addingFolder, setAddingFolder] = useState(false)

  useEffect(() => {
    setIsLoading(true)
    Promise.all([api<Doc[]>('/docs'), api<Folder[]>('/folders')])
      .then(([d, f]) => {
        setDocs(d)
        setFolders(f)
      })
      .catch(() => setIsError(true))
      .finally(() => setIsLoading(false))
  }, [setDocs])

  async function createDoc() {
    try {
      const doc = await api<Doc>('/docs', {
        method: 'POST',
        body: { title: 'Untitled', folderId: typeof activeFolder === 'number' ? activeFolder : null },
      })
      navigate(`/docs/${doc.id}`)
    } catch {
      toast('Could not create the doc', 'error')
    }
  }

  async function renameDoc(doc: Doc, title: string) {
    setDocs(docs.map((d) => (d.id === doc.id ? { ...d, title } : d)))
    await fetch(`${import.meta.env.VITE_API_URL}/api/docs/${doc.id}`, {
      method: 'PUT',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, content: doc.content, folderId: doc.folderId ?? null }),
    })
  }

  async function moveDoc(doc: Doc, folderId: number | null) {
    setDocs(docs.map((d) => (d.id === doc.id ? { ...d, folderId } : d)))
    await fetch(`${import.meta.env.VITE_API_URL}/api/docs/${doc.id}`, {
      method: 'PUT',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: doc.title, content: doc.content, folderId }),
    })
  }

  async function deleteDoc(doc: Doc) {
    if (!window.confirm(`Delete "${doc.title}"?`)) return
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/api/docs/${doc.id}`, {
        method: 'DELETE',
        credentials: 'include',
      })
      if (!res.ok) throw new Error('delete failed')
      setDocs(docs.filter((d) => d.id !== doc.id))
    } catch (err) {
      console.error(err)
    }
  }

  async function addFolder() {
    const name = newFolder.trim()
    if (!name) return
    try {
      const folder = await api<Folder>('/folders', { method: 'POST', body: { name } })
      setFolders([...folders, folder])
      setNewFolder('')
      setAddingFolder(false)
    } catch {
      toast('Could not create the folder', 'error')
    }
  }

  async function deleteFolder(folder: Folder) {
    if (!window.confirm(`Delete the folder "${folder.name}"? Its docs are kept.`)) return
    await fetch(`${import.meta.env.VITE_API_URL}/api/folders/${folder.id}`, {
      method: 'DELETE',
      credentials: 'include',
    })
    setFolders(folders.filter((f) => f.id !== folder.id))
    setDocs(docs.map((d) => (d.folderId === folder.id ? { ...d, folderId: null } : d)))
    if (activeFolder === folder.id) setActiveFolder(null)
  }

  const visible = docs.filter((d) => {
    if (activeFolder === null) return true
    if (activeFolder === 'none') return !d.folderId
    return d.folderId === activeFolder
  })

  const chip = (active: boolean) =>
    classNames('rounded-full px-3 py-1 text-sm', {
      'bg-blue-600 text-white': active,
      'bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-200': !active,
    })

  return (
    <div className="mx-auto max-w-3xl px-6 py-8">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Docs</h1>
        <PrimaryButton onClick={createDoc}>New doc</PrimaryButton>
      </div>

      <div className="mb-6 flex flex-wrap items-center gap-2">
        <button className={chip(activeFolder === null)} onClick={() => setActiveFolder(null)}>
          All
        </button>
        <button className={chip(activeFolder === 'none')} onClick={() => setActiveFolder('none')}>
          No folder
        </button>
        {folders.map((f) => (
          <span key={f.id} className="inline-flex items-center">
            <button className={chip(activeFolder === f.id)} onClick={() => setActiveFolder(f.id)}>
              {f.name}
            </button>
            {activeFolder === f.id && (
              <button
                onClick={() => deleteFolder(f)}
                aria-label={`Delete folder ${f.name}`}
                className="ml-1 text-gray-400 hover:text-red-600"
              >
                ×
              </button>
            )}
          </span>
        ))}
        {addingFolder ? (
          <span className="inline-flex items-center gap-1">
            <input
              autoFocus
              value={newFolder}
              placeholder="Folder name"
              onChange={(e) => setNewFolder(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addFolder()}
              className="w-32 rounded border border-gray-300 px-2 py-1 text-sm dark:border-gray-600 dark:bg-gray-900"
            />
            <Button onClick={addFolder}>Add</Button>
          </span>
        ) : (
          <button onClick={() => setAddingFolder(true)} className="text-sm text-blue-600 hover:underline">
            + New folder
          </button>
        )}
      </div>

      {isLoading && <p className="text-gray-500">Loading docs...</p>}
      {isError && <p className="text-red-600">Could not load your docs.</p>}
      {!isLoading && !isError && visible.length === 0 && (
        <p className="mt-12 text-center text-gray-500">No docs here yet.</p>
      )}
      <ul className="space-y-3">
        {visible.map((doc) => (
          <DocCard key={doc.id} doc={doc} folders={folders} onRename={renameDoc} onDelete={deleteDoc} onMove={moveDoc} />
        ))}
      </ul>
    </div>
  )
}
