import { useState } from 'react';
import { categoryColor } from '../storage.js';

export default function ExpenseList({ expenses, fmt, onEdit, onDelete }) {
  // Delete asks for a second click in the row instead of a browser pop-up.
  const [confirming, setConfirming] = useState(null);
  if (expenses.length === 0) {
    return <p className="empty">No expenses match. Add one with the form.</p>;
  }
  return (
    <div className="table-wrap">
      <table className="expenses">
        <thead>
          <tr>
            <th>Date</th>
            <th>Description</th>
            <th className="hide-mobile">Category</th>
            <th className="num">Amount</th>
            <th><span className="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody>
          {expenses.map((e) => (
            <tr key={e.id}>
              <td className="nowrap">
                {new Date(e.date + 'T00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
              </td>
              <td>
                {e.note || <span className="muted">—</span>}
                <span className="tag mobile-only" style={{ '--c': categoryColor(e.category) }}>{e.category}</span>
              </td>
              <td className="hide-mobile"><span className="tag" style={{ '--c': categoryColor(e.category) }}>{e.category}</span></td>
              <td className="num">{fmt(e.amount)}</td>
              <td className="actions">
                {confirming === e.id ? (
                  <>
                    <button className="link danger" onClick={() => { onDelete(e); setConfirming(null); }}>Confirm delete</button>
                    <button className="link" onClick={() => setConfirming(null)}>Keep</button>
                  </>
                ) : (
                  <>
                    <button className="link" onClick={() => onEdit(e)} aria-label={`Edit ${e.note || e.category}`}>Edit</button>
                    <button className="link danger" onClick={() => setConfirming(e.id)} aria-label={`Delete ${e.note || e.category}`}>Delete</button>
                  </>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
