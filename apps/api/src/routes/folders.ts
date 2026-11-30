import { Router } from 'express'
import { requireAuth } from '../middleware/auth.js'
import { prisma } from '../prisma.js'

export const foldersRouter = Router()
foldersRouter.use(requireAuth)

foldersRouter.get('/', async (req, res) => {
  const folders = await prisma.folder.findMany({ where: { userId: req.userId }, orderBy: { name: 'asc' } })
  res.json(folders.map((f) => ({ id: f.id, name: f.name })))
})

foldersRouter.post('/', async (req, res) => {
  const name = String(req.body?.name ?? '').trim()
  if (!name) return res.status(400).json({ error: 'Name is required' })
  const folder = await prisma.folder.create({ data: { name, userId: req.userId! } })
  res.status(201).json({ id: folder.id, name: folder.name })
})

foldersRouter.patch('/:id', async (req, res) => {
  const id = Number(req.params.id)
  const name = String(req.body?.name ?? '').trim()
  if (!name) return res.status(400).json({ error: 'Name is required' })
  const result = await prisma.folder.updateMany({ where: { id, userId: req.userId }, data: { name } })
  if (!result.count) return res.status(404).json({ error: 'Folder not found' })
  res.json({ id, name })
})

// docs in the folder are kept, they just lose their folder (onDelete: SetNull)
foldersRouter.delete('/:id', async (req, res) => {
  const id = Number(req.params.id)
  const result = await prisma.folder.deleteMany({ where: { id, userId: req.userId } })
  if (!result.count) return res.status(404).json({ error: 'Folder not found' })
  res.json({ ok: true })
})
