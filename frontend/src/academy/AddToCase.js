import React, { useEffect, useRef, useState } from 'react';
import { Link, buildUrl } from '../utils/router';
import { useSentinel } from '../context';
import { academyApi, errorText } from '../utils/academy';
import './academy.css';

const clip = (s, n) => (s && s.length > n ? `${s.slice(0, n - 1)}…` : s || '');

export function defaultCaseTitle(alert) {
  const who = alert.has_source_ip === false ? (alert.agent_name || 'host lokal') : alert.source_ip;
  return clip(`${alert.rule_description || 'Alert'} (${who})`, 120);
}

/* "Tambah ke kasus" di panel detail alert. Browser hanya mengirim id alert dan rentang data yang sedang dipakai;
   server mengambil alert itu sendiri dari data Wazuh dan menyimpan salinannya sebagai bukti (ADR-08). */
export default function AddToCase({ alert }) {
  const { settings, agentScope } = useSentinel();
  const [open, setOpen] = useState(false);
  const [cases, setCases] = useState(null);
  const [target, setTarget] = useState('new');
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(null);
  const ref = useRef(null);

  useEffect(() => { setOpen(false); setDone(null); setError(''); setNote(''); }, [alert.id]);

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
    const t = setTimeout(() => setDone(null), 8000);
    return () => clearTimeout(t);
  }, [done]);

  const openPanel = async () => {
    setOpen(true);
    setDone(null);
    setError('');
    setTitle(defaultCaseTitle(alert));
    setCases(null);
    try {
      const { cases: list } = await academyApi.cases();
      const openCases = list.filter((c) => c.status === 'open');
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
    try {
      let caseId = target === 'new' ? null : Number(target);
      let caseTitle = cases?.find((c) => c.id === caseId)?.title;
      if (!caseId) {
        const r = await academyApi.createCase(title.trim());
        caseId = r.case.id;
        caseTitle = r.case.title;
      }
      await academyApi.addEvidence(caseId, {
        alert_id: String(alert.id), hours: settings.hours, limit: settings.limit, agent: agentScope, note: note.trim(),
      });
      setDone({ caseId, caseTitle });
      setOpen(false);
      setNote('');
    } catch (err) {
      setError(errorText(err, 'Bukti gagal ditambahkan'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <span className="atc" ref={ref}>
      <button type="button" className="ld-action" onClick={() => (open ? setOpen(false) : openPanel())} aria-expanded={open}>
        Tambah ke kasus
      </button>
      {done && !open && (
        <span className="atc-done" role="status">
          Bukti masuk ke &ldquo;{clip(done.caseTitle, 40)}&rdquo; · <Link to={buildUrl('/cases', { id: done.caseId })}>Buka kasus</Link>
        </span>
      )}
      {open && (
        <form className="atc-pop" onSubmit={submit} aria-label="Tambah alert ke kasus">
          <div className="atc-title">Simpan alert ini sebagai bukti</div>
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
              placeholder="Mengapa alert ini penting?" onChange={(e) => setNote(e.target.value)} />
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
