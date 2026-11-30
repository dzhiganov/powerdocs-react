import type { Doc } from '../types'
import { countWords, timeAgo } from '../utils'

export function DocMeta({ doc }: { doc: Doc }) {
  const words = doc.wordCount ?? countWords(doc.content)
  return (
    <span className="text-xs text-gray-500 dark:text-gray-400">
      {words} {words === 1 ? 'word' : 'words'} · updated {timeAgo(doc.updatedAt)}
    </span>
  )
}

interface SaveIndicatorProps {
  isSaving: boolean
  isDirty: boolean
  hasError: boolean
  savedAt: Date | null
}

export function SaveIndicator({ isSaving, isDirty, hasError, savedAt }: SaveIndicatorProps) {
  let text = 'Saved'
  let color = 'text-gray-500 dark:text-gray-400'
  if (hasError) {
    text = 'Save failed, retrying on next change'
    color = 'text-red-600'
  } else if (isSaving) {
    text = 'Saving...'
  } else if (isDirty) {
    text = 'Unsaved changes'
    color = 'text-amber-600'
  } else if (savedAt) {
    text = `Saved at ${savedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
  }
  return (
    <span className={`text-xs ${color}`} data-testid="save-indicator">
      {text}
    </span>
  )
}
