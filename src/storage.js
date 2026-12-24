// Everything is saved in the browser's localStorage, on this device only.
const KEY = 'expense-tracker:v1';

export const CATEGORIES = [
  'Food',
  'Transport',
  'Housing',
  'Bills & Utilities',
  'Shopping',
  'Health',
  'Entertainment',
  'Other',
];

// Each category keeps the same color everywhere (slot n -> CSS var --cat-n).
export const categoryColor = (c) => {
  const i = CATEGORIES.indexOf(c);
  return `var(--cat-${i === -1 ? CATEGORIES.length : i + 1})`;
};

export const CURRENCIES = ['USD', 'INR', 'EUR', 'GBP', 'NPR', 'AUD', 'CAD', 'JPY'];

const DEFAULT_STATE = { expenses: [], budget: 0, currency: 'USD' };

export function loadState() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...DEFAULT_STATE };
    const parsed = JSON.parse(raw);
    return {
      expenses: Array.isArray(parsed.expenses) ? parsed.expenses : [],
      budget: Number(parsed.budget) || 0,
      currency: CURRENCIES.includes(parsed.currency) ? parsed.currency : 'USD',
    };
  } catch {
    return { ...DEFAULT_STATE };
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Storage can be full or blocked (e.g. private mode); the app keeps working for this visit.
  }
}

export function newId() {
  return typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

// "YYYY-MM-DD" for today, in local time.
export function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// "YYYY-MM" month key helpers.
export const monthKey = (iso) => iso.slice(0, 7);

export function shiftMonth(key, delta) {
  const [y, m] = key.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function monthLabel(key, style = 'long') {
  const [y, m] = key.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString(undefined, {
    month: style,
    year: style === 'long' ? 'numeric' : undefined,
  });
}

export function toCSV(expenses) {
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows = [['Date', 'Category', 'Description', 'Amount']];
  for (const e of expenses) rows.push([e.date, e.category, e.note, e.amount]);
  return rows.map((r) => r.map(esc).join(',')).join('\n');
}

export function download(filename, text, type = 'text/csv') {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
