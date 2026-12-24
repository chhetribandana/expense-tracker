import { useEffect, useState } from 'react';
import { slotColor, todayISO } from '../storage.js';

export default function ExpenseForm({ categories, editing, onSave, onCancel }) {
  const empty = (prev) => ({
    amount: '',
    categoryId: prev?.categoryId && categories.some((c) => c.id === prev.categoryId) ? prev.categoryId : categories[0]?.id,
    subId: '',
    date: prev?.date ?? todayISO(),
    note: '',
  });
  const [form, setForm] = useState(() => empty());
  const [error, setError] = useState('');

  useEffect(() => {
    setForm(editing ? { ...editing, amount: String(editing.amount), subId: editing.subId ?? '' } : empty());
    setError('');
  }, [editing]);

  // If the chosen category was deleted in the profile, fall back to the first one.
  const cat = categories.find((c) => c.id === form.categoryId) ?? categories[0];
  const subs = cat?.subs ?? [];
  const subId = subs.some((s) => s.id === form.subId) ? form.subId : '';

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  function submit(e) {
    e.preventDefault();
    const amount = Math.round(parseFloat(form.amount) * 100) / 100;
    if (!Number.isFinite(amount) || amount <= 0) return setError('Enter an amount greater than 0.');
    if (!form.date) return setError('Pick a date.');
    if (!cat) return setError('Add a category in your profile first.');
    onSave({ ...form, amount, categoryId: cat.id, subId: subId || null, note: form.note.trim() });
    if (!editing) setForm((f) => ({ ...empty(f), categoryId: cat.id }));
  }

  return (
    <form className="card form" onSubmit={submit}>
      <h2>{editing ? 'Edit expense' : 'Add expense'}</h2>
      <label>
        Amount
        <input id="amount" type="number" inputMode="decimal" step="0.01" min="0" placeholder="0.00"
          value={form.amount} onChange={set('amount')} autoFocus={!!editing} />
      </label>
      <label>
        Category
        <span className="select-dot" style={{ '--c': slotColor(cat?.color ?? 8) }}>
          <select id="category" value={cat?.id ?? ''}
            onChange={(e) => setForm((f) => ({ ...f, categoryId: e.target.value, subId: '' }))}>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </span>
      </label>
      <label>
        Subcategory
        <select id="subcategory" value={subId} onChange={set('subId')} disabled={!subs.length}>
          <option value="">{subs.length ? 'None' : 'No subcategories'}</option>
          {subs.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </label>
      <label>
        Date
        <input id="date" type="date" value={form.date} onChange={set('date')} />
      </label>
      <label>
        <span>Description <span className="muted">(optional)</span></span>
        <input id="note" type="text" maxLength={80} placeholder="e.g. Weekly shop"
          value={form.note} onChange={set('note')} />
      </label>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="row">
        <button type="submit" className="primary">{editing ? 'Save changes' : 'Add expense'}</button>
        {editing && <button type="button" onClick={onCancel}>Cancel</button>}
      </div>
      <p className="hint">Change categories and subcategories in <a href="#profile">Profile</a>.</p>
    </form>
  );
}
