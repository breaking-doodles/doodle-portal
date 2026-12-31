// 檢查 links.js 的實際設定，並直接讀取 index.html、樣式和入口程式，核對資源路徑與版面規則。
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { features, sites, getSiteBase, resolveLinkUrl } from "../links.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, "..");

/** 由美術分支負責的檔案，未合併前不強制存在 */
const ART_BRANCH_PATHS = new Set([
  "styles/tokens.css",
  "assets/favicon.svg",
  "assets/wordmark.svg",
  "assets/hero.svg",
  "assets/hero-banner.svg",
  "assets/logo-mark.svg",
  "assets/halftone.svg",
]);

test("links.js：features 與網站、連結擴充欄位格式正確且網址皆為 https", () => {
  assert.ok(features && typeof features === "object", "features 必須為物件");
  assert.ok(
    Number.isInteger(features.searchFrom) && features.searchFrom >= 0,
    "features.searchFrom 必須為非負整數"
  );

  assert.ok(Array.isArray(sites) && sites.length > 0, "sites 不可為空");

  const siteIds = new Set();
  // 所有網站共用這份清單，分到不同網站的連結也不能用相同的 id。
  const linkIds = new Set();

  for (const site of sites) {
    assert.ok(site.id, "網站必須有 id");
    assert.ok(site.name, `${site.id} 必須有 name`);
    assert.ok(!siteIds.has(site.id), `網站 id 重複：${site.id}`);
    siteIds.add(site.id);

    if (site.base) {
      assert.match(site.base, /^https:\/\//, `${site.id} 的 base 必須是 https`);
      assert.doesNotThrow(() => new URL(site.base));
    }

    if (site.baseProduction) {
      assert.match(site.baseProduction, /^https:\/\//, `${site.id} 的 baseProduction 必須是 https`);
      assert.doesNotThrow(() => new URL(site.baseProduction));
    }

    if (site.category !== undefined) {
      assert.equal(typeof site.category, "string", `${site.id} 的 category 必須為字串`);
    }

    if (site.order !== undefined) {
      assert.ok(
        typeof site.order === "number" && Number.isFinite(site.order),
        `${site.id} 的 order 必須為有限數字`
      );
    }

    if (site.defaultEnv !== undefined) {
      assert.ok(
        site.defaultEnv === "test" || site.defaultEnv === "production",
        `${site.id} 的 defaultEnv 必須是 "test" 或 "production"`
      );
    }

    if (site.badge !== undefined) {
      assert.equal(typeof site.badge, "string", `${site.id} 的 badge 必須為字串`);
    }

    assert.ok(Array.isArray(site.links) && site.links.length > 0, `${site.id} 必須有 links`);

    for (const link of site.links) {
      assert.ok(link.id, "連結必須有 id");
      assert.ok(link.name, `${link.id} 必須有 name`);
      assert.ok(!linkIds.has(link.id), `連結 id 重複：${link.id}`);
      linkIds.add(link.id);

      assert.ok(
        Boolean(link.url) || Boolean(link.path),
        `${link.id} 必須設定 path 或 url`
      );

      if (!link.url) {
        assert.ok(
          Boolean(getSiteBase(site, "test")),
          `${site.id}/${link.id} 使用相對 path 時，網站必須提供 base`
        );
      }

      if (link.order !== undefined) {
        assert.ok(
          typeof link.order === "number" && Number.isFinite(link.order),
          `${link.id} 的 order 必須為有限數字`
        );
      }

      if (link.tags !== undefined) {
        assert.ok(Array.isArray(link.tags), `${link.id} 的 tags 必須為陣列`);
        for (const tag of link.tags) {
          assert.ok(
            typeof tag === "string" && tag.trim().length > 0,
            `${link.id} 的每個 tag 必須為非空字串`
          );
        }
      }

      for (const flag of ["defaultPinned", "qr", "locked"]) {
        if (link[flag] !== undefined) {
          assert.equal(typeof link[flag], "boolean", `${link.id} 的 ${flag} 必須為布林值`);
        }
      }

      const fullUrl = resolveLinkUrl(site, link, "test");
      assert.match(fullUrl, /^https:\/\//, `組合後的網址必須是 https：${fullUrl}`);
      assert.doesNotThrow(() => new URL(fullUrl));
    }
  }
});

test("index.html：引用的程式與字型檔案皆存在，且無外部 http(s) 資源", () => {
  const html = readFileSync(resolve(rootDir, "index.html"), "utf8");

  // 直接比對原始文字，註解裡符合格式的範例也會被當成引用。
  const attrMatches = [...html.matchAll(/\b(?:href|src)="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(attrMatches.length > 0, "index.html 應有引用的資源");

  for (const ref of attrMatches) {
    if (ref === "#" || ref.startsWith("#")) continue;

    assert.ok(
      !/^https?:\/\//i.test(ref),
      `index.html 不得引用外部 http(s) 資源：${ref}`
    );

    if (ART_BRANCH_PATHS.has(ref)) {
      continue;
    }

    const targetPath = resolve(rootDir, ref);
    assert.ok(existsSync(targetPath), `index.html 引用的檔案不存在：${ref}`);
  }
});

test("styles/fonts.css 與 styles/portal.css：字檔存在、無外部資源且無裸 1fr 單欄", () => {
  const fontsCss = readFileSync(resolve(rootDir, "styles/fonts.css"), "utf8");
  const portalCss = readFileSync(resolve(rootDir, "styles/portal.css"), "utf8");

  for (const [name, css] of [
    ["styles/fonts.css", fontsCss],
    ["styles/portal.css", portalCss],
  ]) {
    assert.ok(!/https?:\/\//i.test(css), `${name} 不得包含外部 http(s) 資源`);
  }

  // 規格 v2：避免手機切邊，單欄 grid 必須用 minmax(0, 1fr)，不能用裸 1fr
  assert.ok(
    !/grid-template-columns\s*:\s*1fr\s*;/i.test(portalCss),
    "styles/portal.css 不得使用裸的 grid-template-columns: 1fr;"
  );

  // 規格 v4：對話框連結桌機兩欄
  assert.ok(
    portalCss.includes("repeat(2, minmax(0, 1fr))"),
    "styles/portal.css 應使用規格 v4 的兩欄對話框定義"
  );

  // 樣式引用的素材都要存在
  for (const [, rel] of portalCss.matchAll(/url\("([^"]+)"\)/g)) {
    assert.ok(existsSync(resolve(rootDir, "styles", rel)), `styles/portal.css 引用的素材不存在：${rel}`);
  }

  const fontUrls = [...fontsCss.matchAll(/url\(([^)]+)\)/g)].map((m) =>
    m[1].replace(/^['"]|['"]$/g, "")
  );
  assert.ok(fontUrls.length > 0, "styles/fonts.css 應有字型路徑");

  for (const rel of fontUrls) {
    const abs = resolve(rootDir, "styles", rel);
    assert.ok(existsSync(abs), `字型檔不存在：${rel}`);
  }
});

test("portal.js 與 portal-core.js：無外部資源、無寫死 site.id === stats、無自動雙欄", () => {
  const portalJs = readFileSync(resolve(rootDir, "portal.js"), "utf8");
  const coreJs = readFileSync(resolve(rootDir, "portal-core.js"), "utf8");

  for (const [name, source] of [
    ["portal.js", portalJs],
    ["portal-core.js", coreJs],
  ]) {
    // 建立 SVG 元素時要指定命名空間。這個網址是識別名稱，不會發出網路請求。
    const urls = source.match(/https?:\/\/[^\s"'`)]+/gi) ?? [];
    for (const url of urls) {
      assert.equal(
        url,
        "http://www.w3.org/2000/svg",
        `${name} 不應包含非 SVG 命名空間的外部網址：${url}`
      );
    }

    assert.ok(
      !/site\.id\s*===\s*["']stats["']/.test(source),
      `${name} 不應寫死 site.id === "stats"`
    );
  }

  assert.ok(
    !portalJs.includes("is-two-col"),
    "portal.js 應移除滿 4 個自動雙欄（is-two-col）的判斷"
  );
});

test("頁尾乖乖彩蛋：圖檔、無障礙屬性、收起互動與點按範圍齊全", () => {
  const html = readFileSync(resolve(rootDir, "index.html"), "utf8");
  const portalCss = readFileSync(resolve(rootDir, "styles/portal.css"), "utf8");
  const portalJs = readFileSync(resolve(rootDir, "portal.js"), "utf8");

  assert.ok(existsSync(resolve(rootDir, "assets/snack-bag.svg")), "assets/snack-bag.svg 必須存在");
  assert.match(html, /class="footer-snack-btn"[\s\S]*?aria-label="守護乖乖"/);
  assert.match(html, /class="footer-snack-btn"[\s\S]*?aria-expanded="false"/);
  assert.match(html, /<img\s+src="assets\/snack-bag\.svg"\s+alt=""\s+width="36"\s+height="45">/);
  assert.match(html, /class="footer-snack-say"[^>]*role="status"/);

  assert.ok(portalJs.includes("今天也要乖喔！"), "portal.js 應包含乖乖對話框文字");
  assert.ok(portalJs.includes("Escape"), "portal.js 應支援按 Esc 收起");
  assert.ok(portalJs.includes("pointerdown"), "portal.js 應處理外部點擊以相容 Safari");

  assert.match(portalCss, /\.footer-snack-btn\s*\{[\s\S]*?min-width:\s*44px;[\s\S]*?min-height:\s*44px;/);
  assert.match(portalCss, /\.footer-snack-btn:focus-visible/);
});
