import { randomBytes } from 'node:crypto'

export function makeSlug(title: string) {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 50)
  return `${base || 'doc'}-${randomBytes(3).toString('hex')}`
}
