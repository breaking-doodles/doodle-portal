import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { sites, getSiteBase, buildLinkUrl } from "../links.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, "..");

/** 由美術分支（art/brand-assets）負責的檔案，本分支未合併前不強制存在 */
const ART_BRANCH_PATHS = new Set([
  "styles/tokens.css",
  "assets/favicon.svg",
  "assets/wordmark.svg",
  "assets/hero.svg",
  "assets/logo-mark.svg",
  "assets/halftone.svg",
]);

test("links.js：每個網站與連結的 id 皆不重複且為 https 網址", () => {
  assert.ok(Array.isArray(sites) && sites.length > 0, "sites 不可為空");

  const siteIds = new Set();
  const linkIds = new Set();

  for (const site of sites) {
    assert.ok(site.id, "網站必須有 id");
    assert.ok(!siteIds.has(site.id), `網站 id 重複：${site.id}`);
    siteIds.add(site.id);

    assert.match(site.base, /^https:\/\//, `${site.id} 的 base 必須是 https`);
    assert.doesNotThrow(() => new URL(site.base));

    if (site.baseProduction) {
      assert.match(site.baseProduction, /^https:\/\//, `${site.id} 的 baseProduction 必須是 https`);
      assert.doesNotThrow(() => new URL(site.baseProduction));
    }

    assert.ok(Array.isArray(site.links) && site.links.length > 0, `${site.id} 必須有 links`);

    for (const link of site.links) {
      assert.ok(link.id, "連結必須有 id");
      assert.ok(!linkIds.has(link.id), `連結 id 重複：${link.id}`);
      linkIds.add(link.id);

      const fullUrl = buildLinkUrl(getSiteBase(site, "test"), link.path);
      assert.match(fullUrl, /^https:\/\//, `組合後的網址必須是 https：${fullUrl}`);
      assert.doesNotThrow(() => new URL(fullUrl));
    }
  }
});

test("index.html：引用的程式與字型檔案皆存在，且無外部 http(s) 資源", () => {
  const html = readFileSync(resolve(rootDir, "index.html"), "utf8");

  // 檢查 href / src 屬性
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

test("styles/fonts.css 與 styles/portal.css：字檔存在且無外部 http(s) 資源", () => {
  const fontsCss = readFileSync(resolve(rootDir, "styles/fonts.css"), "utf8");
  const portalCss = readFileSync(resolve(rootDir, "styles/portal.css"), "utf8");

  for (const [name, css] of [
    ["styles/fonts.css", fontsCss],
    ["styles/portal.css", portalCss],
  ]) {
    assert.ok(!/https?:\/\//i.test(css), `${name} 不得包含外部 http(s) 資源`);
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

test("portal.js：無外部 CDN 或外部 http 資源", () => {
  const js = readFileSync(resolve(rootDir, "portal.js"), "utf8");
  const urls = js.match(/https?:\/\/[^\s"'`)]+/gi) ?? [];
  for (const url of urls) {
    assert.equal(
      url,
      "http://www.w3.org/2000/svg",
      `portal.js 不應包含非 SVG 命名空間的外部網址：${url}`
    );
  }
});
