import { useI18n } from "../i18n/useI18n";
import { ACCENTS } from "../theme/themeStore";
import { useTheme } from "../theme/useTheme";
import { AutoIcon, MoonIcon, SnowIcon, SunIcon } from "./icons";

const MODE_OPTIONS = [
  { value: "light", Icon: SunIcon },
  { value: "dark", Icon: MoonIcon },
  { value: "system", Icon: AutoIcon },
];

/** 淺色/深色/跟隨系統、主題色、飄雪開關 */
export default function Appearance() {
  const { t } = useI18n();
  const { prefs, setMode, setAccent, setSnow } = useTheme();

  return (
    <>
      <div className="segmented" role="group" aria-label={t("theme.label")}>
        {MODE_OPTIONS.map(({ value, Icon }) => (
          <button
            key={value}
            type="button"
            className={prefs.mode === value ? "active" : ""}
            aria-pressed={prefs.mode === value}
            title={t(`theme.${value}`)}
            onClick={() => setMode(value)}
          >
            <Icon />
            <span className="seg-text">{t(`theme.${value}`)}</span>
          </button>
        ))}
      </div>

      <div className="accents" role="group" aria-label={t("accent.label")}>
        {ACCENTS.map((a) => (
          <button
            key={a}
            type="button"
            className={`swatch swatch-${a} ${prefs.accent === a ? "active" : ""}`}
            aria-pressed={prefs.accent === a}
            aria-label={t(`accent.${a}`)}
            title={t(`accent.${a}`)}
            onClick={() => setAccent(a)}
          />
        ))}
      </div>

      <button
        type="button"
        className={`snow-toggle ${prefs.snow ? "active" : ""}`}
        aria-pressed={prefs.snow}
        title={t("snow.label")}
        onClick={() => setSnow(!prefs.snow)}
      >
        <SnowIcon />
        <span className="seg-text">{t("snow.label")}</span>
      </button>
    </>
  );
}
