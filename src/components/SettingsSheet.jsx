import { useEffect, useState } from 'react';
import { Sheet } from './Sheet.jsx';
import { addDays, todayKey } from '../utils/dates.js';
import { haptics } from '../utils/haptics.js';

/** Edit the goal, or wipe every bit of stored data. */
export function SettingsSheet({ open, goal, onSaveGoal, onClearAll, onClose }) {
  const [weight, setWeight] = useState('');
  const [date, setDate] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    if (!open) return;
    setWeight(goal ? String(goal.weightKg) : '');
    setDate(goal?.targetDate ?? addDays(todayKey(), 90));
    setConfirmClear(false);
  }, [open, goal]);

  const parsed = Number.parseFloat(String(weight).replace(',', '.'));
  const valid = Number.isFinite(parsed) && parsed >= 20 && parsed <= 400 && date > todayKey();

  const submit = (e) => {
    e.preventDefault();
    if (!valid) return;
    haptics.success();
    onSaveGoal(Math.round(parsed * 10) / 10, date);
    onClose();
  };

  return (
    <Sheet open={open} onClose={onClose} title="Goal & settings">
      <form className="entry-form" onSubmit={submit}>
        <label className="field">
          <span className="field-label">Goal weight (kg)</span>
          <input
            type="text"
            inputMode="decimal"
            autoComplete="off"
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
            placeholder="e.g. 78.0"
            required
          />
        </label>
        <label className="field">
          <span className="field-label">Target date</span>
          <input
            type="date"
            value={date}
            min={addDays(todayKey(), 1)}
            onChange={(e) => setDate(e.target.value)}
            required
          />
        </label>
        <button type="submit" className="btn-primary" disabled={!valid}>
          Save goal
        </button>
      </form>

      <div className="danger-zone">
        <h4>Danger zone</h4>
        {confirmClear ? (
          <div className="danger-confirm">
            <p>This permanently deletes your goal and every weigh-in.</p>
            <div className="danger-actions">
              <button type="button" className="btn-ghost" onClick={() => setConfirmClear(false)}>
                Keep my data
              </button>
              <button
                type="button"
                className="btn-danger"
                onClick={() => {
                  haptics.warn();
                  onClearAll();
                  onClose();
                }}
              >
                Delete everything
              </button>
            </div>
          </div>
        ) : (
          <button type="button" className="btn-danger-outline" onClick={() => setConfirmClear(true)}>
            Clear all data
          </button>
        )}
      </div>
    </Sheet>
  );
}
