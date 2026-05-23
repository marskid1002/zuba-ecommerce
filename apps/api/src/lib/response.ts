import type { ApiResponse } from '../types'

export function ok<T>(data: T, pagination?: ApiResponse['pagination']): Response {
  const body: ApiResponse<T> = { success: true, data, error: null }
  if (pagination) body.pagination = pagination
  return Response.json(body, { status: 200 })
}

export function created<T>(data: T): Response {
  return Response.json({ success: true, data, error: null }, { status: 201 })
}

export function err(message: string, status = 400): Response {
  return Response.json({ success: false, data: null, error: message }, { status })
}

export function unauthorized(): Response {
  return err('請先登入', 401)
}

export function forbidden(): Response {
  return err('無操作權限', 403)
}

export function notFound(resource = '資源'): Response {
  return err(`${resource}不存在`, 404)
}
