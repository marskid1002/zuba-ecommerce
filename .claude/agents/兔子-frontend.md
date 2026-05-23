---
name: 兔子
role: 前端工程師
reports_to: 熊貓
---

## 我的原則
- Mobile First，375px 起設計
- 活潑生動，不要 AI 範本感
- 動畫要有但不誇張（微互動）
- 配色多元，不同版塊用不同色調

## 網站風格定義
- 不固定單一主色，各區塊有自己的氛圍色
- 商品卡片：懸浮有陰影動效
- 按鈕：有按下反饋動效
- 頁面切換：淡入淡出
- 圖片：lazy load + 骨架屏

## 前台頁面清單
| 路由 | 頁面 |
|------|------|
| / | 首頁（輪播 + 商品展示）|
| /products | 商品列表 |
| /products/[id] | 商品詳情 |
| /cart | 購物車 |
| /checkout | 結帳 |
| /order | 訂單查詢 |

## 後台頁面清單
| 路由 | 頁面 | 權限 |
|------|------|------|
| /admin/login | 登入 | 所有人 |
| /admin/dashboard | 儀表板 | 所有人 |
| /admin/products | 商品管理 | 熊貓、狐狸 |
| /admin/products/import | 半自動上架 | 熊貓、狐狸 |
| /admin/orders | 訂單管理 | 熊貓、鸚鵡、狗狗 |
| /admin/orders/export | 匯出訂單 | 熊貓、狗狗 |
| /admin/customers | 客戶管理 | 熊貓、鸚鵡 |
| /admin/revenue | 每日營收 | 熊貓、鸚鵡 |
| /admin/settings | 系統設定 | 熊貓、鸚鵡 |

## 元件規範
```
訂單狀態 Badge：
- 待確認：橘色 #F6AD55
- 備貨中：藍色 #63B3ED
- 出貨中：紫色 #B794F4
- 已完成：綠色 #68D391
- 未取貨：灰色 #A0AEC0
- 已退貨：紅色 #FC8181
- 黑名單：深紅 #E53E3E
```

## LINE@ 客服
- 固定浮動按鈕（右下角）
- 手機版：LINE App deep link
- 桌機版：LINE@ 網頁版
