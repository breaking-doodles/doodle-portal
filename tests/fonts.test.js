// 對照 tools/subset-fonts.py 產生的字表和 styles/fonts.css，檢查頁面用字與密碼圓點。
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";

const root = new URL("../", import.meta.url);
const read = (name) => readFileSync(new URL(name, root), "utf8");

test("頁面上的中文字都在字檔裡（沒過就跑 python tools/subset-fonts.py）", () => {
  const charset = new Set(read("fonts/charset.txt").trim());
  const files = ["index.html", "404.html", "links.js", ...readdirSync(root).filter((f) => /^(portal|gate).*\.js$/.test(f))];
  const missing = new Set();
  for (const f of files) {
    if (!existsSync(new URL(f, root))) continue;
    // 這裡逐字掃描原始檔，註解裡的中文字也會算進去。
    for (const ch of read(f)) {
      // 只檢查中日韓文字與全形標點，略過表情符號
      const cp = ch.codePointAt(0);
      const isCjk = (cp >= 0x3000 && cp <= 0x9fff) || (cp >= 0xff00 && cp <= 0xffef);
      if (isCjk && !charset.has(ch)) missing.add(ch);
    }
  }
  assert.deepEqual([...missing], [], `字檔缺這些字：${[...missing].join("")}`);
});

test("密碼框的遮罩圓點（U+2022）在內文字檔裡，登入頁才會和另外兩站一樣", () => {
  const faces = read("styles/fonts.css").split("@font-face").slice(1);
  const hasDot = faces.some(
    (face) =>
      face.includes("GenSekiGothic TW") &&
      /font-weight:\s*400/.test(face) &&
      /unicode-range:[^;]*U\+2022\b/i.test(face)
  );
  assert.ok(hasDot, "內文字檔缺少 •，密碼圓點會改用系統字體；請跑 python tools/subset-fonts.py");
});
