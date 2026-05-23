import { Hono } from 'hono'
import type { Env } from '../types'
import { ok, created, err, notFound } from '../lib/response'
import { generateId } from '../lib/id'

const products = new Hono<{ Bindings: Env }>()

// GET /products — 前台商品列表
products.get('/', async (c) => {
  const { category, sort = 'latest', page = '1', limit = '20' } = c.req.query()
  const offset = (parseInt(page) - 1) * parseInt(limit)

  let query = `SELECT p.*,
    (SELECT r2_key FROM product_images WHERE product_id = p.id AND is_cover = 1 LIMIT 1) as cover_image
    FROM products p WHERE p.status = 'active'`
  const params: (string | number)[] = []

  if (category) {
    query += ` AND p.category = ?`
    params.push(category)
  }

  query += sort === 'hot'
    ? ` ORDER BY p.sales_count DESC`
    : ` ORDER BY p.created_at DESC`

  query += ` LIMIT ? OFFSET ?`
  params.push(parseInt(limit), offset)

  const { results } = await c.env.DB.prepare(query).bind(...params).all()

  const countResult = await c.env.DB.prepare(
    `SELECT COUNT(*) as total FROM products WHERE status = 'active'${category ? ' AND category = ?' : ''}`
  ).bind(...(category ? [category] : [])).first<{ total: number }>()

  return ok(results, {
    page: parseInt(page),
    limit: parseInt(limit),
    total: countResult?.total ?? 0,
  })
})

// GET /products/:id — 前台商品詳情
products.get('/:id', async (c) => {
  const id = c.req.param('id')

  const product = await c.env.DB.prepare(
    `SELECT * FROM products WHERE id = ? AND status = 'active'`
  ).bind(id).first()

  if (!product) return notFound('商品')

  const { results: images } = await c.env.DB.prepare(
    `SELECT id, r2_key, sort_order, is_cover FROM product_images WHERE product_id = ? ORDER BY sort_order`
  ).bind(id).all()

  return ok({ ...product, images })
})

// POST /admin/products/scrape — 爬取 Yupoo 圖片（後台）
products.post('/admin/scrape', async (c) => {
  const { yupoo_url } = await c.req.json<{ yupoo_url: string }>()
  if (!yupoo_url) return err('請提供 Yupoo 相簿 URL')

  try {
    // fetch Yupoo 相簿頁面
    const res = await fetch(yupoo_url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; Zuba/1.0)' }
    })
    const html = await res.text()

    // 解析圖片 src（Yupoo 的圖片通常在 data-src 或 src）
    const imgMatches = html.matchAll(
      /(?:data-src|src)="(https?:\/\/[^"]*?x\.yupoo\.com[^"]*?\.(?:jpg|jpeg|png|webp))"/gi
    )
    const imageUrls = [...new Set([...imgMatches].map(m => m[1]))]
      .filter(url => !url.includes('avatar') && !url.includes('logo'))
      .slice(0, 30) // 最多 30 張

    if (imageUrls.length === 0) return err('無法解析圖片，請確認 URL 是否正確')

    return ok({ images: imageUrls, count: imageUrls.length })
  } catch (e) {
    return err('爬取失敗，請稍後再試')
  }
})

// POST /admin/products — 新增商品（後台）
products.post('/admin', async (c) => {
  const body = await c.req.json<{
    name: string
    price: number
    category: string
    sizes: string[]
    image_urls: string[]  // 從 scrape 拿到的 URL 列表
  }>()

  const { name, price, category = 'general', sizes = [], image_urls = [] } = body
  if (!name || !price) return err('商品名稱和售價為必填')

  const productId = generateId()

  // 建立商品
  await c.env.DB.prepare(
    `INSERT INTO products (id, name, price, category, sizes, status, yupoo_url)
     VALUES (?, ?, ?, ?, ?, 'active', ?)`
  ).bind(productId, name, price, category, JSON.stringify(sizes), '').run()

  // 上傳圖片到 R2 並建立 product_images
  const imageInserts = image_urls.slice(0, 20).map(async (url, index) => {
    try {
      const imgRes = await fetch(url)
      const blob = await imgRes.blob()
      const ext = url.split('.').pop()?.split('?')[0] ?? 'jpg'
      const r2Key = `products/${productId}/${generateId()}.${ext}`

      await c.env.R2.put(r2Key, blob, {
        httpMetadata: { contentType: blob.type || 'image/jpeg' }
      })

      const imageId = generateId()
      await c.env.DB.prepare(
        `INSERT INTO product_images (id, product_id, r2_key, original_url, sort_order, is_cover)
         VALUES (?, ?, ?, ?, ?, ?)`
      ).bind(imageId, productId, r2Key, url, index, index === 0 ? 1 : 0).run()

      return { r2Key, index }
    } catch {
      return null
    }
  })

  await Promise.all(imageInserts)

  const product = await c.env.DB.prepare(`SELECT * FROM products WHERE id = ?`).bind(productId).first()
  return created(product)
})

// PATCH /admin/products/:id/status — 上下架
products.patch('/admin/:id/status', async (c) => {
  const id = c.req.param('id')
  const { status } = await c.req.json<{ status: 'active' | 'inactive' }>()

  const result = await c.env.DB.prepare(
    `UPDATE products SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`
  ).bind(status, id).run()

  if (!result.success) return err('更新失敗')
  return ok({ id, status })
})

export default products
