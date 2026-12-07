import { useI18n } from "../i18n/useI18n";

const OPTIONS = [
  { value: "zh", label: "中文" },
  { value: "en", label: "EN" },
];

export default function LanguageSwitch() {
  const { lang, setLang, t } = useI18n();
  return (
    <div className="segmented" role="group" aria-label={t("lang.label")}>
      {OPTIONS.map((o) => (
        <button
          key={o.value}
          type="button"
          className={lang === o.value ? "active" : ""}
          aria-pressed={lang === o.value}
          onClick={() => setLang(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
