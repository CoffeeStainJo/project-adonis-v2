// Date keys are local-timezone 'YYYY-MM-DD' strings — one per calendar day.
export const DAY_MS = 86_400_000;

export function toKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function todayKey() {
  return toKey(new Date());
}

export function fromKey(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** Whole days from key `a` to key `b` (positive when b is later). */
export function daysBetween(a, b) {
  return Math.round((fromKey(b) - fromKey(a)) / DAY_MS);
}

export function addDays(key, n) {
  const d = fromKey(key);
  d.setDate(d.getDate() + n);
  return toKey(d);
}

const SHORT = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short' });
const MEDIUM = new Intl.DateTimeFormat(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
const LONG = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'long', year: 'numeric' });

export const formatShort = (key) => SHORT.format(fromKey(key));
export const formatMedium = (key) => MEDIUM.format(fromKey(key));
export const formatLong = (key) => LONG.format(fromKey(key));

export function relativeDay(key) {
  const diff = daysBetween(key, todayKey());
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Yesterday';
  return formatMedium(key);
}
