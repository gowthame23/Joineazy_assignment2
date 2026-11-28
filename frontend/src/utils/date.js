const MS_PER_DAY = 24 * 60 * 60 * 1000;

function startOfLocalDay(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

// Counts calendar days, not 24h blocks, so "due in 3 hours" is "Due today".
// Math.round handles the 23/25h days around DST changes.
export function formatRelativeDueDate(dateString, now = new Date()) {
  const target = new Date(dateString);
  const diffDays = Math.round(
    (startOfLocalDay(target).getTime() - startOfLocalDay(now).getTime()) / MS_PER_DAY
  );

  if (diffDays < 0) {
    const overdueDays = Math.abs(diffDays);
    return overdueDays === 1 ? '1 day overdue' : `${overdueDays} days overdue`;
  }
  if (diffDays === 0) {
    return 'Due today';
  }
  if (diffDays === 1) {
    return 'Due tomorrow';
  }
  return `Due in ${diffDays} days`;
}

export function formatDateTime(dateString) {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

const pad2 = (n) => String(n).padStart(2, '0');

// Values for <input type="date"> / <input type="time"> in the user's LOCAL timezone.
// (toISOString() would give the UTC date, which is the previous day for early-morning
// deadlines in timezones ahead of UTC, e.g. 2 AM IST.)
export function toLocalDateInput(date) {
  const d = new Date(date);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function toLocalTimeInput(date) {
  const d = new Date(date);
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}
