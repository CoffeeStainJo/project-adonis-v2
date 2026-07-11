// Haptic feedback where the platform supports it (Android Chrome, etc.).
// Silently no-ops elsewhere (iOS Safari has no vibration API).
function vibrate(pattern) {
  try {
    navigator.vibrate?.(pattern);
  } catch {
    /* unsupported */
  }
}

export const haptics = {
  tap: () => vibrate(8),
  select: () => vibrate(14),
  success: () => vibrate([12, 40, 18]),
  celebrate: () => vibrate([16, 60, 16, 60, 30]),
  warn: () => vibrate([30, 40, 30]),
};
