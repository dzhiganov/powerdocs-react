import { formatDistanceToNow } from 'date-fns'
import type { Comment } from './types'

export function Avatar({ author }: { author: Comment['author'] }) {
  return (
    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gray-200 text-sm dark:bg-gray-700">
      {author.avatar || author.name.slice(0, 1).toUpperCase()}
    </span>
  )
}

export default function CommentItem({ comment }: { comment: Comment }) {
  return (
    <div className="flex gap-2">
      <Avatar author={comment.author} />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2">
          <span className="text-sm font-medium">{comment.author.name}</span>
          <span className="text-xs text-gray-500">
            {formatDistanceToNow(new Date(comment.createdAt), { addSuffix: true })}
          </span>
        </div>
        <p className="whitespace-pre-wrap break-words text-sm text-gray-700 dark:text-gray-200">{comment.body}</p>
      </div>
    </div>
  )
}
