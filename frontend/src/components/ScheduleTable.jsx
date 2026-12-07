import { useEffect, useMemo, useRef, useState } from "react";
import { CURRENCY, money, num } from "../format";
import { useI18n } from "../i18n/useI18n";
import {
  buildRows,
  columnLabels,
  downloadCsv,
  findNextIndex,
  formatDate,
  printSchedule,
  summarize,
} from "../schedule";
import { DownloadIcon, FileTextIcon } from "./icons";

const PAGE_SIZES =[12, 24, 60, 0]; // 0 = 全部

/** Compute annualized Effective Interest Rate (EIR) from amortization rows */
function computeEir(rows) {
  if (!rows.length) return 0;
  const principal = Number(rows[0].opening) || 0;
  if (principal <= 0) return 0;

  const totalPaid = rows.reduce((sum, r) => sum + (Number(r.payment) || 0), 0);
  if (totalPaid <= principal) return 0;

  // Solve PV(r) = principal using binary search over monthly rate r in [0, 1]
  let low = 0;
  let high = 1;
  for (let iter = 0; iter < 60; iter++) {
    const mid = (low + high) / 2;
    let pv = 0;
    let discount = 1;
    for (let i = 0; i < rows.length; i++) {
      discount *= 1 + mid;
      pv += (Number(rows[i].payment) || 0) / discount;
    }
    if (pv > principal) {
      low = mid;
    } else {
      high = mid;
    }
  }

  const monthlyRate = (low + high) / 2;
  // Compounded annual EIR: (1 + r_monthly)^12 - 1
  return (Math.pow(1 + monthlyRate, 12) - 1) * 100;
}

