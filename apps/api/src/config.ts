import 'dotenv/config'

export const config = {
  port: Number(process.env.PORT ?? 4300),
  jwtSecret: process.env.JWT_SECRET ?? 'dev-secret',
  corsOrigin: process.env.CORS_ORIGIN ?? 'http://localhost:5273',
  isProd: process.env.NODE_ENV === 'production',
}
