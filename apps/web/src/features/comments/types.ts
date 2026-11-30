import type { Comment } from '../../types'

export type { Comment }

export type CommentColor = 'yellow' | 'blue' | 'green' | 'pink' | 'purple'

export interface TextRange {
  from: number
  to: number
}

export interface Thread {
  root: Comment
  replies: Comment[]
  orphaned: boolean
}

export interface Highlight extends TextRange {
  commentId: Comment['id']
  resolved: boolean
  active: boolean
}
