# 亂入中 Breaking Doodles — 工作人員入口網站

展覽工作人員專用的單頁快捷入口，將「塗鴉牆」與「統計儀表板」常用網址收在同一個畫面，支援一鍵開新分頁、複製網址、顯示手機投稿 QR Code，以及即時顯示網站連線狀態。

## 怎麼開啟

### Windows 本機預覽

1. 直接雙擊 `start.cmd`，會自動開啟 `http://localhost:4173`。
2. 或在終端機執行：

```bash
npm start
```

> 建議透過本機伺服器開啟（而非直接雙擊 `index.html`），讓瀏覽器正常載入 ES Module（`portal.js`、`links.js`、`qrcode.js`）與主視覺 SVG 動畫。

## 怎麼修改網址

所有網址集中在 `links.js` 的 `sites` 陣列管理：

- 修改現有連結：編輯對應網站的 `base` 或 `links` 裡的 `name`、`path`。
- 啟用統計儀表板正式站：在 `id: "stats"` 的 `baseProduction` 填入正式站 `https://...` 網址，頁面標題旁就會自動出現「測試站／正式站」切換按鈕。
- 顯示 QR Code：在該連結物件加上 `qr: true`。
- 顯示密碼鎖圖示：在該連結物件加上 `locked: true`。

## 執行測試

```bash
npm test
```

測試會檢查：
- `links.js` 的每個 `id` 不重複、所有網址皆為 `https://` 且格式正確。
- `index.html`、`styles/fonts.css` 引用的程式與字檔存在。
- 頁面與樣式沒有引用外部 `http(s)` 資源。
