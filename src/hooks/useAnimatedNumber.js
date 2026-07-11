import { useEffect, useRef, useState } from 'react';

const easeOutCubic = (p) => 1 - (1 - p) ** 3;

/**
 * Tweens toward `value` whenever it changes, for smooth number transitions.
 * Returns the in-flight display value (same units as the input).
 */
export function useAnimatedNumber(value, duration = 700) {
  const [display, setDisplay] = useState(value);
  const fromRef = useRef(value);

  useEffect(() => {
    const from = fromRef.current;
    if (value == null || from == null || from === value) {
      fromRef.current = value;
      setDisplay(value);
      return;
    }
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      fromRef.current = value;
      setDisplay(value);
      return;
    }
    let raf;
    const t0 = performance.now();
    const tick = (t) => {
      const p = Math.min(1, (t - t0) / duration);
      setDisplay(from + (value - from) * easeOutCubic(p));
      if (p < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        fromRef.current = value;
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);

  return display;
}
