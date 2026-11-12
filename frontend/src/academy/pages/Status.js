import React, { useEffect, useState, useCallback } from 'react';
import Icon from '../../components/Icon';
import { Card, Notice, Empty } from '../../components/ui';
import { useSentinel } from '../../context';
import { academyApi, errorText } from '../../utils/academy';
import { fmtDateTime, fmtNumber } from '../../utils/format';
import '../academy.css';
import '../../pages/pages.css';

/* Status sistem (tahap 4): halaman admin yang merangkum kesehatan Replay Engine, Wazuh Academy, sumber alert,
   dan backup terakhir. Backend sengaja tidak punya akses soket Docker, jadi status diturunkan dari detak engine,
   keterbacaan alerts.json, dan penanda backup — bukan dari status container langsung. */

const POLL_MS = 15000;

function StatusLine({ ok, okText, badText }) {
  return (
    <div className={`acx-status ${ok ? 'is-ok' : 'is-bad'}`}>
      <Icon name={ok ? 'check' : 'alert'} size={16} />
      <span>{ok ? okText : badText}</span>
    </div>
  );
}

function Rows({ rows }) {
  const items = rows.filter((r) => r && r.v !== undefined && r.v !== null && r.v !== '');
  if (!items.length) return null;
  return (
    <dl className="acx-rows">
      {items.map((r) => (
        <React.Fragment key={r.k}><dt>{r.k}</dt><dd>{r.v}</dd></React.Fragment>
      ))}
    </dl>
  );
}

export default function Status() {
  const { user } = useSentinel();
  const isAdmin = user?.role === 'admin';
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try { setError(''); setData(await academyApi.health()); }
    catch (err) { setError(errorText(err, 'Status sistem gagal dimuat')); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => {
    if (!isAdmin) return undefined;
    load();
    const t = setInterval(load, POLL_MS);
    return () => clearInterval(t);
  }, [isAdmin, load]);

  if (!isAdmin) return <Empty icon="lock" title="Khusus admin" text="Halaman status sistem hanya untuk admin." />;
  if (loading && !data) return <div className="sn-empty"><span className="sn-empty-text">Memuat status…</span></div>;
  if (error && !data) return <Notice tone="warn" icon="alert">{error}</Notice>;

  const e = data?.engine || {};
  const a = data?.alerts || {};
  const b = data?.backup;
  const cov = a.coverage || {};
  const coverageText = cov.complete ? 'Lengkap untuk 24 jam terakhir'
    : cov.reason === 'file-start' ? `Data mulai ${cov.from ? fmtDateTime(cov.from) : 'belakangan ini'}`
    : cov.reason === 'max-alerts' ? 'Terpotong batas jumlah alert'
    : cov.reason === 'unreadable' ? 'alerts.json tidak terbaca'
    : (cov.reason || '—');

  return (
    <div className="acx-stack">
      {error && <Notice tone="warn" icon="alert">{error}</Notice>}

      <Card title="Replay Engine" sub="Mesin pemutar skenario latihan">
        <StatusLine ok={!!e.alive}
          okText="Aktif — siap menerima permintaan latihan"
          badText="Tidak aktif — guru tidak bisa memulai latihan" />
        <Rows rows={[
          { k: 'Sesi aktif', v: e.alive ? fmtNumber(e.active || 0) : null },
          { k: 'Antre', v: e.alive && Array.isArray(e.queue) ? fmtNumber(e.queue.length) : null },
          { k: 'Mulai berikutnya', v: e.next_start_at ? fmtDateTime(e.next_start_at) : null },
          { k: 'Jeda isolasi', v: e.isolation_s ? `${e.isolation_s} detik` : null },
          { k: 'Detak terakhir', v: e.checked_at ? fmtDateTime(e.checked_at) : null },
        ]} />
      </Card>

      <Card title="Wazuh Academy" sub="Manajer Wazuh yang membuat alert dari replay sintetis">
        <StatusLine ok={!!e.wazuh_ok}
          okText="Menerima event — pipa deteksi berjalan"
          badText="Tidak menerima event saat ini" />
      </Card>

      <Card title="Sumber alert" sub="alerts.json yang dibaca dashboard">
        <StatusLine ok={!!a.readable}
          okText="Terbaca"
          badText={a.error ? `Tidak terbaca: ${a.error}` : 'Tidak terbaca'} />
        <Rows rows={[
          { k: 'Alert (24 jam)', v: a.returned != null ? fmtNumber(a.returned) : null },
          { k: 'Di antaranya uji sistem', v: a.synthetic != null ? fmtNumber(a.synthetic) : null },
          { k: 'Cakupan', v: coverageText },
          { k: 'Berkas diperbarui', v: a.file?.mtime ? fmtDateTime(a.file.mtime) : null },
        ]} />
      </Card>

      <Card title="Backup terakhir" sub="Database Academy dan ledger replay">
        {b ? (
          <>
            <StatusLine ok={b.age_h != null && b.age_h <= 36}
              okText={`Terakhir ${b.at ? fmtDateTime(b.at) : ''}`}
              badText={`Sudah lama${b.at ? `: ${fmtDateTime(b.at)}` : ' / tidak diketahui'}`} />
            <Rows rows={[
              { k: 'Usia', v: b.age_h != null ? `${b.age_h} jam lalu` : null },
              { k: 'Ukuran', v: b.bytes != null ? `${fmtNumber(Math.round(b.bytes / 1024))} KB` : null },
            ]} />
          </>
        ) : (
          <Notice tone="warn" icon="alert">
            Belum ada backup tercatat. Backup harian berjalan lewat systemd timer; jalankan manual dengan
            {' '}<code>install-academy.sh --backup-now</code>.
          </Notice>
        )}
      </Card>

      <div className="acx-help">
        Build {data?.version || '—'}{data?.env_label ? ` · ${data.env_label}` : ''}
        {data?.server_time ? ` · waktu server ${fmtDateTime(data.server_time)}` : ''}
      </div>
    </div>
  );
}
