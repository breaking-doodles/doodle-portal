/**
 * 設定（或更換）入口網站的密碼，可以一次設定好幾組，任一組都能進。
 *
 * 用法（在專案根目錄）：
 *   node tools/set-password.mjs 密碼1 密碼2 密碼3
 *
 * 每次執行都會「整組換掉」：沒列出來的舊密碼就不能用了，
 * 用那組登入過的裝置也會被登出。
 * 只會把「加鹽雜湊值」寫進 gate-config.js，不會存明碼。
 * 換密碼後，所有裝置都要重新輸入一次。改完記得提交並推送 main。
 */
import { pbkdf2Sync, randomBytes } from "node:crypto";
import { writeFileSync } from "node:fs";

const passwords = [...new Set(process.argv.slice(2))];
if (passwords.length === 0 || passwords.some((p) => p.length < 6)) {
  console.error("請在指令後面加上密碼，每組至少 6 個字。例如：node tools/set-password.mjs dmd116 2027dmd");
  process.exit(1);
}

const iterations = 200000;
// 每次都重新產生鹽值，所以就算密碼相同，裝置記住的舊雜湊值也會失效。
const salt = randomBytes(16).toString("hex");
// 這裡的 32 個位元組對應 gate-core.js 裡的 256 位元，兩邊的算法要一致。
const hashes = passwords.map((p) =>
  pbkdf2Sync(p, Buffer.from(salt, "hex"), iterations, 32, "sha256").toString("hex"),
);

const file = new URL("../gate-config.js", import.meta.url);
writeFileSync(
  file,
  `/**
 * 入口網站密碼設定（由 tools/set-password.mjs 產生，請勿手改）。
 * 這裡只有加鹽雜湊值，沒有明碼（共 ${hashes.length} 組）。換密碼：node tools/set-password.mjs 密碼1 密碼2
 */
export const gate = {
  salt: "${salt}",
  iterations: ${iterations},
  hashes: [
${hashes.map((h) => `    "${h}",`).join("\n")}
  ],
  rememberDays: 30,
};
`,
);
console.log(`已更新 gate-config.js（${hashes.length} 組密碼）。提交並推送 main 後生效。`);
