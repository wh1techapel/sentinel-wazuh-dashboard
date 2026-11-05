import React, { useMemo, useSyncExternalStore } from 'react';

/* Router mini berbasis History API. Cukup untuk 7 halaman SENTINEL tanpa
   menambah dependency (build image memakai lockfile yang di-pin). nginx sudah
   mem-fallback semua path ke index.html, jadi deep link seperti
   /attackers?ip=1.2.3.4 bisa dibuka langsung, dibagikan, dan tombol Back jalan. */

const listeners = new Set();
const emit = () => listeners.forEach((l) => l());
window.addEventListener('popstate', emit);

const subscribe = (l) => { listeners.add(l); return () => listeners.delete(l); };
const getSnapshot = () => window.location.pathname + window.location.search;

export function buildUrl(path, query = {}) {
  const sp = new URLSearchParams();
  Object.entries(query).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') sp.set(k, v);
  });
  const s = sp.toString();
  return s ? `${path}?${s}` : path;
}

export function navigate(to, { replace = false } = {}) {
  if (to === getSnapshot()) return;
  window.history[replace ? 'replaceState' : 'pushState'](null, '', to);
  emit();
}

export function useLocation() {
  const loc = useSyncExternalStore(subscribe, getSnapshot);
  return useMemo(() => {
    const url = new URL(loc, window.location.origin);
    return { path: url.pathname.replace(/\/+$/, '') || '/', query: Object.fromEntries(url.searchParams) };
  }, [loc]);
}

/* <a> sungguhan (bisa middle-click / buka tab baru), tapi klik biasa
   ditangani router tanpa reload halaman. */
export function Link({ to, onClick, children, ...rest }) {
  const handle = (e) => {
    onClick?.(e);
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    navigate(to);
  };
  return <a href={to} onClick={handle} {...rest}>{children}</a>;
}

