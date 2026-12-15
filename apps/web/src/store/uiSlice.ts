import { createSlice, isAnyOf, PayloadAction } from '@reduxjs/toolkit'
import { getCookie } from '../utils'
import { fetchMe, login, logout, signup, updateSettings } from './authSlice'
import { deleteFolder } from './foldersSlice'

export type EditorMode = 'edit' | 'split' | 'preview'
export type SidePanel = 'comments' | 'history' | null

interface UiState {
  theme: 'light' | 'dark'
  sidebarOpen: boolean
  // the folder filter on the docs page
  activeFolder: number | 'none' | null
  editorMode: EditorMode
  sidePanel: SidePanel
}

const initialState: UiState = {
  theme: getCookie('theme') === 'dark' ? 'dark' : 'light',
  sidebarOpen: true,
  activeFolder: null,
  editorMode: 'edit',
  sidePanel: 'comments',
}

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    toggleSidebar(state) {
      state.sidebarOpen = !state.sidebarOpen
    },
    setActiveFolder(state, action: PayloadAction<UiState['activeFolder']>) {
      state.activeFolder = action.payload
    },
    setEditorMode(state, action: PayloadAction<EditorMode>) {
      state.editorMode = action.payload
    },
    setSidePanel(state, action: PayloadAction<SidePanel>) {
      state.sidePanel = action.payload
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(deleteFolder.fulfilled, (state, action) => {
        if (state.activeFolder === action.meta.arg) state.activeFolder = null
      })
      .addCase(logout.fulfilled, (state) => ({ ...initialState, theme: state.theme }))
      // the theme is saved with the account
      .addMatcher(
        isAnyOf(fetchMe.fulfilled, login.fulfilled, signup.fulfilled, updateSettings.fulfilled),
        (state, action) => {
          if (action.payload.theme) state.theme = action.payload.theme
        },
      )
  },
})

export const { toggleSidebar, setActiveFolder, setEditorMode, setSidePanel } = uiSlice.actions
export default uiSlice.reducer
