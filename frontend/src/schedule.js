// 還款明細表：資料整理、日期計算、CSV 下載、PDF（列印）匯出。
import { CURRENCY, money, num } from "./format";

const pad = (n) => String(n).padStart(2, "0");

/** Date -> "YYYY-MM-DD"（用本地時間，避免時區造成差一天） */
export function isoDate(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** 預設首次還款日：下個月 1 號 */
export function defaultStartDate() {
  const now = new Date();
  return isoDate(new Date(now.getFullYear(), now.getMonth() + 1, 1));
}

function parseDate(value) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value ?? "");
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Number.isNaN(d.getTime()) ? null : d;
}

// 永遠從「第一期的日期」往後推，所以 1/31 -> 2/28 -> 3/31（不會一路變成 28 號）
function addMonths(start, months) {
  const y = start.getFullYear();
  const m = start.getMonth() + months;
  const lastDay = new Date(y, m + 1, 0).getDate();
  return new Date(y, m, Math.min(start.getDate(), lastDay));
}

const formatters = {};
export function formatDate(date, lang) {
  if (!date) return "—";
  const locale = lang === "zh" ? "zh-TW" : "en-GB";
  formatters[locale] ??= new Intl.DateTimeFormat(locale, {
    year: "numeric",
    month: "short",
    day: "2-digit",
  });
  return formatters[locale].format(date);
}

/**
 * 後端結果 -> 明細列。
 * 期初結餘 = 上一期的期末結餘（第一期 = 貸款額），所以不需要改後端。
 */
export function buildRows(data, startDate, meta) {
  const start = parseDate(startDate);
  let opening = data.loanAmount;
  const rows = data.schedule.map((r, i) => {
    const closing = Math.abs(r.balance) < 0.005 ? 0 : r.balance; // 最後一期必為 0.00
    const row = {
      index: i,
      period: r.period,
      date: start ? addMonths(start, i) : null,
      opening,
      payment: r.payment,
      principal: r.principal,
      interest: r.interest,
      closing,
    };
    opening = closing;
    return row;
  });

  // Flat Rate：總還款 = 貸款額 × (1 + 利率 × 年數)，前 n-1 期固定，最後一期補差額
  if (meta?.interestType === "flat" && rows.length > 1) {
    const r2 = (x) => Math.round(x * 100) / 100;
    const n = rows.length;
    const total = r2(data.loanAmount * (1 + (Number(meta.annualInterestRate) / 100) * (n / 12)));
    const pmt = r2(total / n);
    const lastPmt = r2(total - pmt * (n - 1));

    rows.forEach((r, i) => {
      r.payment = i === n - 1 ? lastPmt : pmt;
    });

    const prevPrincipal =
      rows.slice(0, -1).reduce((acc, r) => acc + Math.round(r.principal * 100), 0) / 100;
    const last = rows[n - 1];
    last.principal = r2(data.loanAmount - prevPrincipal);
    last.interest = r2(lastPmt - last.principal);
    last.closing = 0;
  }
  return rows;
}

/** 累計本金 / 利息 / 還款總額（以「分」為單位加總，避免浮點誤差） */
export function summarize(rows) {
  const sum = (key) => rows.reduce((acc, r) => acc + Math.round(r[key] * 100), 0) / 100;
  return {
    principal: sum("principal"),
    interest: sum("interest"),
    payment: sum("payment"),
  };
}

/** 計算有效年利率 EIR (%)
 *  - flat（平息）：月 IRR × 12，與 Excel 的 =IRR(現金流,0)*12 相同
 *  - reducing（餘額遞減）：月 IRR 複利 12 個月，(1+IRR)^12 - 1 */
