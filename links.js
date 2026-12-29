/**
 * 亂入中 Breaking Doodles 展覽入口網站 — 網址設定檔
 * 之後若要新增、修改網址，或填入統計儀表板正式站網址，只需要改這個檔案。
 */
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
    baseProduction: "", // 正式站上線後填入，例如 "https://..."
    links: [
      { id: "stats-admin", name: "管理後台", path: "/", locked: true },
      { id: "stats-display", name: "大螢幕：趨勢總覽", path: "/#display" },
      { id: "stats-poster", name: "大螢幕：主視覺海報", path: "/#poster" },
      { id: "stats-compare", name: "大螢幕：每日比較", path: "/#compare" },
    ],
  },
];

/**
 * 取得網站目前使用的根網址（依是否切換至正式站決定）
 * @param {object} site - 網站設定物件
 * @param {"test"|"production"} env - 環境選項
 * @returns {string}
 */
export function getSiteBase(site, env = "test") {
  if (env === "production" && site.baseProduction) {
    return site.baseProduction.replace(/\/+$/, "");
  }
  return site.base.replace(/\/+$/, "");
}

/**
 * 組合網站根網址與路徑為完整 URL
 * @param {string} base - 根網址
 * @param {string} path - 相對路徑（可含 #hash）
 * @returns {string}
 */
export function buildLinkUrl(base, path) {
  const cleanBase = base.replace(/\/+$/, "");
  if (!path || path === "/") {
    return `${cleanBase}/`;
  }
  if (path.startsWith("/")) {
    return `${cleanBase}${path}`;
  }
  return `${cleanBase}/${path}`;
}
