import { useAnimatedNumber } from '../hooks/useAnimatedNumber.js';
import { kg } from '../utils/stats.js';

const SIZE = 232;
const STROKE = 14;
const R = (SIZE - STROKE) / 2 - 4;
const CIRC = 2 * Math.PI * R;

/**
 * Animated SVG progress ring with the current weight in the center.
 * Progress sweep transitions via CSS on stroke-dashoffset.
 */
export function ProgressRing({ progress, currentWeight, goalWeight, goalReached }) {
  const displayWeight = useAnimatedNumber(currentWeight ?? 0, 900);
  const displayPct = useAnimatedNumber(Math.round((progress ?? 0) * 100), 900);
  const offset = CIRC * (1 - Math.min(1, Math.max(0, progress ?? 0)));

  return (
    <div className={`ring-wrap ${goalReached ? 'is-complete' : ''}`}>
      <svg
        className="ring-svg"
        width={SIZE}
        height={SIZE}
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        role="img"
        aria-label={`Progress ${Math.round((progress ?? 0) * 100)} percent`}
      >
        <defs>
          <linearGradient id="ringGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#22d3ee" />
            <stop offset="100%" stopColor="#34d399" />
          </linearGradient>
          <filter id="ringGlow" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="6" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <circle className="ring-track" cx={SIZE / 2} cy={SIZE / 2} r={R} strokeWidth={STROKE} />
        <circle
          className="ring-progress"
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={R}
          strokeWidth={STROKE}
          stroke="url(#ringGrad)"
          strokeLinecap="round"
          strokeDasharray={CIRC}
          strokeDashoffset={offset}
          filter="url(#ringGlow)"
          transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
        />
      </svg>
      <div className="ring-center">
        <span className={`ring-weight ${currentWeight == null ? 'is-empty' : ''}`}>
          {currentWeight == null ? '· ·' : kg(displayWeight)}
          <small>kg</small>
        </span>
        <span className="ring-caption">
          {goalReached ? 'Goal reached! 🏆' : `${Math.round(displayPct)}% of the way`}
        </span>
        {goalWeight != null && <span className="ring-goal">Goal {kg(goalWeight)} kg</span>}
      </div>
    </div>
  );
}
