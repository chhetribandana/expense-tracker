// Everything is saved in the browser's localStorage, on this device only.
const KEY = 'expense-tracker:v1';

// Number of category colours in the palette (CSS vars --cat-1 ... --cat-8).
export const COLOR_SLOTS = 8;
export const slotColor = (slot) => `var(--cat-${slot})`;

export const CURRENCIES = ['USD', 'INR', 'EUR', 'GBP', 'NPR', 'AUD', 'CAD', 'JPY'];
export const THEMES = ['system', 'light', 'dark'];

const slug = (s) => s.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

const DEFAULTS = [
  ['Food', ['Groceries', 'Restaurants', 'Coffee & snacks', 'Delivery']],
  ['Transport', ['Fuel', 'Public transport', 'Taxi & rideshare', 'Parking', 'Car maintenance']],
  ['Housing', ['Rent', 'Repairs', 'Furniture']],
  ['Bills & Utilities', ['Electricity', 'Water', 'Internet', 'Phone', 'Subscriptions']],
  ['Shopping', ['Clothes', 'Electronics', 'Household', 'Gifts']],
  ['Health', ['Doctor', 'Medicine', 'Fitness', 'Insurance']],
  ['Entertainment', ['Movies', 'Events', 'Games', 'Travel']],
  ['Other', ['Education', 'Charity', 'Miscellaneous']],
];

export function defaultCategories() {
  return DEFAULTS.map(([name, subs], i) => ({
    id: slug(name),
    name,
    color: i + 1,
    subs: subs.map((s) => ({ id: `${slug(name)}-${slug(s)}`, name: s })),
  }));
}

const DEFAULT_STATE = () => ({
  profileName: '',
  expenses: [],
  budget: 0,
  currency: 'USD',
  theme: 'system',
  categories: defaultCategories(),
});

export function loadState() {
  const base = DEFAULT_STATE();
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return base;
    const p = JSON.parse(raw);
    const categories = Array.isArray(p.categories) && p.categories.length ? p.categories : base.categories;
    const byName = new Map(categories.map((c) => [c.name.toLowerCase(), c.id]));
    const fallback = categories.find((c) => c.id === 'other')?.id ?? categories[categories.length - 1].id;
    const expenses = (Array.isArray(p.expenses) ? p.expenses : []).map((e) => {
      // Version 1 stored the category name; version 2 stores ids.
      if (e.categoryId) return e;
      const { category, ...rest } = e;
      return { ...rest, categoryId: byName.get(String(category ?? '').toLowerCase()) ?? fallback, subId: null };
    });
    return {
      profileName: typeof p.profileName === 'string' ? p.profileName : '',
      expenses,
      budget: Number(p.budget) || 0,
      currency: CURRENCIES.includes(p.currency) ? p.currency : 'USD',
      theme: THEMES.includes(p.theme) ? p.theme : 'system',
      categories,
    };
  } catch {
    return base;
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

// names(e) -> { category, sub }
export function toCSV(expenses, names) {
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows = [['Date', 'Category', 'Subcategory', 'Description', 'Amount']];
  for (const e of expenses) {
    const n = names(e);
    rows.push([e.date, n.category, n.sub, e.note, e.amount]);
  }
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
