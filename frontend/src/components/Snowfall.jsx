import { useEffect, useRef } from "react";
import { useTheme } from "../theme/useTheme";

/** 飄雪背景：固定在最底層的 canvas，不擋滑鼠，tab 在背景時瀏覽器會自動暫停動畫。 */
export default function Snowfall() {
  const { prefs, resolved } = useTheme();
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!prefs.snow) return undefined;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const dark = resolved === "dark";
    let w = 0;
    let h = 0;
    let flakes = [];
    let raf = 0;
    let last = performance.now();

    const makeFlake = (anywhere) => ({
      x: Math.random() * w,
      y: anywhere ? Math.random() * h : -10,
      r: 1 + Math.random() * 2.8,
      speed: 22 + Math.random() * 38,
      phase: Math.random() * Math.PI * 2,
      phaseSpeed: 0.5 + Math.random(),
      sway: 8 + Math.random() * 16,
    });

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const target = Math.min(150, Math.round((w * h) / 9000));
      while (flakes.length < target) flakes.push(makeFlake(true));
      flakes.length = Math.min(flakes.length, target);
    };

    const tick = (now) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = dark ? "rgba(255,255,255,0.85)" : "rgba(255,255,255,0.95)";
      ctx.strokeStyle = "rgba(110,140,190,0.55)"; // 淺色背景上讓雪花看得到
      ctx.lineWidth = 0.8;

      for (const f of flakes) {
        f.phase += f.phaseSpeed * dt;
        f.y += f.speed * (0.5 + f.r / 3) * dt;
        f.x += Math.sin(f.phase) * f.sway * dt;
        if (f.y > h + 10) Object.assign(f, makeFlake(false));
        if (f.x < -10) f.x = w + 10;
        if (f.x > w + 10) f.x = -10;

        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
        if (!dark) ctx.stroke();
      }
      raf = requestAnimationFrame(tick);
    };

    resize();
    window.addEventListener("resize", resize);
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, [prefs.snow, resolved]);

  if (!prefs.snow) return null;
  return <canvas ref={canvasRef} className="snowfall" aria-hidden="true" />;
}
