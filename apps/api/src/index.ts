import { Hono } from 'hono'
import { logger } from 'hono/logger'
import type { Env } from './types'
import { corsMiddleware } from './middleware/cors'
import products from './routes/products'
import orders from './routes/orders'
import customers from './routes/customers'
import revenue from './routes/revenue'
import settings from './routes/settings'

const app = new Hono<{ Bindings: Env }>()

// ── 全域 Middleware ──────────────────────────
app.use('*', logger())
app.use('*', async (c, next) => {
  const cors = corsMiddleware(c.env)
  return cors(c, next)
})

// ── 健康檢查 ─────────────────────────────────
app.get('/', (c) => c.json({ status: 'ok', service: '足霸 API', version: '1.0.0' }))

// ── 前台路由（無需認證）──────────────────────
app.route('/api/v1/products', products)
app.route('/api/v1/orders', orders)
app.get('/api/v1/banners', (c) => settings.fetch(
  new Request(c.req.url.replace('/api/v1/banners', '/api/v1/settings/banners/public')), c.env as unknown as RequestInit
))

// ── 後台路由（需要認證，TODO: 加上 authMiddleware）──
app.route('/api/v1/admin/products', products)
app.route('/api/v1/admin/orders', orders)
app.route('/api/v1/admin/customers', customers)
app.route('/api/v1/admin/revenue', revenue)
app.route('/api/v1/admin/settings', settings)

// ── LINE Webhook ─────────────────────────────
app.post('/api/v1/webhook/line', async (c) => {
  // TODO: 驗 LINE signature，解析事件
  const body = await c.req.json()
  console.log('LINE webhook:', JSON.stringify(body))
  return c.json({ status: 'received' })
})

// ── 404 Handler ──────────────────────────────
app.notFound((c) => c.json({ success: false, error: 'API 路徑不存在' }, 404))
app.onError((err, c) => {
  console.error(err)
  return c.json({ success: false, error: '伺服器錯誤' }, 500)
})

export default app
