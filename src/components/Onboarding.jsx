import { useState } from 'react';
import { LogoMark } from './Icons.jsx';
import { addDays, todayKey } from '../utils/dates.js';
import { haptics } from '../utils/haptics.js';

const round1 = (x) => Math.round(x * 10) / 10;
const parseKg = (s) => Number.parseFloat(String(s).replace(',', '.'));
const validKg = (x) => Number.isFinite(x) && x >= 20 && x <= 400;

/** First-run goal setup: goal weight, target date, optional first weigh-in. */
export function Onboarding({ onComplete }) {
  const [goalWeight, setGoalWeight] = useState('');
  const [targetDate, setTargetDate] = useState(addDays(todayKey(), 90));
  const [currentWeight, setCurrentWeight] = useState('');

  const goal = parseKg(goalWeight);
  const current = parseKg(currentWeight);
  const valid =
    validKg(goal) && targetDate > todayKey() && (currentWeight.trim() === '' || validKg(current));

  const submit = (e) => {
    e.preventDefault();
    if (!valid) return;
    haptics.celebrate();
    onComplete({
      goalWeight: round1(goal),
      targetDate,
      firstWeight: currentWeight.trim() === '' ? null : round1(current),
    });
  };

  return (
    <div className="onboarding">
      <div className="onboarding-hero">
        <div className="onboarding-logo">
          <LogoMark size={72} />
        </div>
        <h1 className="onboarding-title">Adonis</h1>
        <p className="onboarding-sub">
          Set a goal, log your weight, and watch the journey unfold — one day at a time.
        </p>
      </div>

      <form className="card onboarding-card" onSubmit={submit}>
        <label className="field">
          <span className="field-label">Goal weight (kg)</span>
          <input
            type="text"
            inputMode="decimal"
            autoComplete="off"
            placeholder="e.g. 78.0"
            value={goalWeight}
            onChange={(e) => setGoalWeight(e.target.value)}
            required
            autoFocus
          />
        </label>
        <label className="field">
          <span className="field-label">Target date</span>
          <input
            type="date"
            value={targetDate}
            min={addDays(todayKey(), 1)}
            onChange={(e) => setTargetDate(e.target.value)}
            required
          />
        </label>
        <label className="field">
          <span className="field-label">Today’s weight (kg) — optional</span>
          <input
            type="text"
            inputMode="decimal"
            autoComplete="off"
            placeholder="e.g. 86.4"
            value={currentWeight}
            onChange={(e) => setCurrentWeight(e.target.value)}
          />
        </label>
        <button type="submit" className="btn-primary btn-xl" disabled={!valid}>
          Start my journey
        </button>
      </form>
    </div>
  );
}
