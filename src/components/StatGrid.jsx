import { useAnimatedNumber } from '../hooks/useAnimatedNumber.js';
import { kg } from '../utils/stats.js';
import { TargetIcon, TrendDownIcon, ZapIcon, CalendarIcon } from './Icons.jsx';

function Tile({ icon, label, value, unit, tone }) {
  const num = useAnimatedNumber(typeof value === 'number' ? value : null, 800);
  return (
    <div className={`stat-tile ${tone ? `tone-${tone}` : ''}`}>
      <div className="stat-icon">{icon}</div>
      <div className="stat-text">
        <span className="stat-label">{label}</span>
        <span className="stat-value">
          {typeof value === 'number' ? kg(num) : value}
          {unit && <small> {unit}</small>}
        </span>
      </div>
    </div>
  );
}

/** Weight + pace metrics at a glance. */
export function StatGrid({ stats }) {
  const { lost, remaining, paceNeededPerWeek, paceNeededPerDay, goalReached, daysRemaining } = stats;
  const paceWeek = goalReached
    ? 'Done 🎉'
    : daysRemaining === 0
      ? '—'
      : Math.abs(paceNeededPerWeek ?? 0);
  const paceDay = goalReached ? '—' : daysRemaining === 0 ? '—' : Math.abs(paceNeededPerDay ?? 0);

  return (
    <div className="stat-grid">
      <Tile
        icon={<TrendDownIcon />}
        label="Lost so far"
        value={lost}
        unit="kg"
        tone={lost > 0 ? 'green' : undefined}
      />
      <Tile
        icon={<TargetIcon />}
        label="To go"
        value={goalReached ? 0 : Math.abs(remaining ?? 0)}
        unit="kg"
        tone="cyan"
      />
      <Tile
        icon={<ZapIcon />}
        label="Needed / week"
        value={paceWeek}
        unit={typeof paceWeek === 'number' ? 'kg' : undefined}
      />
      <Tile
        icon={<CalendarIcon />}
        label="Needed / day"
        value={paceDay}
        unit={typeof paceDay === 'number' ? 'kg' : undefined}
      />
    </div>
  );
}
