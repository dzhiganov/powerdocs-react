import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import type { Revision } from '../types'
import { logout } from './authSlice'

interface RevisionsState {
  docId: number | null
  items: Revision[]
  selected: Revision | null
  status: 'idle' | 'loading' | 'succeeded' | 'failed'
}

const initialState: RevisionsState = { docId: null, items: [], selected: null, status: 'idle' }

async function getRevisions<T>(path: string) {
  const res = await fetch(`${import.meta.env.VITE_API_URL}/api${path}`, { credentials: 'include' })
  if (!res.ok) throw new Error('Could not load versions')
  return (await res.json()) as T
}

export const fetchRevisions = createAsyncThunk('revisions/fetchRevisions', (docId: number) =>
  getRevisions<Revision[]>(`/docs/${docId}/revisions`),
)

export const fetchRevision = createAsyncThunk(
  'revisions/fetchRevision',
  ({ docId, id }: { docId: number; id: Revision['id'] }) => getRevisions<Revision>(`/docs/${docId}/revisions/${id}`),
)

const revisionsSlice = createSlice({
  name: 'revisions',
  initialState,
  reducers: {
    clearSelectedRevision(state) {
      state.selected = null
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchRevisions.pending, (state, action) => {
        if (state.docId !== action.meta.arg) {
          state.docId = action.meta.arg
          state.items = []
          state.selected = null
        }
        state.status = 'loading'
      })
      .addCase(fetchRevisions.fulfilled, (state, action) => {
        if (state.docId !== action.meta.arg) return
        state.status = 'succeeded'
        state.items = action.payload
      })
      .addCase(fetchRevisions.rejected, (state, action) => {
        if (state.docId !== action.meta.arg) return
        state.status = 'failed'
      })
      .addCase(fetchRevision.fulfilled, (state, action) => {
        if (state.docId !== action.meta.arg.docId) return
        state.selected = action.payload
      })
      .addCase(logout.fulfilled, () => initialState)
  },
})

export const { clearSelectedRevision } = revisionsSlice.actions
export default revisionsSlice.reducer
