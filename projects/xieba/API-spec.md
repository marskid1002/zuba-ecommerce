# 足霸電商 API 規格 v1.0

**Base URL（本地）：** http://localhost:8787/api/v1
**Base URL（正式）：** https://api.zuba.tw/api/v1

**統一回傳格式：**
```json
{
  "success": true,
  "data": {},
  "error": null,
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 100
  }
}
```

---

## 前台 API（無需認證）

### 商品
```
GET  /products              商品列表
     ?category=&sort=latest|hot&page=1&limit=20

GET  /products/:id          商品詳情（含圖片列表）
```

### 訂單
```
POST /orders                建立訂單
     Body: {
       receiver_name, receiver_phone, receiver_address,
       note, items: [{product_id, size, quantity}],
       idempotency_key   // 前端產生 UUID，防重複建單
     }
     Response: { order_id: "ZB-20260524-0001" }

GET  /orders/query          查詢訂單
     ?phone=09xx  OR  ?order_id=ZB-xxx
```

### 前台設定
```
GET  /banners               首頁輪播列表（只回傳 is_active=1）
GET  /settings/public       公開設定（LINE_ID、site_name）
```

---

## 後台 API（需 JWT）

**Header：** `Authorization: Bearer <token>`

### 認證
```
POST /admin/auth/login      登入
     Body: { username, password }
     Response: { token, role, display_name }

POST /admin/auth/logout     登出（清 token）
GET  /admin/auth/me         當前使用者資訊
```

### 商品管理（role: cto, pm）
```
GET    /admin/products              商品列表
       ?status=draft|active|inactive&page=1

POST   /admin/products/scrape       爬取 Yupoo 圖片
       Body: { yupoo_url }
       Response: { images: [{url, r2_key}], count }

POST   /admin/products              新增商品
       Body: { name, price, category, sizes[], images[] }

PUT    /admin/products/:id          編輯商品

PATCH  /admin/products/:id/status   切換上下架
       Body: { status: 'active'|'inactive' }

DELETE /admin/products/:id          刪除商品（軟刪除）
```

### 訂單管理（role: cto, ops, warehouse）
```
GET    /admin/orders                訂單列表
       ?status=&start=&end=&keyword=&page=1

GET    /admin/orders/:id            訂單詳情

PATCH  /admin/orders/:id/status     修改訂單狀態
       Body: { status, note? }
       權限限制：
         ops      可改：all statuses
         warehouse 可改：packing, shipping, completed, no_pickup

GET    /admin/orders/export         匯出 CSV
       ?start=YYYY-MM-DD&end=YYYY-MM-DD
       Response: CSV file download
```

### 客戶管理（role: cto, ops）
```
GET    /admin/customers             客戶列表
       ?keyword=&blacklisted=0|1&page=1

GET    /admin/customers/:id         客戶詳情（含訂單歷史）

POST   /admin/customers/:id/blacklist   加入黑名單
       Body: { reason }

DELETE /admin/customers/:id/blacklist   解除黑名單
       權限：cto only
```

### 營收報表（role: cto, ops）
```
GET    /admin/revenue               單日營收
       ?date=YYYY-MM-DD（預設今天）

GET    /admin/revenue/range         區間趨勢
       ?start=&end=
       Response: [{ date, net_amount, total_orders }]
```

### 系統設定（role: cto, ops）
```
GET    /admin/banners               輪播列表（含未啟用）
POST   /admin/banners               新增輪播（上傳圖片到 R2）
PUT    /admin/banners/:id           編輯輪播
DELETE /admin/banners/:id           刪除輪播
PATCH  /admin/banners/sort          更新排序
       Body: { ids: ["id1","id2","id3"] }

GET    /admin/settings              取得設定（secret 遮蔽）
PUT    /admin/settings              更新設定
       Body: { key, value }
```

### LINE Webhook
```
POST   /webhook/line                LINE 事件接收（無需 JWT，需驗 signature）
```

---

## 狀態碼
| Code | 說明 |
|------|------|
| 200 | 成功 |
| 201 | 建立成功 |
| 400 | 請求參數錯誤 |
| 401 | 未認證（需登入）|
| 403 | 無權限 |
| 404 | 資源不存在 |
| 409 | 衝突（如重複建單）|
| 429 | 請求過於頻繁 |
| 500 | 伺服器錯誤 |
