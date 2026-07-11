import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { fromKey, todayKey, relativeDay } from '../utils/dates.js';
import { kg, kgDelta } from '../utils/stats.js';

const DAY = 86_400_000;
const PAD = { top: 26, right: 16, bottom: 30, left: 42 };
const C = {
  cyan: '#22d3ee',
  blue: '#38bdf8',
  green: '#34d399',
  rose: '#fb7185',
  roseText: '#fda4af',
  surface: '#0a1120',
  grid: 'rgba(148,163,184,0.10)',
  tick: 'rgba(148,163,184,0.75)',
  hair: 'rgba(226,232,240,0.30)',
  path: 'rgba(226,232,240,0.22)',
};
const FONT = '10.5px system-ui, -apple-system, "Segoe UI", sans-serif';

const ease = (p) => 1 - (1 - p) ** 3;
const lerp = (a, b, t) => a + (b - a) * t;
const dayMid = (key) => fromKey(key).getTime() + DAY / 2;

function niceTicks(min, max, count = 4) {
  const span = max - min;
  if (span <= 0) return [min];
  const step0 = span / count;
  const mag = 10 ** Math.floor(Math.log10(step0));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= step0) ?? step0;
  const ticks = [];
  for (let v = Math.ceil(min / step) * step; v <= max + 1e-9; v += step) ticks.push(v);
  return ticks;
}

/** Fritsch–Carlson tangents for a monotone cubic through the points. */
function tangents(pts) {
  const n = pts.length;
  const m = [];
  for (let i = 0; i < n - 1; i++) m.push((pts[i + 1].y - pts[i].y) / (pts[i + 1].x - pts[i].x || 1));
  const t = [m[0]];
  for (let i = 1; i < n - 1; i++) t.push(m[i - 1] * m[i] <= 0 ? 0 : (m[i - 1] + m[i]) / 2);
  t.push(m[n - 2]);
  for (let i = 0; i < n - 1; i++) {
    if (m[i] === 0) {
      t[i] = 0;
      t[i + 1] = 0;
    } else {
      const a = t[i] / m[i];
      const b = t[i + 1] / m[i];
      const s = a * a + b * b;
      if (s > 9) {
        const tau = 3 / Math.sqrt(s);
        t[i] = tau * a * m[i];
        t[i + 1] = tau * b * m[i];
      }
    }
  }
  return t;
}

function traceSmooth(ctx, pts) {
  ctx.moveTo(pts[0].x, pts[0].y);
  if (pts.length === 1) return;
  const t = tangents(pts);
  for (let i = 0; i < pts.length - 1; i++) {
    const dx = pts[i + 1].x - pts[i].x;
    ctx.bezierCurveTo(
      pts[i].x + dx / 3,
      pts[i].y + (t[i] * dx) / 3,
      pts[i + 1].x - dx / 3,
      pts[i + 1].y - (t[i + 1] * dx) / 3,
      pts[i + 1].x,
      pts[i + 1].y,
    );
  }
}

/** Builds the data-space view model (domains + points) for a data snapshot. */
function buildModel(entries, goalWeight, targetDate) {
  const today = todayKey();
  const firstT = dayMid(entries[0].date);
  const lastT = dayMid(entries[entries.length - 1].date);
  const endT = Math.max(dayMid(targetDate), lastT, dayMid(today));
  const spanPad = Math.max((endT - firstT) * 0.04, DAY);
  const x0 = firstT - spanPad;
  const x1 = endT + spanPad;

  let yMin = goalWeight;
  let yMax = goalWeight;
  for (const e of entries) {
    yMin = Math.min(yMin, e.weightKg);
    yMax = Math.max(yMax, e.weightKg);
  }
  const yPad = Math.max((yMax - yMin) * 0.18, 0.9);
  return {
    x0,
    x1,
    y0: yMin - yPad,
    y1: yMax + yPad,
    goalW: goalWeight,
    goalT: dayMid(targetDate),
    todayT: dayMid(today),
    points: entries.map((e) => ({ t: dayMid(e.date), w: e.weightKg, date: e.date })),
  };
}

