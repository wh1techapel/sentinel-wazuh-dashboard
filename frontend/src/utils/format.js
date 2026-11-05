// Format waktu mengikuti zona waktu yang dipilih di jam (WIB/WITA/WIT),
// supaya timestamp di tabel, panel, dan laporan cocok dengan jam di topbar.
export const TZ_IANA = { WIB: 'Asia/Jakarta', WITA: 'Asia/Makassar', WIT: 'Asia/Jayapura' };

let displayTz = 'WIB';
export const setDisplayTz = (tz) => { if (TZ_IANA[tz]) displayTz = tz; };
export const getDisplayTz = () => displayTz;

const fmt = (ts, opts) => {
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleString('id-ID', { timeZone: TZ_IANA[displayTz], ...opts });
};

export const fmtDateTime = (ts) => fmt(ts, {
  day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit',
});
export const fmtShort = (ts) => fmt(ts, { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
export const fmtTime = (ts) => fmt(ts, { hour: '2-digit', minute: '2-digit' });
export const fmtDay = (ts) => fmt(ts, { day: '2-digit', month: 'short' });

export function fmtRelative(ts, now = Date.now()) {
  const t = new Date(ts).getTime();
  if (Number.isNaN(t)) return '-';
  const s = Math.max(0, Math.round((now - t) / 1000));
  if (s < 60) return `${s} dtk lalu`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m} mnt lalu`;
  const h = Math.round(m / 60);
  if (h < 48) return `${h} jam lalu`;
  return `${Math.round(h / 24)} hari lalu`;
}

export const fmtNumber = (n) => (Number(n) || 0).toLocaleString('id-ID');
