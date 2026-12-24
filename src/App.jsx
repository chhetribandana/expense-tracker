import { useEffect, useMemo, useState } from 'react';
import {
  CATEGORIES, CURRENCIES, download, loadState, monthKey, monthLabel,
  newId, saveState, shiftMonth, toCSV, todayISO,
} from './storage.js';
import ExpenseForm from './components/ExpenseForm.jsx';
import ExpenseList from './components/ExpenseList.jsx';
import { CategoryBars, MonthlyTrend } from './components/Charts.jsx';

export default function App() {
  const [state, setState] = useState(loadState);
  const [month, setMonth] = useState(() => monthKey(todayISO()));
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState(null);
  const [budgetDraft, setBudgetDraft] = useState(null); // string while the budget editor is open
  const [notice, setNotice] = useState('');

  useEffect(() => saveState(state), [state]);

  const { expenses, budget, currency } = state;

  const fmt = useMemo(() => {
    const nf = new Intl.NumberFormat(undefined, { style: 'currency', currency });
    return (n) => nf.format(n);
  }, [currency]);

  const monthExpenses = useMemo(
    () => expenses.filter((e) => monthKey(e.date) === month),
    [expenses, month]
  );

  const sumOf = (list) => list.reduce((s, e) => s + e.amount, 0);
  const monthTotal = sumOf(monthExpenses);
  const prevTotal = sumOf(expenses.filter((e) => monthKey(e.date) === shiftMonth(month, -1)));

  const byCategory = useMemo(
    () => CATEGORIES
      .map((c) => ({ category: c, total: sumOf(monthExpenses.filter((e) => e.category === c)) }))
      .sort((a, b) => b.total - a.total),
    [monthExpenses]
  );

  const trend = useMemo(() => Array.from({ length: 6 }, (_, i) => {
    const key = shiftMonth(month, i - 5);
    return {
      key,
      label: monthLabel(key, 'short'),
      total: sumOf(expenses.filter((e) => monthKey(e.date) === key)),
    };
  }), [expenses, month]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return monthExpenses
      .filter((e) => category === 'All' || e.category === category)
      .filter((e) => !q || e.note.toLowerCase().includes(q) || e.category.toLowerCase().includes(q))
      .sort((a, b) => b.date.localeCompare(a.date) || (b.createdAt ?? 0) - (a.createdAt ?? 0));
  }, [monthExpenses, category, search]);

  function saveExpense(data) {
    setState((s) => {
      if (data.id) {
        return { ...s, expenses: s.expenses.map((e) => (e.id === data.id ? { ...e, ...data } : e)) };
      }
      return { ...s, expenses: [...s.expenses, { ...data, id: newId(), createdAt: Date.now() }] };
    });
    setEditing(null);
    setMonth(monthKey(data.date));
  }

  function deleteExpense(e) {
    setState((s) => ({ ...s, expenses: s.expenses.filter((x) => x.id !== e.id) }));
    if (editing?.id === e.id) setEditing(null);
  }

  const editBudget = () => setBudgetDraft(budget ? String(budget) : '');

  function saveBudget(e) {
    e.preventDefault();
    const value = parseFloat(budgetDraft);
    setState((s) => ({ ...s, budget: Number.isFinite(value) && value > 0 ? value : 0 }));
    setBudgetDraft(null);
  }

  function flash(text) {
    setNotice(text);
    setTimeout(() => setNotice(''), 2500);
  }

  async function copyCSV() {
    try {
      await navigator.clipboard.writeText(toCSV(visible));
      flash('CSV copied. Paste it into a spreadsheet.');
    } catch {
      flash('Copying is blocked here. Use Download CSV instead.');
    }
  }

  const change = prevTotal > 0 ? ((monthTotal - prevTotal) / prevTotal) * 100 : null;
  const top = byCategory[0]?.total > 0 ? byCategory[0] : null;
  const budgetPct = budget > 0 ? (monthTotal / budget) * 100 : 0;
  const isCurrentMonth = month === monthKey(todayISO());

  return (
    <>
    <div className="band">
    <div className="band-inner">
      <header className="topbar">
        <h1>Expense Tracker</h1>
        <div className="row">
          <label className="inline">
            <span className="sr-only">Currency</span>
            <select value={currency} onChange={(e) => setState((s) => ({ ...s, currency: e.target.value }))}>
              {CURRENCIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
          <button onClick={() => download(`expenses-${month}.csv`, toCSV(visible))} disabled={!visible.length}>
            Download CSV
          </button>
          <button onClick={copyCSV} disabled={!visible.length}>Copy CSV</button>
        </div>
      </header>

      <nav className="month-nav" aria-label="Month">
        <button onClick={() => setMonth((m) => shiftMonth(m, -1))} aria-label="Previous month">‹</button>
        <h2>{monthLabel(month)}</h2>
        <button onClick={() => setMonth((m) => shiftMonth(m, 1))} aria-label="Next month">›</button>
        {!isCurrentMonth && (
          <button className="link" onClick={() => setMonth(monthKey(todayISO()))}>This month</button>
        )}
      </nav>
    </div>
    </div>
    <div className="app">

      <section className="tiles">
        <div className="card tile t-blue">
          <span className="tile-label">Spent this month</span>
          <span className="tile-value">{fmt(monthTotal)}</span>
          <span className="tile-sub">
            {change === null ? 'No data for last month'
              : `${change >= 0 ? '▲' : '▼'} ${Math.abs(change).toFixed(0)}% vs last month`}
          </span>
        </div>
        <div className="card tile t-aqua">
          <span className="tile-label">Budget</span>
          {budgetDraft !== null ? (
            <form className="budget-form" onSubmit={saveBudget}>
              <input type="number" inputMode="decimal" min="0" step="0.01" autoFocus
                aria-label="Monthly budget" placeholder="Monthly budget (0 for none)"
                value={budgetDraft} onChange={(e) => setBudgetDraft(e.target.value)} />
              <div className="row">
                <button type="submit" className="primary">Save</button>
                <button type="button" onClick={() => setBudgetDraft(null)}>Cancel</button>
              </div>
            </form>
          ) : budget > 0 ? (
            <>
              <span className="tile-value">{fmt(Math.max(budget - monthTotal, 0))} <small>left</small></span>
              <div className="meter" role="meter" aria-valuemin={0} aria-valuemax={100}
                aria-valuenow={Math.min(Math.round(budgetPct), 100)} aria-label="Budget used">
                <div className={budgetPct > 100 ? 'meter-fill over' : 'meter-fill'}
                  style={{ width: `${Math.min(budgetPct, 100)}%` }} />
              </div>
              <span className="tile-sub">
                {budgetPct > 100 ? `⚠ Over budget by ${fmt(monthTotal - budget)}` : `${budgetPct.toFixed(0)}% of ${fmt(budget)} used`}
                {' · '}<button className="link" onClick={editBudget}>Change</button>
              </span>
            </>
          ) : (
            <>
              <span className="tile-value muted">Not set</span>
              <span className="tile-sub"><button className="link" onClick={editBudget}>Set a monthly budget</button></span>
            </>
          )}
        </div>
        <div className="card tile t-orange">
          <span className="tile-label">Top category</span>
          <span className="tile-value">{top ? top.category : '—'}</span>
          <span className="tile-sub">
            {top ? `${fmt(top.total)} · ${monthExpenses.length} expense${monthExpenses.length === 1 ? '' : 's'}` : 'No expenses yet'}
          </span>
        </div>
      </section>

      <div className="grid">
        <aside>
          <ExpenseForm editing={editing} onSave={saveExpense} onCancel={() => setEditing(null)} />
        </aside>

        <main>
          <section className="card">
            <h2>By category</h2>
            <CategoryBars data={byCategory} fmt={fmt} />
          </section>

          <section className="card">
            <h2>Last 6 months</h2>
            <MonthlyTrend data={trend} fmt={fmt} selected={month} onSelect={setMonth} />
          </section>

          <section className="card">
            <div className="list-head">
              <h2>Expenses</h2>
              <div className="row">
                <input type="search" placeholder="Search" value={search}
                  onChange={(e) => setSearch(e.target.value)} aria-label="Search expenses" />
                <select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Filter by category">
                  <option>All</option>
                  {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                </select>
              </div>
            </div>
            <ExpenseList expenses={visible} fmt={fmt} onEdit={setEditing} onDelete={deleteExpense} />
            {visible.length > 0 && (
              <p className="list-total">Total shown: <strong>{fmt(sumOf(visible))}</strong></p>
            )}
          </section>
        </main>
      </div>

      {notice && <div className="toast" role="status">{notice}</div>}

      <footer className="footer">Your data is saved in this browser only. Download or copy the CSV to keep a backup.</footer>
    </div>
    </>
  );
}
