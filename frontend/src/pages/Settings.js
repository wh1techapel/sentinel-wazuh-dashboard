import React, { useEffect, useState } from 'react';
import axios from 'axios';
import Icon from '../components/Icon';
import { Card, Notice } from '../components/ui';
import { useSentinel } from '../context';
import { API_BASE } from '../utils/api';
import { auth } from '../utils/auth';
import {
  DEFAULT_SETTINGS, REFRESH_OPTIONS, HOURS_OPTIONS, LIMIT_OPTIONS, isHttpUrl, wazuhDashboardUrl,
} from '../utils/settings';
import { fmtNumber, fmtDateTime } from '../utils/format';
import { roleLabel } from '../utils/academy';
import ChangePasswordForm from '../academy/ChangePasswordForm';
import './pages.css';

const hoursLabel = (h) => (h % 24 === 0 && h >= 24 ? `${h / 24} hari` : `${h} jam`);
const refreshLabel = (s) => (s === 0 ? 'Manual' : `${s} detik`);

function Seg({ value, options, onChange, label, format }) {
  return (
    <div className="seg" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button
          key={o}
          type="button"
          role="radio"
          aria-checked={value === o}
          className={`seg-btn${value === o ? ' active' : ''}`}
          onClick={() => onChange(o)}
        >
          {format ? format(o) : o}
        </button>
      ))}
    </div>
  );
}

function Row({ title, help, children }) {
  return (
    <div className="set-row">
      <div className="set-text">
        <div className="set-title">{title}</div>
        {help && <div className="set-help">{help}</div>}
      </div>
      <div className="set-control">{children}</div>
    </div>
  );
}

const fmtUptime = (s) => {
  if (s === null || s === undefined) return '-';
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  return d ? `${d} hari ${h} jam` : h ? `${h} jam ${m} mnt` : `${m} mnt`;
};

