import { useCallback, useEffect, useMemo, useState } from "react";
import { I18nContext } from "./context";
import { translations } from "./translations";

const STORAGE_KEY = "loan-lang";

// 先看上次的選擇，沒有的話依瀏覽器語言決定（中文系統用中文，其餘用英文）
function detectLanguage() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "zh" || saved === "en") return saved;
  } catch {
    // localStorage 不可用時忽略
  }
  return navigator.language?.toLowerCase().startsWith("zh") ? "zh" : "en";
}

export function I18nProvider({ children }) {
  const [lang, setLang] = useState(detectLanguage);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // 忽略
    }
    document.documentElement.lang = lang === "zh" ? "zh-Hant" : "en";
    document.title = translations[lang]["app.title"];
  }, [lang]);

  // t("key", { n: 5 }, "找不到時的備用文字")
  const t = useCallback(
    (key, params, fallback) => {
      const raw = translations[lang][key];
      if (raw === undefined) return fallback ?? key;
      return raw.replace(/\{(\w+)\}/g, (_, k) => params?.[k] ?? `{${k}}`);
    },
    [lang],
  );

  const value = useMemo(() => ({ lang, setLang, t }), [lang, t]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}
