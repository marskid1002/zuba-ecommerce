import { Hono } from 'hono'
import type { Env } from '../types'
import { ok, err, notFound, forbidden } from '../lib/response'

const customers = new Hono<{ Bindings: Env }>()

// GET /admin/customers — 客戶列表
customers.get('/', async (c) => {
  const { keyword, blacklisted, page = '1', limit = '20' } = c.req.query()
  const offset = (parseInt(page) - 1) * parseInt(limit)
  const params: (string | number)[] = []

  let where = 'WHERE 1=1'
  if (keyword) { where += ' AND phone LIKE ?'; params.push(`%${keyword}%`) }
  if (blacklisted !== undefined) { where += ' AND is_blacklisted = ?'; params.push(blacklisted === '1' ? 1 : 0) }

  const { results } = await c.env.DB.prepare(
    `SELECT id, phone, name, order_count, no_pickup_count, is_blacklisted, blacklisted_at
     FROM customers ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`
  ).bind(...params, parseInt(limit), offset).all()

  const count = await c.env.DB.prepare(
    `SELECT COUNT(*) as total FROM customers ${where}`
  ).bind(...params).first<{ total: number }>()

  return ok(results, { page: parseInt(page), limit: parseInt(limit), total: count?.total ?? 0 })
})

// GET /admin/customers/:id — 客戶詳情
customers.get('/:id', async (c) => {
  const id = c.req.param('id')
  const customer = await c.env.DB.prepare(
    `SELECT * FROM customers WHERE id = ?`
  ).bind(id).first()
  if (!customer) return notFound('客戶')

  const { results: orders } = await c.env.DB.prepare(
    `SELECT id, total_amount, status, created_at FROM orders WHERE customer_id = ? ORDER BY created_at DESC LIMIT 10`
  ).bind(id).all()

  return ok({ ...customer, recent_orders: orders })
})

// POST /admin/customers/:id/blacklist — 手動加黑名單
customers.post('/:id/blacklist', async (c) => {
  const id = c.req.param('id')
  const { reason } = await c.req.json<{ reason: string }>()
  const adminId = c.get('jwtPayload')?.sub

  if (!reason) return err('請填寫黑名單原因')

  await c.env.DB.prepare(
    `UPDATE customers SET is_blacklisted = 1, blacklist_reason = ?, blacklisted_by = ?, blacklisted_at = CURRENT_TIMESTAMP WHERE id = ?`
  ).bind(reason, adminId, id).run()

  return ok({ id, blacklisted: true })
})

// DELETE /admin/customers/:id/blacklist — 解除黑名單（僅 CTO）
customers.delete('/:id/blacklist', async (c) => {
  const role = c.get('jwtPayload')?.role
  if (role !== 'cto') return forbidden()

  const id = c.req.param('id')
  await c.env.DB.prepare(
    `UPDATE customers SET is_blacklisted = 0, blacklist_reason = NULL, blacklisted_by = NULL, blacklisted_at = NULL WHERE id = ?`
  ).bind(id).run()

  return ok({ id, blacklisted: false })
})

export default customers
