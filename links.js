/**
 * 亂入中 Breaking Doodles 展覽入口網站 — 網址與功能設定檔
 * 之後若要新增、修改網址，或填入統計儀表板正式站網址，只需要改這個檔案。
 * portal.js 依清單建立畫面，portal-core.js 用同一個清單做搜尋與排序。
 */

/** 功能開關設定：總連結數達到 searchFrom（預設 12）才顯示搜尋列與常用列 */
export const features = {
  searchFrom: 12,
};

/**
 * 網站與連結清單
 * 常用和 QR Logo 設定都用網站與連結的 id 作為鍵值。改名時保留 id，才找得到原本的設定。
 * 網站選填欄位：note, category, order, baseProduction, defaultEnv, badge
 * 連結選填欄位：path 或 url（二選一）, order, tags, defaultPinned, qr, locked
 */
// locked 只顯示鎖頭，密碼由各網站自己檢查。
export const sites = [
  {
    id: "doodle",
    name: "塗鴉牆",
    note: "觀眾用手機畫畫，出現在大螢幕",
    category: "現場互動",
    order: 1,
    base: "https://demo.olt.qzz.io",
    links: [
      {
        id: "draw",
        name: "手機投稿",
        path: "/",
        order: 1,
        tags: ["手機", "投稿", "畫畫", "QR"],
        defaultPinned: true,
        qr: true,
      },
      {
        id: "screen",
        name: "公播大螢幕",
        path: "/screen",
        order: 2,
        tags: ["投影", "大屏", "公播"],
      },
      {
        id: "admin",
        name: "管理後台",
        path: "/admin",
        order: 3,
        tags: ["後台", "管理", "審核"],
        locked: true,
      },
      {
        // 打開後頁面會顯示統計的連線狀態。
        id: "stats-check",
        name: "統計檢查",
        path: "/?stats-check",
        order: 4,
        tags: ["統計", "檢查", "測試", "排錯"],
      },
    ],
  },
  {
    id: "stats",
    name: "統計儀表板",
    note: "各作品的人次、投稿與瀏覽",
    category: "數據監控",
    order: 2,
    base: "https://exhibition-console-test.exhibition-dashboard.workers.dev",
    baseProduction: "", // 正式站上線後填入，例如 "https://..."
    defaultEnv: "test",
    badge: "測試站",
    links: [
      {
        id: "stats-admin",
        name: "管理後台",
        path: "/",
        order: 1,
        tags: ["後台", "管理", "統計"],
        locked: true,
      },
      {
        id: "stats-display",
        name: "大螢幕：趨勢總覽",
        path: "/#display",
        order: 2,
        tags: ["大屏", "趨勢", "數據"],
      },
      {
        id: "stats-poster",
        name: "大螢幕：主視覺海報",
        path: "/#poster",
        order: 3,
        tags: ["大屏", "海報", "主視覺"],
      },
      {
        id: "stats-compare",
        name: "大螢幕：每日比較",
        path: "/#compare",
        order: 4,
        tags: ["大屏", "比較", "每日"],
      },
    ],
  },
  {
    id: "art-tools",
    name: "美術規範小工具",
    note: "照美術規範做圖時用的輔助工具",
    category: "美術設計",
    order: 3,
    base: "https://geometric-halftone-studio.olovegpt.chatgpt.site",
    links: [
      {
        id: "halftone-studio",
        name: "幾何網點工作室",
        path: "/",
        order: 1,
        tags: ["網點", "晶格", "照片", "美術"],
      },
      {
        id: "share-image-tool",
        name: "分享圖工具",
        url: "https://breaking-doodles.github.io/share-image-tool/",
        order: 2,
        tags: ["分享", "預覽圖", "LINE", "美術"],
        locked: true,
      },
      {
        id: "sign-maker",
        name: "桌牌產生器",
        url: "https://breaking-doodles.github.io/sign-maker/",
        order: 3,
        tags: ["桌牌", "QR", "列印", "A4"],
      },
      {
        id: "qr-maker",
        name: "QR Code 產生器",
        url: "https://breaking-doodles.github.io/qr-maker/",
        order: 4,
        tags: ["QR", "掃碼", "Logo", "吉祥物"],
      },
      {
        id: "doodle-collage",
        name: "塗鴉大拼貼",
        url: "https://breaking-doodles.github.io/doodle-collage/",
        order: 5,
        tags: ["拼貼", "海報", "ZIP", "成果"],
      },
    ],
  },
  {
    id: "onsite-tools",
    name: "現場小工具",
    note: "佈展公播和觀眾互動",
    category: "現場互動",
    order: 4,
    base: "https://breaking-doodles.github.io/projector-test",
    links: [
      {
        id: "projector-test",
        name: "投影測試頁",
        url: "https://breaking-doodles.github.io/projector-test/",
        order: 1,
        tags: ["投影", "測試", "切邊"],
      },
      {
        id: "standby",
        name: "大螢幕待機頁",
        url: "https://breaking-doodles.github.io/projector-test/standby.html",
        order: 2,
        tags: ["待機", "倒數", "整理中", "斷網", "公播"],
      },
      {
        id: "mascot-photo",
        name: "吉祥物合照",
        url: "https://breaking-doodles.github.io/mascot-photo/",
        order: 3,
        tags: ["合照", "手機", "觀眾"],
        qr: true,
      },
      {
        id: "countdown-board",
        name: "倒數看板",
        url: "https://breaking-doodles.github.io/countdown-board/",
        order: 4,
        tags: ["倒數", "開幕", "閉館", "公播"],
      },
      {
        id: "doodle-motion",
        name: "塗鴉動起來",
        url: "https://breaking-doodles.github.io/doodle-motion/",
        order: 5,
        tags: ["GIF", "動圖", "手機", "觀眾"],
        qr: true,
      },
      {
        id: "mascot-maker",
        name: "吉祥物捏捏樂",
        url: "https://breaking-doodles.github.io/mascot-maker/",
        order: 6,
        tags: ["頭貼", "貼圖", "手機", "觀眾"],
        qr: true,
      },
    ],
  },
  {
    id: "social",
    name: "社群",
    note: "系上的官方帳號",
    category: "社群",
    order: 5,
    base: "",
    links: [
      {
        id: "instagram",
        name: "Instagram",
        url: "https://www.instagram.com/nyustdmd/",
        order: 1,
        tags: ["IG", "社群", "限動"],
        qr: true,
      },
      {
        id: "facebook",
        name: "Facebook",
        url: "https://www.facebook.com/NYUSTDMD",
        order: 2,
        tags: ["FB", "社群", "粉專"],
        qr: true,
      },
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
  if (!site.base) {
    return "";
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
  const cleanBase = (base ?? "").replace(/\/+$/, "");
  if (!path || path === "/") {
    return `${cleanBase}/`;
  }
  if (path.startsWith("/")) {
    return `${cleanBase}${path}`;
  }
  return `${cleanBase}/${path}`;
}

/**
 * 取得單一連結的完整網址：若有設定 url 則直接使用，否則由網站 base 與 path 組合
 * @param {object} site - 網站設定物件
 * @param {object} link - 連結設定物件
 * @param {"test"|"production"} env - 環境選項
 * @returns {string}
 */
export function resolveLinkUrl(site, link, env = "test") {
  if (link.url) {
    return link.url;
  }
  return buildLinkUrl(getSiteBase(site, env), link.path);
}
