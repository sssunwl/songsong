# Song2 家庭頁更新 · 2026-10-29

- [x] 找到原始專案、核對網域與既有資料，備份正式 Firestore
- [x] 更新規格，實作兩家獨立導覽與活潑主題、滑動出現、旅行 favicon
- [x] 更新 99豬仔團名稱、成員、五趟旅程與電郵登入介面
- [ ] 三位新領隊授權：使用者同意網站先上線，帳號稍後再加（現有服務帳號無 Auth 管理權限）
- [x] 建置、43 項單元與 28 項權限測試通過；手機版瀏覽器確認免登入看首爾、家庭導覽；桌面 1280px 已驗證 Mok 家主題與家庭登入導覽
- [x] 部署現有 Worker 並核對 song2.sssuni.com：公共 DNS 正常、HTTPS 頁面與 favicon 均 HTTP 200；本機 DNS 有舊負快取

不自動建立 Git commit。保留現有未提交修改與舊 GitHub Pages。

## 驗收紀錄

- Cloudflare 版本 a1b2d47d-af15-4cb0-8f64-c15189ce6c16；沿用 songsong Worker。
- 公共 Cloudflare / Google DNS 均已解析；以正常 DNS 回應 IP 進行 HTTPS 驗證成功，未忽略憑證。
- 正式家庭資料已由既有 backup:production 備份；舊行程活動保留，只更新成員中文名與英文別名。
- 未改 Firestore Rules，未自動 commit 或 push。GitHub 仍為 sssunwl/SunFamilyTrip。
- 三位新領隊暫未授權，不宣稱已完成；使用者於本次對話同意稍後再加。

## Songsong 正式命名
- [x] 確認新資料夾與 GitHub repo，介面名稱統一 Songsong
- [x] 綁定 songsong.sssuni.com、部署與 HTTPS 驗證（HTTP 200；版本 6eba8b08-d1d6-4938-b8da-d2e3b36bba22）

## 手機行程重新設計 · 2026-10-29
- [x] 重現 CSS 雙重 Grid 與日期列遮擋根因，閱讀 Threads 參考及旅行工具官方介紹
- [x] 加入台北相簿（先備份），保留現有行程
- [x] 卡片從源頭去除舊 Grid，手機緊湊時間軸、快捷地圖、日期列與收合工具
- [x] 家庭行程卡手機列表化、家庭登入標示與權限提示
- [x] 建置、測試與手機/桌面瀏覽器驗證後部署

Verified deployment: fe9ab8d1-cb96-47be-9863-cffb87a5b8df; HTTPS 200, production HTML equals dist.

## 2027 Daegu flights and Taipei updates
- [x] Back up production before writes
- [x] Update Daegu to Feb 3-8, flight groups and meeting notes
- [x] Add Taipei dining and airport departure, preserving existing bookings
- [x] Store booking references under each existing leader private user path
- [x] Verify data, private-read rules, build and deploy

Flight/dining verification: build passed; 29 Rules tests passed including private booking owner-only reads; production HTML equals dist; public trip data verified after transaction. No commits.

## Mok theme and Bangkok dining
- [x] Back up production
- [x] Replace green family/postcard colors and update family/trip theme
- [x] Add Dec10/12/13 dining and Dec14 afternoon flight
- [x] Build, verify and deploy

Mok deployment 0ca5ac08-f934-4cd2-9f28-a3cf885962c0 verified: production HTML equals dist; no green shell/postcard overrides; build and data assertions passed.

## Taipei Airbnb correction
- [x] Backed up production before update
- [x] Full stay Oct16-19 at Ximending Airbnb; removed Beitou change of accommodation
- [x] Verified no Beitou hotel references; preserved dining, flights, album and 11:00 airport departure
Data-only update; no frontend deployment required.
