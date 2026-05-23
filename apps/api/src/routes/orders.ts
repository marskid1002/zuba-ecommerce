import { Hono } from 'hono'
import type { Env, OrderStatus } from '../types'
import { ok, created, err, notFound, forbidden } from '../lib/response'
import { generateOrderId } from '../lib/id'

const orders = new Hono<{ Bindings: Env }>()

// POST /orders — 前台建立訂單
orders.post('/', async (c) => {
  const body = await c.req.json<{
    receiver_name: string
    receiver_phone: string
    receiver_address: string
    note?: string
    items: Array<{ product_id: string; size: string; quantity: number }>
    idempotency_key: string
  }>()

  const { receiver_name, receiver_phone, receiver_address, note, items, idempotency_key } = body

  // 基本驗證
  if (!receiver_name || !receiver_phone || !receiver_address || !items?.length) {
    return err('請填寫完整資料')
  }
  if (!/^09\d{8}$/.test(receiver_phone)) {
    return err('手機號碼格式不正確')
  }

  // 防重複建單
  const existing = await c.env.DB.prepare(
    `SELECT id FROM orders WHERE idempotency_key = ?`
  ).bind(idempotency_key).first()
  if (existing) return ok({ order_id: (existing as { id: string }).id }) // 冪等回傳

  // 黑名單檢查
  const customer = await c.env.DB.prepare(
    `SELECT id, is_blacklisted FROM customers WHERE phone = ?`
  ).bind(receiver_phone).first<{ id: string; is_blacklisted: number }>()

  if (customer?.is_blacklisted) {
    return err('此手機號碼無法完成訂購，請聯繫 LINE 客服', 403)
  }

  // 計算總額
  let totalAmount = 0
  const itemDetails = []
  for (const item of items) {
    const product = await c.env.DB.prepare(
      `SELECT id, name, price FROM products WHERE id = ? AND status = 'active'`
    ).bind(item.product_id).first<{ id: string; name: string; price: number }>()

    if (!product) return err(`商品不存在：${item.product_id}`)
    const subtotal = product.price * item.quantity
    totalAmount += subtotal
    itemDetails.push({ ...item, product_name: product.name, unit_price: product.price, subtotal })
  }

  const orderId = generateOrderId()

  // 確保客戶存在
  let customerId = customer?.id
  if (!customerId) {
    const newCustomerId = crypto.randomUUID().replace(/-/g, '').slice(0, 16)
    await c.env.DB.prepare(
      `INSERT INTO customers (id, phone, name, default_address) VALUES (?, ?, ?, ?)`
    ).bind(newCustomerId, receiver_phone, receiver_name, receiver_address).run()
    customerId = newCustomerId
  }

  // 建立訂單
  await c.env.DB.prepare(
    `INSERT INTO orders (id, customer_id, receiver_name, receiver_phone, receiver_address, total_amount, note, idempotency_key)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).bind(orderId, customerId, receiver_name, receiver_phone, receiver_address, totalAmount, note ?? '', idempotency_key).run()

  // 建立訂單明細
  for (const item of itemDetails) {
    const itemId = crypto.randomUUID().replace(/-/g, '').slice(0, 16)
    await c.env.DB.prepare(
      `INSERT INTO order_items (id, order_id, product_id, product_name, size, quantity, unit_price, subtotal)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(itemId, orderId, item.product_id, item.product_name, item.size, item.quantity, item.unit_price, item.subtotal).run()
  }

  // 更新客戶訂單數
  await c.env.DB.prepare(
    `UPDATE customers SET order_count = order_count + 1 WHERE id = ?`
  ).bind(customerId).run()

  return created({ order_id: orderId, total_amount: totalAmount })
})

// GET /orders/query — 前台查詢訂單
orders.get('/query', async (c) => {
  const { phone, order_id } = c.req.query()
  if (!phone && !order_id) return err('請提供手機號碼或訂單編號')

  if (order_id) {
    const order = await c.env.DB.prepare(
      `SELECT o.id, o.receiver_name, o.total_amount, o.status, o.created_at,
              json_group_array(json_object('name', oi.product_name, 'size', oi.size, 'quantity', oi.quantity)) as items
       FROM orders o
       LEFT JOIN order_items oi ON oi.order_id = o.id
       WHERE o.id = ?
       GROUP BY o.id`
    ).bind(order_id).first()
    if (!order) return notFound('訂單')
    return ok(order)
  }

  const { results } = await c.env.DB.prepare(
    `SELECT o.id, o.receiver_name, o.total_amount, o.status, o.created_at
     FROM orders o WHERE o.receiver_phone = ?
     ORDER BY o.created_at DESC LIMIT 5`
  ).bind(phone).all()
  return ok(results)
})

