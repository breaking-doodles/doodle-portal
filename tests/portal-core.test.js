// 用範例網站測試 links.js 的網址組合，以及 portal-core.js 的搜尋、排序、常用和 QR Code 排版。
import { test } from "node:test";
import assert from "node:assert/strict";
import { resolveLinkUrl } from "../links.js";
import {
  DEFAULT_SEARCH_FROM,
  sortByOrder,
  countTotalLinks,
  shouldShowSearch,
  parseForceSearchFlag,
  getInitialSiteEnv,
  getSiteEnvLabel,
  formatSiteDisplayName,
  formatQualifiedLinkLabel,
  makePinKey,
  flattenLinks,
  resolvePinnedKeys,
  togglePinKey,
  filterLinks,
} from "../portal-core.js";

// 刻意把 order 較大的網站放前面，才能看出排序有沒有生效。
const sampleSites = [
  {
    id: "beta",
    name: "統計儀表板",
    order: 2,
    base: "https://stats-test.example.com",
    baseProduction: "",
    defaultEnv: "test",
    badge: "測試站",
    links: [
      { id: "compare", name: "每日比較", path: "/#compare", order: 2, tags: ["大屏", "比較"] },
      { id: "admin", name: "管理後台", path: "/", order: 1, locked: true, tags: ["後台"] },
    ],
  },
  {
    id: "alpha",
    name: "塗鴉牆",
    order: 1,
    base: "https://doodle.example.com",
    links: [
      { id: "draw", name: "手機投稿", path: "/", defaultPinned: true, qr: true, tags: ["手機", "QR"] },
      { id: "screen", name: "公播大螢幕", path: "/screen", tags: ["投影", "大屏"] },
      { id: "doc", name: "外部手冊", url: "https://docs.example.com/guide", tags: ["說明"] },
    ],
  },
];

test("shouldShowSearch 與 parseForceSearchFlag：依 searchFrom 門檻決定顯示與否", () => {
  assert.equal(shouldShowSearch(7, 12), false);
  assert.equal(shouldShowSearch(11, 12), false);
  assert.equal(shouldShowSearch(12, 12), true);
  assert.equal(shouldShowSearch(18, 12), true);

  // 自訂門檻與無效值回退至預設 12
  assert.equal(shouldShowSearch(5, 5), true);
  assert.equal(shouldShowSearch(4, 5), false);
  assert.equal(shouldShowSearch(DEFAULT_SEARCH_FROM - 1, undefined), false);
  assert.equal(shouldShowSearch(DEFAULT_SEARCH_FROM, undefined), true);
  assert.equal(shouldShowSearch(11, -3), false);

  // forceShow 覆寫（測試預覽用）
  assert.equal(shouldShowSearch(7, 12, true), true);

  assert.equal(parseForceSearchFlag("?search=1"), true);
  assert.equal(parseForceSearchFlag("?foo=bar&search=true"), true);
  assert.equal(parseForceSearchFlag("?search=on"), true);
  assert.equal(parseForceSearchFlag("?search=0"), false);
  assert.equal(parseForceSearchFlag(""), false);
});

test("resolveLinkUrl：支援直接 url 與 base + path 組合", () => {
  const site = {
    id: "demo",
    name: "示範站",
    base: "https://test.example.com/",
    baseProduction: "https://prod.example.com/",
  };

  assert.equal(
    resolveLinkUrl(site, { id: "a", path: "/admin" }, "test"),
    "https://test.example.com/admin"
  );
  assert.equal(
    resolveLinkUrl(site, { id: "a", path: "/admin" }, "production"),
    "https://prod.example.com/admin"
  );
  assert.equal(
    resolveLinkUrl(site, { id: "ext", url: "https://external.example.com/page" }, "production"),
    "https://external.example.com/page"
  );
});

