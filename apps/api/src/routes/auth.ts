import bcrypt from 'bcryptjs'
import { Router } from 'express'
import jwt from 'jsonwebtoken'
import { config } from '../config.js'
import { requireAuth } from '../middleware/auth.js'
import { prisma } from '../prisma.js'

export const authRouter = Router()

function setSession(res: import('express').Response, userId: number) {
  const token = jwt.sign({ userId }, config.jwtSecret, { expiresIn: '14d' })
  res.cookie('token', token, {
    httpOnly: true,
    sameSite: config.isProd ? 'none' : 'lax',
    secure: config.isProd,
    maxAge: 14 * 24 * 60 * 60 * 1000,
  })
}

const COLORS = ['yellow', 'blue', 'green', 'pink', 'purple']

function publicUser(u: {
  id: number
  email: string
  name: string
  commentColor: string
  avatar: string
  theme: string
  createdAt: Date
}) {
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    commentColor: u.commentColor,
    avatar: u.avatar,
    theme: u.theme,
    createdAt: u.createdAt,
  }
}

authRouter.post('/signup', async (req, res) => {
  const { email, password, name } = req.body ?? {}
  if (!email || !password || password.length < 8) {
    return res.status(400).json({ error: 'Email and a password of at least 8 characters are required' })
  }
  const exists = await prisma.user.findUnique({ where: { email } })
  if (exists) return res.status(409).json({ error: 'This email is already registered' })
  const user = await prisma.user.create({
    data: { email, name: name || email.split('@')[0], passwordHash: await bcrypt.hash(password, 10) },
  })
  setSession(res, user.id)
  res.status(201).json(publicUser(user))
})

authRouter.post('/login', async (req, res) => {
  const { email, password } = req.body ?? {}
  const user = email ? await prisma.user.findUnique({ where: { email } }) : null
  if (!user || !(await bcrypt.compare(password ?? '', user.passwordHash))) {
    return res.status(401).json({ error: 'Wrong email or password' })
  }
  setSession(res, user.id)
  res.json(publicUser(user))
})

authRouter.post('/logout', (_req, res) => {
  res.clearCookie('token')
  res.json({ ok: true })
})

authRouter.get('/me', requireAuth, async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.userId! } })
  if (!user) return res.status(401).json({ error: 'Not logged in' })
  res.json(publicUser(user))
})

authRouter.patch('/settings', requireAuth, async (req, res) => {
  const { commentColor, avatar, theme, name } = req.body ?? {}
  const data: Record<string, string> = {}
  if (commentColor !== undefined) {
    if (!COLORS.includes(commentColor)) return res.status(400).json({ error: 'Unknown colour' })
    data.commentColor = commentColor
  }
  if (avatar !== undefined) {
    if (typeof avatar !== 'string' || [...avatar].length > 4) return res.status(400).json({ error: 'Pick a single emoji' })
    data.avatar = avatar
  }
  if (theme !== undefined) {
    if (theme !== 'light' && theme !== 'dark') return res.status(400).json({ error: 'Unknown theme' })
    data.theme = theme
  }
  if (name !== undefined && String(name).trim()) data.name = String(name).trim()
  const user = await prisma.user.update({ where: { id: req.userId! }, data })
  res.json(publicUser(user))
})
