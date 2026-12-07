/**
 * 日期计算模块 —— 纯函数，不依赖 DOM，可直接在 Node 中测试。
 *
 * 全部运算基于 UTC 日期分量（年 / 月 / 日），不使用时间戳加减，
 * 因此不受夏令时和本地时区影响：同一组输入在任何时区都得到同一个日期。
 *
 * 业务口径：加法口径，生产当天不计入保质期。
 *   生产日期 2026-12-01 + 30 天 = 2026-12-31
 */

/** 保质期单位 */
export const UNIT = Object.freeze({
  DAYS: "days",
  MONTHS: "months",
});

function isValidDate(value) {
  return value instanceof Date && !Number.isNaN(value.getTime());
}

function assertDate(value) {
  if (!isValidDate(value)) {
    throw new TypeError("请输入有效的生产日期");
  }
}

function assertInteger(value) {
  if (!Number.isSafeInteger(value)) {
    throw new RangeError("请输入有效的正整数保质期");
  }
}

/**
 * 用 UTC 分量构造日期。
 * 不用 Date.UTC()，因为它会把 0–99 的年份映射到 1900–1999。
 * 月份、日期允许溢出，Date 会自动进位（addDays / addMonths 依赖这一点）。
 */
function fromUTCParts(year, monthIndex, day) {
  const date = new Date(0);
  date.setUTCFullYear(year, monthIndex, day);
  date.setUTCHours(0, 0, 0, 0);
  return date;
}

/**
 * 按天计算：生产日期 + N 天。
 * @param {Date} date 生产日期（只看 UTC 年月日）
 * @param {number} days 整数天数
 * @returns {Date}
 */
export function addDays(date, days) {
  assertDate(date);
  assertInteger(days);

  return fromUTCParts(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate() + days
  );
}

/**
 * 按自然月计算：生产日期 + N 个自然月。
 * 日期尽可能保持不变；目标月份没有对应日期时取该月最后一天（自动处理闰年）。
 * @param {Date} date 生产日期（只看 UTC 年月日）
 * @param {number} months 整数月数
 * @returns {Date}
 */
export function addMonths(date, months) {
  assertDate(date);
  assertInteger(months);

  const year = date.getUTCFullYear();
  const monthIndex = date.getUTCMonth();
  const day = date.getUTCDate();

  // 「目标月份 + 1」的 0 日 = 目标月份最后一天
  const lastDayOfTarget = fromUTCParts(year, monthIndex + months + 1, 0).getUTCDate();

  return fromUTCParts(year, monthIndex + months, Math.min(day, lastDayOfTarget));
}

/**
 * 统一计算入口。
 * @param {Date} productionDate 生产日期
 * @param {number} duration 保质期，正整数
 * @param {"days"|"months"} unit 单位
 * @returns {Date} 保质期至日期
 * @throws 输入非法或结果超出可表示范围时抛出 Error
 */
export function calculateExpiry(productionDate, duration, unit) {
  if (!Number.isSafeInteger(duration) || duration <= 0) {
    throw new RangeError("请输入有效的正整数保质期");
  }

  let result;
  if (unit === UNIT.DAYS) {
    result = addDays(productionDate, duration);
  } else if (unit === UNIT.MONTHS) {
    result = addMonths(productionDate, duration);
  } else {
    throw new Error("不支持的保质期单位");
  }

  if (!isValidDate(result)) {
    throw new RangeError("计算结果超出支持的日期范围");
  }

  return result;
}

/**
 * 把 "YYYY-MM-DD" 解析为 UTC 日期。非法日期（如 2026-02-30）会被拒绝。
 * @param {string} text
 * @returns {Date}
 */
export function parseDate(text) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(text ?? "").trim());
  if (!match) {
    throw new RangeError("请输入有效的生产日期");
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  const date = fromUTCParts(year, month - 1, day);
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    throw new RangeError("请输入有效的生产日期");
  }

  return date;
}

/**
 * 格式化为 "YYYY-MM-DD"。
 * @param {Date} date
 * @returns {string}
 */
export function formatDate(date) {
  assertDate(date);

  const year = String(date.getUTCFullYear()).padStart(4, "0");
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}
