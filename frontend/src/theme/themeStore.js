// 外觀偏好：淺色 / 深色 / 跟隨系統、主題色、飄雪開關。存在 localStorage。
const KEY = "loan-appearance";

export const ACCENTS = ["blue", "violet", "green", "orange", "pink"];
export const MODES = ["light", "dark", "system"];

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

export const systemIsDark = () =>
  typeof window !== "undefined" &&
  !!window.matchMedia?.("(prefers-color-scheme: dark)").matches;

export function loadPrefs() {
  const defaults = { mode: "system", accent: "blue", snow: !prefersReducedMotion() };
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    return {
      mode: MODES.includes(saved?.mode) ? saved.mode : defaults.mode,
      accent: ACCENTS.includes(saved?.accent) ? saved.accent : defaults.accent,
      snow: typeof saved?.snow === "boolean" ? saved.snow : defaults.snow,
    };
  } catch {
    return defaults;
  }
}

export function savePrefs(prefs) {
  try {
    localStorage.setItem(KEY, JSON.stringify(prefs));
  } catch {
    // localStorage 不可用時忽略
  }
}

export function resolveMode(mode) {
  if (mode === "system") return systemIsDark() ? "dark" : "light";
  return mode;
}

// 直接改 <html> 的 data 屬性，CSS 變數就會跟著換
export function applyPrefs(prefs) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  const resolved = resolveMode(prefs.mode);
  root.dataset.theme = resolved;
  root.dataset.accent = prefs.accent;
  root.style.colorScheme = resolved;
}
