import cookieParser from 'cookie-parser'
import cors from 'cors'
import express from 'express'
import { config } from './config.js'
import { authRouter } from './routes/auth.js'
import { commentsRouter } from './routes/comments.js'
import { docsRouter } from './routes/docs.js'
import { foldersRouter } from './routes/folders.js'
import { publicRouter } from './routes/public.js'

export const app = express()

app.use(cors({ origin: config.corsOrigin, credentials: true }))
app.use(express.json({ limit: '2mb' }))
app.use(cookieParser())

app.get('/api/health', (_req, res) => res.json({ ok: true }))
app.use('/api/auth', authRouter)
app.use('/api/docs', docsRouter)
app.use('/api/folders', foldersRouter)
app.use('/api', commentsRouter)
app.use('/api/public', publicRouter)

app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err)
  res.status(500).json({ error: 'Something went wrong' })
})

export default app
