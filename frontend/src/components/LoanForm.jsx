import { useState } from "react";
import { CURRENCY, money } from "../format";
import { useI18n } from "../i18n/useI18n";
import { defaultStartDate } from "../schedule";

const initial = {
  carPrice: "120000",
  downPayment: "20000",
  interestType: "reducing", // "reducing" = 餘額遞減 | "flat" = 平息
  annualInterestRate: "5",
  years: "5",
  startDate: defaultStartDate(), // 選填；清空的話還款表不顯示日期
};

/** 將平息年利率 (Flat Rate %) 換算為等效的餘額遞減年利率 (Reducing Balance Nominal Rate %) */
function flatToReducingAnnualRate(flatRatePct, termMonths) {
  const flat = Number(flatRatePct) / 100;
  if (flat <= 0 || termMonths <= 0) return 0;

  // 平息每月固定還款係數：(1 + flat * (termMonths / 12)) / termMonths
  const targetPmtRatio = (1 + flat * (termMonths / 12)) / termMonths;

  // 二分法求解月利率 r：r / (1 - (1 + r)^-n) = targetPmtRatio
  let low = 0;
  let high = 1;
  for (let i = 0; i < 60; i++) {
    const mid = (low + high) / 2;
    const pmtRatio = mid / (1 - Math.pow(1 + mid, -termMonths));
    if (pmtRatio < targetPmtRatio) {
      low = mid;
    } else {
      high = mid;
    }
  }
  const monthlyRate = (low + high) / 2;
  return monthlyRate * 12 * 100;
}

export default function LoanForm({ onSubmit, loading, fieldErrors }) {
  const { t, lang } = useI18n();
  const [form, setForm] = useState(initial);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const price = Number(form.carPrice) || 0;
  const down = Number(form.downPayment) || 0;
  const loan = price - down;
  const downPct = price > 0 ? (down / price) * 100 : 0;

  const handleSubmit = (e) => {
    e.preventDefault();
    const termMonths = Math.round(Number(form.years) * 12);
    const rawRate = Number(form.annualInterestRate);
    const effectiveNominalRate =
      form.interestType === "flat"
        ? flatToReducingAnnualRate(rawRate, termMonths)
        : rawRate;

    onSubmit(
      {
        carPrice: Number(form.carPrice),
        downPayment: Number(form.downPayment),
        annualInterestRate: Number(effectiveNominalRate.toFixed(6)),
        termMonths,
      },
      { startDate: form.startDate, interestType: form.interestType, rawRate } // 日期、計息方式與原始利率只在前端使用
    );
  };

  const field = (key, errorKey, label, props = {}) => (
    <label className="field">
      <span>{label}</span>
      <input
        type="number"
        inputMode="decimal"
        required
        value={form[key]}
        onChange={set(key)}
        {...props}
      />
      {fieldErrors?.[errorKey] && (
        <small className="error">
          {t(`err.${fieldErrors[errorKey]}`, {}, fieldErrors[errorKey])}
        </small>
      )}
    </label>
  );

  const isZh = lang === "zh";

  return (
    <form className="card form" onSubmit={handleSubmit}>
      <h2>{t("form.title")}</h2>
      {field("carPrice", "carPrice", `${t("form.carPrice")} (${CURRENCY})`, {
        min: 0,
        step: "any",
      })}
      {field("downPayment", "downPayment", `${t("form.downPayment")} (${CURRENCY})`, {
        min: 0,
        step: "any",
      })}

      <div className="field">
        <span>{isZh ? "計息方式" : "Interest type"}</span>
        <div className="segmented">
          <button
            type="button"
            className={form.interestType === "reducing" ? "active" : ""}
            onClick={() => setForm({ ...form, interestType: "reducing" })}
          >
            {isZh ? "餘額遞減" : "Reducing Balance"}
          </button>
          <button
            type="button"
            className={form.interestType === "flat" ? "active" : ""}
            onClick={() => setForm({ ...form, interestType: "flat" })}
          >
            {isZh ? "平息 (Flat)" : "Flat Rate"}
          </button>
        </div>
      </div>

      {field("annualInterestRate", "annualInterestRate", t("form.rate"), {
        min: 0,
        max: 100,
        step: "any",
      })}
      {field("years", "termMonths", t("form.years"), {
        min: 0.5,
        max: 50,
        step: "any",
      })}

      <label className="field">
        <span>{t("form.startDate")}</span>
        <input type="date" value={form.startDate} onChange={set("startDate")} />
      </label>

      <div className="preview">
        <div>
          <span>{t("form.loanAmount")}</span>
          <strong>{loan > 0 ? money(loan) : "—"}</strong>
        </div>
        <div>
          <span>{t("form.downPct")}</span>
          <strong>{price > 0 ? `${downPct.toFixed(1)}%` : "—"}</strong>
        </div>
      </div>

      <button type="submit" className="btn-primary" disabled={loading}>
        {loading && <span className="spinner" aria-hidden="true" />}
        {loading ? t("form.loading") : t("form.submit")}
      </button>
    </form>
  );
}
