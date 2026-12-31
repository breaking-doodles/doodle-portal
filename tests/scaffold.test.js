// 確認專案保留 docs/SPEC.md，讓接手的人能找到網站規格。
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";

test("規格書存在", () => {
  assert.ok(existsSync(new URL("../docs/SPEC.md", import.meta.url)));
});
