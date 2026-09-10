# P5 · 打磨與上線（Claude 實作，2026-09-10）

> Codex 額度用盡至 09-15，P4、P5 由 Claude 直接實作。
> 這份是完成紀錄，不是派工單。

## 已完成

### 效能：主 chunk 從 992KB 降到 63KB
把 Firebase 與 React 拆成獨立 chunk，Guide 與 TripEditor 延遲載入。
關鍵不是總量而是**重訪成本**——家人每次開站要重新下載的量從 gzip 263KB
降到 19KB，Firebase 那 180KB 因為檔名帶雜湊且內容幾乎不變，長期吃快取。

`manualChunks` 只拆 firebase 與 react 兩包，其餘交給 Rollup。一度把所有
`node_modules` 塞進共用 `vendor`，結果只有編輯器用的 dnd-kit 變成每頁都載，
已修正。

### 快取與安全標頭
新增 `public/_headers`：`/build/*` 永久快取（immutable）、`/assets/*` 與
`holidays.json` 一天、`index.html` 不快取，另加 `X-Content-Type-Options`、
`Referrer-Policy`、`X-Frame-Options`。

Vite 產物改輸出到 `/build/`（`assetsDir`），與舊產品圖的 `/assets/` **完全不重疊**
——兩者快取策略不同，靠 `_headers` 的覆蓋順序來分是不同平台行為不一的賭博。

### 全站離線提示
原本只有編輯器有。家人在旅途中用行動數據或飯店 wifi 看行程，斷線時看到的是
快取資料，必須講清楚。`lib/useOnline.ts` + App 層橫幅。

### 錯誤邊界
原本任何元件拋錯就是整頁空白。`components/ErrorBoundary.tsx` 給一句人話、
錯誤訊息、重新整理與回首頁。

### App Check 接線（待 SS 開啟）
`lib/firebase.ts` 依 `VITE_RECAPTCHA_SITE_KEY` 決定是否啟用，沒設就完全不啟用，
本機與模擬器不受影響。**SS 要做**：Firebase Console → App Check → 註冊
reCAPTCHA v3 拿 site key → 填進部署環境變數。理由見 SPEC 風險第 10 條。

### 可及性
`prefers-reduced-motion` 補上 `animation-duration` 與 `animation-iteration-count`
（原本只關 transition）。

## 查證過但不是問題

- **深淺色主題**：三個區塊各 24 個變數、`body` 有明確背景、P4 新增的 CSS
  全部走 token 沒有寫死顏色。先前截圖全是深色只因為瀏覽器面板在深色模式。
- **`global.css` 的 9 處寫死顏色**：dialog 遮罩、陰影、圖片上的刪除鈕，
  在兩個主題下都正確，不需要改。
- **開發模式的 `useContext` 錯誤**：Guide 頁在 `npm run dev` 下會噴
  `Cannot read properties of null (reading 'useContext')`。**生產版建置零錯誤**
  （實測 `vite preview`），是 Vite 依賴預打包造成的開發模式現象，不影響上線。
  不要為它改程式碼。

## 順帶驗到的 P3 遺留

Codex 在 P3 誠實回報「第 3 條沒有親自走過 UI」。本期實測：指南頁 39 個必買
勾選框正常顯示，點選後 `families/sunlau/trips/busan2026/tools/shopping` 的
`checked` 確實寫入 `{"ph01": "✓"}`。**該條驗收成立。**

## 已部署（預覽環境）

**https://songsong.sssunjp.workers.dev** —— 2026-09-10 部署，連正式 Firestore。
公開但沒有對外公布，家人不知道這個網址。

實測：深層路由 200、`/build/*` immutable、`index.html` no-cache、
`holidays.json` 與舊圖一天、三個安全標頭都在、console 零錯誤。

重新部署：`cd app && npm run deploy`

## 上線前還沒做的

1. **App Check** —— 需要 SS 在 Console 註冊並提供 site key
2. **舊站轉址** —— 刻意不做。`CLAUDE.md` 定的規矩是「新站驗收通過前不下線」，
   而轉址頁等於下線。要等 SS 決定切換的那一刻才做
3. **切自訂網域** —— `songsong.sssuni.com` 的 DNS 與 Cloudflare 設定要 SS 做；
   換 origin 後**務必**去 Firebase Authentication → Authorized domains 加新網址，
   否則領隊登入會直接壞（sunhealth 踩過同一個坑）
4. **iOS 剪貼簿實機測試** —— 只有 SS 做得到（SPEC 附錄 D13）。模擬器與桌面
   375px 都證明不了 iOS Safari 的 user-gesture 限制沒有被打斷

## 測試現況
單元 22 組、Firestore Rules 27 組、build 通過。
