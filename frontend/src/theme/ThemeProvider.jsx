import { useCallback, useEffect, useMemo, useState } from "react";
import { ThemeContext } from "./context";
import { applyPrefs, loadPrefs, savePrefs, systemIsDark } from "./themeStore";

export function ThemeProvider({ children }) {
  const [prefs, setPrefs] = useState(loadPrefs);
  const [sysDark, setSysDark] = useState(systemIsDark);

  // 先改 <html> 屬性再更新 state，這樣子元件重新渲染時讀到的就是新顏色
  const update = useCallback(
    (patch) => {
      const next = { ...prefs, ...patch };
      applyPrefs(next);
      savePrefs(next);
      setPrefs(next);
    },
    [prefs],
  );

  // 「跟隨系統」模式：系統切換深淺色時同步
  useEffect(() => {
    if (prefs.mode !== "system" || !window.matchMedia) return undefined;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = (e) => {
      applyPrefs(prefs);
      setSysDark(e.matches);
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [prefs]);

  const resolved = prefs.mode === "system" ? (sysDark ? "dark" : "light") : prefs.mode;

  const value = useMemo(
    () => ({
      prefs,
      resolved,
      setMode: (mode) => update({ mode }),
      setAccent: (accent) => update({ accent }),
      setSnow: (snow) => update({ snow }),
    }),
    [prefs, resolved, update],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
