import { useEffect } from "react";

/**
 * 全站按鈕的點擊波紋效果：按下時從點擊位置擴散一圈。
 * 只需要在 App 呼叫一次，所有 <button> 都會有效果。
 */
export function useRipple() {
  useEffect(() => {
    const onDown = (e) => {
      const btn = e.target.closest?.("button");
      if (!btn || btn.disabled) return;
      if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

      const rect = btn.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height) * 2;
      const ripple = document.createElement("span");
      ripple.className = "ripple";
      ripple.style.width = ripple.style.height = `${size}px`;
      ripple.style.left = `${e.clientX - rect.left - size / 2}px`;
      ripple.style.top = `${e.clientY - rect.top - size / 2}px`;
      btn.appendChild(ripple);
      ripple.addEventListener("animationend", () => ripple.remove(), { once: true });
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, []);
}
