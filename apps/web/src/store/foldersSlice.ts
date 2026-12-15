import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { api } from '../api'
import type { Folder } from '../types'
import { logout } from './authSlice'

interface FoldersState {
  items: Folder[]
  status: 'idle' | 'loading' | 'succeeded' | 'failed'
}

const initialState: FoldersState = { items: [], status: 'idle' }

export const fetchFolders = createAsyncThunk('folders/fetchFolders', () => api<Folder[]>('/folders'))

export const addFolder = createAsyncThunk('folders/addFolder', (name: string) =>
  api<Folder>('/folders', { method: 'POST', body: { name } }),
)

export const deleteFolder = createAsyncThunk('folders/deleteFolder', async (id: number) => {
  const res = await fetch(`${import.meta.env.VITE_API_URL}/api/folders/${id}`, {
    method: 'DELETE',
    credentials: 'include',
  })
  if (!res.ok) throw new Error('Could not delete the folder')
})

const foldersSlice = createSlice({
  name: 'folders',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchFolders.pending, (state) => {
        state.status = 'loading'
      })
      .addCase(fetchFolders.fulfilled, (state, action) => {
        state.status = 'succeeded'
        state.items = action.payload
      })
      .addCase(fetchFolders.rejected, (state) => {
        state.status = 'failed'
      })
      .addCase(addFolder.fulfilled, (state, action) => {
        state.items.push(action.payload)
      })
      .addCase(deleteFolder.fulfilled, (state, action) => {
        state.items = state.items.filter((f) => f.id !== action.meta.arg)
      })
      .addCase(logout.fulfilled, () => initialState)
  },
})

export default foldersSlice.reducer
