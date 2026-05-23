# /daily-report — 每日營收報告產生器

## 使用方式
/daily-report [日期，預設今天]

## 執行流程
1. 讀取 daily_revenue 表該日數據
2. 鸚鵡(ops) 角色產出報告

## 輸出格式
---
📊 足霸 {日期} 每日報告

訂單總數：XX 筆
總金額：NT$ XX,XXX
退貨扣除：NT$ -X,XXX
淨營收：NT$ XX,XXX

狀態分佈：
- 已完成：XX 筆
- 出貨中：XX 筆
- 備貨中：XX 筆
- 未取貨：XX 筆
- 已退貨：XX 筆

⚠️ 待處理：XX 筆待確認訂單
---
