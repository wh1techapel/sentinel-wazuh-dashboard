import React, { useEffect, useRef, useState } from 'react';
import Icon from './Icon';
import { useSentinel } from '../context';
import { fmtRelative } from '../utils/format';

const TZ_OFFSETS = { WIB: 7, WITA: 8, WIT: 9 };
const TZ_LIST = [
  { id: 'WIB', sub: 'UTC+7', name: 'Indonesia Barat' },
  { id: 'WITA', sub: 'UTC+8', name: 'Indonesia Tengah' },
  { id: 'WIT', sub: 'UTC+9', name: 'Indonesia Timur' },
];

/* Topbar = status + aksi global untuk halaman yang sedang dibuka.
   Navigasi dan pemilihan sumber data ada di sidebar. */
export default function Topbar({ page, onMenu, showMenu, jagadOpen, onJagad, showJagad = true }) {
  const { backendStatus, dataSource, lastFetch, refresh, isLoading, settings, updateSettings, isAcademy } = useSentinel();
  const [tzOpen, setTzOpen] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const clockRef = useRef(null);
  const clockTz = settings.tz;

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!tzOpen) return;
    const onDown = (e) => { if (clockRef.current && !clockRef.current.contains(e.target)) setTzOpen(false); };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [tzOpen]);

  const p = (n) => String(n).padStart(2, '0');
  const utcMs = now.getTime() + now.getTimezoneOffset() * 60000;
  const tz = new Date(utcMs + TZ_OFFSETS[clockTz] * 3600000);
  const time = `${p(tz.getHours())}:${p(tz.getMinutes())}:${p(tz.getSeconds())}`;
  const date = tz.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase();

  return (
    <header className="sn-topbar">
      {showMenu && (
        <button type="button" className="tb-icon-btn" onClick={onMenu} aria-label="Buka menu">
          <Icon name="menu" size={20} />
        </button>
      )}

      <div className="tb-crumb">
        {page && <span className="tb-crumb-group">{page.group}</span>}
        {page && <Icon name="chevronRight" size={14} className="tb-crumb-sep" />}
        <h1 className="tb-crumb-title">{page?.label || ''}</h1>
        {isAcademy && (
          <span className="tb-academy" title="SENTINEL for School: lingkungan belajar, terpisah dari pemantauan produksi">
            Academy
          </span>
        )}
        {dataSource === 'demo' && (
          <span className="tb-demo" title="Data contoh statis, bukan serangan nyata. Ganti di Sumber data pada sidebar.">
            Demo
          </span>
        )}
      </div>

      <div className="tb-right">
        <span className={`hdr-live-pill ${backendStatus}`} title="Status koneksi ke backend (real-time)">
          <span className="hdr-live-dot" />
          {backendStatus === 'online' ? 'LIVE' : backendStatus === 'offline' ? 'OFFLINE' : 'CHECKING'}
        </span>

        <button
          type="button"
          className="tb-updated"
          onClick={refresh}
          title="Muat ulang data sekarang"
          aria-label="Muat ulang data"
        >
          <Icon name="refresh" size={14} className={isLoading ? 'spin' : ''} />
          <span className="tb-updated-text">{lastFetch ? fmtRelative(lastFetch, now.getTime()) : 'memuat…'}</span>
        </button>

        <div className="header-clock" ref={clockRef}>
          <div className={`clock-tz-panel ${tzOpen ? 'open' : ''}`}>
            <span className="clock-tz-panel-title">ZONA WAKTU</span>
            {TZ_LIST.map((t) => (
              <button
                key={t.id}
                type="button"
                className={`tz-btn ${clockTz === t.id ? 'active' : ''}`}
                onClick={() => { updateSettings({ tz: t.id }); setTzOpen(false); }}
                title={`Waktu ${t.name} (${t.sub})`}
              >
                <span className="tz-btn-label">{t.id}</span>
                <span className="tz-btn-sub">{t.sub}</span>
              </button>
            ))}
          </div>
          <button
            type="button"
            className={`clock-face ${tzOpen ? 'tz-open' : ''}`}
            onClick={() => setTzOpen((v) => !v)}
            title="Klik untuk ganti zona waktu"
          >
            <span className="clock-time">{time}</span>
            <div className="clock-meta">
              <span className="clock-date">{date}</span>
              <span className="clock-tz-badge">
                {clockTz}
                <span className={`clock-tz-arrow ${tzOpen ? 'open' : ''}`}>‹</span>
              </span>
            </div>
          </button>
        </div>

        {showJagad && (
          <button
            type="button"
            className={`jagad-trigger-btn ${jagadOpen ? 'active' : ''}`}
            onClick={onJagad}
            title={jagadOpen ? 'Tutup JAGAD AI (J)' : 'Buka JAGAD AI Analyzer (J)'}
          >
            <Icon name="eye" size={15} className="jagad-trigger-eye" strokeWidth={2} />
            <span className="jagad-trigger-text">{jagadOpen ? 'CLOSE' : 'JAGAD AI'}</span>
          </button>
        )}
      </div>
    </header>
  );
}