export function computeEir(rows, interestType = "reducing") {
  if (!rows.length) return 0;
  const principal = Number(rows[0].opening) || 0;
  if (principal <= 0) return 0;

  const payments = rows.map((r) => Number(r.payment) || 0);
  const totalPaid = payments.reduce((a, b) => a + b, 0);
  if (totalPaid <= principal) return 0;

  let low = 0;
  let high = 1;
  for (let iter = 0; iter < 100; iter++) {
    const mid = (low + high) / 2;
    let pv = 0;
    let discount = 1;
    for (let i = 0; i < payments.length; i++) {
      discount *= 1 + mid;
      pv += payments[i] / discount;
    }
    if (pv > principal) low = mid; // 折現後還比貸款額大 → 利率還不夠高
    else high = mid;
  }
  const monthlyIrr = (low + high) / 2;

  return interestType === "flat"
    ? monthlyIrr * 12 * 100
    : (Math.pow(1 + monthlyIrr, 12) - 1) * 100;
}

/** 下一期（今天或之後的第一個還款日）的位置；沒有填日期或已還完則回傳 -1 */
export function findNextIndex(rows) {
  if (!rows.length || !rows[0].date) return -1;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return rows.findIndex((r) => r.date >= today);
}

export function columnLabels(t, withCurrency = false) {
  const cur = withCurrency ? ` (${CURRENCY})` : "";
  return {
    no: t("sched.no"),
    date: t("sched.date"),
    opening: t("sched.opening") + cur,
    instalment: t("sched.instalment") + cur,
    principal: t("sched.principal") + cur,
    interest: t("sched.interest") + cur,
    closing: t("sched.closing") + cur,
  };
}

// ============ CSV ============

