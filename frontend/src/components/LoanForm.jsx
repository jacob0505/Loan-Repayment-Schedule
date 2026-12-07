import { useState } from "react";
import { CURRENCY, money } from "../format";
import { useI18n } from "../i18n/useI18n";
import { defaultStartDate } from "../schedule";

const initial = {
  carPrice: "120000",
  downPayment: "20000",
  annualInterestRate: "5",
  years: "5",
  startDate: defaultStartDate(), // 選填；清空的話還款表不顯示日期
};

export default function LoanForm({ onSubmit, loading, fieldErrors }) {
  const { t } = useI18n();
  const [form, setForm] = useState(initial);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const price = Number(form.carPrice) || 0;
  const down = Number(form.downPayment) || 0;
  const loan = price - down;
  const downPct = price > 0 ? (down / price) * 100 : 0;

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({
      carPrice: Number(form.carPrice),
      downPayment: Number(form.downPayment),
      annualInterestRate: Number(form.annualInterestRate),
      termMonths: Math.round(Number(form.years) * 12),
    }, { startDate: form.startDate }); // 日期只在前端使用，不送給後端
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