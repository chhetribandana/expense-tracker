import { useState } from 'react';
import { COLOR_SLOTS, CURRENCIES, defaultCategories, newId, slotColor } from '../storage.js';

const THEME_LABELS = { system: 'Match my device', light: 'Light', dark: 'Dark' };

export default function Profile({ state, setState, fmt }) {
  const { profileName, currency, budget, theme, categories, expenses } = state;
  const [budgetText, setBudgetText] = useState(budget ? String(budget) : '');
  const [resetting, setResetting] = useState(false);
  const patch = (p) => setState((s) => ({ ...s, ...p }));

  function saveBudget() {
    const v = parseFloat(budgetText);
    patch({ budget: Number.isFinite(v) && v > 0 ? v : 0 });
  }

  const inUse = expenses.length > 0;

  return (
    <div className="profile">
      <section className="card">
        <h2>Your profile</h2>
        <div className="profile-grid">
          <label>
            Name
            <input id="profile-name" type="text" maxLength={40} placeholder="Your name"
              value={profileName} onChange={(e) => patch({ profileName: e.target.value })} />
          </label>
          <label>
            Currency
            <select id="profile-currency" value={currency} onChange={(e) => patch({ currency: e.target.value })}>
              {CURRENCIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
          <label>
            Monthly budget <span className="muted">(empty for none)</span>
            <input id="profile-budget" type="number" inputMode="decimal" min="0" step="0.01" placeholder="0.00"
              value={budgetText} onChange={(e) => setBudgetText(e.target.value)}
              onBlur={saveBudget} onKeyDown={(e) => e.key === 'Enter' && saveBudget()} />
          </label>
        </div>
        <fieldset className="segmented">
          <legend>Appearance</legend>
          {Object.entries(THEME_LABELS).map(([value, label]) => (
            <label key={value}>
              <input type="radio" name="theme" value={value} checked={theme === value}
                onChange={() => patch({ theme: value })} />
              <span>{label}</span>
            </label>
          ))}
        </fieldset>
      </section>

      <section className="card">
        <div className="list-head">
          <h2>Categories and subcategories</h2>
          {resetting ? (
            <span className="row">
              <span className="muted small">Replace all categories with the defaults?</span>
              <button className="link danger" onClick={() => {
                const defs = defaultCategories();
                // Expenses whose category no longer exists move to Other.
                const ids = new Set(defs.map((c) => c.id));
                const subIds = new Set(defs.flatMap((c) => c.subs.map((x) => x.id)));
                setState((s) => ({
                  ...s,
                  categories: defs,
                  expenses: s.expenses.map((e) => ids.has(e.categoryId)
                    ? { ...e, subId: subIds.has(e.subId) ? e.subId : null }
                    : { ...e, categoryId: 'other', subId: null }),
                }));
                setResetting(false);
              }}>Reset</button>
              <button className="link" onClick={() => setResetting(false)}>Cancel</button>
            </span>
          ) : (
            <button className="link" onClick={() => setResetting(true)}>Reset to defaults</button>
          )}
        </div>
        <p className="muted small">
          Changes save as you type. Renaming keeps all your past expenses linked{inUse ? '' : '.'}
          {inUse && <>; deleting asks where to move them.</>}
        </p>
        <div className="cat-list">
          {categories.map((c) => (
            <CategoryCard key={c.id} cat={c} categories={categories} expenses={expenses}
              setState={setState} fmt={fmt} />
          ))}
        </div>
        <AddCategory categories={categories} setState={setState} />
      </section>
    </div>
  );
}

function CategoryCard({ cat, categories, expenses, setState, fmt }) {
  const [name, setName] = useState(cat.name);
  const [newSub, setNewSub] = useState('');
  const [error, setError] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [moveTo, setMoveTo] = useState('');
  const [subDeleting, setSubDeleting] = useState(null);

  const used = expenses.filter((e) => e.categoryId === cat.id);
  const others = categories.filter((c) => c.id !== cat.id);

  const update = (fn) =>
    setState((s) => ({ ...s, categories: s.categories.map((c) => (c.id === cat.id ? fn(c) : c)) }));

  function commitName() {
    const v = name.trim();
    if (!v) { setName(cat.name); return setError('A category needs a name.'); }
    if (categories.some((c) => c.id !== cat.id && c.name.toLowerCase() === v.toLowerCase())) {
      setName(cat.name); return setError(`"${v}" already exists.`);
    }
    setError('');
    setName(v);
    update((c) => ({ ...c, name: v }));
  }

  function addSub(e) {
    e.preventDefault();
    const v = newSub.trim();
    if (!v) return;
    if (cat.subs.some((x) => x.name.toLowerCase() === v.toLowerCase())) return setError(`"${v}" is already in ${cat.name}.`);
    setError('');
    update((c) => ({ ...c, subs: [...c.subs, { id: newId(), name: v }] }));
    setNewSub('');
  }

  function renameSub(id, v) {
    update((c) => ({ ...c, subs: c.subs.map((x) => (x.id === id ? { ...x, name: v } : x)) }));
  }

  function tidySub(id, before) {
    const sub = cat.subs.find((x) => x.id === id);
    if (sub && !sub.name.trim()) renameSub(id, before);
    else if (sub) renameSub(id, sub.name.trim());
  }

  function removeSub(id) {
    update((c) => ({ ...c, subs: c.subs.filter((x) => x.id !== id) }));
    setState((s) => ({ ...s, expenses: s.expenses.map((e) => (e.subId === id ? { ...e, subId: null } : e)) }));
    setSubDeleting(null);
  }

  function removeCategory() {
    const target = moveTo || others[0]?.id;
    setState((s) => ({
      ...s,
      categories: s.categories.filter((c) => c.id !== cat.id),
      expenses: s.expenses.map((e) => (e.categoryId === cat.id ? { ...e, categoryId: target, subId: null } : e)),
    }));
  }

  return (
    <article className="cat-card" style={{ '--c': slotColor(cat.color) }}>
      <div className="cat-head">
        <span className="dot big" style={{ background: slotColor(cat.color) }} />
        <input className="cat-name" aria-label="Category name" value={name} maxLength={30}
          onChange={(e) => setName(e.target.value)} onBlur={commitName}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
        <span className="muted small nowrap">
          {used.length} expense{used.length === 1 ? '' : 's'}
        </span>
      </div>

      <div className="swatches" role="radiogroup" aria-label={`Colour for ${cat.name}`}>
        {Array.from({ length: COLOR_SLOTS }, (_, i) => i + 1).map((slot) => (
          <button key={slot} type="button" role="radio" aria-checked={cat.color === slot}
            aria-label={`Colour ${slot}`} className={cat.color === slot ? 'swatch on' : 'swatch'}
            style={{ background: slotColor(slot) }} onClick={() => update((c) => ({ ...c, color: slot }))} />
        ))}
      </div>

      <ul className="subs">
        {cat.subs.map((x) => {
          const n = expenses.filter((e) => e.subId === x.id).length;
          return (
            <li key={x.id}>
              {subDeleting === x.id ? (
                <span className="sub-confirm">
                  Delete “{x.name}”{n ? ` (${n} expense${n === 1 ? '' : 's'} keep ${cat.name})` : ''}?
                  <button className="link danger" onClick={() => removeSub(x.id)}>Delete</button>
                  <button className="link" onClick={() => setSubDeleting(null)}>Keep</button>
                </span>
              ) : (
                <>
                  <SubInput sub={x} onChange={(v) => renameSub(x.id, v)} onDone={tidySub} />
                  <button className="icon-btn" aria-label={`Delete ${x.name}`} onClick={() => setSubDeleting(x.id)}>×</button>
                </>
              )}
            </li>
          );
        })}
      </ul>

      <form className="add-sub" onSubmit={addSub}>
        <input aria-label={`New subcategory for ${cat.name}`} placeholder="Add a subcategory" maxLength={30}
          value={newSub} onChange={(e) => setNewSub(e.target.value)} />
        <button type="submit" disabled={!newSub.trim()}>Add</button>
      </form>

      {error && <p className="error small" role="alert">{error}</p>}

      <div className="cat-foot">
        {deleting ? (
          others.length === 0 ? (
            <span className="small">You need at least one category. <button className="link" onClick={() => setDeleting(false)}>OK</button></span>
          ) : (
            <span className="row small">
              {used.length > 0 ? (
                <>
                  Move {used.length} expense{used.length === 1 ? '' : 's'} ({fmt(used.reduce((s, e) => s + e.amount, 0))}) to
                  <select aria-label="Move expenses to" value={moveTo || others[0].id} onChange={(e) => setMoveTo(e.target.value)}>
                    {others.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
                  </select>
                  and delete?
                </>
              ) : <>Delete {cat.name}?</>}
              <button className="link danger" onClick={removeCategory}>Delete</button>
              <button className="link" onClick={() => setDeleting(false)}>Cancel</button>
            </span>
          )
        ) : (
          <button className="link danger small" onClick={() => setDeleting(true)}>Delete category</button>
        )}
      </div>
    </article>
  );
}

function SubInput({ sub, onChange, onDone }) {
  const [before] = useState(sub.name);
  return (
    <input className="sub-name" aria-label="Subcategory name" value={sub.name} maxLength={30}
      onChange={(e) => onChange(e.target.value)} onBlur={() => onDone(sub.id, before)}
      onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
  );
}

function AddCategory({ categories, setState }) {
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  function add(e) {
    e.preventDefault();
    const v = name.trim();
    if (!v) return;
    if (categories.some((c) => c.name.toLowerCase() === v.toLowerCase())) return setError(`"${v}" already exists.`);
    const used = new Set(categories.map((c) => c.color));
    const color = Array.from({ length: COLOR_SLOTS }, (_, i) => i + 1).find((s) => !used.has(s)) ?? 1;
    setState((s) => ({ ...s, categories: [...s.categories, { id: newId(), name: v, color, subs: [] }] }));
    setName('');
    setError('');
  }
  return (
    <form className="add-cat" onSubmit={add}>
      <input aria-label="New category name" placeholder="New category, e.g. Pets" maxLength={30}
        value={name} onChange={(e) => setName(e.target.value)} />
      <button type="submit" className="primary" disabled={!name.trim()}>Add category</button>
      {error && <p className="error small" role="alert">{error}</p>}
    </form>
  );
}
