import { api } from '../../api'
import type { Comment } from './types'

export function fetchComments(docId: number) {
  return api<Comment[]>(`/docs/${docId}/comments`)
}

export function postComment(
  docId: number,
  input: { body: string; parentId?: Comment['id']; anchorQuote?: string; anchorOffset?: number },
) {
  return api<Comment>(`/docs/${docId}/comments`, { method: 'POST', body: input })
}

export function patchCommentStatus(id: Comment['id'], status: Comment['status']) {
  return api<Comment>(`/comments/${id}`, { method: 'PATCH', body: { status } })
}

export function markDocRead(docId: number) {
  return api(`/docs/${docId}/read`, { method: 'POST' })
}
