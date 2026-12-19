const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const monthName = (month) => MONTHS[month - 1] || '';

export function formatCurrency(value) {
  return `Rs ${Math.round(Number(value) || 0).toLocaleString('en-US')}`;
}

export function formatCompactCurrency(value) {
  const n = Number(value) || 0;
  if (n >= 1000000) return `Rs ${+(n / 1000000).toFixed(1)}M`;
  if (n >= 1000) return `Rs ${+(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k`;
  return `Rs ${Math.round(n)}`;
}

export function formatNumber(value) {
  return Math.round(Number(value) || 0).toLocaleString('en-US');
}

export function formatKm(value) {
  return `${formatNumber(value)} km`;
}

// Dates are stored as UTC midnight, so they are displayed in UTC to avoid off-by-one days.
export function formatDate(value, options = {}) {
  if (!value) return '—';
  return new Date(value).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
    ...options,
  });
}

export function formatDateTime(value) {
  if (!value) return '—';
  return new Date(value).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function toInputDate(value) {
  if (!value) return '';
  return new Date(value).toISOString().slice(0, 10);
}

export function todayInput() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function vehicleName(v) {
  if (!v) return 'Unknown vehicle';
  return [v.year, v.make, v.model].filter(Boolean).join(' ');
}

export function relativeDays(days) {
  if (days === null || days === undefined) return '';
  if (days === 0) return 'today';
  if (days === 1) return 'tomorrow';
  if (days === -1) return 'yesterday';
  return days > 0 ? `in ${days} days` : `${Math.abs(days)} days ago`;
}

export function initials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
}
