import { Router } from 'express'
import { requireAuth } from '../middleware/auth.js'
import { prisma } from '../prisma.js'

export const docsRouter = Router()
docsRouter.use(requireAuth)

function toDoc(d: {
  id: number
  title: string
  content: string
  folderId: number | null
  createdAt: Date
  updatedAt: Date
}) {
  return {
    id: d.id,
    title: d.title,
    content: d.content,
    folderId: d.folderId,
    createdAt: d.createdAt,
    updatedAt: d.updatedAt,
  }
}

docsRouter.get('/', async (req, res) => {
  const docs = await prisma.doc.findMany({
    where: { userId: req.userId },
    orderBy: { updatedAt: 'desc' },
  })
  res.json(docs.map(toDoc))
})

docsRouter.post('/', async (req, res) => {
  const { title, content, folderId } = req.body ?? {}
  const doc = await prisma.doc.create({
    data: {
      title: title || 'Untitled',
      content: content ?? '',
      folderId: folderId ?? null,
      userId: req.userId!,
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
  const doc = await prisma.doc.update({
    where: { id },
    data: { title: title ?? existing.title, content: content ?? existing.content, folderId: folderId ?? null },
  })
  res.json(toDoc(doc))
})

docsRouter.delete('/:id', async (req, res) => {
  const result = await prisma.doc.deleteMany({ where: { id: Number(req.params.id), userId: req.userId } })
  if (!result.count) return res.status(404).json({ error: 'Doc not found' })
  res.json({ ok: true })
})
