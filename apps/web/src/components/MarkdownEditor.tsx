import { defaultKeymap, history, historyKeymap } from '@codemirror/commands'
import { markdown } from '@codemirror/lang-markdown'
import { EditorState } from '@codemirror/state'
import { drawSelection, EditorView, keymap } from '@codemirror/view'
import { useEffect, useRef } from 'react'
import { commentHighlights, setCommentHighlights } from '../features/comments'
import type { CommentColor, Highlight } from '../features/comments'

export interface Selection {
  from: number
  to: number
}

interface Props {
  value: string
  onChange: (value: string) => void
  onSelectionChange?: (selection: Selection) => void
  highlights?: Highlight[]
  highlightColor?: CommentColor
  onHighlightClick?: (commentId: string) => void
  // scrolls to a range; the nonce lets the same range be jumped to twice
  jumpTo?: (Selection & { nonce: number }) | null
}

export default function MarkdownEditor({
  value,
  onChange,
  onSelectionChange,
  highlights = [],
  highlightColor = 'yellow',
  onHighlightClick,
  jumpTo,
}: Props) {
  const host = useRef<HTMLDivElement>(null)
  const viewRef = useRef<EditorView | null>(null)
  const onChangeRef = useRef(onChange)
  const onSelectionRef = useRef(onSelectionChange)
  onChangeRef.current = onChange
  onSelectionRef.current = onSelectionChange
  const onHighlightClickRef = useRef(onHighlightClick)
  onHighlightClickRef.current = onHighlightClick

  useEffect(() => {
    if (!host.current) return
    const view = new EditorView({
      parent: host.current,
      state: EditorState.create({
        doc: value,
        extensions: [
          history(),
          drawSelection(),
          keymap.of([...defaultKeymap, ...historyKeymap]),
          markdown(),
          EditorView.lineWrapping,
          commentHighlights,
          EditorView.domEventHandlers({
            click: (event) => {
              const el = (event.target as HTMLElement).closest('[data-comment-id]')
              const id = el?.getAttribute('data-comment-id')
              if (id) onHighlightClickRef.current?.(id)
            },
          }),
          EditorView.theme({
            '&': { height: '100%', backgroundColor: 'transparent', color: 'inherit' },
            '.cm-content': { fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: '14px', padding: '16px 0' },
            '.cm-scroller': { overflow: 'auto' },
            '&.cm-focused': { outline: 'none' },
            '.cm-cursor': { borderLeftColor: 'currentColor' },
          }),
          EditorView.updateListener.of((update) => {
            if (update.docChanged) onChangeRef.current(update.state.doc.toString())
            if (update.selectionSet || update.docChanged) {
              const { from, to } = update.state.selection.main
              onSelectionRef.current?.({ from, to })
            }
          }),
        ],
      }),
    })
    viewRef.current = view
    return () => view.destroy()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // the value can change from outside (loading the doc, restoring a revision)
  useEffect(() => {
    const view = viewRef.current
    if (!view) return
    const current = view.state.doc.toString()
    if (current !== value) {
      view.dispatch({ changes: { from: 0, to: current.length, insert: value } })
    }
  }, [value])

  useEffect(() => {
    viewRef.current?.dispatch({ effects: setCommentHighlights.of({ highlights, color: highlightColor }) })
  }, [highlights, highlightColor, value])

  useEffect(() => {
    const view = viewRef.current
    if (!view || !jumpTo) return
    const to = Math.min(jumpTo.to, view.state.doc.length)
    view.dispatch({ effects: EditorView.scrollIntoView(Math.min(jumpTo.from, to), { y: 'center' }) })
  }, [jumpTo])

  return <div ref={host} className="h-full min-h-[480px]" />
}
