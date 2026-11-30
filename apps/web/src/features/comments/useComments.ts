import { useCallback, useEffect, useState } from 'react'
import { fetchComments, markDocRead, patchCommentStatus, postComment } from './api'
import type { Comment, TextRange } from './types'
import { createAnchor } from './anchoring'

export function useComments(docId: number) {
  const [comments, setComments] = useState<Comment[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    setIsLoading(true)
    setError(null)
    fetchComments(docId)
      .then((list) => {
        if (cancelled) return
        setComments(list)
        markDocRead(docId).catch(() => {})
      })
      .catch((err: Error) => !cancelled && setError(err.message))
      .finally(() => !cancelled && setIsLoading(false))
    return () => {
      cancelled = true
    }
  }, [docId])

  const addComment = useCallback(
    async (text: string, selection: TextRange, body: string) => {
      const anchor = createAnchor(text, selection)
      if (!anchor) throw new Error('Select some text to comment on')
      const created = await postComment(docId, { body, ...anchor })
      setComments((prev) => [...prev, created])
      return created
    },
    [docId],
  )

  const reply = useCallback(
    async (parent: Comment, body: string) => {
      const created = await postComment(docId, { body, parentId: parent.id })
      setComments((prev) => [...prev, created])
    },
    [docId],
  )

  const setStatus = useCallback(async (comment: Comment, status: Comment['status']) => {
    const updated = await patchCommentStatus(comment.id, status)
    setComments((prev) => prev.map((c) => (c.id === updated.id ? updated : c)))
  }, [])

  return { comments, isLoading, error, addComment, reply, setStatus }
}

export type CommentsState = ReturnType<typeof useComments>
