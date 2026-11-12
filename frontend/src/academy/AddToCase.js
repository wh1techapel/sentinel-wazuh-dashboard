import React, { useEffect, useMemo, useRef, useState } from 'react';
import Icon from '../components/Icon';
import { Link, buildUrl } from '../utils/router';
import { useSentinel } from '../context';
import { fmtNumber } from '../utils/format';
import { academyApi, errorText } from '../utils/academy';
import { EVIDENCE_BATCH, newestFirst } from '../utils/triage';
import './academy.css';

const clip = (s, n) => (s && s.length > n ? `${s.slice(0, n - 1)}…` : s || '');

export function defaultCaseTitle(alert) {
  const who = alert.has_source_ip === false ? (alert.agent_name || 'host lokal') : alert.source_ip;
  return clip(`${alert.rule_description || 'Alert'} (${who})`, 120);
}

/* "Tambah ke kasus" untuk satu alert (panel detail) atau banyak alert sekaligus (halaman Penyerang, MITRE ATT&CK,
   Agents). Browser hanya mengirim id alert dan rentang data yang dipakai; server mengambil alert itu sendiri dari
   data Wazuh dan menyimpan salinannya sebagai bukti (ADR-08). Bila lebih dari batas satu permintaan, yang dikirim
   adalah alert terbaru.
     placement: 'down' = panel melayang di bawah tombol (panel detail alert); 'inline' = panel mengalir di bawah
                baris tombol, untuk kartu sempit yang bisa digulir (Penyerang, MITRE ATT&CK, Agents)
     scope:     rentang data bila berbeda dari pilihan sidebar (mis. halaman Agents memuat semua agent) */
export default function AddToCase({
  alert, alerts, label, title: groupTitle, placement = 'down', buttonClass = 'ld-action', scope,
}) {
  const { settings, agentScope, triage } = useSentinel();
  const many = !alert;
  const list = useMemo(() => (alert ? [alert] : newestFirst(alerts || []).slice(0, EVIDENCE_BATCH)), [alert, alerts]);
  const total = alert ? 1 : (alerts || []).length;
  const firstId = list[0]?.id;
  const [open, setOpen] = useState(false);
  const [cases, setCases] = useState(null);
  const [target, setTarget] = useState('new');
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(null);
  const ref = useRef(null);

  useEffect(() => { setOpen(false); setDone(null); setError(''); setNote(''); }, [firstId, total]);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  useEffect(() => {
    if (!done) return undefined;
    const t = setTimeout(() => setDone(null), 9000);
    return () => clearTimeout(t);
  }, [done]);

  if (!list.length) return null;

  const openPanel = async () => {
    setOpen(true);
    setDone(null);
    setError('');
    setTitle(many ? clip(groupTitle || `Investigasi ${fmtNumber(total)} alert`, 120) : defaultCaseTitle(alert));
    setCases(null);
    try {
      const { cases: all } = await academyApi.cases();
      const openCases = all.filter((c) => c.status === 'open');
      setCases(openCases);
      setTarget(openCases[0] ? String(openCases[0].id) : 'new');
    } catch (err) {
      setCases([]);
      setTarget('new');
      setError(errorText(err, 'Daftar kasus gagal dimuat'));
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    const range = scope || { hours: settings.hours, limit: settings.limit, agent: agentScope };
    try {
      let caseId = target === 'new' ? null : Number(target);
      let caseTitle = cases?.find((c) => c.id === caseId)?.title;
      if (!caseId) {
        const r = await academyApi.createCase(title.trim());
        caseId = r.case.id;
        caseTitle = r.case.title;
      }
      let added = 1;
      let skipped = [];
      if (many) {
        const r = await academyApi.addEvidenceBulk(caseId, { alert_ids: list.map((a) => String(a.id)), ...range, note: note.trim() });
        added = r.added.length;
        skipped = r.skipped;
      } else {
        await academyApi.addEvidence(caseId, { alert_id: String(alert.id), ...range, note: note.trim() });
      }
      setDone({ caseId, caseTitle, added, skipped: skipped.length });
      setOpen(false);
      setNote('');
      triage?.reload(); // alert yang menjadi bukti otomatis berstatus "Diselidiki" (ADR-13)
    } catch (err) {
      setError(errorText(err, 'Bukti gagal ditambahkan'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <span className={`atc atc-${placement}`} ref={ref}>
      <button type="button" className={buttonClass} onClick={() => (open ? setOpen(false) : openPanel())} aria-expanded={open}>
        {buttonClass === 'sn-btn' && <Icon name="briefcase" size={15} />}
        {label || 'Tambah ke kasus'}
      </button>
      {done && !open && (
        <span className="atc-done" role="status">
          {many ? `${fmtNumber(done.added)} bukti` : 'Bukti'} masuk ke &ldquo;{clip(done.caseTitle, 40)}&rdquo;
          {done.skipped ? ` (${fmtNumber(done.skipped)} dilewati)` : ''} · <Link to={buildUrl('/cases', { id: done.caseId })}>Buka kasus</Link>
        </span>
      )}
      {open && (
        <form className="atc-pop" onSubmit={submit} aria-label="Tambah alert ke kasus">
          <div className="atc-title">
            {many ? `Simpan ${fmtNumber(list.length)} alert sebagai bukti` : 'Simpan alert ini sebagai bukti'}
          </div>
          {many && total > list.length && (
            <div className="acx-help">Dari {fmtNumber(total)} alert, {fmtNumber(list.length)} yang terbaru disimpan (batas satu kali tambah).</div>
          )}
          <label className="acx-field">
            <span>Kasus</span>
            <select className="sn-input" value={target} onChange={(e) => setTarget(e.target.value)} disabled={cases === null}>
              {(cases || []).map((c) => <option key={c.id} value={String(c.id)}>{c.title}</option>)}
              <option value="new">+ Kasus baru…</option>
            </select>
          </label>
          {target === 'new' && (
            <label className="acx-field">
              <span>Judul kasus baru</span>
              <input className="sn-input" value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} required />
            </label>
          )}
          <label className="acx-field">
            <span>Catatan bukti (opsional)</span>
            <textarea className="sn-input acx-textarea" rows={3} maxLength={2000} value={note}
              placeholder={many ? 'Mengapa alert-alert ini saling terkait?' : 'Mengapa alert ini penting?'} onChange={(e) => setNote(e.target.value)} />
          </label>
          {error && <div className="set-error" role="alert">{error}</div>}
          <div className="atc-actions">
            <button type="button" className="sn-btn" onClick={() => setOpen(false)}>Batal</button>
            <button type="submit" className="sn-btn primary" disabled={busy || cases === null || (target === 'new' && !title.trim())}>
              {busy ? 'Menyimpan…' : 'Simpan bukti'}
            </button>
          </div>
        </form>
      )}
    </span>
  );
}
