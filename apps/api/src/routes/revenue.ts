import { Hono } from 'hono'
import type { Env } from '../types'
import { ok, err } from '../lib/response'

const revenue = new Hono<{ Bindings: Env }>()

// GET /admin/revenue?date=YYYY-MM-DD — 單日營收
revenue.get('/', async (c) => {
  const date = c.req.query('date') ?? new Date().toISOString().slice(0, 10)

  // 確保 daily_revenue 有這天的資料
  await c.env.DB.prepare(
    `INSERT OR IGNORE INTO daily_revenue (date) VALUES (?)`
  ).bind(date).run()

  // 從訂單即時計算（確保準確）
  const stats = await c.env.DB.prepare(
    `SELECT
       COUNT(*) as total_orders,
       COALESCE(SUM(CASE WHEN status = 'completed' THEN total_amount ELSE 0 END), 0) as gross_amount,
       COALESCE(SUM(CASE WHEN status = 'returned'  THEN total_amount ELSE 0 END), 0) as refund_amount,
       COALESCE(SUM(CASE WHEN status = 'completed' THEN total_amount ELSE 0 END), 0)
       - COALESCE(SUM(CASE WHEN status = 'returned' THEN total_amount ELSE 0 END), 0) as net_amount
     FROM orders WHERE DATE(created_at) = ?`
  ).bind(date).first()

  const statusBreakdown = await c.env.DB.prepare(
    `SELECT status, COUNT(*) as count FROM orders WHERE DATE(created_at) = ? GROUP BY status`
  ).bind(date).all()

  return ok({ date, ...stats, status_breakdown: statusBreakdown.results })
})

// GET /admin/revenue/range?start=&end= — 區間趨勢
revenue.get('/range', async (c) => {
  const { start, end } = c.req.query()
  if (!start || !end) return err('請提供 start 和 end 日期')

  const { results } = await c.env.DB.prepare(
    `SELECT
       DATE(created_at) as date,
       COUNT(*) as total_orders,
       COALESCE(SUM(CASE WHEN status = 'completed' THEN total_amount ELSE 0 END), 0) as gross_amount,
       COALESCE(SUM(CASE WHEN status = 'returned'  THEN total_amount ELSE 0 END), 0) as refund_amount,
       COALESCE(SUM(CASE WHEN status = 'completed' THEN total_amount ELSE 0 END), 0)
       - COALESCE(SUM(CASE WHEN status = 'returned' THEN total_amount ELSE 0 END), 0) as net_amount
     FROM orders WHERE DATE(created_at) BETWEEN ? AND ?
     GROUP BY DATE(created_at) ORDER BY date ASC`
  ).bind(start, end).all()

  return ok(results)
})

export default revenue