const csvCell = (v) => {
  const s = String(v ?? "");
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function downloadCsv({ rows, t }) {
  const h = columnLabels(t, true);
  const lines = [
    [h.no, h.date, h.opening, h.instalment, h.principal, h.interest, h.closing],
    ...rows.map((r) => [
      r.period,
      r.date ? isoDate(r.date) : "",
      r.opening.toFixed(2),
      r.payment.toFixed(2),
      r.principal.toFixed(2),
      r.interest.toFixed(2),
      r.closing.toFixed(2),
    ]),
  ];
  // 開頭加 BOM，Excel 開啟中文標題才不會亂碼
  const csv = "\uFEFF" + lines.map((l) => l.map(csvCell).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "loan-repayment-schedule.csv";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ============ PDF（用瀏覽器列印 → 另存為 PDF） ============

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const PRINT_CSS = `
@page { size: A4; margin: 14mm 12mm; }
* { box-sizing: border-box; }
body { margin: 0; color: #17203a; font-size: 11px; line-height: 1.45;
  font-family: system-ui, -apple-system, "Segoe UI", "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif;
  -webkit-print-color-adjust: exact; print-color-adjust: exact; }
h1 { font-size: 18px; margin: 0 0 10px; }
.grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px 10px; margin-bottom: 10px; }
.grid div { border: 1px solid #d5dcec; border-radius: 6px; padding: 5px 8px; }
.grid span { display: block; color: #55607a; font-size: 10px; }
.grid strong { font-size: 12px; }
.grid .hl { background: #e4ecfa; }
table { width: 100%; border-collapse: collapse; margin-top: 12px; font-variant-numeric: tabular-nums; }
th, td { padding: 4px 6px; text-align: right; border-bottom: 1px solid #e1e6f2; white-space: nowrap; }
th { background: #e4ecfa; font-size: 10px; }
th.c, td.c { text-align: center; }
thead { display: table-header-group; }
tfoot { display: table-row-group; }
tr { page-break-inside: avoid; }
tr.final td { font-weight: 700; background: #fdf1dc; }
tfoot td { font-weight: 700; background: #f2f5fb; border-top: 2px solid #17203a; }
.foot { margin-top: 10px; color: #55607a; font-size: 10px; }
.charts { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 12px; break-inside: avoid; }
.chart-card { border: 1px solid #d5dcec; border-radius: 6px; padding: 6px 8px; }
.chart-card h3 { margin: 0 0 4px; font-size: 11px; }
.chart-card svg { width: 100%; height: auto; display: block; }
.legend { font-size: 10px; color: #55607a; margin-top: 2px; }
.legend i { display: inline-block; width: 8px; height: 8px; margin: 0 4px 0 8px; border-radius: 2px; }
.legend i:first-child { margin-left: 0; }
.no-print { padding: 10px; text-align: center; }
.no-print button { font-size: 16px; padding: 10px 18px; border: 0; border-radius: 8px; background: #3b6bef; color: #fff; }
@media print { .no-print { display: none; } }
`;

// ===== PDF 圖表（純 SVG，列印時是向量圖，不需要額外套件） =====
const fmtK = (v) => (v >= 1000 ? `${+(v / 1000).toFixed(1)}k` : String(Math.round(v)));
const f1 = (v) => v.toFixed(1);

function niceMax(v) {
  if (!(v > 0)) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p;
}

function buildChartsHtml(rows, t) {
  const n = rows.length;
  if (n < 2) return "";
  const W = 360, H = 180, L = 40, R = 8, T = 8, B = 22;
  const pw = W - L - R, ph = H - T - B;
  const x = (i) => L + (i / (n - 1)) * pw;

  const frame = (max) => {
    const y = (v) => T + ph - (v / max) * ph;
    let g = "";
    for (let k = 0; k <= 4; k++) {
      const v = (max * k) / 4;
      g += `<line x1="${L}" x2="${W - R}" y1="${f1(y(v))}" y2="${f1(y(v))}" stroke="#e1e6f2"/>` +
        `<text x="${L - 4}" y="${f1(y(v) + 3)}" text-anchor="end" font-size="8" fill="#55607a">${fmtK(v)}</text>`;
    }
    const step = Math.max(1, Math.ceil(n / 6));
    for (let i = 0; i < n; i += step) {
      g += `<text x="${f1(x(i))}" y="${H - 8}" text-anchor="middle" font-size="8" fill="#55607a">${rows[i].period}</text>`;
    }
    return { y, g };
  };

  // 圖 1：本金 vs 利息（堆疊面積）
  const max1 = niceMax(Math.max(...rows.map((r) => r.principal + r.interest)));
  const a = frame(max1);
  const pLine = rows.map((r, i) => `${f1(x(i))},${f1(a.y(r.principal))}`);
  const tLine = rows.map((r, i) => `${f1(x(i))},${f1(a.y(r.principal + r.interest))}`);
  const pArea = `M${f1(x(0))},${f1(a.y(0))} L${pLine.join(" L")} L${f1(x(n - 1))},${f1(a.y(0))} Z`;
  const iArea = `M${tLine.join(" L")} L${[...pLine].reverse().join(" L")} Z`;
  const svg1 = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">${a.g}` +
    `<path d="${pArea}" fill="#3b6bef" fill-opacity="0.6"/><path d="${iArea}" fill="#d97706" fill-opacity="0.75"/></svg>`;

  // 圖 2：剩餘結餘（折線）
  const max2 = niceMax(rows[0].opening);
  const b = frame(max2);
  const bLine = rows.map((r, i) => `${f1(x(i))},${f1(b.y(r.closing))}`).join(" L");
  const bArea = `M${f1(x(0))},${f1(b.y(0))} L${bLine} L${f1(x(n - 1))},${f1(b.y(0))} Z`;
  const svg2 = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">${b.g}` +
    `<path d="${bArea}" fill="#3b6bef" fill-opacity="0.12"/>` +
    `<path d="M${bLine}" fill="none" stroke="#3b6bef" stroke-width="2"/></svg>`;

  const legend = `<div class="legend"><i style="background:#3b6bef"></i>${esc(t("chart.principal"))}` +
    `<i style="background:#d97706"></i>${esc(t("chart.interest"))}</div>`;

  return `<div class="charts">
<div class="chart-card"><h3>${esc(t("chart.split"))}</h3>${svg1}${legend}</div>
<div class="chart-card"><h3>${esc(t("chart.balance"))}</h3>${svg2}</div>
</div>`;
}

const isMobileDevice = () =>
  /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) ||
  (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent)); // iPad 桌面模式

function buildPrintHtml({ rows, totals, eir, meta, data, t, lang, standalone = false }) {
  const h = columnLabels(t, true);
  const resolvedEir = typeof eir === "number" ? eir : computeEir(rows);
  const eirLabel = lang === "zh" ? "實際年利率 (EIR)" : "Effective Interest Rate (EIR)";

  const info = [
    [t("form.carPrice"), money(meta.carPrice)],
    [t("form.downPayment"), money(meta.downPayment)],
    [t("form.loanAmount"), money(data.loanAmount)],
    [t("form.rate"), `${meta.annualInterestRate}%`],
    [t("form.years"), t("sched.termMonths", { n: meta.termMonths })],
    [t("sched.firstPayment"), formatDate(rows[0]?.date, lang)],
    [t("summary.monthly"), money(data.monthlyPayment)],
    
  ];
  const sums = [
    [t("sched.totalPrincipal"), money(totals.principal)],
    [t("sched.totalInterest"), money(totals.interest)],
    [t("sched.totalPayment"), money(totals.payment)],
    [eirLabel, `${resolvedEir.toFixed(5)}%`],
  ];
  const box = ([label, value], cls = "") =>
    `<div class="${cls}"><span>${esc(label)}</span><strong>${esc(value)}</strong></div>`;

  const body = rows
    .map((r, i) => {
      const cls = i === rows.length - 1 ? ' class="final"' : "";
      return `<tr${cls}><td class="c">${r.period}</td><td class="c">${esc(formatDate(r.date, lang))}</td>` +
        `<td>${num(r.opening)}</td><td>${num(r.payment)}</td><td>${num(r.principal)}</td>` +
        `<td>${num(r.interest)}</td><td>${num(r.closing)}</td></tr>`;
    })
    .join("");

    return `<!doctype html>
<html lang="${lang === "zh" ? "zh-Hant" : "en"}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(t("sched.title"))}</title><style>${PRINT_CSS}</style></head><body>
${standalone ? `<div class="no-print"><button onclick="window.print()">${lang === "zh" ? "列印 / 儲存為 PDF" : "Print / Save as PDF"}</button></div>` : ""}
<h1>${esc(t("app.title"))} · ${esc(t("sched.title"))}</h1>
<div class="grid">${info.map((i) => box(i)).join("")}</div>
<div class="grid">${sums.map((s) => box(s, "hl")).join("")}</div>
${buildChartsHtml(rows, t)}
<table>
<thead><tr><th class="c">${esc(h.no)}</th><th class="c">${esc(h.date)}</th><th>${esc(h.opening)}</th>
<th>${esc(h.instalment)}</th><th>${esc(h.principal)}</th><th>${esc(h.interest)}</th><th>${esc(h.closing)}</th></tr></thead>
<tbody>${body}</tbody>
<tfoot><tr><td class="c" colspan="3">${esc(t("sched.total"))}</td><td>${num(totals.payment)}</td>
<td>${num(totals.principal)}</td><td>${num(totals.interest)}</td><td></td></tr></tfoot>
</table>
<p class="foot">${esc(t("summary.note", { n: rows.length }))} ${esc(t("sched.generated", { d: formatDate(new Date(), lang) }))}</p>
</body></html>`;
}

export function printSchedule(args) {
  // 手機：在新分頁開啟報表再列印（手機瀏覽器不支援列印 iframe，會印出整個網頁）
  if (isMobileDevice()) {
    const w = window.open("", "_blank"); // 必須在點擊事件中同步呼叫
    if (w) {
      w.document.open();
      w.document.write(buildPrintHtml({ ...args, standalone: true }));
      w.document.close();
      setTimeout(() => {
        try { w.focus(); w.print(); } catch { /* 使用者可按頁面上的按鈕 */ }
      }, 600);
      return;
    }
    // 彈出視窗被擋住時，退回 iframe 做法
  }

  const iframe = document.createElement("iframe");
  iframe.setAttribute("aria-hidden", "true");
  iframe.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;";
  document.body.appendChild(iframe);

  const doc = iframe.contentDocument;
  doc.open();
  doc.write(buildPrintHtml(args));
  doc.close();

  const win = iframe.contentWindow;
  const cleanup = () => iframe.remove();
  win.addEventListener("afterprint", () => setTimeout(cleanup, 300), { once: true });
  setTimeout(cleanup, 120000);
  setTimeout(() => {
    win.focus();
    win.print();
  }, 250);
}
