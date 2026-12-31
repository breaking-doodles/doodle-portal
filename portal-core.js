/**
 * 亂入中入口網站 — 純邏輯核心模組
 * 集中管理排序、搜尋門檻、環境標示、搜尋比對與常用釘選等純函式，方便單元測試。
 * portal.js 把 links.js 的清單傳進來，再用回傳值更新畫面。
 */

import { resolveLinkUrl } from "./links.js";

export const DEFAULT_SEARCH_FROM = 12;

/**
 * 依選填的 order 欄位穩定排序（數字小在前，未設定 order 者排在後面並維持原順序）
 * @template T
 * @param {T[]} items
 * @returns {T[]}
 */
export function sortByOrder(items) {
  return items
    .map((item, index) => ({ item, index }))
    .sort((a, b) => {
      const aHas = typeof a.item?.order === "number" && Number.isFinite(a.item.order);
      const bHas = typeof b.item?.order === "number" && Number.isFinite(b.item.order);
      if (aHas && bHas && a.item.order !== b.item.order) {
        return a.item.order - b.item.order;
      }
      if (aHas !== bHas) {
        return aHas ? -1 : 1;
      }
      return a.index - b.index;
    })
    .map((entry) => entry.item);
}

/**
 * 計算所有網站的總連結數量
 * @param {Array<{ links?: Array<object> }>} siteList
 * @returns {number}
 */
export function countTotalLinks(siteList) {
  if (!Array.isArray(siteList)) return 0;
  return siteList.reduce(
    (sum, site) => sum + (Array.isArray(site?.links) ? site.links.length : 0),
    0
  );
}

/**
 * 判斷是否應該顯示搜尋列與常用列
 * 總連結數 >= searchFrom（預設 12）時顯示；或透過 forceShow（例如測試預覽 ?search=1）強制開啟
 * @param {number} totalLinks
 * @param {number} [searchFrom]
 * @param {boolean} [forceShow]
 * @returns {boolean}
 */
export function shouldShowSearch(
  totalLinks,
  searchFrom = DEFAULT_SEARCH_FROM,
  forceShow = false
) {
  if (forceShow) return true;
  const threshold =
    typeof searchFrom === "number" && Number.isFinite(searchFrom) && searchFrom >= 0
      ? searchFrom
      : DEFAULT_SEARCH_FROM;
  return totalLinks >= threshold;
}

/**
 * 解析網址查詢參數，判斷是否強制開啟搜尋區（支援 ?search=1 或 ?search=true）
 * @param {string} searchString - 例如 location.search
 * @returns {boolean}
 */
export function parseForceSearchFlag(searchString) {
  if (!searchString) return false;
  const params = new URLSearchParams(searchString);
  const raw = params.get("search");
  if (!raw) return false;
  const normalized = raw.trim().toLowerCase();
  return normalized === "1" || normalized === "true" || normalized === "on";
}

/**
 * 決定網站的預設環境（以 defaultEnv 為準，不寫死特定 site.id）
 * 若尚未填入 baseProduction，即使 defaultEnv 為 production 仍回退為 test
 * @param {object} site
 * @returns {"test"|"production"}
 */
export function getInitialSiteEnv(site) {
  if (site?.defaultEnv === "production" && site?.baseProduction) {
    return "production";
  }
  return "test";
}

/**
 * 取得網站環境標籤文字（例如「測試站」、「正式站」，或 site.badge）
 * @param {object} site
 * @param {"test"|"production"} [env]
 * @returns {string}
 */
export function getSiteEnvLabel(site, env = "test") {
  if (site?.baseProduction) {
    return env === "production" ? "正式站" : "測試站";
  }
  return site?.badge ? String(site.badge) : "";
}

/**
 * 取得網站完整顯示名稱（供常用列、搜尋結果與 QR 彈窗使用，避免分不清測試／正式）
 * @param {object} site
 * @param {"test"|"production"} [env]
 * @returns {string}
 */
export function formatSiteDisplayName(site, env = "test") {
  const envLabel = getSiteEnvLabel(site, env);
  if (envLabel) {
    return `${site.name}（${envLabel}）`;
  }
  return site.name;
}

/**
 * 組合「網站名稱・連結名稱」，常用列與搜尋結果統一使用
 * @param {object} site
 * @param {object} link
 * @param {"test"|"production"} [env]
 * @returns {string}
 */
export function formatQualifiedLinkLabel(site, link, env = "test") {
  return `${formatSiteDisplayName(site, env)}・${link.name}`;
}

