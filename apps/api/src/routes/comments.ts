import { Router } from 'express'
import { requireAuth } from '../middleware/auth.js'
import { prisma } from '../prisma.js'

export const commentsRouter = Router()
commentsRouter.use(requireAuth)

const authorSelect = { select: { id: true, name: true, avatar: true } }

function ownDoc(docId: number, userId: number) {
  return prisma.doc.findFirst({ where: { id: docId, userId } })
}

commentsRouter.get('/docs/:id/comments', async (req, res) => {
  const docId = Number(req.params.id)
  if (!(await ownDoc(docId, req.userId!))) return res.status(404).json({ error: 'Doc not found' })
  const comments = await prisma.comment.findMany({
    where: { docId },
    orderBy: { createdAt: 'asc' },
    include: { author: authorSelect },
  })
  res.json(comments)
})

commentsRouter.post('/docs/:id/comments', async (req, res) => {
  const docId = Number(req.params.id)
  if (!(await ownDoc(docId, req.userId!))) return res.status(404).json({ error: 'Doc not found' })
  const { body, parentId, anchorQuote, anchorOffset } = req.body ?? {}
  if (!body || !String(body).trim()) return res.status(400).json({ error: 'Write something first' })

  if (parentId) {
    const parent = await prisma.comment.findFirst({ where: { id: Number(parentId), docId, parentId: null } })
    if (!parent) return res.status(400).json({ error: 'Comment to reply to not found' })
  } else if (!anchorQuote) {
    return res.status(400).json({ error: 'Select some text to comment on' })
  }

  const comment = await prisma.comment.create({
    data: {
      docId,
      authorId: req.userId!,
      body: String(body).trim(),
      parentId: parentId ? Number(parentId) : null,
      anchorQuote: parentId ? '' : String(anchorQuote),
      anchorOffset: parentId ? 0 : Number(anchorOffset ?? 0),
    },
    include: { author: authorSelect },
  })
  res.status(201).json(comment)
})

commentsRouter.patch('/comments/:id', async (req, res) => {
  const id = Number(req.params.id)
  const { status } = req.body ?? {}
  if (status !== 'open' && status !== 'resolved') return res.status(400).json({ error: 'Invalid status' })
  const comment = await prisma.comment.findUnique({ where: { id }, include: { doc: true } })
  if (!comment || comment.doc.userId !== req.userId) return res.status(404).json({ error: 'Comment not found' })
  const updated = await prisma.comment.update({ where: { id }, data: { status }, include: { author: authorSelect } })
  res.json(updated)
})

commentsRouter.post('/docs/:id/read', async (req, res) => {
  const docId = Number(req.params.id)
  if (!(await ownDoc(docId, req.userId!))) return res.status(404).json({ error: 'Doc not found' })
  await prisma.docRead.upsert({
    where: { userId_docId: { userId: req.userId!, docId } },
    create: { userId: req.userId!, docId },
    update: { readAt: new Date() },
  })
  res.json({ ok: true })
})
