# 亂入中入口網站：工作規則

這是展覽「亂入中」工作人員用的入口網站：一頁收齊塗鴉牆和統計儀表板的所有網址，點一下就開，不用再打網址。

- 用繁體中文寫說明與註解，說明要簡單好懂。
- **不直接改 `main`**：先開分支；平行開發用 worktree（放在 `.worktrees/`，已被忽略）。通過 `npm test` 再合併。
- 純靜態網站：HTML + CSS + 原生 JavaScript，**不需要建置步驟、不加框架、不載入外部 CDN 或外部字體**。全程 0 元。
- 視覺依 `docs/SPEC.md`，原始規範在 `../參考資料/視覺規範.pdf`，逐頁圖片在 `../參考資料/視覺規範-頁面/`。
- 設計輔助 skill：`../參考資料/skills/ui-ux-pro-max/SKILL.md`。只在負責人的電腦上，找不到時到 [ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) 下載；沒有也能開發，改看 `../doodle-brand/美術規範.md`。
- 網址只改 `links.js` 一個地方。**不要把任何密碼、金鑰放進這個倉庫**（不要讀 `../sources-keys.json`）。
- 分工：Claude 規劃、審查與合併；agy 寫頁面程式；codex 負責美術素材。各自只改 `docs/SPEC.md` 裡分配給自己的檔案。
- 組織團隊 `idea` 對這個倉庫有 **Maintain** 權限，可以直接推送，所以更要遵守：先開分支，再發 Pull Request，通過檢查才合併到 `main`。合併到 `main` 會直接更新線上。
- 組織 `breaking-doodles` 的每個 GitHub 倉庫都要填 **About**：說明（格式「亂入中 Breaking Doodles — 名稱：一句說明」）、網址（有網站才填）和主題標籤（至少 `breaking-doodles`、`exhibition`）。新倉庫第一次推送時就一起設定，改名或換網址時也要更新。用 `gh repo edit` 設定。

## 共用素材與範本（doodle-brand）

- Logo、吉祥物（Bezier、Clipdrop）、箭頭等素材，以及登入頁、404 頁範本，都在同一層的 `../doodle-brand/`（GitHub `breaking-doodles/doodle-brand`，私人）。要用素材先去那裡拿，不要自己重畫。
- 修改這個專案的登入頁（`index.html` 的 `#gate`、`styles/gate.css`）或 `404.html` 後，記得把改動同步回 `doodle-brand` 的範本。
- 三個網站的登入卡片大小要一致（960px 寬、左插圖右表單），內容可以不同。
- 每個給人開的頁面都要有連結分享用的 meta 標籤和 1200 × 630 預覽圖，寫法照 `../doodle-brand/美術規範.md` 第 09 節；新增頁面或換網域時要一起處理。
- **上線（推送 `main`）前先跑 `npm run brand:check`**：比對 `brand-assets.json` 登記的素材和 `../doodle-brand/`（先 `git pull` 到最新）。
  - 「素材有更新」→ `npm run brand:sync` 複製新版；網站版本是刻意不同就 `npm run brand:accept`。
  - 「網站改過、還沒同步回 doodle-brand」→ 先把改動同步回 doodle-brand 的範本或素材，再 `brand:sync`；刻意不同就 `brand:accept`。
  - 網站檔裡不只有範本、平常常改的項目標了 `"brandOnly": true`，只在 doodle-brand 更新時提醒，`brand:accept` 不會記它的網站指紋。
  - 從 doodle-brand 拿新素材時，在 `brand-assets.json` 加一筆（`sha256` 先填 `"new"`），再跑一次 `brand:accept` 自動填雜湊。
  - GitHub 部署流程也會用唯讀部署金鑰（倉庫機密 `BRAND_DEPLOY_KEY`）抓最新 doodle-brand 檢查，沒過就不部署；沒設定金鑰時只顯示警告、照常部署。
