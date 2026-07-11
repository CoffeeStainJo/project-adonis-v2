import { useState } from 'react';
import { relativeDay } from '../utils/dates.js';
import { kg, kgDelta } from '../utils/stats.js';
import { haptics } from '../utils/haptics.js';
import { PencilIcon, TrashIcon } from './Icons.jsx';

function Row({ entry, delta, onEdit, onDelete }) {
  const [confirming, setConfirming] = useState(false);

  return (
    <li className="history-row">
      <div className="history-info">
        <span className="history-date">{relativeDay(entry.date)}</span>
        <span className="history-weight">
          {kg(entry.weightKg)} <small>kg</small>
        </span>
      </div>
      {delta != null && (
        <span className={`delta-chip ${delta < 0 ? 'is-down' : delta > 0 ? 'is-up' : 'is-flat'}`}>
          {delta < 0 ? '↓' : delta > 0 ? '↑' : '·'} {kgDelta(delta)}
        </span>
      )}
      <div className="history-actions">
        {confirming ? (
          <button
            type="button"
            className="btn-confirm-delete"
            onBlur={() => setConfirming(false)}
            onClick={() => {
              haptics.warn();
              onDelete(entry.date);
            }}
            autoFocus
          >
            Delete?
          </button>
        ) : (
          <>
            <button type="button" className="icon-btn" aria-label={`Edit ${entry.date}`} onClick={() => onEdit(entry)}>
              <PencilIcon />
            </button>
            <button
              type="button"
              className="icon-btn danger"
              aria-label={`Delete ${entry.date}`}
              onClick={() => {
                haptics.tap();
                setConfirming(true);
              }}
            >
              <TrashIcon />
            </button>
          </>
        )}
      </div>
    </li>
  );
}

/** Weigh-in history (newest first) with inline edit/delete. */
export function HistoryList({ entries, onEdit, onDelete }) {
  const [expanded, setExpanded] = useState(false);
  const newestFirst = [...entries].reverse();
  const shown = expanded ? newestFirst : newestFirst.slice(0, 7);

  return (
    <section className="card history-card" aria-label="Weigh-in history">
      <header className="card-header">
        <h3>History</h3>
        <span className="card-aside">
          {entries.length} weigh-in{entries.length === 1 ? '' : 's'}
        </span>
      </header>
      <ul className="history-list">
        {shown.map((entry, i) => {
          const idx = entries.length - 1 - i; // position in ascending array
          const prev = idx > 0 ? entries[idx - 1] : null;
          return (
            <Row
              key={entry.date}
              entry={entry}
              delta={prev ? entry.weightKg - prev.weightKg : null}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          );
        })}
      </ul>
      {newestFirst.length > 7 && (
        <button type="button" className="btn-ghost" onClick={() => setExpanded((v) => !v)}>
          {expanded ? 'Show less' : `Show all ${newestFirst.length}`}
        </button>
      )}
    </section>
  );
}
