import { test } from "node:test";
import assert from "node:assert/strict";
import { pbkdf2Sync } from "node:crypto";
import { readFileSync } from "node:fs";
import { gate } from "../gate-config.js";
import { derive, checkPassword, isRemembered, remember, forget } from "../gate-core.js";

/** 假的 localStorage，讓測試不用瀏覽器。 */
function memoryStorage() {
  const data = new Map();
  return {
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => data.set(k, String(v)),
    removeItem: (k) => data.delete(k),
  };
}

const sample = { salt: "00112233445566778899aabbccddeeff", iterations: 1000, rememberDays: 30 };
sample.hash = pbkdf2Sync("correct-horse", Buffer.from(sample.salt, "hex"), 1000, 32, "sha256").toString("hex");

test("密碼設定只有雜湊值，格式正確", () => {
  assert.match(gate.salt, /^[0-9a-f]{32}$/);
  assert.match(gate.hash, /^[0-9a-f]{64}$/);
  assert.ok(gate.iterations >= 100000, "雜湊次數太少，容易被猜");
  assert.ok(gate.rememberDays > 0);
  assert.ok(!/password\s*[:=]/i.test(readFileSync(new URL("../gate-config.js", import.meta.url), "utf8")));
});

test("瀏覽器算法和換密碼工具（Node crypto）結果一致", async () => {
  assert.equal(await derive("correct-horse", sample.salt, 1000), sample.hash);
});

test("密碼對才通過", async () => {
  assert.equal(await checkPassword("correct-horse", sample), true);
  assert.equal(await checkPassword("wrong", sample), false);
});

test("記住 30 天，過期或換密碼就失效，鎖定後失效", () => {
  const storage = memoryStorage();
  const now = Date.UTC(2027, 0, 1);
  assert.equal(isRemembered(sample, storage, now), false);
  remember(sample, storage, now);
  assert.equal(isRemembered(sample, storage, now + 29 * 864e5), true);
  assert.equal(isRemembered(sample, storage, now + 31 * 864e5), false);
  assert.equal(isRemembered({ ...sample, hash: "0".repeat(64) }, storage, now), false);
  forget(storage);
  assert.equal(isRemembered(sample, storage, now), false);
});

test("頁面一開始就是鎖定狀態，並載入密碼畫面", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  assert.match(html, /<html[^>]*class="gate-locked"/);
  assert.match(html, /id="gate"/);
  assert.ok(html.indexOf('src="gate.js"') < html.indexOf('src="portal.js"'));
});
