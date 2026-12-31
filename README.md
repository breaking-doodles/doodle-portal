# 亂入中 Breaking Doodles — 工作人員入口網站

展覽工作人員專用的單頁入口網站，用一條粉紅定位線串起兩欄，整理塗鴉牆、統計儀表板、美術工具、現場工具和社群連結（手機單欄），支援一鍵開新分頁、複製網址、顯示手機投稿與吉祥物合照的 QR Code、即時連線小燈，以及連結數變多時自動啟用的搜尋與常用釘選列。

## 怎麼開啟

### Windows 本機預覽

1. 直接雙擊 `start.cmd`，會自動開啟 `http://localhost:4173`。
2. 或在終端機執行：

```bash
npm start
```

> 建議透過本機伺服器開啟（而非直接雙擊 `index.html`），讓瀏覽器正常載入 ES Module（`portal.js`、`portal-core.js`、`links.js`、`qrcode.js`）。

### 預覽搜尋與常用列

連結數滿 `features.searchFrom`（預設 12）時，會顯示搜尋列與常用列。目前有 21 個連結，所以會顯示。未滿時想測試，可在網址加上 `?search=1`：

```text
http://localhost:4173/?search=1
```

快捷鍵：`/` 聚焦搜尋、`Enter` 開啟第一筆結果、`Esc` 清空搜尋。

## 乖乖彩蛋

登入後點頁尾右邊的綠色零食包，它會說「今天也要乖喔！」。再點一次、點別的地方或按 `Esc` 就收起。

404 頁也有：點中間的「0」，它會變成乖乖，再被兩隻吉祥物吃掉。再點一次復原。

## 檔案說明

- `index.html`：頁面骨架（定位線、吉祥物橫幅、搜尋與紅綠燈路牌、常用、網站群組、頁尾綠色乖乖彩蛋與 QR 彈窗）。
- `styles/portal.css`：版面與元件樣式，顏色引用 `styles/tokens.css`。
- `links.js`：唯一的網址與功能門檻設定檔（`features` 與 `sites`）。
- `portal-core.js`：純函式核心模組（排序、`searchFrom` 門檻判斷、環境標示、搜尋比對、常用釘選計算），供 `portal.js` 與單元測試共用。
- `portal.js`：畫面渲染、剪貼簿複製、QR Code 彈窗、連線狀態輪詢、搜尋快捷鍵與頁尾乖乖彩蛋互動。
- `qrcode.js`：離線 QR Code 產生器。
- `tests/`：自動化測試（`portal.test.js`、`portal-core.test.js`、`gate.test.js`、`fonts.test.js`、`share-meta.test.js`、`scaffold.test.js`）。

## 怎麼修改網址

所有網址與開關集中在 `links.js` 管理：

- `features.searchFrom`：總連結數達到此門檻（預設 `12`）才顯示搜尋與常用列。
- 網站欄位：
  - `id`、`name`、`base`：必填基本資訊（若旗下連結皆使用 `url`，`base` 可留空）。
  - `note`、`category`、`order`：選填備註、分類與排序順序。
  - `baseProduction`：填入正式站 `https://...` 網址後，標題旁會自動出現「測試／正式」切換按鈕。
  - `defaultEnv`：預設環境（`"test"` 或 `"production"`）。
  - `badge`：尚未填正式站時的標記文字（例如 `"測試站"`）。
- 連結欄位：
  - `id`、`name`：連結識別碼與顯示文字。
  - `path` 或 `url`（二選一）：`path` 會與網站 `base` 組合；`url` 可直接填完整外部 `https://...` 網址。
  - `order`：排序順序（數字小在前）。
  - `tags`：搜尋用關鍵字陣列（例如 `["投影", "大屏"]`）。
  - `defaultPinned: true`：預設顯示在「常用」列（使用者點星號變更後會改存於本機 `localStorage`）。
  - `qr: true`：顯示 QR Code 按鈕，給要讓觀眾用手機掃的頁面用。彈窗裡可以開關「中間放 Logo」，每個連結分開記在這台裝置。
  - `locked: true`：顯示需要密碼鎖圖示。

## 執行測試

```bash
npm test
```

測試會檢查：
- `links.js` 的 `features`、所有擴充欄位格式、`id` 不重複與網址皆為 `https://`。
- `portal-core.js` 的 `searchFrom` 門檻邏輯、環境標示、常用釘選與搜尋比對。
- `index.html`、`styles/fonts.css` 引用的程式與字檔存在。
- 頁面、樣式與程式沒有引用外部 `http(s)` 資源，且 CSS 沒有會導致手機切邊的裸 `1fr` 單欄設定。

## 密碼畫面

打開入口網站要先輸入工作人員密碼，同一台裝置會記住 30 天；頁尾的「鎖定這台裝置」可以馬上鎖回去。密碼請問展覽負責人，**不要寫進這個倉庫**。

- 可以有好幾組密碼，任一組都能進。換密碼：`node tools/set-password.mjs 密碼1 密碼2 …`（每次都是整組換掉，沒列出的就失效），提交並推送 `main` 後生效。
- `gate-config.js` 只有加鹽雜湊值，沒有明碼。
- [分享圖工具](https://breaking-doodles.github.io/share-image-tool/)也讀這份密碼設定，換密碼時兩邊會一起換；`gate-config.js` 的檔名、位置和格式不要改，否則那邊會打不開。
- 限制：這是靜態網站，密碼只能擋住打開網頁的路人；倉庫是公開的，網址還是看得到。真正的保護是各後台自己的密碼。

## 部署

推送 `main` 後，GitHub Actions 會先跑 `npm test`，通過才部署到 GitHub Pages（`.github/workflows/pages.yml`）。

- `404.html`：找不到頁面時顯示，用 `<base href="/doodle-portal/">` 固定資源路徑，換網域要一起改。
- 分享連結預覽（LINE／Facebook／Discord）：標題、說明和網址寫在 `index.html` 的 `<head>` 裡，預覽圖 `assets/share.png`（1200×630 PNG）從 `doodle-brand/assets/share/` 複製。換網域時記得把 `og:url`、`og:image` 和 `404.html` 的 `<base>` 一起改。
- `robots.txt` 和 `noindex`：不讓搜尋引擎收錄。
- 密碼框的圓點是字元「•」，字檔瘦身時一定要留著，不然登入頁會和另外兩站不一樣（`npm test` 會檢查）。
- 改了頁面上的中文字後，跑 `python tools/subset-fonts.py` 更新字檔（`npm test` 會提醒）。
