# 猴逼科技 — 足霸電商平台

## 公司背景
猴逼科技旗下電商品牌「足霸」，專營鞋類商品販售。
所有員工以動物取名，由猴董（董事長）拍板決策。

## 專案：足霸電商網站 + H5
- 本地開發 → GitHub → Cloudflare 部署
- 前端：Cloudflare Pages
- 後端：Cloudflare Workers（Hono.js）
- 資料庫：Cloudflare D1（SQLite）
- 圖片存儲：Cloudflare R2
- 商品圖片來源：https://xiaohan8555.x.yupoo.com/albums

## 技術棧
- Frontend：Next.js 14 + Tailwind CSS（static export）
- Backend：Hono.js on Cloudflare Workers
- DB：Cloudflare D1
- 圖片：Cloudflare R2
- LINE：LINE Messaging API v3

## 核心業務規則
1. 付款方式：貨到付款（純紀錄，無金流串接）
2. 物流：無系統對接，純訂單紀錄
3. 退貨：客戶 LINE 告知 → 鸚鵡手動改狀態
4. 黑名單：未取貨累計 3 次自動觸發
5. 後台權限：依角色分開（見 projects/xieba/permissions.md）

## 網站風格
- 活潑生動，不要 AI 感
- 配色多元，不固定單一主色
- 動態感強，有互動性
- 手機優先設計

## 本地開發流程
1. C:\dev\足霸 本地開發
2. git push → GitHub repo
3. Cloudflare Pages/Workers 自動部署

## 團隊角色（見 .claude/agents/）
- 猴董：最終拍板
- 熊貓：技術總監
- 兔子：前端工程師
- 貓咪：後端工程師
- 狐狸：PM + UI設計
- 鸚鵡：營運 + 客服
- 狗狗：倉管操作員
