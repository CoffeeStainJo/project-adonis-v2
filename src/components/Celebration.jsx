import { useEffect, useRef } from 'react';

const COLORS = ['#22d3ee', '#34d399', '#38bdf8', '#fbbf24', '#f0f9ff', '#fb7185'];

/**
 * Full-screen canvas confetti + milestone banner.
 * Renders while `celebration` is set; calls onDone when the show ends.
 */
export function Celebration({ celebration, onDone }) {
  const canvasRef = useRef(null);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  useEffect(() => {
    if (!celebration) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const N = reduced ? 0 : 150;
    const parts = [];
    for (let i = 0; i < N; i++) {
      const fromLeft = i % 2 === 0;
      parts.push({
        x: fromLeft ? -10 : w + 10,
        y: h * (0.25 + Math.random() * 0.3),
        vx: (fromLeft ? 1 : -1) * (3.5 + Math.random() * 5.5),
        vy: -(5 + Math.random() * 6),
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.3,
        size: 5 + Math.random() * 6,
        color: COLORS[i % COLORS.length],
        shape: i % 3,
      });
    }

    const DURATION = 2800;
    const t0 = performance.now();
    let raf;
    const tick = (now) => {
      const elapsed = now - t0;
      ctx.clearRect(0, 0, w, h);
      const fade = elapsed > DURATION - 500 ? Math.max(0, (DURATION - elapsed) / 500) : 1;
      for (const p of parts) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.16;
        p.vx *= 0.992;
        p.rot += p.vr;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = fade;
        ctx.fillStyle = p.color;
        if (p.shape === 0) {
          ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        } else if (p.shape === 1) {
          ctx.beginPath();
          ctx.arc(0, 0, p.size / 2.4, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.moveTo(0, -p.size / 2);
          ctx.lineTo(p.size / 2, p.size / 2);
          ctx.lineTo(-p.size / 2, p.size / 2);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }
      if (elapsed < DURATION) {
        raf = requestAnimationFrame(tick);
      } else {
        onDoneRef.current?.();
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [celebration]);

  if (!celebration) return null;

  return (
    <div className="celebration" aria-live="polite">
      <canvas ref={canvasRef} className="celebration-canvas" />
      <div className="celebration-banner">
        <span className="celebration-emoji">{celebration.emoji}</span>
        <strong>{celebration.title}</strong>
        <span>{celebration.subtitle}</span>
      </div>
    </div>
  );
}