// GET /admin/orders — 後台訂單列表
orders.get('/admin', async (c) => {
  const { status, start, end, keyword, page = '1', limit = '20' } = c.req.query()
  const offset = (parseInt(page) - 1) * parseInt(limit)
  const params: (string | number)[] = []

  let where = 'WHERE 1=1'
  if (status) { where += ' AND o.status = ?'; params.push(status) }
  if (start) { where += ' AND DATE(o.created_at) >= ?'; params.push(start) }
  if (end) { where += ' AND DATE(o.created_at) <= ?'; params.push(end) }
  if (keyword) { where += ' AND (o.receiver_phone LIKE ? OR o.receiver_name LIKE ?)'; params.push(`%${keyword}%`, `%${keyword}%`) }

  const { results } = await c.env.DB.prepare(
    `SELECT o.id, o.receiver_name, o.receiver_phone, o.total_amount, o.status, o.created_at
     FROM orders o ${where} ORDER BY o.created_at DESC LIMIT ? OFFSET ?`
  ).bind(...params, parseInt(limit), offset).all()

  const count = await c.env.DB.prepare(
    `SELECT COUNT(*) as total FROM orders o ${where}`
  ).bind(...params).first<{ total: number }>()

  return ok(results, { page: parseInt(page), limit: parseInt(limit), total: count?.total ?? 0 })
})

// PATCH /admin/orders/:id/status — 後台修改訂單狀態
orders.patch('/admin/:id/status', async (c) => {
  const id = c.req.param('id')
  const { status, note } = await c.req.json<{ status: OrderStatus; note?: string }>()
  const adminRole = c.get('jwtPayload')?.role

  // 倉管只能改特定狀態
  const warehouseAllowed: OrderStatus[] = ['packing', 'shipping', 'completed', 'no_pickup']
  if (adminRole === 'warehouse' && !warehouseAllowed.includes(status)) {
    return forbidden()
  }

  const order = await c.env.DB.prepare(
    `SELECT * FROM orders WHERE id = ?`
  ).bind(id).first<{ id: string; receiver_phone: string; total_amount: number; status: string }>()
  if (!order) return notFound('訂單')

  await c.env.DB.prepare(
    `UPDATE orders SET status = ?, note = COALESCE(?, note), updated_at = CURRENT_TIMESTAMP WHERE id = ?`
  ).bind(status, note ?? null, id).run()

  // 未取貨 → 計數 +1，>=3 自動黑名單
  if (status === 'no_pickup') {
    await c.env.DB.prepare(
      `UPDATE customers SET no_pickup_count = no_pickup_count + 1 WHERE phone = ?`
    ).bind(order.receiver_phone).run()

    const cust = await c.env.DB.prepare(
      `SELECT id, no_pickup_count FROM customers WHERE phone = ?`
    ).bind(order.receiver_phone).first<{ id: string; no_pickup_count: number }>()

    if (cust && cust.no_pickup_count >= 3) {
      await c.env.DB.prepare(
        `UPDATE customers SET is_blacklisted = 1, blacklist_reason = '未取貨超過3次自動鎖定', blacklisted_at = CURRENT_TIMESTAMP WHERE id = ?`
      ).bind(cust.id).run()
    }
  }

  // 退貨 → 扣減當日營收
  if (status === 'returned' && order.status !== 'returned') {
    const today = new Date().toISOString().slice(0, 10)
    await c.env.DB.prepare(
      `UPDATE daily_revenue SET refund_amount = refund_amount + ?, net_amount = net_amount - ?, updated_at = CURRENT_TIMESTAMP
       WHERE date = ?`
    ).bind(order.total_amount, order.total_amount, today).run()
  }

  return ok({ id, status })
})

// GET /admin/orders/export — 匯出 CSV
orders.get('/admin/export', async (c) => {
  const { start, end } = c.req.query()
  if (!start || !end) return err('請提供日期範圍')

  const { results } = await c.env.DB.prepare(
    `SELECT o.id, o.created_at, o.receiver_name, o.receiver_phone, o.receiver_address,
            oi.product_name, oi.size, oi.quantity, oi.unit_price, oi.subtotal,
            o.total_amount, o.status, o.note
     FROM orders o
     LEFT JOIN order_items oi ON oi.order_id = o.id
     WHERE DATE(o.created_at) BETWEEN ? AND ?
     ORDER BY o.created_at DESC`
  ).bind(start, end).all()

  const BOM = '﻿'
  const header = '訂單編號,下單時間,收件人,手機,地址,商品名稱,尺碼,數量,單價,小計,訂單總額,狀態,備註\n'
  const rows = results.map((r: Record<string, unknown>) =>
    [r.id, r.created_at, r.receiver_name, r.receiver_phone, `"${r.receiver_address}"`,
     r.product_name, r.size, r.quantity, r.unit_price, r.subtotal,
     r.total_amount, r.status, r.note ?? ''].join(',')
  ).join('\n')

  return new Response(BOM + header + rows, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="orders-${start}-${end}.csv"`,
    }
  })
})

export default orders
