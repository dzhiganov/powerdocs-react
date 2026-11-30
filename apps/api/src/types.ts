export interface User {
  id: number
  email: string
  name: string
  commentColor: string
  avatar: string
  theme: 'light' | 'dark'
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
  published: boolean
  slug: string | null
  createdAt: Date
  updatedAt: Date
}

export interface Revision {
  id: number
  docId: number
  title: string
  content: string
  createdAt: Date
}

export interface Comment {
  id: number
  docId: number
  authorId: number
  parentId: number | null
  body: string
  anchorQuote: string
  anchorOffset: number
  status: 'open' | 'resolved'
  createdAt: Date
}
