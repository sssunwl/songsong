# 爽爽 Songsong（原 SunFamilyTrip）

給**領隊**用的家庭旅行規劃工具。搬積木排行程，排完一鍵複製文字傳給家人。

## 唯一真相來源

**`docs/SPEC.md`**。任何實作以它為準；程式碼與它衝突時，先改 SPEC 再改程式碼。
本檔只放「工作規矩」，產品內容一律不要抄一份在這裡。

派工單：`docs/HANDOFF-P1.md`～`P5.md`（皆已完成）＋ `HANDOFF-P6.md`（2026-09-12 第二輪回饋）。每期一份。**P4、P5、P6 由 Claude 實作**（Codex 額度用盡至 2026-09-15），其餘由 Codex 實作、Claude 驗收。

Codex 每期回報的「規格哪裡寫錯」是這個分工最值錢的產出（P1 挑出 9 個、P2 挑出 16 個），裁決結果寫在 SPEC 附錄 C。派工單一定要保留這一項。

## 現在的狀態（2026-09-12）

P1～P5 全部完成並已提交；正式 Firestore 已匯入，預覽環境 https://songsong.sssunjp.workers.dev 在線（連正式資料、未對外公布）。2026-09-12 第二輪回饋：請假攻略改成一排小日曆、新增香港學校假期圖層（`app/public/school-calendars.json`）、家庭與行程主題色、出發倒數、Mok 家成員，規格見 SPEC 附錄 F，紀錄見 `docs/HANDOFF-P6.md`。正式網址 `songsong.sssuni.com`（另保留 `song2.sssuni.com`）已綁好在線（2026-11-05 實測 200、內容與 workers.dev 相同），routes 在 `app/wrangler.jsonc`。舊站仍在線，驗收通過前不下線。

- `index.html`、`trips/*.html`、`shared/app.js` — 舊版，改版後會整組被取代，**先不要在上面加功能**
- `calendar.html` + `calendar-theme.css` + `holidays.json` — 亞洲假期年曆（2026-09-08 已入庫）。裡面的 `findWindows()` 請假攻略演算法**已驗過、要原樣搬到新站，不要重寫**
- `assets/busan/products/` — 39 張必買產品實拍圖，**保留不動**，新站沿用

舊資料的兩處錯誤已於 2026-09-08 修正（芭堤雅泰國救護車 191→**1669**，191 是警察；釜山指南 #15 的 tag 日期 8/7→8/8），修在舊 HTML 再重跑遷移，兩份 JSON 只有這兩處差異。

**目前下一步**：SS 綁網域（DOMAIN-SETUP.md）→ Claude 把 routes 寫進 `wrangler.jsonc`；等 SS 提供 Han 的校曆；SS 決定舊站功能缺口（記帳／投票／留言等，清單在 HANDOFF-P6）哪些要搬。寫正式資料前一律先 `npm run backup:production`，不要再跑 `migration:import`。

## 規矩

- **實作派給 Codex，Claude 負責規劃與審查**（工作區慣例）。Codex 容易過度延伸專案規則，派工單一定要寫明確的「不要做」清單
- **新程式一律放 `app/` 子資料夾**，跟根目錄的舊站完全隔離——舊站還在 GitHub Pages 上跑，家人在用
- 分期交付見 SPEC §11。**P1 沒做完不要碰 P2；P2 沒做完不要碰 P4**
- `holidays.json` 是副本，唯一來源是 `offdayz/docs/data/holidays.json`。要改假期資料回那邊改，不要在這裡改
- Firebase 的 `apiKey` 放公開 repo 沒問題（安全性靠 Firestore Rules，不是靠藏 key）。但**任何真正的密鑰一律放 `~/.config/songsong/`**
- 舊站 `sssunwl.github.io/SunFamilyTrip/` 已經傳給家人，**新站驗收通過前不下線**，之後也要留轉址頁到 2027
- 手機是團員的主場、桌面是領隊的主場。拖曳功能**先做手機再做桌面**，而且一定要有非拖曳的備援操作
- 跟 `sens/`、`seescent/`、`Syun/` 是不同專案，別混

## 相關專案

- `offdayz/` — 假期資料唯一來源
- `Syun/`、`seescent/` — 同一套技術棧（Vite + React + Tailwind + Motion、Cloudflare Pages）可參考
