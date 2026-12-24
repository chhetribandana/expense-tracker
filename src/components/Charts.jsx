import { useEffect, useRef, useState } from 'react';
import { categoryColor } from '../storage.js';

// Spending by category for the selected month: one series, horizontal bars,
// direct value labels, sorted largest first.
export function CategoryBars({ data, fmt }) {
  const max = Math.max(...data.map((d) => d.total), 0);
  if (max === 0) return <p className="empty">No spending this month yet.</p>;
  const total = data.reduce((s, d) => s + d.total, 0);
  return (
    <ul className="barlist">
      {data.filter((d) => d.total > 0).map((d) => (
        <li key={d.category} title={`${d.category}: ${fmt(d.total)} (${Math.round((d.total / total) * 100)}%)`}>
          <span className="barlist-label"><span className="dot" style={{ background: categoryColor(d.category) }} />{d.category}</span>
          <span className="barlist-track">
            <span className="barlist-bar" style={{ width: `${(d.total / max) * 100}%`, background: categoryColor(d.category) }} />
          </span>
          <span className="barlist-value">{fmt(d.total)}</span>
        </li>
      ))}
    </ul>
  );
}

// Monthly totals for the last six months, as vertical bars on one axis.
export function MonthlyTrend({ data, fmt, selected, onSelect }) {
  const [hover, setHover] = useState(null);
  const [W, setW] = useState(560);
  const ref = useRef(null);
  useEffect(() => {
    // Draw at the real width so text stays readable on small screens.
    const ro = new ResizeObserver(([entry]) => setW(Math.max(260, Math.round(entry.contentRect.width))));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  const max = Math.max(...data.map((d) => d.total), 0);
  const H = 200, top = 24, bottom = 28, left = 8, right = 8;
  const plotH = H - top - bottom;
  const slot = (W - left - right) / data.length;
  const barW = Math.min(44, slot * 0.6);

  return (
    <div className="trend" ref={ref}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img"
        aria-label={`Monthly spending: ${data.map((d) => `${d.label} ${fmt(d.total)}`).join(', ')}`}>
        <line x1={left} x2={W - right} y1={top + plotH} y2={top + plotH} className="axis" />
        {data.map((d, i) => {
          const h = max ? (d.total / max) * plotH : 0;
          const x = left + slot * i + (slot - barW) / 2;
          const y = top + plotH - h;
          const isSel = d.key === selected;
          const r = Math.min(4, h / 2, barW / 2);
          return (
            <g key={d.key} className="trend-col" onClick={() => onSelect(d.key)}
              onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
              {/* large invisible hit target */}
              <rect x={left + slot * i} y={top} width={slot} height={plotH + bottom} fill="transparent" />
              {h > 0 && (
                <path className={isSel ? 'trend-bar selected' : 'trend-bar'}
                  d={`M${x},${top + plotH} V${y + r} Q${x},${y} ${x + r},${y} H${x + barW - r} Q${x + barW},${y} ${x + barW},${y + r} V${top + plotH} Z`} />
              )}
              {(isSel || hover === i) && (
                <text x={x + barW / 2} y={y - 6} textAnchor="middle" className="trend-value">{fmt(d.total)}</text>
              )}
              <text x={x + barW / 2} y={H - 8} textAnchor="middle"
                className={isSel ? 'trend-label selected' : 'trend-label'}>{d.label}</text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
