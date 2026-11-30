import type { Comment, Highlight, TextRange, Thread } from './types'

const MAX_QUOTE = 400

type Anchor = Pick<Comment, 'anchorQuote' | 'anchorOffset'>

/** The quote and offset to store for a comment on the selected text. */
export function createAnchor(text: string, selection: TextRange): Anchor | null {
  const from = Math.max(0, Math.min(selection.from, selection.to))
  const to = Math.min(text.length, Math.max(selection.from, selection.to))
  const quote = text.slice(from, to)
  if (!quote.trim()) return null
  return { anchorQuote: quote.slice(0, MAX_QUOTE), anchorOffset: from }
}

/**
 * Where the quoted text is now. The stored offset is tried first; if the
 * text around it changed, the occurrence closest to the old offset wins.
 * Null when the quote is not in the text any more.
 */
export function locate(text: string, anchor: Anchor): TextRange | null {
  const { anchorQuote: quote, anchorOffset: offset } = anchor
  if (!quote) return null
  if (text.startsWith(quote, offset)) return { from: offset, to: offset + quote.length }

  let best = -1
  let index = text.indexOf(quote)
  while (index !== -1) {
    if (best === -1 || Math.abs(index - offset) < Math.abs(best - offset)) best = index
    index = text.indexOf(quote, index + 1)
  }
  return best === -1 ? null : { from: best, to: best + quote.length }
}

export function isOrphaned(text: string, comment: Comment): boolean {
  if (comment.parentId != null) return false
  return locate(text, comment) === null
}

export function buildThreads(text: string, comments: Comment[]): Thread[] {
  const roots = comments.filter((c) => c.parentId == null)
  return roots.map((root) => ({
    root,
    replies: comments.filter((c) => c.parentId != null && String(c.parentId) === String(root.id)),
    orphaned: isOrphaned(text, root),
  }))
}

export function buildHighlights(text: string, comments: Comment[], activeId: Comment['id'] | null): Highlight[] {
  const highlights: Highlight[] = []
  for (const comment of comments) {
    if (comment.parentId != null) continue
    const range = locate(text, comment)
    if (!range) continue
    highlights.push({
      ...range,
      commentId: comment.id,
      resolved: comment.status === 'resolved',
      active: activeId != null && String(activeId) === String(comment.id),
    })
  }
  return highlights
}
