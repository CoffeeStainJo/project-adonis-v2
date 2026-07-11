import { formatShort } from '../utils/dates.js';
import { kg } from '../utils/stats.js';

/** Timeline to the target date with a today marker and pace check. */
export function TimeCard({ stats }) {
  const { startDate, targetDate, daysElapsed, daysRemaining, totalDays, timeProgress } = stats;
  const pct = Math.round((timeProgress ?? 0) * 100);

  return (
    <section className="card time-card" aria-label="Timeline">
      <header className="card-header">
        <h3>Timeline</h3>
        <span className="card-aside">
          {daysRemaining === 0 ? 'Target date reached' : `${daysRemaining} days left`}
        </span>
      </header>

      <div className="timeline">
        <div className="timeline-track">
          <div className="timeline-fill" style={{ width: `${pct}%` }} />
          <div className="timeline-marker" style={{ left: `${pct}%` }} />
        </div>
        <div className="timeline-labels">
          <span>{startDate ? formatShort(startDate) : 'Start'}</span>
          <span className="timeline-day">
            Day {daysElapsed + 1}
            {totalDays ? ` of ${totalDays}` : ''}
          </span>
          <span>{targetDate ? formatShort(targetDate) : 'Goal'}</span>
        </div>
      </div>

      {stats.paceActualPerWeek != null && !stats.goalReached && (
        <div className={`pace-check ${stats.onTrack === false ? 'is-behind' : 'is-ontrack'}`}>
          <span className="pace-dot" aria-hidden />
          {stats.onTrack === false
            ? `Your 2-week pace is ${kg(Math.abs(stats.paceActualPerWeek))} kg/wk — pick it up a little`
            : `Your 2-week pace: ${kg(Math.abs(stats.paceActualPerWeek))} kg/wk — on track ✓`}
        </div>
      )}
    </section>
  );
}
