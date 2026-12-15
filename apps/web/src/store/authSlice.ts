import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { api } from '../api'
import type { User } from '../types'

interface AuthState {
  user: User | null
  // true once we know if there is a session
  checked: boolean
  status: 'idle' | 'loading' | 'succeeded' | 'failed'
  error: string | null
}

const initialState: AuthState = { user: null, checked: false, status: 'idle', error: null }

export const fetchMe = createAsyncThunk('auth/fetchMe', () => api<User>('/auth/me'))

export const login = createAsyncThunk('auth/login', (input: { email: string; password: string }) =>
  api<User>('/auth/login', { method: 'POST', body: input }),
)

export const signup = createAsyncThunk(
  'auth/signup',
  async (input: { name: string; email: string; password: string }) => {
    const res = await fetch(`${import.meta.env.VITE_API_URL}/api/auth/signup`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    })
    const data = await res.json()
    if (!res.ok) throw new Error(data.error)
    return data as User
  },
)

export const logout = createAsyncThunk('auth/logout', async () => {
  await fetch(`${import.meta.env.VITE_API_URL}/api/auth/logout`, { method: 'POST', credentials: 'include' })
})

export const updateSettings = createAsyncThunk(
  'auth/updateSettings',
  (changes: Partial<Pick<User, 'commentColor' | 'avatar' | 'theme'>>) =>
    api<User>('/auth/settings', { method: 'PATCH', body: changes }),
)

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    clearAuthError(state) {
      state.error = null
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchMe.fulfilled, (state, action) => {
        state.user = action.payload
        state.checked = true
      })
      .addCase(fetchMe.rejected, (state) => {
        state.user = null
        state.checked = true
      })
      .addCase(login.pending, (state) => {
        state.status = 'loading'
        state.error = null
      })
      .addCase(login.fulfilled, (state, action) => {
        state.status = 'succeeded'
        state.user = action.payload
        state.checked = true
      })
      .addCase(login.rejected, (state, action) => {
        state.status = 'failed'
        state.error = action.error.message ?? 'Could not log in'
      })
      .addCase(signup.pending, (state) => {
        state.status = 'loading'
        state.error = null
      })
      .addCase(signup.fulfilled, (state, action) => {
        state.status = 'succeeded'
        state.user = action.payload
        state.checked = true
      })
      .addCase(signup.rejected, (state, action) => {
        state.status = 'failed'
        state.error = action.error.message ?? 'Could not sign up'
      })
      .addCase(updateSettings.fulfilled, (state, action) => {
        state.user = action.payload
      })
      .addCase(logout.fulfilled, () => ({ ...initialState, checked: true }))
  },
})

export const { clearAuthError } = authSlice.actions
export default authSlice.reducer
