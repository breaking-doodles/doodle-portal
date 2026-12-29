/**
 * 設定（或更換）入口網站的密碼。
 *
 * 用法（在專案根目錄）：
 *   node tools/set-password.mjs 新密碼
 *
 * 只會把「加鹽雜湊值」寫進 gate-config.js，不會存明碼。
 * 換密碼後，所有裝置都要重新輸入一次。改完記得提交並推送 main。
 */
import { pbkdf2Sync, randomBytes } from "node:crypto";
import { writeFileSync } from "node:fs";

const password = process.argv[2];
if (!password || password.length < 6) {
  console.error("請在指令後面加上新密碼，至少 6 個字。例如：node tools/set-password.mjs my-new-pass");
  process.exit(1);
}

const iterations = 200000;
const salt = randomBytes(16).toString("hex");
const hash = pbkdf2Sync(password, Buffer.from(salt, "hex"), iterations, 32, "sha256").toString("hex");

const file = new URL("../gate-config.js", import.meta.url);
writeFileSync(
  file,
  `/**
 * 入口網站密碼設定（由 tools/set-password.mjs 產生，請勿手改）。
 * 這裡只有加鹽雜湊值，沒有明碼。換密碼：node tools/set-password.mjs 新密碼
 */
export const gate = {
  salt: "${salt}",
  iterations: ${iterations},
  hash: "${hash}",
  rememberDays: 30,
};
`,
);
console.log("已更新 gate-config.js。提交並推送 main 後生效。");
