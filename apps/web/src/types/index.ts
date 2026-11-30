export interface User {
  id: number
  email: string
  name: string
  commentColor?: string
  avatar?: string
  theme?: 'light' | 'dark'
  createdAt?: string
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
  unreadComments?: number
  published?: boolean
  slug?: string | null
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

export interface CommentAuthor {
  id: number
  name: string
  avatar?: string
}

export interface Comment {
  id: number | string
  docId: number
  parentId: number | string | null
  body: string
  anchorQuote: string
  anchorOffset: number
  status: 'open' | 'resolved'
  createdAt: string
  author: CommentAuthor
}

export interface PublicDoc {
  title: string
  content: string
  updatedAt: string
  author: string
}