/**
 * 產生常用釘選的唯一鍵（siteId/linkId）
 * @param {string} siteId
 * @param {string} linkId
 * @returns {string}
 */
export function makePinKey(siteId, linkId) {
  return `${siteId}/${linkId}`;
}

/**
 * 將網站與連結攤平成已排序的清單，供搜尋與常用列使用
 * @param {Array<object>} siteList
 * @param {Map<string, "test"|"production">} [envMap]
 * @returns {Array<object>}
 */
export function flattenLinks(siteList, envMap = new Map()) {
  const entries = [];
  for (const site of sortByOrder(siteList)) {
    const env = envMap.get(site.id) ?? getInitialSiteEnv(site);
    const siteDisplayName = formatSiteDisplayName(site, env);
    for (const link of sortByOrder(site.links ?? [])) {
      entries.push({
        key: makePinKey(site.id, link.id),
        site,
        link,
        env,
        url: resolveLinkUrl(site, link, env),
        siteDisplayName,
        qualifiedLabel: formatQualifiedLinkLabel(site, link, env),
      });
    }
  }
  return entries;
}

/**
 * 計算目前釘選的鍵值清單
 * 若使用者尚未存過偏好（storedKeys 為 null/undefined），採用各連結的 defaultPinned
 * @param {Array<object>} siteList
 * @param {Array<string>|null|undefined} storedKeys
 * @returns {string[]}
 */
export function resolvePinnedKeys(siteList, storedKeys) {
  const allEntries = flattenLinks(siteList);
  const validKeySet = new Set(allEntries.map((entry) => entry.key));

  // 空陣列表示使用者已清空常用，不能再放回預設項目。
  if (Array.isArray(storedKeys)) {
    const seen = new Set();
    const cleaned = [];
    for (const key of storedKeys) {
      if (typeof key === "string" && validKeySet.has(key) && !seen.has(key)) {
        seen.add(key);
        cleaned.push(key);
      }
    }
    return cleaned;
  }

  return allEntries
    .filter((entry) => entry.link.defaultPinned === true)
    .map((entry) => entry.key);
}

/**
 * 切換單一連結的釘選狀態，回傳新的鍵值陣列
 * @param {string[]} currentKeys
 * @param {string} targetKey
 * @returns {string[]}
 */
export function togglePinKey(currentKeys, targetKey) {
  const exists = currentKeys.includes(targetKey);
  if (exists) {
    return currentKeys.filter((key) => key !== targetKey);
  }
  return [...currentKeys, targetKey];
}

/** Logo 圖檔 assets/logo-mark.svg 的寬高比（viewBox 0 0 284 273） */
const LOGO_RATIO = 284 / 273;

/**
 * QR Code 中間 Logo 白底板的大小，規則和桌牌產生器一致：
 * 底板寬度不超過 QR 本體的 22%，Logo 四邊各留自身高度的 1/4。
 * @param {number} count - QR 每邊格數（不含留白）
 * @param {number} unit - 每格像素
 * @returns {{ width: number, height: number, padding: number }}
 */
export function qrLogoLayout(count, unit) {
  const width = Math.floor(count * unit * 0.22);
  // 左右各留 Logo 高度的 1/4，合起來就是算式裡的 0.5。
  const logoHeight = width / (LOGO_RATIO + 0.5);
  const padding = logoHeight / 4;
  return { width, height: logoHeight + 2 * padding, padding };
}

/**
 * 依關鍵字篩選連結：比對連結名稱、網站名稱（含環境標示）、分類、備註與 tags
 * 支援以空白分隔多個關鍵字（全部命中才算符合）
 * @param {Array<object>} entries - 由 flattenLinks 產生的陣列
 * @param {string} query
 * @returns {Array<object>}
 */
export function filterLinks(entries, query) {
  const normalized = (query ?? "").trim().toLowerCase();
  if (!normalized) return [];

  const terms = normalized.split(/\s+/).filter(Boolean);
  return entries.filter((entry) => {
    const tagsText = Array.isArray(entry.link.tags) ? entry.link.tags.join(" ") : "";
    const haystack = [
      entry.link.name,
      entry.site.name,
      entry.siteDisplayName,
      entry.site.category ?? "",
      entry.site.note ?? "",
      tagsText,
    ]
      .join(" ")
      .toLowerCase();

    return terms.every((term) => haystack.includes(term));
  });
}
