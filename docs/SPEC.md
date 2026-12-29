# 入口網站規格 v1

## 1. 這是什麼

展覽「亂入中 Breaking Doodles」工作人員的**快捷入口**。現在有兩個網站、七個常用網址，每次都要打網址很累。這一頁把它們收在一起：

- 點一下就開新分頁。
- 每個網址旁邊有「複製」按鈕（要傳到手機、貼到 LINE 時用）。
- 手機投稿頁可以直接顯示 QR Code，讓旁邊的人掃。
- 每個網站顯示一個小燈：連得到／連不上。

使用者：工作人員自己，筆電為主，也要能在手機上用。不是給觀眾看的。

## 2. 網址（全部寫在 `links.js`）

| 網站 | 名稱 | 網址 | 備註 |
|---|---|---|---|
| 塗鴉牆 | 手機投稿 | `https://demo.olt.qzz.io/` | 要能顯示 QR Code |
| 塗鴉牆 | 公播大螢幕 | `https://demo.olt.qzz.io/screen` | |
| 塗鴉牆 | 管理後台 | `https://demo.olt.qzz.io/admin` | 需要密碼 |
| 儀表板（測試站） | 管理後台 | `https://exhibition-console-test.exhibition-dashboard.workers.dev/` | 需要密碼 |
| 儀表板（測試站） | 大螢幕：趨勢總覽 | 同上 + `#display` | |
| 儀表板（測試站） | 大螢幕：主視覺海報 | 同上 + `#poster` | |
| 儀表板（測試站） | 大螢幕：每日比較 | 同上 + `#compare` | |

儀表板正式站還沒上線。`links.js` 要預留「正式站」欄位（先空著），之後填上網址就會出現切換。

`links.js` 格式（agy 照這個寫，之後只改這裡）：

```js
export const sites = [
  {
    id: "doodle",
    name: "塗鴉牆",
    note: "觀眾用手機畫畫，出現在大螢幕",
    base: "https://demo.olt.qzz.io",
    links: [
      { id: "draw", name: "手機投稿", path: "/", qr: true },
      { id: "screen", name: "公播大螢幕", path: "/screen" },
      { id: "admin", name: "管理後台", path: "/admin", locked: true },
    ],
  },
  {
    id: "stats",
    name: "統計儀表板",
    note: "各作品的人次、投稿與瀏覽",
    base: "https://exhibition-console-test.exhibition-dashboard.workers.dev",
    baseProduction: "", // 正式站上線後填入
    links: [ /* 後台、#display、#poster、#compare */ ],
  },
];
```

## 3. 視覺（依《視覺規範手冊》）

原始規範：`../參考資料/視覺規範.pdf`；逐頁圖：`../參考資料/視覺規範-頁面/p1.png`～`p9.png`。**動手前先看 p1、p3、p4、p7、p9。**

### 顏色（和塗鴉牆共用同一組值）

| 名稱 | 值 | 用在哪 | 比例 |
|---|---|---|---|
| `--teal` | `#40c2c2` | 主色：Logo、按鈕、箭頭、底部漸層 | 5 |
| `--mist` | `#f6f8f7` | 底色 | 3 |
| `--charcoal` | `#414141` | 文字。**黑色不是全黑**，不要用 `#000` | 1 |
| `--grey` | `#a7a9aa` | 次要文字、線條 | （與 charcoal 共 1） |
| `--pink` | `#e35097` | 點綴：左側直線、標記、目前狀態 | 1 |
| `--deep-teal` | `#147f83` | 在白底上需要對比的青色文字 | — |

### 字體

- 標題、按鈕：等距更紗黑體 TC Bold（Sarasa Mono TC）。
- 內文：源石黑體（GenSeki）。
- 字檔從 `../public-doodle-bouncy-entrance/public/fonts/` 複製**用得到的**到 `fonts/`，不要載入外部字體。

### 版面概念：「指標牌」

參考 p9「優秀參考」那張橫幅：左邊一條粉紅直線、上方是粉紅「亂入中」字標，下面一排白色對話框形狀的按鈕。

```text
┌──────────────────────────────────────────────────────────┐
│ ▌亂入中                              ●連線中             │
│ │                                                       │
│ │  塗鴉牆 ─────────────          [ 大 Logo 主視覺：     │
│ │  ( 手機投稿     ⧉ ▦ )            跑步小人 + 箭頭     │
│ │  ( 公播大螢幕   ⧉   )            指向左邊的按鈕 ]    │
│ │  ( 管理後台 🔒  ⧉   )                                 │
│ │                                                       │
│ │  統計儀表板（測試站）─────                            │
│ │  ( 管理後台 🔒  ⧉ ) ( 趨勢總覽 ⧉ )                    │
│ │  ( 主視覺海報   ⧉ ) ( 每日比較 ⧉ )                    │
│ ▼                                                       │
│░░░░░░ 青色漸層 + 晶格網點 ░░░░░░  ━━━━━━━━━━━━━━━━━▶   │
└──────────────────────────────────────────────────────────┘
```

