import { format, formatDistanceToNow } from 'date-fns'

export function formatDate(date: string | Date) {
  return format(new Date(date), 'MMM d, yyyy')
}

export function formatDateTime(date: string | Date) {
  return format(new Date(date), 'MMM d, yyyy HH:mm')
}

export function timeAgo(date: string | Date) {
  return formatDistanceToNow(new Date(date), { addSuffix: true })
}

export function slugify(text: string) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function countWords(text: string) {
  const words = text.trim().match(/\S+/g)
  return words ? words.length : 0
}

// first readable line of a markdown doc, for list excerpts
export function excerpt(markdown: string, max = 120) {
  const line = markdown
    .split('\n')
    .map((l) => l.replace(/^#+\s*/, '').replace(/[*_`>[\]]/g, '').trim())
    .find((l) => l.length > 0)
  if (!line) return ''
  return line.length > max ? line.slice(0, max - 1) + '…' : line
}

export function getCookie(name: string) {
  const match = document.cookie.split('; ').find((c) => c.startsWith(name + '='))
  return match ? decodeURIComponent(match.split('=')[1]) : null
}

export function setCookie(name: string, value: string, days = 365) {
  const expires = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toUTCString()
  document.cookie = `${name}=${encodeURIComponent(value)}; expires=${expires}; path=/`
}
