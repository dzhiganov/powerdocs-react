import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { api } from '../api'
import type { Doc } from '../types'
import { logout } from './authSlice'
import { deleteFolder } from './foldersSlice'

interface DocsState {
  items: Doc[]
  status: 'idle' | 'loading' | 'succeeded' | 'failed'
  // the doc that is open in the editor
  currentId: number | null
  current: Doc | null
  currentStatus: 'idle' | 'loading' | 'succeeded' | 'failed'
}

const initialState: DocsState = {
  items: [],
  status: 'idle',
  currentId: null,
  current: null,
  currentStatus: 'idle',
}

type DocChanges = Pick<Doc, 'id' | 'title' | 'content'> & { folderId: number | null }

async function putDoc({ id, ...changes }: DocChanges) {
  const res = await fetch(`${import.meta.env.VITE_API_URL}/api/docs/${id}`, {
    method: 'PUT',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(changes),
  })
  if (!res.ok) throw new Error('Could not save the doc')
  return (await res.json()) as Doc
}

export const fetchDocs = createAsyncThunk('docs/fetchDocs', () => api<Doc[]>('/docs'))

export const fetchDoc = createAsyncThunk('docs/fetchDoc', (id: number) => api<Doc>(`/docs/${id}`))

export const createDoc = createAsyncThunk(
  'docs/createDoc',
  (input: { title: string; content?: string; folderId: number | null }) =>
    api<Doc>('/docs', { method: 'POST', body: input }),
)

// the autosave in the editor
export const saveDoc = createAsyncThunk('docs/saveDoc', putDoc)

// rename and move in the list, shown before the server answers
export const updateDoc = createAsyncThunk('docs/updateDoc', putDoc)

export const deleteDoc = createAsyncThunk('docs/deleteDoc', async (id: number) => {
  const res = await fetch(`${import.meta.env.VITE_API_URL}/api/docs/${id}`, {
    method: 'DELETE',
    credentials: 'include',
  })
  if (!res.ok) throw new Error('Could not delete the doc')
})

export const publishDoc = createAsyncThunk('docs/publishDoc', async (id: number) => {
  const res = await fetch(`${import.meta.env.VITE_API_URL}/api/docs/${id}/publish`, {
    method: 'POST',
    credentials: 'include',
  })
  if (!res.ok) throw new Error('Could not publish the doc')
  return (await res.json()) as Doc
})

export const unpublishDoc = createAsyncThunk('docs/unpublishDoc', (id: number) =>
  api<Doc>(`/docs/${id}/unpublish`, { method: 'POST' }),
)

// the same doc can be in the list and open in the editor
function replaceDoc(state: DocsState, doc: Doc) {
  state.items = state.items.map((d) => (d.id === doc.id ? { ...d, ...doc } : d))
  if (state.current?.id === doc.id) state.current = doc
}

const docsSlice = createSlice({
  name: 'docs',
  initialState,
  reducers: {
    clearCurrentDoc(state) {
      state.currentId = null
      state.current = null
      state.currentStatus = 'idle'
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchDocs.pending, (state) => {
        state.status = 'loading'
      })
      .addCase(fetchDocs.fulfilled, (state, action) => {
        state.status = 'succeeded'
        state.items = action.payload
      })
      .addCase(fetchDocs.rejected, (state) => {
        state.status = 'failed'
      })
      .addCase(fetchDoc.pending, (state, action) => {
        state.currentId = action.meta.arg
        state.current = null
        state.currentStatus = 'loading'
      })
      .addCase(fetchDoc.fulfilled, (state, action) => {
        // ignore the response if another doc was opened in the meantime
        if (state.currentId !== action.meta.arg) return
        state.current = action.payload
        state.currentStatus = 'succeeded'
      })
      .addCase(fetchDoc.rejected, (state, action) => {
        if (state.currentId !== action.meta.arg) return
        state.currentStatus = 'failed'
      })
      .addCase(createDoc.fulfilled, (state, action) => {
        state.items.unshift(action.payload)
      })
      .addCase(saveDoc.fulfilled, (state, action) => replaceDoc(state, action.payload))
      .addCase(updateDoc.pending, (state, action) => {
        const doc = state.items.find((d) => d.id === action.meta.arg.id)
        if (doc) Object.assign(doc, action.meta.arg)
      })
      .addCase(updateDoc.fulfilled, (state, action) => replaceDoc(state, action.payload))
      .addCase(publishDoc.fulfilled, (state, action) => replaceDoc(state, action.payload))
      .addCase(unpublishDoc.fulfilled, (state, action) => replaceDoc(state, action.payload))
      .addCase(deleteDoc.fulfilled, (state, action) => {
        state.items = state.items.filter((d) => d.id !== action.meta.arg)
      })
      .addCase(deleteFolder.fulfilled, (state, action) => {
        state.items.forEach((d) => {
          if (d.folderId === action.meta.arg) d.folderId = null
        })
      })
      .addCase(logout.fulfilled, () => initialState)
  },
})

export const { clearCurrentDoc } = docsSlice.actions
export default docsSlice.reducer