/** 每月還款明細：分頁表格 + 累計摘要 + CSV / PDF 匯出 */
export default function ScheduleTable({ data, meta }) {
  const { t, lang } = useI18n();

  const rows = useMemo(() => buildRows(data, meta?.startDate), [data, meta?.startDate]);
  const totals = useMemo(() => summarize(rows), [rows]);
  const eir = useMemo(() => computeEir(rows), [rows]);
  const nextIdx = useMemo(() => findNextIndex(rows), [rows]);
  const h = useMemo(() => columnLabels(t), [t]);

  const [pageSize, setPageSize] = useState(12);
  const [page, setPage] = useState(() => (nextIdx > 0 ? Math.floor(nextIdx / 12) : 0));

  // 「跳到下一期」：id 每按一次 +1（重新播放動畫、觸發捲動），on 代表目前正在閃
  const [flash, setFlash] = useState({ id: 0, on: false });
  const nextRowRef = useRef(null);

  const size = pageSize === 0 ? Math.max(1, rows.length) : pageSize;
  const pageCount = Math.max(1, Math.ceil(rows.length / size));
  const current = Math.min(page, pageCount - 1);
  const start = current * size;
  const visible = rows.slice(start, start + size);

  useEffect(() => {
    const targetPage = nextIdx > 0 ? Math.floor(nextIdx / size) : 0;
    setPage(Math.min(targetPage, Math.max(0, Math.ceil(rows.length / size) - 1)));
  }, [rows.length, nextIdx, size]);

  const changeSize = (e) => {
    const next = Number(e.target.value);
    const nextSize = next === 0 ? Math.max(1, rows.length) : next;
    setPageSize(next);
    setPage(Math.floor(start / nextSize)); // 留在同一批資料附近
  };

  const jumpToNext = () => {
    if (nextIdx < 0) return;
    setPage(Math.floor(nextIdx / size)); // 先翻到那一頁
    setFlash((f) => ({ id: f.id + 1, on: true }));
  };

  // 換頁並重新渲染後，再把「下一期」那一列捲到畫面中間
  useEffect(() => {
    if (flash.id === 0) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    nextRowRef.current?.scrollIntoView({
      behavior: reduce ? "auto" : "smooth",
      block: "center",
    });
  }, [flash.id]);

  const summaryItems = [
    { key: "totalPrincipal", label: t("sched.totalPrincipal"), value: money(totals.principal) },
    { key: "totalInterest", label: t("sched.totalInterest"), value: money(totals.interest) },
    { key: "totalPayment", label: t("sched.totalPayment"), value: money(totals.payment) },
    {
      key: "eir",
      label: lang === "zh" ? "實際年利率 (EIR)" : "Effective Interest Rate (EIR)",
      value: `${eir.toFixed(2)}%`,
    },
  ];

  const rangeFrom = rows.length === 0 ? 0 : start + 1;
  const rangeTo = start + visible.length;

  return (
    <section className="card">
      <div className="sched-head">
        <h2>
          {t("sched.title")} ({CURRENCY})
        </h2>
        <div className="sched-actions">
          <button
            type="button"
            className="btn-ghost"
            disabled={nextIdx < 0}
            onClick={jumpToNext}
          >
            {t("sched.jumpNext")}
          </button>
          <button
            type="button"
            className="btn-ghost"
            disabled={rows.length === 0}
            onClick={() => downloadCsv({ rows, t })}
          >
            <DownloadIcon />
            {t("sched.csv")}
          </button>
          <button
            type="button"
            className="btn-ghost"
            disabled={rows.length === 0}
            onClick={() => printSchedule({ rows, totals, eir, meta, data, t, lang })}
          >
            <FileTextIcon />
            {t("sched.pdf")}
          </button>
        </div>
      </div>

      <div className="sched-summary">
        {summaryItems.map((it) => (
          <div key={it.key}>
            <span>{it.label}</span>
            <strong>{it.value}</strong>
          </div>
        ))}
      </div>

      <div className="table-wrap">
        <table className="sched-table">
          <thead>
            <tr>
              <th>{h.no}</th>
              <th className="col-date">{h.date}</th>
              <th>{h.opening}</th>
              <th>{h.instalment}</th>
              <th>{h.principal}</th>
              <th>{h.interest}</th>
              <th>{h.closing}</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((r) => {
              const isNext = r.index === nextIdx;
              const isFinal = r.index === rows.length - 1;
              const flashing = isNext && flash.on;
              return (
                <tr
                  key={isNext ? `${r.period}-${flash.id}` : r.period}
                  ref={isNext ? nextRowRef : undefined}
                  className={[isNext && "row-next", flashing && "row-flash", isFinal && "row-final"]
                    .filter(Boolean)
                    .join(" ")}
                  aria-current={isNext ? "step" : undefined}
                  onAnimationEnd={
                    flashing ? () => setFlash((f) => ({ ...f, on: false })) : undefined
                  }
                >
                  <td>
                    {r.period}
                    {isNext && <span className="badge badge-next">{t("sched.next")}</span>}
                    {isFinal && <span className="badge badge-final">{t("sched.final")}</span>}
                  </td>
                  <td className="col-date">{formatDate(r.date, lang)}</td>
                  <td>{num(r.opening)}</td>
                  <td>{num(r.payment)}</td>
                  <td>{num(r.principal)}</td>
                  <td>{num(r.interest)}</td>
                  <td>{num(r.closing)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="pager">
        <span>
          {t("sched.range", { from: rangeFrom, to: rangeTo, total: rows.length })}
        </span>
        <div className="pager-controls">
          <label>
            {t("sched.perPage")}{" "}
            <select value={pageSize} onChange={changeSize}>
              {PAGE_SIZES.map((n) => (
                <option key={n} value={n}>
                  {n === 0 ? t("sched.all") : n}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className="btn-ghost"
            disabled={current === 0}
            onClick={() => setPage(current - 1)}
          >
            {t("sched.prev")}
          </button>
          <span>{t("sched.page", { p: current + 1, total: pageCount })}</span>
          <button
            type="button"
            className="btn-ghost"
            disabled={current >= pageCount - 1}
            onClick={() => setPage(current + 1)}
          >
            {t("sched.nextPage")}
          </button>
        </div>
      </div>
    </section>
  );
}
