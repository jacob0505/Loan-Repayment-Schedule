import { money } from "../format";
import { useI18n } from "../i18n/useI18n";

export default function Summary({ data, months }) {
  const { t } = useI18n();
  const items = [
    { key: "monthly", value: money(data.monthlyPayment), highlight: true },
    { key: "loanAmount", value: money(data.loanAmount) },
    { key: "totalInterest", value: money(data.totalInterest) },
    { key: "totalPayment", value: money(data.totalPayment) },
  ];
  return (
    <section className="summary">
      {items.map((it) => (
        <div key={it.key} className={`card stat ${it.highlight ? "highlight" : ""}`}>
          <span>{t(`summary.${it.key}`)}</span>
          <strong>{it.value}</strong>
        </div>
      ))}
      <p className="note">{t("summary.note", { n: months })}</p>
    </section>
  );
}
