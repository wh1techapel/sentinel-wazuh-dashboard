import React from 'react';
import Icon from './Icon';
import { Link } from '../utils/router';
import { sevTier, SEV_LABEL } from '../utils/severity';
import { fmtNumber } from '../utils/format';

/* Komponen kecil yang dipakai bersama oleh halaman-halaman SENTINEL. */

export function Card({ title, sub, action, children, className = '', bodyClassName = 'sn-card-body' }) {
  return (
    <section className={`sn-card ${className}`}>
      {(title || action) && (
        <header className="sn-card-head">
          <div>
            {title && <h2 className="sn-card-title">{title}</h2>}
            {sub && <div className="sn-card-sub">{sub}</div>}
          </div>
          {action}
        </header>
      )}
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}

export function CardLink({ to, children }) {
  return (
    <Link to={to} className="sn-card-link">
      {children} <Icon name="arrowRight" size={13} />
    </Link>
  );
}

export function SevTag({ level, withLevel = true }) {
  const tier = sevTier(level);
  return (
    <span className={`sev-tag ${tier}`} title={`Rule level ${level}`}>
      {SEV_LABEL[tier]}{withLevel ? ` · ${level}` : ''}
    </span>
  );
}

/* items: [{ key, label, sub, value, color, to, onClick, icon }] */
export function BarList({ items, emptyText = 'Belum ada data' }) {
  if (!items.length) return <div className="sn-empty"><span className="sn-empty-text">{emptyText}</span></div>;
  const max = Math.max(...items.map((i) => i.value), 1);
  return (
    <ul className="bar-list">
      {items.map((it) => {
        const inner = (
          <>
            <span className="bar-row-label">
              {it.dot && <span className={`sev-dot ${it.dot}`} />}
              <span>{it.label}</span>
              {it.tag}
            </span>
            <span className="bar-row-value">{fmtNumber(it.value)}</span>
            {it.sub && <span className="bar-row-sub">{it.sub}</span>}
            <span className="bar-track">
              <span className="bar-fill" style={{ width: `${(it.value / max) * 100}%`, background: it.color }} />
            </span>
          </>
        );
        return (
          <li key={it.key}>
            {it.to ? (
              <Link to={it.to} className="bar-row">{inner}</Link>
            ) : it.onClick ? (
              <button type="button" className="bar-row" onClick={it.onClick}>{inner}</button>
            ) : (
              <div className="bar-row" style={{ cursor: 'default' }}>{inner}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function Empty({ icon = 'search', title, text, children }) {
  return (
    <div className="sn-empty">
      <Icon name={icon} size={34} strokeWidth={1.4} />
      {title && <div className="sn-empty-title">{title}</div>}
      {text && <div className="sn-empty-text">{text}</div>}
      {children}
    </div>
  );
}

export function Notice({ tone, icon = 'info', children }) {
  return (
    <div className={`sn-notice${tone ? ` ${tone}` : ''}`} role={tone === 'warn' ? 'status' : undefined}>
      <Icon name={icon} size={16} />
      <div>{children}</div>
    </div>
  );
}

/* Batang tren kecil (sparkline kolom) per ember waktu, ditumpuk per severity. */
export function TrendBars({ buckets, height = 64, labelFor }) {
  const max = Math.max(...buckets.map((b) => b.total), 1);
  return (
    <div className="trend" style={{ height }}>
      {buckets.map((b) => (
        <div
          key={b.t}
          className="trend-col"
          title={`${labelFor ? labelFor(b.t) : ''} · ${b.total} alert (C ${b.critical} · H ${b.high} · M ${b.medium} · L ${b.low})`}
        >
          {['low', 'medium', 'high', 'critical'].map((t) => (
            b[t] > 0 && <span key={t} className={`trend-seg ${t}`} style={{ height: `${(b[t] / max) * 100}%` }} />
          ))}
        </div>
      ))}
    </div>
  );
}
