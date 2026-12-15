import classNames from 'classnames'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Button from '../components/Button'
import DocCard from '../components/DocCard'
import PrimaryButton from '../components/PrimaryButton'
import { useToast } from '../hooks/useToast'
import { useAppDispatch, useAppSelector } from '../store'
import { createDoc, deleteDoc, fetchDocs, updateDoc } from '../store/docsSlice'
import { addFolder, deleteFolder, fetchFolders } from '../store/foldersSlice'
import { setActiveFolder } from '../store/uiSlice'
import type { Doc, Folder } from '../types'

export default function DocsPage() {
  const navigate = useNavigate()
  const { toast } = useToast()
  const dispatch = useAppDispatch()
  const { items: docs, status } = useAppSelector((s) => s.docs)
  const { items: folders, status: foldersStatus } = useAppSelector((s) => s.folders)
  const activeFolder = useAppSelector((s) => s.ui.activeFolder)
  const [newFolder, setNewFolder] = useState('')
  const [addingFolder, setAddingFolder] = useState(false)

  const isLoading = status === 'loading' || foldersStatus === 'loading'
  const isError = status === 'failed' || foldersStatus === 'failed'

  // always load the docs again here, the unread counts change
  useEffect(() => {
    dispatch(fetchDocs())
    dispatch(fetchFolders())
  }, [dispatch])

  async function onCreateDoc() {
    try {
      const folderId = typeof activeFolder === 'number' ? activeFolder : null
      const doc = await dispatch(createDoc({ title: 'Untitled', folderId })).unwrap()
      navigate(`/docs/${doc.id}`)
    } catch {
      toast('Could not create the doc', 'error')
    }
  }

  function onRenameDoc(doc: Doc, title: string) {
    dispatch(updateDoc({ id: doc.id, title, content: doc.content, folderId: doc.folderId ?? null }))
  }

  function onMoveDoc(doc: Doc, folderId: number | null) {
    dispatch(updateDoc({ id: doc.id, title: doc.title, content: doc.content, folderId }))
  }

  async function onDeleteDoc(doc: Doc) {
    if (!window.confirm(`Delete "${doc.title}"?`)) return
    try {
      await dispatch(deleteDoc(doc.id)).unwrap()
    } catch (err) {
      console.error(err)
    }
  }

  async function onAddFolder() {
    const name = newFolder.trim()
    if (!name) return
    try {
      await dispatch(addFolder(name)).unwrap()
      setNewFolder('')
      setAddingFolder(false)
    } catch {
      toast('Could not create the folder', 'error')
    }
  }

  function onDeleteFolder(folder: Folder) {
    if (!window.confirm(`Delete the folder "${folder.name}"? Its docs are kept.`)) return
    dispatch(deleteFolder(folder.id))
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
        <PrimaryButton onClick={onCreateDoc}>New doc</PrimaryButton>
      </div>

      <div className="mb-6 flex flex-wrap items-center gap-2">
        <button className={chip(activeFolder === null)} onClick={() => dispatch(setActiveFolder(null))}>
          All
        </button>
        <button className={chip(activeFolder === 'none')} onClick={() => dispatch(setActiveFolder('none'))}>
          No folder
        </button>
        {folders.map((f) => (
          <span key={f.id} className="inline-flex items-center">
            <button className={chip(activeFolder === f.id)} onClick={() => dispatch(setActiveFolder(f.id))}>
              {f.name}
            </button>
            {activeFolder === f.id && (
              <button
                onClick={() => onDeleteFolder(f)}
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
              onKeyDown={(e) => e.key === 'Enter' && onAddFolder()}
              className="w-32 rounded border border-gray-300 px-2 py-1 text-sm dark:border-gray-600 dark:bg-gray-900"
            />
            <Button onClick={onAddFolder}>Add</Button>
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
          <DocCard key={doc.id} doc={doc} folders={folders} onRename={onRenameDoc} onDelete={onDeleteDoc} onMove={onMoveDoc} />
        ))}
      </ul>
    </div>
  )
}
