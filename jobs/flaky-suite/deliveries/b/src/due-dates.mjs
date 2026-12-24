const DAY = 24 * 60 * 60 * 1000;

/** Whole days from today to a due date such as "2026-03-11". Days are counted in UTC. */
export function daysUntil(dueDate, now = new Date()) {
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return Math.round((Date.parse(`${dueDate}T00:00:00Z`) - today) / DAY);
}
