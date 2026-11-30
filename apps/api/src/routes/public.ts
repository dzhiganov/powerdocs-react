import { Router } from 'express'
import { prisma } from '../prisma.js'

export const publicRouter = Router()

publicRouter.get('/:slug', async (req, res) => {
  const doc = await prisma.doc.findFirst({
    where: { slug: req.params.slug, published: true },
    include: { user: { select: { name: true } } },
  })
  if (!doc) return res.status(404).json({ error: 'This page does not exist or is not published' })
  res.json({
    title: doc.title,
    content: doc.content,
    updatedAt: doc.updatedAt,
    author: doc.user.name,
  })
})
