import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Icon from '../../components/Icon';
import { Card, Empty, Notice } from '../../components/ui';
import { useSentinel } from '../../context';
import { Link, navigate, buildUrl } from '../../utils/router';
import { fmtDateTime, fmtNumber } from '../../utils/format';
import { academyApi, errorText } from '../../utils/academy';
import {
  REPLAY_STATUS, isActiveReplay, speedText, phaseText, progressPct, replayAlertCounts, expectedSummary, truthRows,
} from '../../utils/replay';
import '../academy.css';
import '../../pages/pages.css';

/* Latihan (tahap 3, ADR-23): guru memilih skenario dari pustaka dan memulai sesi Attack Replay untuk kelasnya.
   Event latihan sintetis diproses Wazuh Academy menjadi alert, lalu siswa menyelidikinya seperti alert lain.
   Tidak ada target, IP, atau perintah yang diketik guru; semua batas ditegakkan backend dan Replay Engine. */

const POLL_ACTIVE_MS = 3000;
const POLL_IDLE_MS = 15000;
const MESSAGE_MS = 12000;
const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

export function ReplayStatus({ status }) {
  return <span className={`rpl-status st-${status}`}>{REPLAY_STATUS[status] || status}</span>;
}

// Kunci jawaban: tertutup sampai guru membukanya; setiap pembukaan tercatat di audit log.
export function ReplayTruth({ session }) {
  const [open, setOpen] = useState(false);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const toggle = async () => {
    if (!open && !data) {
      try {
        setError('');
        setData(await academyApi.replayTruth(session.id));
      } catch (err) {
        setError(errorText(err, 'Kunci jawaban gagal dimuat'));
      }
    }
    setOpen(!open);
  };
  return (
    <div className="rpl-truth">
      <button type="button" className="sn-btn" aria-expanded={open} onClick={toggle}>
        <Icon name="key" size={15} /> {open ? 'Tutup kunci jawaban' : 'Buka kunci jawaban (hanya guru)'}
      </button>
      {open && error && <Notice tone="warn" icon="alert">{error}</Notice>}
      {open && data && (
        <>
          <dl className="rpl-truth-list">
            {truthRows(data.ground_truth).map((r) => (
              <React.Fragment key={r.key}><dt>{r.label}</dt><dd>{r.value}</dd></React.Fragment>
            ))}
          </dl>
          <div className="acx-help">Bahan diskusi dan tinjauan, bukan kunci skor. Pembukaan ini tercatat di audit log Academy.</div>
        </>
      )}
    </div>
  );
}

function Verification({ session }) {
  const v = session.verify;
  if (!v) {
    return (
      <div className="acx-help">
        {['done', 'stopped'].includes(session.status) ? 'Menunggu Wazuh Academy selesai memproses event sesi ini…' : 'Belum ada hasil verifikasi.'}
      </div>
    );
  }
  const sum = expectedSummary(v);
  const silent = Math.max(0, v.lines_total - v.lines_with_alert);
  return (
    <div className="rpl-verify">
      <div className="rpl-verify-head">
        Wazuh membuat <strong>{fmtNumber(v.alerts_matched)}</strong> alert dari {fmtNumber(v.lines_total)} event sesi ini
        {sum ? <> · <strong>{sum.ok}/{sum.total}</strong> alert yang diharapkan muncul</> : null}.
      </div>
      <ul className="rpl-expected">
        {v.expected.map((c) => (
          <li key={c.rule} className={c.ok ? 'ok' : 'miss'}>
            <Icon name={c.ok ? 'check' : 'close'} size={14} />
            <span className="mono">{c.rule}</span> {c.why} <span className="acx-help">({fmtNumber(c.got)})</span>
          </li>
        ))}
      </ul>
      {silent > 0 && (
        <div className="acx-help">
          {fmtNumber(silent)} baris log tidak memicu rule Wazuh. Lihat bagian &quot;Tidak terdeteksi Wazuh&quot; di kunci jawaban.
        </div>
      )}
    </div>
  );
}

