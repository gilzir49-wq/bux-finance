// Currency + month formatting helpers (Hebrew, ₪, thousands separators).

const HE_MONTHS = [
  'ינואר',
  'פברואר',
  'מרץ',
  'אפריל',
  'מאי',
  'יוני',
  'יולי',
  'אוגוסט',
  'ספטמבר',
  'אוקטובר',
  'נובמבר',
  'דצמבר',
];

// ₪12,345 — rounded to whole shekels, with thousands separators.
export function shekel(n: number): string {
  const rounded = Math.round(n);
  const sign = rounded < 0 ? '-' : '';
  const abs = Math.abs(rounded).toLocaleString('en-US');
  return `${sign}₪${abs}`;
}

// ₪12,345.67 — when cents matter (rare; mostly internal).
export function shekel2(n: number): string {
  const sign = n < 0 ? '-' : '';
  const abs = Math.abs(n).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${sign}₪${abs}`;
}

export function pct(n: number, digits = 0): string {
  return `${(n * 100).toFixed(digits)}%`;
}

// "YYYY-MM" → "מאי 2026"
export function monthLabel(month: string): string {
  const [y, m] = month.split('-').map(Number);
  if (!y || !m) return month;
  return `${HE_MONTHS[m - 1]} ${y}`;
}

// "YYYY-MM" → "מאי" (short, for chips)
export function monthShort(month: string): string {
  const [, m] = month.split('-').map(Number);
  return HE_MONTHS[(m || 1) - 1];
}

// A real Date → "YYYY-MM"
export function toMonth(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

// "YYYY-MM-DD" → "YYYY-MM"
export function dateToMonth(date: string): string {
  return date.slice(0, 7);
}

// "YYYY-MM-DD" → "12.5" (day.month, Hebrew-friendly)
export function shortDate(date: string): string {
  const [, m, d] = date.split('-');
  if (!d) return date;
  return `${Number(d)}.${Number(m)}`;
}

// Step a "YYYY-MM" by ±N months.
export function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split('-').map(Number);
  const idx = (y * 12 + (m - 1)) + delta;
  const ny = Math.floor(idx / 12);
  const nm = (idx % 12) + 1;
  return `${ny}-${String(nm).padStart(2, '0')}`;
}