- 文字靠左對齊。手機版：大 Logo 縮小移到頂端，按鈕排成單欄、整列可點。
- 唯一的大膽處：右側的大 Logo 主視覺（跑步小人 + 從四周指向按鈕的青色箭頭）。其他地方保持安靜。
- 按鈕形狀用 p7 的「對話框」輔助圖形（圓角框 + 小尾巴），不要做成一般 SaaS 卡片，不要統一灰色陰影。
- 背景點綴（虛線圓、十字、星芒、網點）放得很淡，不能干擾閱讀。
- 不要：全大寫小標、`01/02` 編號、每個區塊淡入、連結文字後面加 `→`。
- 唯一的自動動畫：載入時箭頭「亂入」飛進來一次。要尊重 `prefers-reduced-motion`。
- 鍵盤可操作、焦點清楚可見；對比度足夠。

## 4. 檔案與分工

兩邊在不同的 worktree 平行做，**只改自己的檔案**，檔名照這份規格，合併時才不會衝突。

### codex（美術）— 分支 `art/brand-assets`

| 檔案 | 內容 |
|---|---|
| `assets/logo-mark.svg` | 跑步小人 Logo（可沿用 `../public-doodle-bouncy-entrance/public/brand-mark.svg`，整理成乾淨的 viewBox） |
| `assets/wordmark.svg` | 粉紅「亂入中」中文標準字（p4 左上），用 SVG 路徑重繪，不依賴字體 |
| `assets/hero.svg` | 右側主視覺：Logo + 四到六個青色箭頭 + 虛線圓 + 十字 + 一個星芒。箭頭各自是 `<g class="arrow" id="arrow-1">`…，方便頁面做飛入動畫 |
| `assets/mascot-bezier.svg` | 吉祥物 Bezier（p3，青色蝴蝶結形） |
| `assets/mascot-clipdrop.svg` | 吉祥物 Clipdrop（p3，粉紅對話框小狗） |
| `assets/bubble.svg` | 對話框按鈕外框參考（p7），頁面會用 CSS 重做，這張是給 agy 對照用 |
| `assets/halftone.svg` | 底部可重複的晶格網點圖樣（p8 下方，青色漸淡） |
| `assets/favicon.svg` | 分頁小圖示 |
| `styles/tokens.css` | 第 3 節的顏色變數（`:root`），加上 `--radius-bubble` 等形狀變數 |

- 吉祥物和 Logo 可以參考現有程式：`../exhibition-dashboard/src/Mascot.tsx`、`Brand.tsx`，`../public-doodle-bouncy-entrance/public/mascot.mjs`。
- SVG 要手寫或整理過：有 `viewBox`、沒有固定寬高、沒有內嵌點陣圖、單檔小於 30 KB。
- 每張 SVG 頂端加 `<title>`，裝飾性的在頁面上會設 `aria-hidden`。

### agy（頁面程式）— 分支 `feat/portal-page`

| 檔案 | 內容 |
|---|---|
| `index.html` | 頁面結構，照第 3 節版面 |
| `styles/portal.css` | 版面與元件樣式；顏色只用 `tokens.css` 的變數 |
| `links.js` | 第 2 節的網址資料 |
| `portal.js` | 依 `links.js` 產生按鈕；複製網址；QR Code；連線小燈；正式站／測試站切換（正式站網址空白時隱藏） |
| `qrcode.js` | QR Code 產生器：從 `../public-doodle-bouncy-entrance/public/qrcode.mjs` 複製過來用，不要用外部服務 |
| `fonts/`、`styles/fonts.css` | 從塗鴉牆複製需要的字檔 |
| `tests/*.test.js` | 用 `node --test`：檢查 `links.js` 每個網址都是 https、id 不重複、`index.html` 引用的檔案都存在、沒有外部 `http` 資源 |
| `start.cmd` | 雙擊在本機預覽（`python -m http.server 4173` 並開瀏覽器） |
| `README.md` | 給人看的說明：怎麼開、怎麼改網址 |

- 美術檔還沒好時，先用同名的簡單佔位 SVG，**不要提交佔位檔到 `assets/`**（合併時以 codex 的為準）。可以放在 `assets/_placeholder/` 之外的暫存位置，或乾脆不提交 `assets/`。
- 連線小燈：`fetch(url, { mode: "no-cors", cache: "no-store" })`，成功＝連得到，失敗或 5 秒逾時＝連不上。每 60 秒重查一次，分頁隱藏時暫停。
- 複製成功要有回饋（按鈕文字短暫變成「已複製」）。

## 5. 完成的標準

- `npm test` 全部通過。
- 1440×900 和 390×844 兩種大小截圖看起來都對，沒有破版。
- 沒有任何外部網路資源（除了連線檢查本身）。
