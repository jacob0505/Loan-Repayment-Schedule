import { useContext, useMemo } from "react";
import { ThemeContext } from "./context";

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme 必須在 <ThemeProvider> 裡面使用");
  return ctx;
}

// 圖表（SVG）需要實際的色碼，所以從 CSS 變數讀出目前的顏色
export function useThemeColors() {
  const { resolved, prefs } = useTheme();
  return useMemo(() => {
    const cs =
      typeof document !== "undefined" ? getComputedStyle(document.documentElement) : null;
    const get = (name, fallback) => cs?.getPropertyValue(name).trim() || fallback;
    return {
      primary: get("--primary", "#3b6bef"),
      secondary: get("--secondary", "#d97706"),
      muted: get("--muted", "#a3adc4"),
      grid: get("--grid", "rgba(255,255,255,0.12)"),
    };
    // resolved / accent 改變時要重新讀
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resolved, prefs.accent]);
}
