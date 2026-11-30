export interface User {
  id: number
  email: string
  name: string
  createdAt: Date
}

export interface Folder {
  id: number
  name: string
}

export interface Doc {
  id: number
  title: string
  content: string
  folderId: number | null
  createdAt: Date
  updatedAt: Date
}
