import { useEffect, useState } from 'react';
import { CATEGORIES, categoryColor, todayISO } from '../storage.js';

const empty = () => ({ amount: '', category: CATEGORIES[0], date: todayISO(), note: '' });

export default function ExpenseForm({ editing, onSave, onCancel }) {
  const [form, setForm] = useState(empty);
  const [error, setError] = useState('');

  useEffect(() => {
    setForm(editing ? { ...editing, amount: String(editing.amount) } : empty());
    setError('');
  }, [editing]);

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  function submit(e) {
    e.preventDefault();
    const amount = Math.round(parseFloat(form.amount) * 100) / 100;
    if (!Number.isFinite(amount) || amount <= 0) return setError('Enter an amount greater than 0.');
    if (!form.date) return setError('Pick a date.');
    onSave({ ...form, amount, note: form.note.trim() });
    if (!editing) setForm((f) => ({ ...empty(), category: f.category, date: f.date }));
  }

  return (
    <form className="card form" onSubmit={submit}>
      <h2>{editing ? 'Edit expense' : 'Add expense'}</h2>
      <label>
        Amount
        <input type="number" inputMode="decimal" step="0.01" min="0" placeholder="0.00"
          value={form.amount} onChange={set('amount')} autoFocus={!!editing} />
      </label>
      <fieldset className="chips">
        <legend>Category</legend>
        {CATEGORIES.map((c) => (
          <label key={c} className="chip" style={{ '--c': categoryColor(c) }}>
            <input type="radio" name="category" value={c}
              checked={form.category === c} onChange={set('category')} />
            <span>{c}</span>
          </label>
        ))}
      </fieldset>
      <label>
        Date
        <input type="date" value={form.date} onChange={set('date')} />
      </label>
      <label>
        <span>Description <span className="muted">(optional)</span></span>
        <input type="text" maxLength={80} placeholder="e.g. Groceries"
          value={form.note} onChange={set('note')} />
      </label>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="row">
        <button type="submit" className="primary">{editing ? 'Save changes' : 'Add expense'}</button>
        {editing && <button type="button" onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  );
}
