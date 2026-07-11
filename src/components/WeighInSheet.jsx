import { useEffect, useMemo, useState } from 'react';
import { Sheet } from './Sheet.jsx';
import { todayKey, relativeDay } from '../utils/dates.js';
import { haptics } from '../utils/haptics.js';

const round1 = (x) => Math.round(x * 10) / 10;

/**
 * Add / edit a weigh-in. One entry per calendar day: saving onto a day
 * that already has an entry overwrites it.
 */
export function WeighInSheet({ open, initial, entries, onSave, onClose }) {
  const editing = Boolean(initial?.entry);
  const [date, setDate] = useState(todayKey());
  const [weight, setWeight] = useState('');

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setDate(initial.entry.date);
      setWeight(String(initial.entry.weightKg));
    } else {
      setDate(todayKey());
      const last = entries[entries.length - 1];
      setWeight(last ? String(last.weightKg) : '');
    }
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const parsed = Number.parseFloat(String(weight).replace(',', '.'));
  const valid = Number.isFinite(parsed) && parsed >= 20 && parsed <= 400 && date <= todayKey();

  const willOverwrite = useMemo(() => {
    const existing = entries.find((e) => e.date === date);
    if (!existing) return false;
    return !editing || initial.entry.date !== date;
  }, [entries, date, editing, initial]);

  const nudge = (d) => {
    haptics.tap();
    const base = Number.isFinite(parsed) ? parsed : (entries[entries.length - 1]?.weightKg ?? 80);
    setWeight(String(round1(Math.min(400, Math.max(20, base + d)))));
  };

  const submit = (e) => {
    e.preventDefault();
    if (!valid) return;
    haptics.success();
    onSave({
      date,
      weightKg: round1(parsed),
      originalDate: editing ? initial.entry.date : null,
    });
    onClose();
  };

  return (
    <Sheet open={open} onClose={onClose} title={editing ? 'Edit weigh-in' : 'Log weight'}>
      <form className="entry-form" onSubmit={submit}>
        <div className="weight-input">
          <button type="button" className="step-btn" onClick={() => nudge(-0.1)} aria-label="Decrease by 0.1 kg">
            −
          </button>
          <div className="weight-field">
            <input
              type="text"
              inputMode="decimal"
              autoComplete="off"
              value={weight}
              placeholder="0.0"
              onChange={(e) => setWeight(e.target.value)}
              aria-label="Weight in kilograms"
            />
            <span className="weight-unit">kg</span>
          </div>
          <button type="button" className="step-btn" onClick={() => nudge(0.1)} aria-label="Increase by 0.1 kg">
            +
          </button>
        </div>

        <label className="field">
          <span className="field-label">Date</span>
          <input
            type="date"
            value={date}
            max={todayKey()}
            onChange={(e) => setDate(e.target.value)}
            required
          />
        </label>

        {willOverwrite && (
          <p className="form-note">Replaces the existing entry for {relativeDay(date).toLowerCase()}.</p>
        )}

        <button type="submit" className="btn-primary" disabled={!valid}>
          {editing ? 'Save changes' : 'Save weigh-in'}
        </button>
      </form>
    </Sheet>
  );
}
