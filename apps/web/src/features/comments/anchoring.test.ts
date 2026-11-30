import { describe, expect, it } from 'vitest'
import type { Comment } from '../../types'
import { buildHighlights, buildThreads, createAnchor, isOrphaned, locate } from './anchoring'

const TEXT = 'We cache everything forever. Then we regret it.'

function comment(over: Partial<Comment> = {}): Comment {
  return {
    id: 1,
    docId: 1,
    parentId: null,
    body: 'Too long?',
    anchorQuote: 'forever',
    anchorOffset: TEXT.indexOf('forever'),
    status: 'open',
    createdAt: '2026-11-30T10:00:00.000Z',
    author: { id: 1, name: 'Demo' },
    ...over,
  }
}

describe('createAnchor', () => {
  it('stores the selected text and where it starts', () => {
    expect(createAnchor(TEXT, { from: 20, to: 27 })).toEqual({ anchorQuote: 'forever', anchorOffset: 20 })
  })

  it('accepts a backwards selection', () => {
    expect(createAnchor(TEXT, { from: 27, to: 20 })?.anchorQuote).toBe('forever')
  })

  it('refuses an empty or whitespace selection', () => {
    expect(createAnchor(TEXT, { from: 5, to: 5 })).toBeNull()
    expect(createAnchor('a   b', { from: 1, to: 4 })).toBeNull()
  })
})

describe('locate', () => {
  it('finds the quote at its offset', () => {
    expect(locate(TEXT, comment())).toEqual({ from: 20, to: 27 })
  })

  it('follows the quote when text is added before it', () => {
    const moved = `Heads up: ${TEXT}`
    expect(locate(moved, comment())).toEqual({ from: 30, to: 37 })
  })

  it('picks the occurrence closest to the old offset', () => {
    const text = 'forever and ever and forever'
    expect(locate(text, comment({ anchorOffset: 20 }))).toEqual({ from: 21, to: 28 })
  })

  it('returns null when the quote is gone', () => {
    expect(locate(TEXT.replace('forever', 'for a while'), comment())).toBeNull()
  })
})

describe('orphans', () => {
  it('marks a comment whose quote is gone as orphaned', () => {
    expect(isOrphaned(TEXT, comment())).toBe(false)
    expect(isOrphaned('Nothing left here.', comment())).toBe(true)
  })

  it('never marks a reply as orphaned', () => {
    expect(isOrphaned('Nothing left here.', comment({ id: 2, parentId: 1, anchorQuote: '' }))).toBe(false)
  })

  it('groups replies under their thread and flags the orphaned ones', () => {
    const comments = [comment(), comment({ id: 2, parentId: '1', anchorQuote: '' }), comment({ id: 3, anchorQuote: 'gone' })]
    const threads = buildThreads(TEXT, comments)
    expect(threads).toHaveLength(2)
    expect(threads[0].replies.map((r) => r.id)).toEqual([2])
    expect(threads.map((t) => t.orphaned)).toEqual([false, true])
  })
})

describe('buildHighlights', () => {
  it('draws only located comment threads', () => {
    const comments = [comment(), comment({ id: 2, anchorQuote: 'gone' }), comment({ id: 3, parentId: 1 })]
    expect(buildHighlights(TEXT, comments, 1)).toEqual([
      { from: 20, to: 27, commentId: 1, resolved: false, active: true },
    ])
  })
})
