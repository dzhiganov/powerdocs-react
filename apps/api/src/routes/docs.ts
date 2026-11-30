import { Router } from 'express'
import { requireAuth } from '../middleware/auth.js'
import { prisma } from '../prisma.js'
import { makeSlug } from '../slug.js'

export const docsRouter = Router()
docsRouter.use(requireAuth)

function toDoc(d: {
  id: number
  title: string
  content: string
  folderId: number | null
  published: boolean
  slug: string | null
  createdAt: Date
  updatedAt: Date
}) {
  return {
    id: d.id,
    title: d.title,
    content: d.content,
    folderId: d.folderId,
    published: d.published,
    slug: d.slug,
    createdAt: d.createdAt,
    updatedAt: d.updatedAt,
  }
}

docsRouter.get('/', async (req, res) => {
  const docs = await prisma.doc.findMany({
    where: { userId: req.userId },
    orderBy: { updatedAt: 'desc' },
    include: { reads: { where: { userId: req.userId } } },
  })
  // comments from other people that are newer than the last time this doc was opened
  const unread = await Promise.all(
    docs.map((d) =>
      prisma.comment.count({
        where: {
          docId: d.id,
          authorId: { not: req.userId },
          ...(d.reads[0] ? { createdAt: { gt: d.reads[0].readAt } } : {}),
        },
      }),
    ),
  )
  res.json(docs.map((d, i) => ({ ...toDoc(d), unreadComments: unread[i] })))
})

docsRouter.post('/', async (req, res) => {
  const { title, content, folderId } = req.body ?? {}
  const doc = await prisma.doc.create({
    data: {
      title: title || 'Untitled',
      content: content ?? '',
      folderId: folderId ?? null,
      userId: req.userId!,
      revisions: { create: { title: title || 'Untitled', content: content ?? '' } },
    },
  })
  res.status(201).json(toDoc(doc))
})

docsRouter.get('/:id', async (req, res) => {
  const doc = await prisma.doc.findFirst({ where: { id: Number(req.params.id), userId: req.userId } })
  if (!doc) return res.status(404).json({ error: 'Doc not found' })
  res.json(toDoc(doc))
})

docsRouter.put('/:id', async (req, res) => {
  const id = Number(req.params.id)
  const { title, content, folderId } = req.body ?? {}
  const existing = await prisma.doc.findFirst({ where: { id, userId: req.userId } })
  if (!existing) return res.status(404).json({ error: 'Doc not found' })
  const nextTitle = title ?? existing.title
  const nextContent = content ?? existing.content
  const doc = await prisma.doc.update({
    where: { id },
    data: { title: nextTitle, content: nextContent, folderId: folderId ?? null },
  })
  // every save that changes something is a revision (a full snapshot)
  if (nextTitle !== existing.title || nextContent !== existing.content) {
    await prisma.revision.create({ data: { docId: id, title: nextTitle, content: nextContent } })
  }
  res.json(toDoc(doc))
})

docsRouter.delete('/:id', async (req, res) => {
  const result = await prisma.doc.deleteMany({ where: { id: Number(req.params.id), userId: req.userId } })
  if (!result.count) return res.status(404).json({ error: 'Doc not found' })
  res.json({ ok: true })
})

docsRouter.get('/:id/revisions', async (req, res) => {
  const id = Number(req.params.id)
  const doc = await prisma.doc.findFirst({ where: { id, userId: req.userId } })
  if (!doc) return res.status(404).json({ error: 'Doc not found' })
  const revisions = await prisma.revision.findMany({
    where: { docId: id },
    orderBy: { createdAt: 'desc' },
    take: 100,
    select: { id: true, docId: true, title: true, createdAt: true },
  })
  res.json(revisions)
})

docsRouter.get('/:id/revisions/:revisionId', async (req, res) => {
  const id = Number(req.params.id)
  const doc = await prisma.doc.findFirst({ where: { id, userId: req.userId } })
  if (!doc) return res.status(404).json({ error: 'Doc not found' })
  const revision = await prisma.revision.findFirst({ where: { id: Number(req.params.revisionId), docId: id } })
  if (!revision) return res.status(404).json({ error: 'Revision not found' })
  res.json(revision)
})

docsRouter.post('/:id/publish', async (req, res) => {
  const id = Number(req.params.id)
  const existing = await prisma.doc.findFirst({ where: { id, userId: req.userId } })
  if (!existing) return res.status(404).json({ error: 'Doc not found' })
  const doc = await prisma.doc.update({
    where: { id },
    data: { published: true, slug: existing.slug ?? makeSlug(existing.title) },
  })
  res.json(toDoc(doc))
})

docsRouter.post('/:id/unpublish', async (req, res) => {
  const id = Number(req.params.id)
  const result = await prisma.doc.updateMany({ where: { id, userId: req.userId }, data: { published: false } })
  if (!result.count) return res.status(404).json({ error: 'Doc not found' })
  const doc = await prisma.doc.findUniqueOrThrow({ where: { id } })
  res.json(toDoc(doc))
})
