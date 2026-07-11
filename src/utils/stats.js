import { daysBetween, todayKey } from './dates.js';

const clamp01 = (x) => Math.min(1, Math.max(0, x));

/**
 * Derives every dashboard metric from the raw store state.
 * Entries are assumed sorted ascending by date, one per calendar day.
 */
export function deriveStats(goal, entries, today = todayKey()) {
  const hasGoal = Boolean(goal?.targetDate) && Number.isFinite(goal?.weightKg);
  const hasEntries = entries.length > 0;

  const base = {
    hasGoal,
    hasEntries,
    goalWeight: hasGoal ? goal.weightKg : null,
    targetDate: hasGoal ? goal.targetDate : null,
    startWeight: null,
    startDate: null,
    currentWeight: null,
    currentDate: null,
    totalToLose: null,
    lost: 0,
    remaining: null,
    progress: 0,
    progressClamped: 0,
    goalReached: false,
    daysElapsed: 0,
    daysRemaining: null,
    totalDays: null,
    timeProgress: 0,
    paceNeededPerDay: null,
    paceNeededPerWeek: null,
    paceActualPerWeek: null,
    onTrack: null,
  };
  if (!hasEntries) {
    if (hasGoal) base.daysRemaining = Math.max(0, daysBetween(today, goal.targetDate));
    return base;
  }

  const first = entries[0];
  const last = entries[entries.length - 1];
  base.startWeight = first.weightKg;
  base.startDate = first.date;
  base.currentWeight = last.weightKg;
  base.currentDate = last.date;
  base.lost = first.weightKg - last.weightKg;
  base.daysElapsed = Math.max(0, daysBetween(first.date, today));

  if (hasGoal) {
    base.totalToLose = first.weightKg - goal.weightKg;
    base.remaining = last.weightKg - goal.weightKg;
    // Direction-agnostic: works whether the goal is below or above the start.
    base.progress = base.totalToLose !== 0 ? base.lost / base.totalToLose : 1;
    base.progressClamped = clamp01(base.progress);
    base.goalReached = base.progress >= 1;
    base.daysRemaining = Math.max(0, daysBetween(today, goal.targetDate));
    base.totalDays = Math.max(1, daysBetween(first.date, goal.targetDate));
    base.timeProgress = clamp01(base.daysElapsed / base.totalDays);

    if (!base.goalReached && base.daysRemaining > 0) {
      base.paceNeededPerDay = base.remaining / base.daysRemaining;
      base.paceNeededPerWeek = base.paceNeededPerDay * 7;
    }
  }

  // Actual pace over the trailing ~14 days (needs >=2 entries spanning >=4 days).
  const windowStart = daysBetween(last.date, today) <= 14 ? -14 : null;
  if (entries.length >= 2 && windowStart !== null) {
    let anchor = null;
    for (const e of entries) {
      const age = daysBetween(e.date, last.date);
      if (age <= 14) { anchor = e; break; }
    }
    if (!anchor) anchor = entries[entries.length - 2];
    const span = daysBetween(anchor.date, last.date);
    if (span >= 4) {
      base.paceActualPerWeek = ((anchor.weightKg - last.weightKg) / span) * 7;
      if (base.paceNeededPerWeek != null) {
        base.onTrack = base.paceActualPerWeek >= base.paceNeededPerWeek - 0.05;
      }
    }
  }

  return base;
}

/** Formats a kg value with one decimal, e.g. 82.4 */
export const kg = (x) => (x == null || !Number.isFinite(x) ? '—' : x.toFixed(1));

/** Signed kg delta, e.g. "-0.4" / "+0.2" */
export const kgDelta = (x) =>
  x == null || !Number.isFinite(x) ? '—' : `${x > 0 ? '+' : ''}${x.toFixed(1)}`;
