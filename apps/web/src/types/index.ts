export interface User {
  id: number
  email: string
  name: string
}

export interface Folder {
  id: number
  name: string
}

export interface Doc {
  id: number
  title: string
  content: string
  folderId?: number | null
  wordCount?: number
  createdAt: string
  updatedAt: string
}

export interface Revision {
  id: number | string
  docId: number
  title: string
  content?: string
  createdAt: string
}
