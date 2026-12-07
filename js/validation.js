/**
 * 输入校验模块 —— 只负责「保质期」这一个输入框，不依赖 DOM。
 */

/** 支持的最大保质期数值（4 位数，足够覆盖真实场景，同时避免溢出） */
export const MAX_DURATION = 9999;

const DIGITS_ONLY = /^\d+$/;
/** 输入框允许的形态：空或最多 4 位数字 */
const ACCEPTABLE_INPUT = /^\d{0,4}$/;

export function isPositiveInteger(value) {
  return Number.isSafeInteger(value) && value > 0;
}

/**
 * 检查保质期输入。
 * @param {string|number|null|undefined} raw
 * @returns {{status:"empty"}|{status:"invalid",message:string}|{status:"ok",value:number}}
 */
export function checkDuration(raw) {
  const text = String(raw ?? "");

  if (text === "") {
    return { status: "empty" };
  }

  if (!DIGITS_ONLY.test(text)) {
    return { status: "invalid", message: "只允许输入正整数" };
  }

  const value = Number(text);

  if (value <= 0) {
    return { status: "invalid", message: "保质期需大于 0" };
  }

  if (value > MAX_DURATION) {
    return { status: "invalid", message: `保质期不能超过 ${MAX_DURATION}` };
  }

  return { status: "ok", value };
}

/**
 * 判断一次输入事件后的值是否可以直接接受。
 * 不接受时，界面应恢复上一次的有效值并提示用户，而不是悄悄过滤字符
 * （把 "30.5" 过滤成 "305" 会得出一个看起来正确、实际错误的结果）。
 * @param {string} raw
 * @returns {boolean}
 */
export function isAcceptableInput(raw) {
  return ACCEPTABLE_INPUT.test(String(raw ?? ""));
}
