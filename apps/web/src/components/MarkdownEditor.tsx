import { defaultKeymap, history, historyKeymap } from '@codemirror/commands'
import { markdown } from '@codemirror/lang-markdown'
import { EditorState } from '@codemirror/state'
import { drawSelection, EditorView, keymap } from '@codemirror/view'
import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react'
import { commentHighlights, setCommentHighlights } from '../features/comments'
import type { CommentColor, Highlight } from '../features/comments'

export interface Selection {
  from: number
  to: number
}

export type FormatKind = 'bold' | 'italic' | 'code' | 'link' | 'heading' | 'list' | 'quote'

export interface EditorHandle {
  format: (kind: FormatKind) => void
  focus: () => void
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

const WRAPS: Partial<Record<FormatKind, [string, string]>> = {
  bold: ['**', '**'],
  italic: ['_', '_'],
  code: ['`', '`'],
  link: ['[', '](https://)'],
}

const LINE_PREFIX: Partial<Record<FormatKind, string>> = {
  heading: '## ',
  list: '- ',
  quote: '> ',
}

const MarkdownEditor = forwardRef<EditorHandle, Props>(function MarkdownEditor(
  { value, onChange, onSelectionChange, highlights = [], highlightColor = 'yellow', onHighlightClick, jumpTo },
  ref,
) {
  const host = useRef<HTMLDivElement>(null)
  const viewRef = useRef<EditorView | null>(null)
  const onChangeRef = useRef(onChange)
  const onSelectionRef = useRef(onSelectionChange)
  onChangeRef.current = onChange
  onSelectionRef.current = onSelectionChange
  const onHighlightClickRef = useRef(onHighlightClick)
  onHighlightClickRef.current = onHighlightClick

  useImperativeHandle(ref, () => ({
    focus: () => viewRef.current?.focus(),
    format: (kind) => {
      const view = viewRef.current
      if (!view) return
      const { from, to } = view.state.selection.main
      const wrap = WRAPS[kind]
      if (wrap) {
        const selected = view.state.sliceDoc(from, to)
        view.dispatch({
          changes: { from, to, insert: wrap[0] + selected + wrap[1] },
          selection: { anchor: from + wrap[0].length, head: from + wrap[0].length + selected.length },
        })
      } else {
        const prefix = LINE_PREFIX[kind]
        if (!prefix) return
        const line = view.state.doc.lineAt(from)
        view.dispatch({ changes: { from: line.from, insert: prefix } })
      }
      view.focus()
    },
  }))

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
})

export default MarkdownEditor
