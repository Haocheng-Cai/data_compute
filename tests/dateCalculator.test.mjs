import test from "node:test";
import assert from "node:assert/strict";

import {
  UNIT,
  addDays,
  addMonths,
  calculateExpiry,
  formatDate,
  parseDate,
} from "../js/dateCalculator.js";

const d = (text) => parseDate(text);
const result = (production, duration, unit) =>
  formatDate(calculateExpiry(d(production), duration, unit));

test("按天计算", async (t) => {
  await t.test("普通天数", () => {
    assert.equal(result("2026-12-01", 7, UNIT.DAYS), "2026-12-08");
    assert.equal(result("2026-12-01", 30, UNIT.DAYS), "2026-12-31");
  });

  await t.test("跨年", () => {
    assert.equal(result("2026-12-07", 30, UNIT.DAYS), "2027-01-06");
    assert.equal(result("2026-12-07", 90, UNIT.DAYS), "2027-03-07");
  });

  await t.test("跨闰年 2 月", () => {
    assert.equal(result("2024-02-28", 1, UNIT.DAYS), "2024-02-29");
    assert.equal(result("2025-02-28", 1, UNIT.DAYS), "2025-03-01");
  });

  await t.test("1 天即次日", () => {
    assert.equal(result("2026-12-31", 1, UNIT.DAYS), "2027-01-01");
  });
});

test("按自然月计算", async (t) => {
  await t.test("普通月份", () => {
    assert.equal(result("2026-01-01", 1, UNIT.MONTHS), "2026-02-01");
    assert.equal(result("2026-01-15", 1, UNIT.MONTHS), "2026-02-15");
  });

  await t.test("月末截断", () => {
    assert.equal(result("2026-01-31", 1, UNIT.MONTHS), "2026-02-28");
    assert.equal(result("2026-01-31", 3, UNIT.MONTHS), "2026-04-30");
    assert.equal(result("2026-03-31", 1, UNIT.MONTHS), "2026-04-30");
  });

  await t.test("闰年", () => {
    assert.equal(result("2024-01-31", 1, UNIT.MONTHS), "2024-02-29");
    assert.equal(result("2024-02-29", 12, UNIT.MONTHS), "2025-02-28");
  });

  await t.test("跨年月份", () => {
    assert.equal(result("2026-12-01", 3, UNIT.MONTHS), "2027-03-01");
    assert.equal(result("2026-11-30", 24, UNIT.MONTHS), "2028-11-30");
  });
});

test("单位切换后重新计算", () => {
  assert.equal(result("2026-12-07", 30, UNIT.DAYS), "2027-01-06");
  assert.equal(result("2026-12-07", 30, UNIT.MONTHS), "2029-06-07");
});

test("非法保质期被拒绝", () => {
  const invalid = [0, -1, -30, 1.5, 30.5, Number.NaN, Infinity, "30", null, undefined];

  for (const duration of invalid) {
    assert.throws(
      () => calculateExpiry(d("2026-12-01"), duration, UNIT.DAYS),
      /正整数/,
      `应当拒绝 ${String(duration)}`
    );
  }
});

test("不支持的单位被拒绝", () => {
  assert.throws(() => calculateExpiry(d("2026-12-01"), 30, "weeks"), /单位/);
  assert.throws(() => calculateExpiry(d("2026-12-01"), 30, "天"), /单位/);
});

test("非法生产日期被拒绝", () => {
  for (const text of ["", "2026-2-1", "2026/12/01", "2026-02-30", "2026-13-01", "abc"]) {
    assert.throws(() => parseDate(text), /生产日期/, `应当拒绝 ${text}`);
  }
  assert.throws(() => calculateExpiry(new Date("nope"), 30, UNIT.DAYS), /生产日期/);
});

test("parseDate 与 formatDate 互逆", () => {
  for (const text of ["2026-01-01", "2024-02-29", "2026-12-31", "1999-09-09"]) {
    assert.equal(formatDate(parseDate(text)), text);
  }
});

test("addDays / addMonths 不修改传入的日期", () => {
  const production = d("2026-01-31");
  addDays(production, 30);
  addMonths(production, 1);
  assert.equal(formatDate(production), "2026-01-31");
});

test("结果与运行时区无关", () => {
  // 输入是纯日期，结果只取决于 UTC 日历分量；这里断言输出格式恒为 YYYY-MM-DD
  const expiry = calculateExpiry(d("2026-12-07"), 30, UNIT.DAYS);
  assert.equal(formatDate(expiry), "2027-01-06");
  assert.equal(expiry.getUTCHours(), 0);
});

test("大数值仍在可表示范围内", () => {
  assert.equal(result("2026-12-07", 9999, UNIT.DAYS), "2054-04-23");
  assert.equal(result("2026-12-07", 9999, UNIT.MONTHS), "2860-03-07");
});
