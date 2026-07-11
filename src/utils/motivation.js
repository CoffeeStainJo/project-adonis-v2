import { fromKey, todayKey } from './dates.js';

const POOLS = {
  fresh: [
    'Every journey begins with a single step.',
    'Today is day one. Make it count.',
  ],
  reached: [
    'Goal reached — you are unstoppable! 🏆',
    'You did it. Own this moment. 🏆',
  ],
  almost: [
    'The finish line is in sight — keep pushing!',
    'So close you can taste it. Finish strong!',
  ],
  cruising: [
    'Momentum is on your side. Keep going!',
    'Consistency is quietly winning this for you.',
    'Look at that curve — that’s all you.',
  ],
  early: [
    'Strong start. Small steps, big change.',
    'Show up today. Your future self says thanks.',
    'One weigh-in at a time — you’ve got this.',
  ],
  plateau: [
    'Plateaus are part of every great story. Stay the course.',
    'Trust the process — the scale will follow.',
  ],
  behind: [
    'A fresh day, a fresh start. You’re still in this.',
    'Progress isn’t a straight line. Keep showing up.',
  ],
};

/** Deterministic per-day pick so the message doesn't change on re-render. */
function pick(pool) {
  const seed = fromKey(todayKey()).getTime() / 86_400_000;
  return pool[Math.floor(seed) % pool.length];
}

export function getMotivation(stats) {
  if (!stats.hasEntries) return pick(POOLS.fresh);
  if (stats.goalReached) return pick(POOLS.reached);
  if (stats.progressClamped >= 0.75) return pick(POOLS.almost);
  if (stats.onTrack === false) return pick(POOLS.behind);
  if (stats.paceActualPerWeek != null && Math.abs(stats.paceActualPerWeek) < 0.05)
    return pick(POOLS.plateau);
  if (stats.progressClamped >= 0.25) return pick(POOLS.cruising);
  return pick(POOLS.early);
}