function lerpModel(from, to, p) {
  if (!from || p >= 1) return to;
  const fromW = new Map(from.points.map((pt) => [pt.date, pt.w]));
  return {
    ...to,
    x0: lerp(from.x0, to.x0, p),
    x1: lerp(from.x1, to.x1, p),
    y0: lerp(from.y0, to.y0, p),
    y1: lerp(from.y1, to.y1, p),
    goalW: lerp(from.goalW, to.goalW, p),
    points: to.points.map((pt) => ({ ...pt, w: lerp(fromW.get(pt.date) ?? pt.w, pt.w, p) })),
  };
}

/**
 * Canvas journey chart: weight history curve, goal line, today marker,
 * required-path projection and an interactive crosshair tooltip.
 */
export function WeightChart({ entries, goalWeight, targetDate }) {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const sizeRef = useRef({ w: 0, h: 0, dpr: 1 });
  const animRef = useRef({ from: null, t0: 0, dur: 0 }); // domain/point tween
  const revealRef = useRef(0); // 0..1 mount draw-in
  const hoverRef = useRef(null); // hovered point index
  const rafRef = useRef(0);
  const [tooltip, setTooltip] = useState(null);
  const [pulse, setPulse] = useState(null); // {x, y} of the latest point

  const model = useMemo(
    () => (entries.length ? buildModel(entries, goalWeight, targetDate) : null),
    [entries, goalWeight, targetDate],
  );
  const modelRef = useRef(model);

  const paint = useCallback(() => {
    const canvas = canvasRef.current;
    const target = modelRef.current;
    if (!canvas || !target) return;
    const { w, h, dpr } = sizeRef.current;
    if (!w || !h) return;

    const anim = animRef.current;
    const now = performance.now();
    const animP = anim.dur ? Math.min(1, (now - anim.t0) / anim.dur) : 1;
    const vm = lerpModel(anim.from, target, ease(animP));
    const reveal = ease(revealRef.current);

    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.font = FONT;

    const pw = w - PAD.left - PAD.right;
    const ph = h - PAD.top - PAD.bottom;
    const x = (t) => PAD.left + ((t - vm.x0) / (vm.x1 - vm.x0)) * pw;
    const y = (v) => PAD.top + ((vm.y1 - v) / (vm.y1 - vm.y0)) * ph;

    // --- horizontal gridlines + weight ticks ---
    ctx.strokeStyle = C.grid;
    ctx.fillStyle = C.tick;
    ctx.lineWidth = 1;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (const v of niceTicks(vm.y0, vm.y1, 4)) {
      const yy = Math.round(y(v)) + 0.5;
      if (yy < PAD.top - 2 || yy > h - PAD.bottom) continue;
      ctx.beginPath();
      ctx.moveTo(PAD.left, yy);
      ctx.lineTo(w - PAD.right, yy);
      ctx.stroke();
      ctx.fillText(String(Math.round(v * 10) / 10), PAD.left - 7, yy);
    }

    // --- date ticks along the timeline ---
    ctx.textBaseline = 'top';
    const fmt = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short' });
    [0.02, 0.34, 0.66, 0.98].forEach((f, i, arr) => {
      const t = vm.x0 + (vm.x1 - vm.x0) * f;
      const xx = x(t);
      ctx.textAlign = i === 0 ? 'left' : i === arr.length - 1 ? 'right' : 'center';
      ctx.fillStyle = C.tick;
      ctx.fillText(fmt.format(new Date(t)), xx, h - PAD.bottom + 9);
    });

    // --- today marker ---
    if (vm.todayT > vm.x0 && vm.todayT < vm.x1) {
      const xx = Math.round(x(vm.todayT)) + 0.5;
      ctx.strokeStyle = C.hair;
      ctx.setLineDash([2, 4]);
      ctx.beginPath();
      ctx.moveTo(xx, PAD.top + 10);
      ctx.lineTo(xx, h - PAD.bottom);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = C.tick;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText('Today', Math.min(Math.max(xx, PAD.left + 16), w - PAD.right - 16), PAD.top + 8);
    }

    // --- goal line + label pill ---
    const gy = y(vm.goalW);
    ctx.strokeStyle = C.rose;
    ctx.globalAlpha = 0.85;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(PAD.left, gy);
    ctx.lineTo(w - PAD.right, gy);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;

    const label = `Goal ${kg(vm.goalW)}`;
    ctx.font = `600 ${FONT}`;
    const tw = ctx.measureText(label).width;
    const pillW = tw + 16;
    const pillX = w - PAD.right - pillW - 4;
    const pillY = gy - 21 < PAD.top ? gy + 7 : gy - 21;
    ctx.fillStyle = 'rgba(251,113,133,0.16)';
    ctx.beginPath();
    ctx.roundRect(pillX, pillY, pillW, 17, 9);
    ctx.fill();
    ctx.fillStyle = C.roseText;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, pillX + pillW / 2, pillY + 9);
    ctx.font = FONT;

    // --- goal target marker at (targetDate, goalWeight) ---
    const gtx = x(vm.goalT);
    if (gtx > PAD.left && gtx < w - PAD.right + 8) {
      ctx.beginPath();
      ctx.arc(gtx, gy, 7, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(251,113,133,0.22)';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(gtx, gy, 3.6, 0, Math.PI * 2);
      ctx.fillStyle = C.rose;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = C.surface;
      ctx.stroke();
    }

    // --- series (clipped for the mount reveal) ---
    const pts = vm.points.map((p) => ({ x: x(p.t), y: y(p.w), date: p.date, w: p.w }));
    const last = pts[pts.length - 1];

    ctx.save();
    if (reveal < 1) {
      ctx.beginPath();
      ctx.rect(0, 0, PAD.left + (last.x - PAD.left + 20) * reveal, h);
      ctx.clip();
    }

    // required-path projection: current point → goal target
    if (!(last.w <= vm.goalW) && gtx > last.x) {
      ctx.strokeStyle = C.path;
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 5]);
      ctx.beginPath();
      ctx.moveTo(last.x, last.y);
      ctx.lineTo(gtx, gy);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    if (pts.length >= 2) {
      // area wash
      const areaGrad = ctx.createLinearGradient(0, PAD.top, 0, h - PAD.bottom);
      areaGrad.addColorStop(0, 'rgba(34,211,238,0.18)');
      areaGrad.addColorStop(1, 'rgba(34,211,238,0)');
      ctx.beginPath();
      traceSmooth(ctx, pts);
      ctx.lineTo(last.x, h - PAD.bottom);
      ctx.lineTo(pts[0].x, h - PAD.bottom);
      ctx.closePath();
      ctx.fillStyle = areaGrad;
      ctx.fill();

      // glowing line
      const lineGrad = ctx.createLinearGradient(pts[0].x, 0, last.x, 0);
      lineGrad.addColorStop(0, C.blue);
      lineGrad.addColorStop(1, C.cyan);
      ctx.beginPath();
      traceSmooth(ctx, pts);
      ctx.strokeStyle = lineGrad;
      ctx.lineWidth = 2;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.shadowColor = 'rgba(34,211,238,0.5)';
      ctx.shadowBlur = 10;
      ctx.stroke();
      ctx.shadowBlur = 0;
    }

    // dots (all when sparse, endpoints when dense) with surface rings
    const drawDot = (p, r, fill) => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = C.surface;
      ctx.stroke();
    };
    if (pts.length <= 45) for (const p of pts) drawDot(p, 3, C.cyan);
    else drawDot(pts[0], 3, C.blue);
    drawDot(last, 4.5, C.cyan);
    ctx.restore();

    // --- crosshair on the hovered point ---
    const hi = hoverRef.current;
    if (hi != null && pts[hi]) {
      const p = pts[hi];
      ctx.strokeStyle = C.hair;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(p.x + 0.5, PAD.top + 4);
      ctx.lineTo(p.x + 0.5, h - PAD.bottom);
      ctx.stroke();
      drawDot(p, 5.5, '#e8fbff');
    }

    return { pts, done: animP >= 1 && revealRef.current >= 1 };
  }, []);

  // Animation loop — runs only while the reveal or a data tween is in flight.
  const runLoop = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    let prev = performance.now();
    const step = (now) => {
      const res = paint();
      // Only advance the reveal once the canvas has a size and actually paints.
      if (res) revealRef.current = Math.min(1, revealRef.current + (now - prev) / 900);
      prev = now;
      if (res?.done) {
        const p = res.pts[res.pts.length - 1];
        setPulse({ x: p.x, y: p.y });
      } else {
        rafRef.current = requestAnimationFrame(step);
      }
    };
    rafRef.current = requestAnimationFrame(step);
  }, [paint]);

  // React to data changes: tween from the previous model.
  useEffect(() => {
    const prev = modelRef.current;
    modelRef.current = model;
    if (!model) return;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prev && prev !== model && !reduced) {
      animRef.current = { from: prev, t0: performance.now(), dur: 650 };
    }
    if (reduced) revealRef.current = 1;
    setPulse(null);
    runLoop();
    return () => cancelAnimationFrame(rafRef.current);
  }, [model, runLoop]);

  // Resize handling (DPR-aware).
  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const ro = new ResizeObserver(() => {
      const rect = wrap.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      sizeRef.current = { w: rect.width, h: rect.height, dpr };
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `${rect.height}px`;
      const res = paint();
      if (res?.done) setPulse(res.pts[res.pts.length - 1]);
    });
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [paint]);

  // Pointer scrubbing → crosshair + tooltip.
  const locate = useCallback((clientX) => {
    const target = modelRef.current;
    const { w } = sizeRef.current;
    if (!target || !w) return null;
    const rect = canvasRef.current.getBoundingClientRect();
    const px = clientX - rect.left;
    const pw = w - PAD.left - PAD.right;
    let best = 0;
    let bestD = Infinity;
    target.points.forEach((p, i) => {
      const xx = PAD.left + ((p.t - target.x0) / (target.x1 - target.x0)) * pw;
      const d = Math.abs(xx - px);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    });
    return best;
  }, []);

  const showTooltip = useCallback(
    (i) => {
      const target = modelRef.current;
      if (!target || i == null) return;
      const { w, h } = sizeRef.current;
      const pw = w - PAD.left - PAD.right;
      const ph = h - PAD.top - PAD.bottom;
      const p = target.points[i];
      const px = PAD.left + ((p.t - target.x0) / (target.x1 - target.x0)) * pw;
      const py = PAD.top + ((target.y1 - p.w) / (target.y1 - target.y0)) * ph;
      const prev = i > 0 ? target.points[i - 1] : null;
      setTooltip({
        x: Math.min(Math.max(px, 56), w - 56),
        y: py,
        date: p.date,
        w: p.w,
        delta: prev ? p.w - prev.w : null,
      });
    },
    [],
  );

  const handlePointer = useCallback(
    (e) => {
      const i = locate(e.clientX);
      if (i == null) return;
      if (hoverRef.current !== i) {
        hoverRef.current = i;
        showTooltip(i);
        paint();
      }
    },
    [locate, paint, showTooltip],
  );

  const clearHover = useCallback(() => {
    hoverRef.current = null;
    setTooltip(null);
    paint();
  }, [paint]);

  return (
    <div className="chart-wrap" ref={wrapRef}>
      <canvas
        ref={canvasRef}
        className="chart-canvas"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture?.(e.pointerId);
          handlePointer(e);
        }}
        onPointerMove={(e) => {
          if (e.pointerType === 'mouse' || e.buttons) handlePointer(e);
        }}
        onPointerUp={clearHover}
        onPointerLeave={(e) => {
          if (e.pointerType === 'mouse') clearHover();
        }}
      />
      {pulse && !tooltip && (
        <div className="chart-pulse" style={{ left: pulse.x, top: pulse.y }} aria-hidden />
      )}
      {tooltip && (
        <div className="chart-tooltip" style={{ left: tooltip.x, top: tooltip.y }}>
          <span className="tt-value">{kg(tooltip.w)} kg</span>
          {tooltip.delta != null && (
            <span className={`tt-delta ${tooltip.delta <= 0 ? 'is-down' : 'is-up'}`}>
              {tooltip.delta <= 0 ? '↓' : '↑'} {kgDelta(tooltip.delta)}
            </span>
          )}
          <span className="tt-date">{relativeDay(tooltip.date)}</span>
        </div>
      )}
    </div>
  );
}
