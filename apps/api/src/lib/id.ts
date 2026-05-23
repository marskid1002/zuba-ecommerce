// 產生訂單編號：ZB-YYYYMMDD-XXXX
export function generateOrderId(): string {
  const now = new Date()
  const date = now.toISOString().slice(0, 10).replace(/-/g, '')
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase()
  return `ZB-${date}-${rand}`
}

// 產生隨機 ID
export function generateId(): string {
  return crypto.randomUUID().replace(/-/g, '').slice(0, 16)
}
