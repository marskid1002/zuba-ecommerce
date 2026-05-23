import { cors } from 'hono/cors'
import type { Env } from '../types'

export function corsMiddleware(env: Env) {
  return cors({
    origin: [
      'http://localhost:3000',
      env.FRONTEND_URL,
    ].filter(Boolean),
    allowHeaders: ['Content-Type', 'Authorization'],
    allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    credentials: true,
  })
}
