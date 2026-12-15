import { configureStore } from '@reduxjs/toolkit'
import { TypedUseSelectorHook, useDispatch, useSelector } from 'react-redux'
import { setCookie } from '../utils'
import authReducer from './authSlice'
import docsReducer from './docsSlice'
import foldersReducer from './foldersSlice'
import revisionsReducer from './revisionsSlice'
import uiReducer from './uiSlice'

export const store = configureStore({
  reducer: {
    auth: authReducer,
    docs: docsReducer,
    folders: foldersReducer,
    revisions: revisionsReducer,
    ui: uiReducer,
  },
})

// keep the page and the cookie in sync with the theme
let theme = store.getState().ui.theme
store.subscribe(() => {
  const next = store.getState().ui.theme
  if (next === theme) return
  theme = next
  document.documentElement.classList.toggle('dark', theme === 'dark')
  setCookie('theme', theme)
})

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch

export const useAppDispatch: () => AppDispatch = useDispatch
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector
