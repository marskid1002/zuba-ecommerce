import { Hono } from 'hono'
import type { Env } from '../types'
import { ok, err } from '../lib/response'
import { generateId } from '../lib/id'

const settings = new Hono<{ Bindings: Env }>()

// GET /banners — 前台輪播（只回 active）
settings.get('/banners/public', async (c) => {
  const { results } = await c.env.DB.prepare(
    `SELECT id, r2_key, link_url, sort_order FROM banners WHERE is_active = 1 ORDER BY sort_order`
  ).all()
  return ok(results)
})

// GET /admin/banners — 後台輪播列表
settings.get('/banners', async (c) => {
  const { results } = await c.env.DB.prepare(
    `SELECT * FROM banners ORDER BY sort_order`
  ).all()
  return ok(results)
})

// POST /admin/banners — 新增輪播（上傳圖片到 R2）
settings.post('/banners', async (c) => {
  const formData = await c.req.formData()
  const file = formData.get('image') as File | null
  const linkUrl = formData.get('link_url') as string | null

  if (!file) return err('請上傳圖片')

  const ext = file.name.split('.').pop() ?? 'jpg'
  const r2Key = `banners/${generateId()}.${ext}`

  await c.env.R2.put(r2Key, file.stream(), {
    httpMetadata: { contentType: file.type }
  })

  const count = await c.env.DB.prepare(
    `SELECT COUNT(*) as total FROM banners WHERE is_active = 1`
  ).first<{ total: number }>()

  if ((count?.total ?? 0) >= 5) return err('輪播最多 5 張，請先刪除舊的')

  const id = generateId()
  const sortOrder = (count?.total ?? 0) + 1
  await c.env.DB.prepare(
    `INSERT INTO banners (id, r2_key, link_url, sort_order) VALUES (?, ?, ?, ?)`
  ).bind(id, r2Key, linkUrl ?? '', sortOrder).run()

  return ok({ id, r2_key: r2Key })
})

// PATCH /admin/banners/sort — 更新排序
settings.patch('/banners/sort', async (c) => {
  const { ids } = await c.req.json<{ ids: string[] }>()
  for (let i = 0; i < ids.length; i++) {
    await c.env.DB.prepare(
      `UPDATE banners SET sort_order = ? WHERE id = ?`
    ).bind(i + 1, ids[i]).run()
  }
  return ok({ updated: ids.length })
})

// DELETE /admin/banners/:id
settings.delete('/banners/:id', async (c) => {
  const id = c.req.param('id')
  const banner = await c.env.DB.prepare(`SELECT r2_key FROM banners WHERE id = ?`).bind(id).first<{ r2_key: string }>()
  if (banner) await c.env.R2.delete(banner.r2_key)
  await c.env.DB.prepare(`DELETE FROM banners WHERE id = ?`).bind(id).run()
  return ok({ deleted: id })
})

// GET /admin/settings — 系統設定
settings.get('/system', async (c) => {
  const { results } = await c.env.DB.prepare(
    `SELECT key, CASE WHEN is_secret = 1 THEN '••••••••' ELSE value END as value, is_secret FROM settings`
  ).all()
  return ok(results)
})

// PUT /admin/settings — 更新設定
settings.put('/system', async (c) => {
  const { key, value } = await c.req.json<{ key: string; value: string }>()
  if (!key || value === undefined) return err('請提供 key 和 value')

  await c.env.DB.prepare(
    `UPDATE settings SET value = ?, updated_at = CURRENT_TIMESTAMP WHERE key = ?`
  ).bind(value, key).run()

  return ok({ key, updated: true })
})

export default settings
