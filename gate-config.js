/**
 * 入口網站密碼設定（由 tools/set-password.mjs 產生，請勿手改）。
 * 這裡只有加鹽雜湊值，沒有明碼。換密碼：node tools/set-password.mjs 新密碼
 */
export const gate = {
  salt: "a95273d690cfa4d4c25f45d49fdad851",
  iterations: 200000,
  hash: "bcdcdf61b5350b05585858961bdf47f8c69336118ef688820b5e36c63157a550",
  rememberDays: 30,
};
