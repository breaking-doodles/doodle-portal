// 核對 index.html 的分享資訊和本機預覽圖 assets/share.png，全程不用下載圖片。
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

const PNG_SIGNATURE = Buffer.from("89504e470d0a1a0a", "hex");

// 把 name 或 property 轉成小寫當索引。只讀雙引號包住的屬性，同名時保留最後一筆。
function readMeta(html) {
  const tags = new Map();
  for (const [tag] of html.matchAll(/<meta\b[^>]*>/gi)) {
    const key = tag.match(/\b(?:name|property)="([^"]+)"/i)?.[1];
    const content = tag.match(/\bcontent="([^"]*)"/i)?.[1];
    if (key) tags.set(key.toLowerCase(), content ?? "");
  }
  return tags;
}

test("index.html：分享連結的 meta 標籤完整且 og:image 為 https 絕對網址", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const meta = readMeta(html);

  assert.match(html, /<title>亂入中 Breaking Doodles — 工作人員入口網站<\/title>/);
  assert.equal(meta.get("robots"), "noindex, nofollow");

  assert.equal(meta.get("description"), "展覽工作人員常用網址，一頁找齊。");
  assert.equal(meta.get("theme-color"), "#40c2c2");
  assert.equal(meta.get("og:type"), "website");
  assert.equal(meta.get("og:locale"), "zh_TW");
  assert.equal(meta.get("og:site_name"), "亂入中 Breaking Doodles");
  assert.equal(meta.get("og:url"), "https://breaking-doodles.github.io/doodle-portal/");
  assert.equal(meta.get("og:title"), "亂入中入口網站");
  assert.equal(meta.get("og:description"), "展覽工作人員常用網址，一頁找齊。");

  const image = meta.get("og:image") ?? "";
  assert.equal(image, "https://breaking-doodles.github.io/doodle-portal/assets/share.png");
  assert.match(image, /^https:\/\//);
  assert.doesNotThrow(() => new URL(image));

  assert.equal(meta.get("og:image:type"), "image/png");
  assert.equal(meta.get("og:image:width"), "1200");
  assert.equal(meta.get("og:image:height"), "630");
  assert.ok(meta.get("og:image:alt"), "缺少 og:image:alt");
  assert.equal(meta.get("twitter:card"), "summary_large_image");
});

test("assets/share.png：本機預覽圖存在且為 1200x630 PNG", () => {
  const fileUrl = new URL("../assets/share.png", import.meta.url);
  assert.ok(existsSync(fileUrl), "assets/share.png 不存在（尚未放入預覽圖）");
  const bytes = readFileSync(fileUrl);
  assert.ok(bytes.length >= 24, "assets/share.png 檔案過小，不是有效的 PNG");
  assert.ok(bytes.subarray(0, 8).equals(PNG_SIGNATURE), "assets/share.png 不是有效的 PNG 檔案");
  assert.equal(bytes.subarray(12, 16).toString("ascii"), "IHDR", "assets/share.png 缺少 PNG IHDR 區塊");
  // 從檔頭往後跳過 16 個位元組，就能讀到 IHDR 的寬和高。兩者各占 4 個位元組，高位在前。
  assert.equal(bytes.readUInt32BE(16), 1200, "assets/share.png 寬度必須為 1200");
  assert.equal(bytes.readUInt32BE(20), 630, "assets/share.png 高度必須為 630");
});