function SessionCard({ session, alertsCount, engine, onStop, busy }) {
  const active = isActiveReplay(session);
  const [confirm, setConfirm] = useState(false);
  const started = session.started_at || session.created_at;
  return (
    <Card className="rpl-session" title={`${active ? 'Sesi berjalan' : `Sesi #${session.id}`} · ${session.scenario_title}`}
      sub={`${session.class_name || 'Kelas'} · ${fmtDateTime(started)} · oleh ${session.requested_by_name || '-'} · kecepatan ${speedText(session.speed)} · sesi #${session.id}`}
      action={<ReplayStatus status={session.status} />}>
      {active && (
        <>
          <div className="rpl-progress" role="progressbar" aria-label="Event terkirim" aria-valuenow={progressPct(session)}
            aria-valuemin={0} aria-valuemax={100}>
            <i style={{ width: `${progressPct(session)}%` }} />
          </div>
          <div className="sn-chips rpl-chips">
            <span className="sn-chip static mono">{fmtNumber(session.events_sent)} / {session.events_total ? fmtNumber(session.events_total) : '?'} event</span>
            {session.phase && <span className="sn-chip static">Tahap: {phaseText(session.phase)}</span>}
            <span className="sn-chip static">Alert Wazuh dari sesi ini: {fmtNumber(alertsCount)}</span>
            <span className={`sn-chip static ${engine?.wazuh_ok ? 'rpl-ok' : 'rpl-bad'}`}>
              {engine?.wazuh_ok ? 'Wazuh Academy menerima event' : 'Wazuh Academy tidak menjawab'}
            </span>
          </div>
          {session.status === 'queued' && (
            <div className="acx-help">
              {session.queue_position
                ? <>Antre di Replay Engine (urutan {session.queue_position}). Satu sesi diputar pada satu waktu, dengan jeda
                  isolasi antarsesi supaya korelasi Wazuh dua kelas tidak tercampur
                  {session.starts_after ? <>; mulai paling cepat {fmtDateTime(session.starts_after)}</> : null}.</>
                : 'Menunggu Replay Engine mengambil sesi ini…'}
            </div>
          )}
          <div className="rpl-actions">
            {!confirm ? (
              <button type="button" className="sn-btn acx-danger" onClick={() => setConfirm(true)}>Hentikan sesi</button>
            ) : (
              <>
                <span className="acx-help">Hentikan sesi sekarang? Alert yang sudah dibuat Wazuh tetap ada dan tetap bisa diselidiki.</span>
                <button type="button" className="sn-btn acx-danger" disabled={busy} onClick={() => { setConfirm(false); onStop(session); }}>Ya, hentikan</button>
                <button type="button" className="sn-btn" onClick={() => setConfirm(false)}>Batal</button>
              </>
            )}
          </div>
        </>
      )}
      {!active && (
        <>
          {session.note && <Notice tone={session.status === 'done' ? undefined : 'warn'} icon="info">{session.note}</Notice>}
          <Verification session={session} />
        </>
      )}
      {session.has_truth && <ReplayTruth key={session.id} session={session} />}
    </Card>
  );
}

function ScenarioCard({ scenario, speeds, blocked, onStart, busy }) {
  const [speed, setSpeed] = useState(speeds[0]);
  useEffect(() => { if (!speeds.includes(speed)) setSpeed(speeds[0]); }, [speeds, speed]);
  return (
    <div className="rpl-scn">
      <h3>{scenario.title}</h3>
      <div className="acx-help">
        {[cap(scenario.difficulty), scenario.duration_min?.normal ? `${scenario.duration_min.normal} menit` : null,
          (scenario.mitre || []).join(', ')].filter(Boolean).join(' · ')}
      </div>
      {scenario.summary && <p className="rpl-scn-sum">{scenario.summary}</p>}
      {scenario.learning_goals?.length > 0 && (
        <ul className="rpl-goals">{scenario.learning_goals.map((g) => <li key={g}>{g}</li>)}</ul>
      )}
      {speeds.length > 0 && (
        <div className="rpl-speeds" role="radiogroup" aria-label={`Kecepatan ${scenario.title}`}>
          {speeds.map((s) => (
            <button key={s} type="button" role="radio" aria-checked={speed === s}
              className={`sn-chip${speed === s ? ' active' : ''}`} onClick={() => setSpeed(s)}>{speedText(s, scenario)}</button>
          ))}
        </div>
      )}
      <button type="button" className="sn-btn primary" disabled={!!blocked || busy || !speed}
        onClick={() => onStart(scenario, speed)}>
        <Icon name="activity" size={15} /> Mulai latihan
      </button>
      {blocked && <div className="acx-help">{blocked}</div>}
    </div>
  );
}

function HistoryTable({ sessions, selectedId, onSelect }) {
  if (!sessions.length) return <Empty icon="clock" title="Belum ada sesi" text="Sesi latihan kelas ini akan tercatat di sini." />;
  return (
    <div className="sn-table-wrap">
      <table className="sn-table">
        <thead>
          <tr><th>Waktu</th><th>Skenario</th><th>Status</th><th className="num">Event</th><th>Alert yang diharapkan</th><th>Dimulai oleh</th></tr>
        </thead>
        <tbody>
          {sessions.map((s) => {
            const sum = expectedSummary(s.verify);
            return (
              <tr key={s.id} className={`clickable${s.id === selectedId ? ' selected' : ''}`} tabIndex={0}
                onClick={() => onSelect(s)} onKeyDown={(e) => { if (e.key === 'Enter') onSelect(s); }}>
                <td className="mono">{fmtDateTime(s.started_at || s.created_at)}</td>
                <td>{s.scenario_title}</td>
                <td><ReplayStatus status={s.status} /></td>
                <td className="num mono">{fmtNumber(s.events_sent)}/{fmtNumber(s.events_total)}</td>
                <td>{sum ? `${sum.ok}/${sum.total} muncul` : '-'}</td>
                <td>{s.requested_by_name || '-'}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default function Latihan() {
  const { user, query, allAlerts, alerts } = useSentinel();
  const [classes, setClasses] = useState(null);
  const [info, setInfo] = useState(null);
  const [sessions, setSessions] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [stopAllConfirm, setStopAllConfirm] = useState(false);

  useEffect(() => {
    let cancelled = false;
    Promise.all([academyApi.classes(), academyApi.replayInfo()])
      .then(([c, i]) => { if (!cancelled) { setClasses(c.classes.filter((k) => !k.archived)); setInfo(i); } })
      .catch((err) => { if (!cancelled) setError(errorText(err, 'Halaman latihan gagal dimuat')); });
    return () => { cancelled = true; };
  }, []);

  const classId = Number(query.class) || classes?.[0]?.id || null;
  const selectedId = Number(query.session) || null;
  const cls = classes?.find((c) => c.id === classId) || null;

  const refresh = useCallback(async () => {
    if (!classId) return;
    try {
      const [list, i] = await Promise.all([academyApi.replaySessions(classId), academyApi.replayInfo()]);
      setSessions(list.sessions);
      setInfo(i);
    } catch (err) {
      setError(errorText(err, 'Sesi latihan gagal dimuat'));
    }
  }, [classId]);

  useEffect(() => { setSessions(null); refresh(); }, [refresh]);
  useEffect(() => {
    if (!message) return undefined;
    const t = setTimeout(() => setMessage(''), MESSAGE_MS);
    return () => clearTimeout(t);
  }, [message]);

  const active = sessions?.find(isActiveReplay) || null;
  useEffect(() => {
    const t = setInterval(refresh, active ? POLL_ACTIVE_MS : POLL_IDLE_MS);
    return () => clearInterval(t);
  }, [refresh, active]);

  const counts = useMemo(() => replayAlertCounts(allAlerts || alerts), [allAlerts, alerts]);
  const shown = active || (selectedId && sessions?.find((s) => s.id === selectedId)) || sessions?.[0] || null;
  const engine = info?.engine;
  const speeds = engine?.speeds || [];

  let blocked = '';
  if (!info?.enabled) blocked = 'Attack Replay Engine belum dipasang di server ini.';
  else if (!engine?.alive) blocked = 'Replay Engine tidak aktif.';
  else if (!engine?.wazuh_ok) blocked = 'Wazuh Academy tidak menerima event saat ini.';
  else if (active) blocked = 'Kelas ini masih punya sesi yang berjalan. Hentikan atau tunggu sampai selesai.';

  const start = async (scenario, speed) => {
    setBusy(true); setError(''); setMessage('');
    try {
      const r = await academyApi.startReplay({ class_id: classId, scenario_id: scenario.id, speed });
      setMessage(`Sesi #${r.session.id} dimulai untuk ${cls?.name || 'kelas ini'}. Alert akan muncul di Security alerts setelah Wazuh memproses event.`);
      navigate(buildUrl('/latihan', { class: classId }));
      await refresh();
    } catch (err) {
      setError(errorText(err, 'Sesi latihan tidak bisa dimulai'));
    } finally {
      setBusy(false);
    }
  };
  const stop = async (session) => {
    setBusy(true); setError(''); setMessage('');
    try {
      await academyApi.stopReplay(session.id);
      setMessage(`Permintaan henti untuk sesi #${session.id} dikirim.`);
      await refresh();
    } catch (err) {
      setError(errorText(err, 'Sesi tidak bisa dihentikan'));
    } finally {
      setBusy(false);
    }
  };
  const stopAll = async () => {
    setBusy(true); setError(''); setMessage(''); setStopAllConfirm(false);
    try {
      const r = await academyApi.stopAllReplay();
      setMessage(`Permintaan henti dikirim untuk ${fmtNumber(r.requested)} sesi yang berjalan.`);
      await refresh();
    } catch (err) {
      setError(errorText(err, 'Permintaan henti semua sesi gagal'));
    } finally {
      setBusy(false);
    }
  };

  if (error && !classes) return <Empty icon="alert" title="Halaman latihan tidak bisa dibuka" text={error} />;
  if (!classes || !info) return <div className="sn-empty"><span className="sn-empty-text">Memuat…</span></div>;
  if (classes.length === 0) {
    return (
      <Empty icon="users" title="Belum ada kelas" text="Buat kelas dan tambahkan siswa sebelum memulai latihan.">
        <Link to="/classes" className="sn-card-link">Buka Kelola kelas →</Link>
      </Empty>
    );
  }

  return (
    <>
      <div className="page-intro">
        <div className="page-intro-text">
          Pilih skenario dari pustaka, lalu mulai. Event latihan sintetis dikirim ke Wazuh Academy; Wazuh yang membuat
          alert, dan siswa menyelidikinya di Security alerts seperti alert lain. Tidak ada target, IP, atau perintah yang
          diketik guru.
        </div>
        {user?.role === 'admin' && (
          <div className="page-actions">
            {!stopAllConfirm ? (
              <button type="button" className="sn-btn acx-danger" onClick={() => setStopAllConfirm(true)} disabled={!info.enabled}>
                Hentikan semua sesi
              </button>
            ) : (
              <>
                <button type="button" className="sn-btn acx-danger" disabled={busy} onClick={stopAll}>Ya, hentikan semua</button>
                <button type="button" className="sn-btn" onClick={() => setStopAllConfirm(false)}>Batal</button>
              </>
            )}
          </div>
        )}
      </div>

      <div className="rpl-bar">
        <label className="acx-field rpl-class">
          <span>Kelas</span>
          <select className="sn-input acx-select" aria-label="Kelas latihan" value={classId || ''}
            onChange={(e) => navigate(buildUrl('/latihan', { class: Number(e.target.value) }))}>
            {classes.map((c) => <option key={c.id} value={c.id}>{c.name} ({fmtNumber(c.active_students)} siswa)</option>)}
          </select>
        </label>
      </div>

      {!info.enabled && <Notice tone="warn" icon="alert">Attack Replay Engine belum dipasang di server ini. Hubungi admin sekolah.</Notice>}
      {info.enabled && !engine?.alive && (
        <Notice tone="warn" icon="alert">
          Replay Engine tidak aktif{engine?.checked_at ? ` (terakhir terlihat ${fmtDateTime(engine.checked_at)})` : ''}. Sesi baru belum bisa dimulai.
        </Notice>
      )}
      {info.enabled && engine?.alive && !engine.wazuh_ok && (
        <Notice tone="warn" icon="alert">Wazuh Academy tidak menerima event saat ini. Sesi baru belum bisa dimulai.</Notice>
      )}
      {error && <Notice tone="warn" icon="alert">{error}</Notice>}
      {message && <Notice icon="check">{message}</Notice>}

      {shown && (
        <SessionCard session={shown} alertsCount={counts[shown.id] || 0} engine={engine} onStop={stop} busy={busy} />
      )}

      <Card title="Pustaka skenario" sub="Skenario yang sudah disetujui. Nilai sesi (IP penyerang, akun) dipilih acak per sesi, jadi setiap kelas mendapat kasus yang berbeda.">
        {info.scenarios.length === 0 ? (
          <Empty icon="file" title="Pustaka kosong" text={info.enabled ? 'Replay Engine belum melaporkan pustaka skenario.' : 'Attack Replay Engine belum dipasang.'} />
        ) : (
          <div className="rpl-lib">
            {info.scenarios.map((s) => (
              <ScenarioCard key={s.id} scenario={s} speeds={speeds} blocked={blocked} onStart={start} busy={busy} />
            ))}
          </div>
        )}
      </Card>

      <Card title="Riwayat sesi" sub={cls ? `${cls.name} · klik baris untuk melihat hasil dan kunci jawabannya` : undefined}>
        {!sessions ? <div className="sn-empty"><span className="sn-empty-text">Memuat…</span></div> : (
          <HistoryTable sessions={sessions} selectedId={shown?.id}
            onSelect={(s) => navigate(buildUrl('/latihan', { class: classId, session: s.id }))} />
        )}
      </Card>
    </>
  );
}
