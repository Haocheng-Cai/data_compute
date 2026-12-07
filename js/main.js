import { UNIT, calculateExpiry, formatDate, parseDate } from "./dateCalculator.js";
import { checkDuration, isAcceptableInput } from "./validation.js";

/** 复制到剪贴板的内容格式；只想复制纯日期就改成 "{date}" */
const COPY_TEMPLATE = "保质期至：{date}";

const UNIT_LABEL = {
  [UNIT.DAYS]: "天",
  [UNIT.MONTHS]: "个月",
};

const els = {
  productionDate: document.getElementById("productionDate"),
  duration: document.getElementById("duration"),
  unitRadios: Array.from(document.querySelectorAll('input[name="unit"]')),
  error: document.getElementById("durationError"),
  result: document.getElementById("result"),
  resultDate: document.getElementById("resultDate"),
  resultRule: document.getElementById("resultRule"),
  copyBtn: document.getElementById("copyBtn"),
  resetBtn: document.getElementById("resetBtn"),
  toast: document.getElementById("toast"),
};

/** 上一次可接受的保质期输入，用于拒绝非法字符时回退 */
let lastValidDuration = "";
let toastTimer = null;

function pad2(value) {
  return String(value).padStart(2, "0");
}

/** 本地时区的今天，格式 YYYY-MM-DD */
function todayText() {
  const now = new Date();
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
}

function currentUnit() {
  const checked = els.unitRadios.find((radio) => radio.checked);
  return checked ? checked.value : UNIT.DAYS;
}

function showError(message) {
  els.error.textContent = message;
  els.error.hidden = false;
  els.duration.setAttribute("aria-invalid", "true");
}

function clearError() {
  els.error.hidden = true;
  els.error.textContent = "";
  els.duration.removeAttribute("aria-invalid");
}

function hideResult() {
  els.result.hidden = true;
  els.copyBtn.disabled = true;
}

function showResult(expiry, duration, unit) {
  els.resultDate.textContent = formatDate(expiry);
  els.resultRule.textContent = `计算方式：生产日期 + ${duration} ${UNIT_LABEL[unit]}`;
  els.result.hidden = false;
  els.copyBtn.disabled = false;
}

/** 任何输入变化后重新计算；输入不完整时不显示结果 */
function render() {
  const check = checkDuration(els.duration.value);

  if (check.status === "invalid") {
    showError(check.message);
    hideResult();
    return;
  }

  clearError();

  if (check.status === "empty" || !els.productionDate.value) {
    hideResult();
    return;
  }

  try {
    const production = parseDate(els.productionDate.value);
    const unit = currentUnit();
    const expiry = calculateExpiry(production, check.value, unit);
    showResult(expiry, check.value, unit);
  } catch (error) {
    showError(error.message);
    hideResult();
  }
}

function handleDurationInput() {
  const raw = els.duration.value;

  if (isAcceptableInput(raw)) {
    lastValidDuration = raw;
    render();
    return;
  }

  // 非法字符：恢复上一次的有效值，不做静默过滤，避免 "30.5" 变成 "305"
  els.duration.value = lastValidDuration;
  render();
  showError("只允许输入正整数");
}

function showToast(message) {
  els.toast.textContent = message;
  els.toast.classList.add("toast--visible");

  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    els.toast.classList.remove("toast--visible");
  }, 1800);
}

/** navigator.clipboard 只在安全上下文可用，局域网 http 预览时需要兜底 */
function legacyCopy(text) {
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.top = "-1000px";
  textarea.style.opacity = "0";
  document.body.append(textarea);
  textarea.select();

  let copied = false;
  try {
    copied = document.execCommand("copy");
  } catch {
    copied = false;
  } finally {
    textarea.remove();
  }

  return copied;
}

async function copyResult() {
  if (els.result.hidden) return;

  const text = COPY_TEMPLATE.replace("{date}", els.resultDate.textContent);
  let copied = false;

  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      copied = true;
    } catch {
      copied = false;
    }
  }

  if (!copied) {
    copied = legacyCopy(text);
  }

  showToast(copied ? "已复制" : "复制失败，请长按结果手动复制");
}

function reset() {
  els.productionDate.value = todayText();
  els.duration.value = "";
  lastValidDuration = "";
  for (const radio of els.unitRadios) {
    radio.checked = radio.value === UNIT.DAYS;
  }
  render();
  showToast("已重置");
}

function init() {
  els.productionDate.value = todayText();

  els.productionDate.addEventListener("input", render);
  els.productionDate.addEventListener("change", render);
  els.duration.addEventListener("input", handleDurationInput);
  for (const radio of els.unitRadios) {
    radio.addEventListener("change", render);
  }
  els.copyBtn.addEventListener("click", copyResult);
  els.resetBtn.addEventListener("click", reset);

  render();
}

init();

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./service-worker.js").catch(() => {
      /* 离线缓存不可用不影响计算 */
    });
  });
}
