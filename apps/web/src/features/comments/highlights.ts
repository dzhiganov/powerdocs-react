import { RangeSetBuilder, StateEffect, StateField } from '@codemirror/state'
import { Decoration, DecorationSet, EditorView } from '@codemirror/view'
import type { CommentColor, Highlight } from './types'

export interface HighlightSet {
  highlights: Highlight[]
  color: CommentColor
}

export const setCommentHighlights = StateEffect.define<HighlightSet>()

const field = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(value, tr) {
    let next = value.map(tr.changes)
    for (const effect of tr.effects) {
      if (!effect.is(setCommentHighlights)) continue
      const builder = new RangeSetBuilder<Decoration>()
      const length = tr.state.doc.length
      const sorted = [...effect.value.highlights].sort((a, b) => a.from - b.from || a.to - b.to)
      for (const h of sorted) {
        if (h.to > length || h.from >= h.to) continue
        const classes = ['cm-comment', `cm-comment-${effect.value.color}`]
        if (h.resolved) classes.push('cm-comment-resolved')
        if (h.active) classes.push('cm-comment-active')
        builder.add(h.from, h.to, Decoration.mark({ class: classes.join(' '), attributes: { 'data-comment-id': String(h.commentId) } }))
      }
      next = builder.finish()
    }
    return next
  },
  provide: (f) => EditorView.decorations.from(f),
})

const colors: Record<CommentColor, string> = {
  yellow: '250, 204, 21',
  blue: '59, 130, 246',
  green: '34, 197, 94',
  pink: '236, 72, 153',
  purple: '168, 85, 247',
}

const theme = EditorView.baseTheme({
  '.cm-comment': { borderRadius: '2px' },
  '.cm-comment-resolved': { opacity: '0.45' },
  ...Object.fromEntries(
    Object.entries(colors).flatMap(([name, rgb]) => [
      [`.cm-comment-${name}`, { backgroundColor: `rgba(${rgb}, 0.28)`, borderBottom: `2px solid rgba(${rgb}, 0.8)` }],
      [`.cm-comment-${name}.cm-comment-active`, { backgroundColor: `rgba(${rgb}, 0.55)` }],
    ]),
  ),
})

export const commentHighlights = [field, theme]
