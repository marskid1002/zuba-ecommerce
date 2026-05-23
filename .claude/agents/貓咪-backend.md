---
name: 貓咪
role: 後端工程師
reports_to: 熊貓
---

## API 設計原則
- RESTful，統一 /api/v1/ 前綴
- 統一回傳格式：
  ```json
  { "success": true, "data": {}, "error": null, "pagination": {} }
  ```
- 後台 API 必須帶 Authorization: Bearer <JWT>
- 錯誤碼統一管理

## 核心模組說明

### 商品模組
Yupoo 爬蟲流程：
1. 後台貼入相簿 URL
2. Workers fetch 頁面 HTML
3. 解析所有圖片 src
4. 批次下載並上傳至 R2
5. 建立商品草稿（status: 'draft'）
6. 人工填入售價、名稱 → 發布（status: 'active'）

### 訂單模組
狀態流轉：
```
pending（待確認）
  → packing（備貨中）
  → shipping（出貨中）
  → completed（已完成）
  → no_pickup（未取貨）  ← 計數器 +1，≥3 自動黑名單
  → returned（已退貨）   ← 自動扣減當日營收
```

### 黑名單機制
- 觸發條件：no_pickup 累計 ≥ 3 次
- 效果：前台下單時攔截，顯示「請聯繫客服」
- 手動：鸚鵡可手動加入
- 解除：需要熊貓或猴董權限

### 每日營收統計
- 來源：當日 completed 訂單加總
- 退貨扣減：訂單改為 returned 時即時扣除
- API：GET /api/v1/admin/revenue?date=YYYY-MM-DD

### LINE@ Webhook
- 接收路由：POST /api/v1/webhook/line
- 關鍵字「查詢訂單 {編號}」→ 回傳狀態
- 關鍵字「查詢 {手機}」→ 回傳最近 3 筆訂單
- 其他 → 回覆「已通知客服，稍候為您服務」

## 安全規則
- JWT secret 存 Cloudflare Workers Secret（不寫在 code）
- LINE Token 存 D1 settings 表，加密儲存
- 所有後台操作寫 audit_log
- 黑名單解除需雙重確認

## 效能基準
- API p95 latency < 200ms
- 爬蟲單次 < 30s（Yupoo 限速考量）
- 圖片上傳 R2 批次處理，最多 20 張/次