test("環境預設與網站標示：依 defaultEnv 與 badge 判斷，常用與搜尋皆帶網站名稱", () => {
  const siteTestOnly = { id: "any-id", name: "儀表板", base: "https://t.example.com", badge: "測試站" };
  const siteWithProd = {
    id: "other-id",
    name: "儀表板",
    base: "https://t.example.com",
    baseProduction: "https://p.example.com",
    defaultEnv: "production",
    badge: "測試站",
  };
  const sitePlain = { id: "doodle", name: "塗鴉牆", base: "https://d.example.com" };

  assert.equal(getInitialSiteEnv(siteTestOnly), "test");
  assert.equal(getInitialSiteEnv(siteWithProd), "production");
  assert.equal(getInitialSiteEnv({ ...siteTestOnly, defaultEnv: "production" }), "test");

  assert.equal(getSiteEnvLabel(siteTestOnly, "test"), "測試站");
  assert.equal(getSiteEnvLabel(siteWithProd, "production"), "正式站");
  assert.equal(getSiteEnvLabel(siteWithProd, "test"), "測試站");
  assert.equal(getSiteEnvLabel(sitePlain, "test"), "");

  assert.equal(formatSiteDisplayName(siteTestOnly, "test"), "儀表板（測試站）");
  assert.equal(
    formatQualifiedLinkLabel(siteTestOnly, { name: "管理後台" }, "test"),
    "儀表板（測試站）・管理後台"
  );
  assert.equal(
    formatQualifiedLinkLabel(siteWithProd, { name: "管理後台" }, "production"),
    "儀表板（正式站）・管理後台"
  );
  assert.equal(
    formatQualifiedLinkLabel(sitePlain, { name: "管理後台" }, "test"),
    "塗鴉牆・管理後台"
  );
});

test("sortByOrder 與 countTotalLinks：穩定排序與總數計算", () => {
  const sorted = sortByOrder([
    { id: "c" },
    { id: "b", order: 2 },
    { id: "d" },
    { id: "a", order: 1 },
  ]);
  assert.deepEqual(
    sorted.map((x) => x.id),
    ["a", "b", "c", "d"]
  );

  assert.equal(countTotalLinks(sampleSites), 5);
});

test("resolvePinnedKeys 與 togglePinKey：預設取 defaultPinned，支援空陣列與鍵值過濾", () => {
  assert.equal(makePinKey("alpha", "draw"), "alpha/draw");

  // 尚未存過偏好時，採用 defaultPinned
  assert.deepEqual(resolvePinnedKeys(sampleSites, null), ["alpha/draw"]);
  assert.deepEqual(resolvePinnedKeys(sampleSites, undefined), ["alpha/draw"]);

  // 使用者清空常用後，維持空陣列而非回退成 defaultPinned
  assert.deepEqual(resolvePinnedKeys(sampleSites, []), []);

  // 過濾掉已不存在的舊鍵與重複鍵
  assert.deepEqual(
    resolvePinnedKeys(sampleSites, ["beta/admin", "not/exist", "beta/admin"]),
    ["beta/admin"]
  );

  // 切換釘選
  const added = togglePinKey(["alpha/draw"], "beta/admin");
  assert.deepEqual(added, ["alpha/draw", "beta/admin"]);
  assert.deepEqual(togglePinKey(added, "alpha/draw"), ["beta/admin"]);
});

test("filterLinks：比對連結名稱、網站名稱與 tags", () => {
  const entries = flattenLinks(sampleSites);
  assert.equal(entries[0].key, "alpha/draw");
  assert.equal(entries[3].key, "beta/admin");

  // 用 tag 比對
  const byTag = filterLinks(entries, "投影");
  assert.deepEqual(
    byTag.map((e) => e.key),
    ["alpha/screen"]
  );

  // 跨網站共同關鍵字，並驗證結果帶網站名稱
  const byBigScreen = filterLinks(entries, "大屏");
  assert.deepEqual(
    byBigScreen.map((e) => e.qualifiedLabel),
    ["塗鴉牆・公播大螢幕", "統計儀表板（測試站）・每日比較"]
  );

  // 網站名＋連結名多關鍵字
  const bySiteAndLink = filterLinks(entries, "統計 後台");
  assert.deepEqual(
    bySiteAndLink.map((e) => e.qualifiedLabel),
    ["統計儀表板（測試站）・管理後台"]
  );

  // 大小寫不敏感
  const byCaseInsensitive = filterLinks(entries, "qr");
  assert.deepEqual(
    byCaseInsensitive.map((e) => e.key),
    ["alpha/draw"]
  );

  // 空字串回傳空陣列
  assert.deepEqual(filterLinks(entries, "   "), []);
});

test("qrLogoLayout：底板不超過 QR 本體 22%，Logo 維持原比例", async () => {
  const { qrLogoLayout } = await import("../portal-core.js");
  for (const count of [25, 29, 41]) {
    const { width, height, padding } = qrLogoLayout(count, 16);
    assert.ok(width <= count * 16 * 0.22);
    // 寬高各扣掉兩側留白，再比對 Logo 比例。容許極小的浮點誤差。
    assert.ok(Math.abs((width - 2 * padding) / (height - 2 * padding) - 284 / 273) < 1e-9);
  }
});
