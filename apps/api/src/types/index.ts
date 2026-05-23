// =============================================
// 足霸電商 — 共用型別定義
// =============================================

export type Env = {
  DB: D1Database
  R2: R2Bucket
  KV: KVNamespace
  ENVIRONMENT: string
  FRONTEND_URL: string
  JWT_SECRET: string
  LINE_CHANNEL_TOKEN: string
  LINE_CHANNEL_SECRET: string
}

export type AdminRole = 'cto' | 'pm' | 'ops' | 'warehouse'

export type OrderStatus =
  | 'pending'    // 待確認
  | 'packing'    // 備貨中
  | 'shipping'   // 出貨中
  | 'completed'  // 已完成
  | 'no_pickup'  // 未取貨
  | 'returned'   // 已退貨

export type ProductStatus = 'draft' | 'active' | 'inactive'

export interface ApiResponse<T = unknown> {
  success: boolean
  data?: T
  error?: string | null
  pagination?: {
    page: number
    limit: number
    total: number
  }
}

export interface JwtPayload {
  sub: string        // admin_users.id
  username: string
  role: AdminRole
  display_name: string
  iat: number
  exp: number
}
