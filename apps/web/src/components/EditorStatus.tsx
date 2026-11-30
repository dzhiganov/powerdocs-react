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
