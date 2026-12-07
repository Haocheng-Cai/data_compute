import test from "node:test";
import assert from "node:assert/strict";

import { MAX_DURATION, checkDuration, isAcceptableInput } from "../js/validation.js";

test("空输入：未输入保质期", () => {
  assert.deepEqual(checkDuration(""), { status: "empty" });
  assert.deepEqual(checkDuration(null), { status: "empty" });
  assert.deepEqual(checkDuration(undefined), { status: "empty" });
});

test("正整数通过", () => {
  assert.deepEqual(checkDuration("1"), { status: "ok", value: 1 });
  assert.deepEqual(checkDuration("30"), { status: "ok", value: 30 });
  assert.deepEqual(checkDuration("030"), { status: "ok", value: 30 });
  assert.deepEqual(checkDuration(String(MAX_DURATION)), { status: "ok", value: MAX_DURATION });
});

test("负数、字母、小数被拒绝", () => {
  for (const raw of ["-1", "-30", "abc", "30天", "30.5", "3 0", "1e3", "＋3", "٣٠"]) {
    const check = checkDuration(raw);
    assert.equal(check.status, "invalid", `应当拒绝 ${raw}`);
    assert.ok(check.message.length > 0);
  }
});

test("0 被拒绝（不是正整数）", () => {
  const check = checkDuration("0");
  assert.equal(check.status, "invalid");
  assert.match(check.message, /大于 0/);
});

test("超过上限被拒绝", () => {
  const check = checkDuration("10000");
  assert.equal(check.status, "invalid");
  assert.match(check.message, /9999/);
});

test("输入形态过滤：只接受空串或最多 4 位数字", () => {
  assert.equal(isAcceptableInput(""), true);
  assert.equal(isAcceptableInput("30"), true);
  assert.equal(isAcceptableInput("9999"), true);
  assert.equal(isAcceptableInput("10000"), false);
  assert.equal(isAcceptableInput("30.5"), false);
  assert.equal(isAcceptableInput("-3"), false);
  assert.equal(isAcceptableInput("abc"), false);
});
