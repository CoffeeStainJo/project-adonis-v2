import { useCallback, useEffect, useState } from 'react';

const STORAGE_KEY = 'adonis:v1';

const DEFAULT_STATE = { goal: null, entries: [] };

const sortByDate = (a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0);

function sanitize(raw) {
  if (!raw || typeof raw !== 'object') return DEFAULT_STATE;
  const goal =
    raw.goal &&
    Number.isFinite(raw.goal.weightKg) &&
    typeof raw.goal.targetDate === 'string'
      ? { weightKg: raw.goal.weightKg, targetDate: raw.goal.targetDate }
      : null;
  const entries = Array.isArray(raw.entries)
    ? raw.entries
        .filter((e) => e && typeof e.date === 'string' && Number.isFinite(e.weightKg))
        .map((e) => ({ date: e.date, weightKg: e.weightKg }))
        .sort(sortByDate)
    : [];
  // Enforce one entry per calendar day (last one wins).
  const byDate = new Map(entries.map((e) => [e.date, e]));
  return { goal, entries: [...byDate.values()].sort(sortByDate) };
}

function load() {
  try {
    return sanitize(JSON.parse(localStorage.getItem(STORAGE_KEY)));
  } catch {
    return DEFAULT_STATE;
  }
}

/**
 * Single source of truth for goal + weigh-in history, persisted to localStorage.
 * Entries are kept sorted ascending with at most one entry per calendar day.
 */
export function useWeightStore() {
  const [state, setState] = useState(load);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* storage full or unavailable — keep running in-memory */
    }
  }, [state]);

  const setGoal = useCallback((weightKg, targetDate) => {
    setState((s) => ({ ...s, goal: { weightKg, targetDate } }));
  }, []);

  /** Adds a weigh-in; an existing entry on the same day is overwritten. */
  const upsertEntry = useCallback((date, weightKg) => {
    setState((s) => {
      const entries = s.entries.filter((e) => e.date !== date);
      entries.push({ date, weightKg });
      entries.sort(sortByDate);
      return { ...s, entries };
    });
  }, []);

  /** Edits an entry, possibly moving it to another day (which it overwrites). */
  const moveEntry = useCallback((fromDate, toDate, weightKg) => {
    setState((s) => {
      const entries = s.entries.filter((e) => e.date !== fromDate && e.date !== toDate);
      entries.push({ date: toDate, weightKg });
      entries.sort(sortByDate);
      return { ...s, entries };
    });
  }, []);

  const deleteEntry = useCallback((date) => {
    setState((s) => ({ ...s, entries: s.entries.filter((e) => e.date !== date) }));
  }, []);

  const clearAll = useCallback(() => setState(DEFAULT_STATE), []);

  return { ...state, setGoal, upsertEntry, moveEntry, deleteEntry, clearAll };
}