export default function Settings() {
  const {
    settings, updateSettings, backendStatus, backendUptime, alertsMeta, lastFetch, dataSource, isAcademy, user, updateUser, canJagad,
  } = useSentinel();
  const [url, setUrl] = useState(settings.wazuhUrl);
  const [urlError, setUrlError] = useState('');
  const [urlSaved, setUrlSaved] = useState(false);
  const [geo, setGeo] = useState(null);

  useEffect(() => {
    let cancelled = false;
    axios.get(`${API_BASE}/api/test`, { headers: auth.getAuthHeaders() })
      .then((r) => { if (!cancelled) setGeo(r.data.geo_cache || null); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  const saveUrl = (e) => {
    e.preventDefault();
    const v = url.trim();
    if (v && !isHttpUrl(v)) {
      setUrlError('Masukkan URL lengkap yang diawali https:// atau http://');
      return;
    }
    updateSettings({ wazuhUrl: v });
    setUrlSaved(true);
    setTimeout(() => setUrlSaved(false), 1600);
  };

  return (
    <>
      <div className="page-intro">
        <div className="page-intro-text">
          {isAcademy
            ? 'Preferensi tersimpan di akun Anda, jadi ikut ke komputer mana pun Anda masuk. Pengaturan ini tidak mengubah server atau Wazuh.'
            : 'Preferensi tersimpan di browser ini saja dan tidak mengubah konfigurasi server atau Wazuh.'}
        </div>
        <div className="page-actions">
          <button
            type="button"
            className="sn-btn"
            onClick={() => { updateSettings(DEFAULT_SETTINGS); setUrl(''); setUrlError(''); }}
          >
            <Icon name="refresh" size={15} /> Kembalikan default
          </button>
        </div>
      </div>

      {isAcademy && (
        <Card title="Akun">
          <div className="grid-2 acx-account">
            <dl className="kv">
              <dt>Nama</dt><dd>{user?.display_name || '-'}</dd>
              <dt>Username</dt><dd className="mono">{user?.username || '-'}</dd>
              <dt>Peran</dt><dd>{roleLabel(user)}</dd>
              {user?.class_name && <><dt>Kelas</dt><dd>{user.class_name}</dd></>}
              <dt>Login terakhir</dt><dd>{user?.last_login_at ? fmtDateTime(user.last_login_at) : '-'}</dd>
            </dl>
            <ChangePasswordForm user={user} onDone={updateUser} />
          </div>
        </Card>
      )}

      <Card title="Data & pembaruan">
        <Row
          title="Interval pembaruan otomatis"
          help={dataSource === 'real'
            ? 'Seberapa sering alert baru diambil di mode Real alerts. Manual = hanya saat tombol muat ulang di topbar diklik.'
            : 'Berlaku di mode Real alerts. Data demo tidak berubah.'}
        >
          <Seg label="Interval pembaruan" value={settings.refreshSec} options={REFRESH_OPTIONS} format={refreshLabel} onChange={(v) => updateSettings({ refreshSec: v })} />
        </Row>
        <Row title="Rentang waktu data" help="Jendela alert yang ditampilkan di Overview, Security alerts, Penyerang, MITRE, dan Agents.">
          <Seg label="Rentang waktu" value={settings.hours} options={HOURS_OPTIONS} format={hoursLabel} onChange={(v) => updateSettings({ hours: v })} />
        </Row>
        <Row title="Batas jumlah alert" help="Alert terbaru yang dimuat per permintaan. Nilai besar membuat peta dan tabel lebih berat.">
          <Seg label="Batas alert" value={settings.limit} options={LIMIT_OPTIONS} format={fmtNumber} onChange={(v) => updateSettings({ limit: v })} />
        </Row>
      </Card>

      <Card title="Tampilan">
        <Row title="Zona waktu" help="Dipakai jam di topbar dan semua timestamp (tabel, panel detail, laporan).">
          <Seg label="Zona waktu" value={settings.tz} options={['WIB', 'WITA', 'WIT']} onChange={(v) => updateSettings({ tz: v })} />
        </Row>
      </Card>

      {!isAcademy && <Card title="Integrasi">
        <Row
          title="URL Wazuh dashboard"
          help={<>Tujuan link &ldquo;Wazuh dashboard&rdquo; di sidebar. Kosongkan untuk memakai <span className="mono">{`https://${window.location.hostname}/`}</span>.</>}
        >
          <form className="set-url" onSubmit={saveUrl} noValidate>
            <input
              type="url"
              className="sn-input"
              value={url}
              onChange={(e) => { setUrl(e.target.value); setUrlError(''); }}
              placeholder={`https://${window.location.hostname}/`}
              aria-invalid={!!urlError}
              aria-describedby={urlError ? 'wazuh-url-error' : undefined}
            />
            <button type="submit" className={`sn-btn${urlSaved ? ' ok' : ''}`}>
              <Icon name="check" size={15} /> {urlSaved ? 'Tersimpan' : 'Simpan'}
            </button>
            {urlError && <div id="wazuh-url-error" className="set-error">{urlError}</div>}
            {!urlError && <div className="set-help mono">Aktif: {wazuhDashboardUrl(settings)}</div>}
          </form>
        </Row>
      </Card>}

      <div className="grid-2">
        <Card title="Status sistem">
          <dl className="kv">
            <dt>Backend</dt>
            <dd><span className={`sb-dot ${backendStatus}`} /> {backendStatus === 'online' ? 'Online' : backendStatus === 'offline' ? 'Offline' : 'Memeriksa'}</dd>
            <dt>Uptime backend</dt><dd>{fmtUptime(backendUptime)}</dd>
            <dt>Data terakhir dimuat</dt><dd>{lastFetch ? fmtDateTime(lastFetch) : '-'}</dd>
            {alertsMeta?.read && (
              <>
                <dt>Pembacaan alerts.json</dt>
                <dd>{fmtNumber(alertsMeta.read.linesScanned)} baris · {fmtNumber(Math.round((alertsMeta.read.bytesScanned || 0) / 1024))} KB</dd>
                <dt>Waktu proses</dt><dd>{alertsMeta.total_ms ? `${Math.round(alertsMeta.total_ms)} ms` : '-'}{alertsMeta.cached ? ' (cache)' : ''}</dd>
              </>
            )}
            {geo && (
              <>
                <dt>Cache GeoIP</dt>
                <dd>{fmtNumber(geo.cacheSize || 0)} IP · {fmtNumber(geo.hits || 0)} hit · {fmtNumber(geo.resolved || 0)} lookup</dd>
              </>
            )}
          </dl>
        </Card>

        <Card title="Shortcut keyboard">
          <dl className="kv kbd-list">
            <dt><kbd>[</kbd></dt><dd>Ciutkan / lebarkan sidebar</dd>
            {canJagad && (<><dt><kbd>J</kbd></dt><dd>Buka / tutup JAGAD AI</dd></>)}
            <dt><kbd>/</kbd></dt><dd>Cari di Security alerts</dd>
            <dt><kbd>Esc</kbd></dt><dd>Tutup menu dan popup</dd>
          </dl>
          <Notice>Shortcut tidak aktif saat kursor berada di kolom input.</Notice>
        </Card>
      </div>
    </>
  );
}
