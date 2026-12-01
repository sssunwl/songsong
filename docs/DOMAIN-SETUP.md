# 設定正式網址 songsong.sssuni.com（一步步）

> 2026-09-12 寫給 SS。做完步驟 1、2 就上線；步驟 3 交給 Claude。
> 舊站轉址**不在這份裡**——要等新站驗收通過、SS 決定切換那天才做。

## 開始前確認

- `sssuni.com` 在 Cloudflare 帳號 **sssunjp@gmail.com** 底下（2026-07-18 註冊）
- 新站已經部署成 Worker，名字叫 **`songsong`**，現在的網址是 https://songsong.sssunjp.workers.dev
- 用電腦做比較好操作（Cloudflare 後台在手機上很擠）

---

## 步驟 1：Cloudflare 把網址綁到 Worker（約 3 分鐘）

1. 開 https://dash.cloudflare.com ，用 **sssunjp@gmail.com** 登入
2. 左側選單點 **Workers & Pages**（新版介面放在「Compute (Workers)」底下）
3. 列表裡點 **`songsong`**
4. 上方分頁點 **Settings**
5. 找到 **Domains & Routes** 這一區，按右邊的 **+ Add**
6. 選 **Custom domain**
7. 輸入 `songsong.sssuni.com`，按 **Add domain**
8. 等狀態從 *Initializing* 變成 *Active*，通常 1～5 分鐘
   - DNS 記錄和 HTTPS 憑證 **Cloudflare 會自己建**，不用去 DNS 頁手動加
   - ⚠️ 如果之前在 DNS 頁手動加過 `songsong` 的記錄，這步會報衝突。先去 **sssuni.com → DNS → Records** 把那筆刪掉再重做
9. **驗證**：手機打開 https://songsong.sssuni.com ，看得到「下次幾時去」首頁就成功

## 步驟 2：Firebase 允許新網址登入（沒做這步，領隊登入會壞）

1. 開 https://console.firebase.google.com ，進專案 **sunfamily-trips**
2. 左側 **Build → Authentication**
3. 上方分頁點 **Settings**
4. 左邊點 **Authorized domains**
5. 按 **Add domain**，輸入 `songsong.sssuni.com`，按 **Add**
6. **驗證**：開 https://songsong.sssuni.com/login ，家庭代號 `sunlau` ＋密碼，登入成功、家庭頁出現「家庭設定」按鈕

> 為什麼要這步：Firebase 只讓清單上的網址呼叫登入。sunhealth 換網址時就是漏了這步，登入直接失敗。

## 步驟 3：跟 Claude 說「網域綁好了」

Claude 會做：

- 把網址寫進 `app/wrangler.jsonc` 的 `routes`，讓之後 `npm run deploy` 跟後台設定一致，不會互相蓋掉
- 更新 `SPEC.md`、`CLAUDE.md` 裡的網址
- 用新網址重跑一次驗收（深層路由、快取標頭、登入）

---

## 之後才做（現在不用）

| 項目 | 什麼時候 | 備註 |
|---|---|---|
| App Check（防濫用） | 想開就開 | 在 reCAPTCHA 後台登記網域時，要填 `songsong.sssuni.com` |
| 短網址 `song.sssuni.com` → 主網址 | 有需要再做 | SPEC §3 有寫，用 Cloudflare Redirect Rule |
| 舊站轉址頁 | 新站驗收通過、SS 拍板那天 | 規矩：新站驗收前不下線，轉址頁留到 2027 |
| 通知家人換網址、重新加到主畫面 | 轉址那天一起 | 換網址後主畫面捷徑要重加一次 |

## 出問題時

| 看到什麼 | 原因 | 怎麼辦 |
|---|---|---|
| Add domain 說已有記錄 | DNS 頁有手動加過的 `songsong` 記錄 | 刪掉那筆 DNS 記錄再加一次 |
| 網址打得開但一直轉圈／憑證錯誤 | 憑證還在發 | 等 5～15 分鐘 |
| 登入時跳 `auth/unauthorized-domain` | 步驟 2 還沒做 | 回去做步驟 2 |
| 打開是舊畫面 | 瀏覽器快取 | 重新整理；手機主畫面捷徑刪掉重加 |
