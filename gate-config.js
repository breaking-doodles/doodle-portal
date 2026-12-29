/**
 * 入口網站密碼設定（由 tools/set-password.mjs 產生，請勿手改）。
 * 這裡只有加鹽雜湊值，沒有明碼（共 4 組）。換密碼：node tools/set-password.mjs 密碼1 密碼2
 */
export const gate = {
  salt: "7247caed8cb853d871376c665d6d450b",
  iterations: 200000,
  hashes: [
    "7b400ec6cad01adbd1423a67347cbeb67e59c9d6a6b971c322555d0190538901",
    "5b4734802d08de455b02d2a8486c04df8098583c020e6b9590f727c5a704acd1",
    "a72238555ef1b7fb4c1b710aa8048aa796eddbdb8f447e96efbbd6c1aece9c71",
    "296e45c6f470fd9bf70a53ccca20aceca30c27b27015b2ace183735dd0fcbdba",
  ],
  rememberDays: 30,
};
