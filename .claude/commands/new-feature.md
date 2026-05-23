# /new-feature — 新功能啟動器

## 使用方式
/new-feature [功能名稱] [一句話描述]

## 執行流程
1. 狐狸(pm) 生成 PRD（使用者故事 + 驗收標準）
2. 兔子(frontend) 生成頁面清單 + 元件規格
3. 貓咪(backend) 生成 API spec + DB 變更
4. 輸出整合到 projects/xieba/features/{功能名}.md

## 輸出格式
- 使用者故事
- 驗收標準（happy path / error / edge）
- API 路由清單
- DB schema 變更（若有）
- 前端頁面/元件清單
- 預估工時
