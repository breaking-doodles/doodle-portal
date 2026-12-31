// 檢查 gate-config.js 的格式、gate-core.js 的驗證與記憶期限，以及 index.html 的初始鎖定狀態。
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

// 固定測試用的鹽值和次數，用 Node 算出預期結果，和瀏覽器的算法比對。
const sample = { salt: "00112233445566778899aabbccddeeff", iterations: 1000, rememberDays: 30 };
const h = (pw) => pbkdf2Sync(pw, Buffer.from(sample.salt, "hex"), 1000, 32, "sha256").toString("hex");
sample.hashes = [h("correct-horse"), h("second-pass")];

test("密碼設定只有雜湊值，格式正確", () => {
  assert.match(gate.salt, /^[0-9a-f]{32}$/);
  assert.ok(Array.isArray(gate.hashes) && gate.hashes.length >= 1);
  for (const hash of gate.hashes) assert.match(hash, /^[0-9a-f]{64}$/);
  assert.equal(new Set(gate.hashes).size, gate.hashes.length, "有重複的密碼");
  assert.ok(gate.iterations >= 100000, "雜湊次數太少，容易被猜");
  assert.ok(gate.rememberDays > 0);
});

test("瀏覽器算法和換密碼工具（Node crypto）結果一致", async () => {
  assert.equal(await derive("correct-horse", sample.salt, 1000), sample.hashes[0]);
});

test("多組密碼任一組都通過，錯的不通過", async () => {
  assert.equal(await checkPassword("correct-horse", sample), sample.hashes[0]);
  assert.equal(await checkPassword("second-pass", sample), sample.hashes[1]);
  assert.equal(await checkPassword("wrong", sample), "");
});

test("舊格式（單一 hash）也能用", async () => {
  const legacy = { ...sample, hashes: undefined, hash: sample.hashes[0] };
  assert.equal(await checkPassword("correct-horse", legacy), sample.hashes[0]);
});

test("記住 30 天；過期、該組密碼被拿掉、或按鎖定就失效", () => {
  const storage = memoryStorage();
  // 直接傳入模擬時間。一天有 86,400,000 毫秒，寫成科學記號就是 864e5。
  const now = Date.UTC(2027, 0, 1);
  assert.equal(isRemembered(sample, storage, now), false);
  remember(sample, sample.hashes[1], storage, now);
  assert.equal(isRemembered(sample, storage, now + 29 * 864e5), true);
  assert.equal(isRemembered(sample, storage, now + 31 * 864e5), false);
  // 拿掉第二組，用第二組登入的裝置失效；第一組不受影響
  assert.equal(isRemembered({ ...sample, hashes: [sample.hashes[0]] }, storage, now), false);
  forget(storage);
  assert.equal(isRemembered(sample, storage, now), false);
});

test("頁面一開始就是鎖定狀態，並載入密碼畫面", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  assert.match(html, /<html[^>]*class="gate-locked"/);
  assert.match(html, /id="gate"/);
  assert.ok(html.indexOf('src="gate.js"') < html.indexOf('src="portal.js"'));
});
