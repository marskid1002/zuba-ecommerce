import type { Context, Next } from 'hono'
import type { Env, JwtPayload, AdminRole } from '../types'
import { unauthorized, forbidden } from '../lib/response'

// 簡易 JWT 驗證（實際用 hono/jwt 或 jose）
export async function authMiddleware(c: Context<{ Bindings: Env }>, next: Next) {
  const authHeader = c.req.header('Authorization')
  if (!authHeader?.startsWith('Bearer ')) {
    return unauthorized()
  }

  const token = authHeader.slice(7)
  try {
    // TODO: 用 jose 解 JWT
    // const payload = await jwtVerify(token, c.env.JWT_SECRET)
    // c.set('jwtPayload', payload)
    await next()
  } catch {
    return unauthorized()
  }
}

// 角色權限檢查
export function requireRole(...roles: AdminRole[]) {
  return async (c: Context, next: Next) => {
    const payload = c.get('jwtPayload') as JwtPayload
    if (!roles.includes(payload?.role)) {
      return forbidden()
    }
    await next()
  }
}
