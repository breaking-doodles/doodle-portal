# 入口網站規格 v1

## 1. 這是什麼

展覽「亂入中 Breaking Doodles」工作人員的**快捷入口**。現在有兩個網站、七個常用網址，加上美術規範小工具（幾何網點工作室、分享圖工具、桌牌產生器、塗鴉大拼貼）和現場小工具（投影測試頁、吉祥物合照），還有系上的 IG 和 FB，每次都要打網址很累。這一頁把它們收在一起：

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

---

# 規格 v2：改版決定（2026-12-29，Claude、agy、codex 三方討論後）

v1 的「左按鈕＋右主視覺」在手機會切邊、桌機下半部空白，也撐不住之後變多的網頁。改成下面的版面，**以本節為準**，和上面衝突時照這裡做。

## 版面

```text
桌機 1440
┌────────────────────────────────────────────────────────────┐
│ 橫幅（約 160px 高，assets/hero-banner.svg 當背景圖層）       │
│ ▌亂入中｜工作人員快捷入口          跑步小人跨出下緣  ● 連線中 │
│ ━━━━━━━━━━━━━━━━━━━▶          （箭頭指向下方第一組）        │
├────────────────────────────────────────────────────────────┤
│ [ / 搜尋 ]  ★ 常用 (...)      ← 連結滿 12 個才出現         │
│                                                            │
│ │塗鴉牆 ┄┄┄┄┄┄┄┄ ●連得到    │統計儀表板 [測試|正式] ●     │
│ │(手機投稿        ⧉ ▦)      │(管理後台 🔒        ⧉)      │
│ │(公播大螢幕        ⧉)      │(大螢幕：趨勢總覽    ⧉)      │
│ │(管理後台 🔒       ⧉)      │(大螢幕：主視覺海報  ⧉)      │
│ ▼                          │(大螢幕：每日比較    ⧉)      │
│                            ▼                              │
└░░░░░░ 青色漸層＋晶格網點（assets/halftone.svg repeat-x）░░░▶┘

手機 390：橫幅縮到約 88px，跑步小人縮小放右側；路牌單欄，按鈕整列可點。
```

- **網站排成多欄網格**：`grid-template-columns: repeat(auto-fill, minmax(min(100%, 380px), 1fr))`。兩個網站就兩欄，網站變多自動換行。每個網站裡面的連結一律**單欄**，拿掉「滿 4 個就自動雙欄」的判斷。
- **路牌，不是卡片**：每個網站只有「左側粉紅直線＋底部箭頭＋虛線標題分隔」，不要白底、不要圓角大框、不要陰影。白色只留給對話框按鈕。
- **裝飾打破網格，操作維持整齊**：箭頭、十字、虛線圓可以錯位、跨出橫幅；文字和按鈕永遠對齊。
- **搜尋與常用**：程式現在就寫好，但總連結數 `< features.searchFrom`（預設 12）時整區隱藏。
  - `/` 聚焦搜尋，`Enter` 開第一筆，`Esc` 清空；比對名稱、網站名稱、`tags`。
  - 常用：預設取 `defaultPinned: true` 的連結；每個按鈕可加星號釘選，存 `localStorage`（鍵用 `siteId/linkId`）。
  - **常用列和搜尋結果必須同時顯示網站名稱**（例如「塗鴉牆・管理後台」），正式／測試也要標，避免開錯後台。
- **手機切邊修正**：所有單欄 grid 用 `minmax(0, 1fr)`，直接子項 `min-width: 0`；版面容器 `align-content: start`；SVG 容器 `display:block` 並設 `aspect-ratio`。測試要檢查 390 寬時沒有橫向溢出（可用 Chrome headless 量 `document.documentElement.scrollWidth <= innerWidth`，或至少靜態檢查 CSS 沒有裸的 `1fr` 單欄）。

## links.js 擴充欄位（全部選填，向下相容）

```js
export const features = { searchFrom: 12 };
// 網站：{ id, name, note, category, order, base, baseProduction, defaultEnv, badge, links }
// 連結：{ id, name, path, url, order, tags, defaultPinned, qr, locked }
```

- `path` 和 `url` 二選一：`url` 給完整外部網址，不用湊 `base`。
- `defaultEnv` 取代 `portal.js` 寫死的 `site.id === "stats"` 判斷。
- `badge` 例如「測試站」，正式站網址填入後顯示切換。
- 目前資料補上：手機投稿 `defaultPinned`、tags（例：公播大螢幕 `["投影", "大屏"]`）。

## 分工

| 誰 | 分支 | 檔案 |
|---|---|---|
| codex | `art/hero-banner` | 新增 `assets/hero-banner.svg`（寬橫幅，`viewBox="0 0 1440 200"`，以 `preserveAspectRatio="xMidYMid slice"` 在手機裁切時主體仍在右側可見）。內容：淡灰塗鴉線稿／星芒／虛線圓／晶格網點；跑步小人（官方 Logo 路徑）在右側約 x=1050～1250，略超出下緣；3～5 支 `<g class="arrow" id="arrow-N">` 青色粗箭頭，至少兩支指向左下方。不要放文字。舊的 `hero.svg` 保留不刪。 |
| agy | `feat/layout-v2` | `index.html`、`styles/portal.css`、`portal.js`、`links.js`、`tests/`、`README.md` |

字檔瘦身與部署由 Claude 處理，兩邊都不要動 `fonts/`。

---

# 規格 v3：網站區塊改成「街頭告示牌被塗鴉貼滿紙條」（2026-12-29）

使用者比較了 A 路牌、B 佈告欄（agy）、C 告示牌（codex）三個預覽後，要求融合 B 和 C。以本節為準。

- **骨架（C）**：每個網站是一塊立在柱子上的告示牌，青色粗雙框、底部兩顆螺絲、立柱＋斜紋底座，兩塊相反方向微傾。內容寬度 960px，桌機兩塊並排；手機上下排列、立柱縮短。
- **牌面（B）**：淡點陣紙面；標題是紙膠帶標籤＋手繪底線；「測試站」是虛線印章；連結是貼上去的紙條，一般連結配青色膠帶，管理後台配粉紅紙條與粉紅膠帶。
- **裝飾節制**：每塊牌子最多一個圖釘＋一段角落膠帶（codex 審查決定）。
- 素材在 `assets/board/`。
