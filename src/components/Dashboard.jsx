import { ProgressRing } from './ProgressRing.jsx';
import { StatGrid } from './StatGrid.jsx';
import { TimeCard } from './TimeCard.jsx';
import { WeightChart } from './WeightChart.jsx';
import { HistoryList } from './HistoryList.jsx';
import { EmptyState } from './EmptyState.jsx';
import { getMotivation } from '../utils/motivation.js';

/** Main dashboard: hero ring, stats, chart, timeline and history. */
export function Dashboard({ stats, entries, goal, onAddEntry, onEditEntry, onDeleteEntry }) {
  const hasEntries = entries.length > 0;

  return (
    <div className="dashboard">
      <div className="dash-col dash-col-hero">
        <section className="card hero-card">
          <ProgressRing
            progress={stats.progressClamped}
            currentWeight={stats.currentWeight}
            goalWeight={stats.goalWeight}
            goalReached={stats.goalReached}
          />
          <p className="motivation">{getMotivation(stats)}</p>
          {hasEntries && (
            <div className="hero-range">
              <span>
                Started <strong>{stats.startWeight?.toFixed(1)} kg</strong>
              </span>
              <span className="hero-range-arrow">→</span>
              <span>
                Goal <strong>{stats.goalWeight?.toFixed(1)} kg</strong>
              </span>
            </div>
          )}
        </section>

        {hasEntries && <StatGrid stats={stats} />}
        {hasEntries && <TimeCard stats={stats} />}
      </div>

      <div className="dash-col dash-col-detail">
        {hasEntries ? (
          <>
            <section className="card chart-card" aria-label="Weight history chart">
              <header className="card-header">
                <h3>Journey</h3>
                <span className="card-aside">history · goal · timeline</span>
              </header>
              <WeightChart
                entries={entries}
                goalWeight={goal.weightKg}
                targetDate={goal.targetDate}
              />
            </section>
            <HistoryList entries={entries} onEdit={onEditEntry} onDelete={onDeleteEntry} />
          </>
        ) : (
          <EmptyState onAdd={onAddEntry} />
        )}
      </div>
    </div>
  );
}
