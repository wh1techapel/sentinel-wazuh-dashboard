import React, { useEffect, useMemo, useState } from 'react';
import Icon from '../components/Icon';
import { Card, Empty, Notice, SevTag } from '../components/ui';
import { Link, buildUrl } from '../utils/router';
import { useSentinel } from '../context';
import { fmtDateTime } from '../utils/format';
import { destinationText } from '../utils/scenarios';
import { SEV_LABEL } from '../utils/severity';
import {
  VERDICTS, VERDICT_LABEL, CASE_SEVERITIES, CASE_CATEGORIES, CATEGORY_LABEL, CONFIDENCE, CONFIDENCE_LABEL,
  FEEDBACK_KINDS, FEEDBACK_LABEL, errorText,
} from '../utils/academy';
import { reportChecklist, wazuhArchiveHint } from '../utils/incident';
import './academy.css';

/* Satu kasus investigasi: penilaian dan klasifikasi, kelengkapan laporan, tinjauan guru, bukti (urut waktu kejadian =
   linimasa), catatan, dan kesimpulan. readOnly dipakai guru saat meninjau; actions berisi pemanggil API milik siswa.
   feedback (opsional, mode tinjauan): { add(kind, body), remove(id), canDelete(fb) }. */

function Seg({ value, options, onChange, disabled, label }) {
  return (
    <div className="seg" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button key={o.id} type="button" role="radio" aria-checked={value === o.id}
          className={`seg-btn${value === o.id ? ' active' : ''}`} disabled={disabled} onClick={() => onChange(o.id)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

function EvidenceItem({ ev, readOnly, actions, onChanged, present }) {
  const a = ev.alert || {};
  const [note, setNote] = useState(ev.note || '');
  const [state, setState] = useState('');
  useEffect(() => { setNote(ev.note || ''); }, [ev.note]);
  const dst = destinationText(a);
  const source = a.has_source_ip === false ? 'Tidak ada di log (event lokal host)' : `${a.source_ip || '-'}${a.source_port ? `:${a.source_port}` : ''}`;
  const where = a.has_external_ip ? ` · ${a.source_city || '?'}, ${a.source_country || '?'}` : '';
  const mitre = (a.mitre_technique || []).map((t, i) => (a.mitre_id?.[i] ? `${a.mitre_id[i]} ${t}` : t)).join(', ');
  const archive = wazuhArchiveHint(a.timestamp);

  const saveNote = async () => {
    if (readOnly || note === (ev.note || '')) return;
    setState('menyimpan');
    try { await actions.updateEvidence(ev.id, note); setState('tersimpan'); onChanged(); } catch (err) { setState(errorText(err)); }
  };

  return (
    <li className="ev-item">
      <div className="ev-time">
        <span className="ev-dot" aria-hidden="true" />
        <span className="mono">{a.timestamp ? fmtDateTime(a.timestamp) : '-'}</span>
      </div>
      <div className="ev-body">
        <div className="ev-head">
          {a.rule_level !== undefined && <SevTag level={a.rule_level} />}
          <span className="ev-rule mono">Rule {a.rule_id || '-'}</span>
          <span className="ev-desc">{a.rule_description}</span>
          {a.synthetic && <span className="ip-host-tag syn-tag">uji sistem</span>}
          {a.replay && <span className="ip-host-tag syn-tag" title="Event sintetis dari Attack Replay Engine Academy">latihan</span>}
          {a.scenario && <span className="scn-badge" title={a.scenario.name}>{a.scenario.code}</span>}
        </div>
        <dl className="ev-grid">
          <dt>Sumber</dt><dd className="mono">{source}{where}</dd>
          <dt>Tujuan</dt><dd>{dst.main}{dst.note ? <span className="ld-sub"> · {dst.note}</span> : null}</dd>
          <dt>Agent</dt><dd>{a.agent_name ? `${a.agent_name} (#${a.agent_id})` : '-'}</dd>
          {mitre && <><dt>MITRE</dt><dd>{mitre}</dd></>}
          <dt>Referensi</dt>
          <dd className="ev-ref">
            <span className="mono">Wazuh alert {ev.alert_id}</span>
            {present
              ? <span className="ev-live"> · ada di data yang sedang dimuat</span>
              : <span className="ev-gone"> · tidak ada di data yang sedang dimuat (di luar rentang waktu atau sudah dirotasi Wazuh); salinan ini tetap tersimpan{archive ? <>, arsip asli: <span className="mono">{archive}</span></> : null}</span>}
          </dd>
        </dl>
        {(a.full_log || a.correlation?.previous_output) && (
          <details className="ev-log">
            <summary>Baris log asli{a.correlation?.evidence_lines ? ` dan ${a.correlation.evidence_lines - 1} baris korelasi` : ''}</summary>
            {a.full_log && <pre className="ld-log">{a.full_log}</pre>}
            {a.correlation?.previous_output && <pre className="ld-log ld-log-evidence">{a.correlation.previous_output}</pre>}
          </details>
        )}
        {readOnly ? (
          ev.note ? <p className="ev-note-ro"><Icon name="pencil" size={13} /> {ev.note}</p> : null
        ) : (
          <div className="ev-note">
            <textarea className="sn-input acx-textarea" rows={2} maxLength={2000} value={note} placeholder="Catatan untuk bukti ini…"
              onChange={(e) => { setNote(e.target.value); setState(''); }} onBlur={saveNote} aria-label="Catatan bukti" />
            <div className="ev-note-foot">
              <span className="acx-help">{state}</span>
              {present && <Link to={buildUrl('/alerts', { id: ev.alert_id })} className="sn-card-link">Buka di Security alerts</Link>}
              <button type="button" className="sn-btn acx-danger" onClick={async () => {
                if (!window.confirm('Hapus bukti ini dari kasus?')) return;
                try { await actions.deleteEvidence(ev.id); onChanged(); } catch (err) { setState(errorText(err)); }
              }}>
                <Icon name="trash" size={14} /> Hapus
              </button>
            </div>
          </div>
        )}
      </div>
    </li>
  );
}

function NoteItem({ note, readOnly, actions, onChanged }) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(note.body);
  const [error, setError] = useState('');
  const save = async () => {
    setError('');
    try { await actions.updateNote(note.id, text); setEditing(false); onChanged(); } catch (err) { setError(errorText(err)); }
  };
  return (
    <li className="note-item">
      <div className="note-meta mono">
        {fmtDateTime(note.created_at)}{note.updated_at !== note.created_at ? ' · diubah' : ''}
      </div>
      {editing ? (
        <>
          <textarea className="sn-input acx-textarea" rows={3} maxLength={5000} value={text} onChange={(e) => setText(e.target.value)} aria-label="Ubah catatan" />
          {error && <div className="set-error">{error}</div>}
          <div className="note-actions">
            <button type="button" className="sn-btn primary" disabled={!text.trim()} onClick={save}>Simpan</button>
            <button type="button" className="sn-btn" onClick={() => { setEditing(false); setText(note.body); }}>Batal</button>
          </div>
        </>
      ) : (
        <>
          <p className="note-body">{note.body}</p>
          {!readOnly && (
            <div className="note-actions">
              <button type="button" className="acx-link" onClick={() => setEditing(true)}>Ubah</button>
              <button type="button" className="acx-link acx-link-danger" onClick={async () => {
                if (!window.confirm('Hapus catatan ini?')) return;
                try { await actions.deleteNote(note.id); onChanged(); } catch (err) { setError(errorText(err)); }
              }}>Hapus</button>
            </div>
          )}
          {error && <div className="set-error">{error}</div>}
        </>
      )}
    </li>
  );
}

export function ReviewBadge({ state }) {
  if (!state) return null;
  return <span className={`fb-badge fb-${state}`}>{FEEDBACK_LABEL[state]}</span>;
}

// Tinjauan guru: siswa membaca, guru kelasnya menulis (komentar, perlu perbaikan, disetujui). Bukan nilai.
function FeedbackCard({ data, feedback, onChanged }) {
  const [kind, setKind] = useState('comment');
  const [body, setBody] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const items = data.feedback || [];
  const needsBody = kind !== 'approved';

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try { await feedback.add(kind, body.trim()); setBody(''); onChanged(); } catch (err) { setError(errorText(err)); } finally { setBusy(false); }
  };

  return (
    <Card title="Tinjauan guru" sub={feedback ? 'Umpan balik Anda tersimpan terpisah dan tidak mengubah tulisan siswa.' : 'Umpan balik dari guru kelas Anda.'}
      action={<ReviewBadge state={data.review_state} />}>
      {items.length === 0 && <div className="sn-empty-text fb-empty">{feedback ? 'Belum ada umpan balik.' : 'Belum ada umpan balik guru.'}</div>}
      {items.length > 0 && (
        <ul className="fb-list">
          {items.map((f) => (
            <li key={f.id} className={`fb-item fb-item-${f.kind}`}>
              <div className="fb-meta">
                <span className={`fb-badge fb-${f.kind}`}>{FEEDBACK_LABEL[f.kind]}</span>
                <span>{f.author_name || 'Guru'} · {fmtDateTime(f.created_at)}</span>
                {feedback?.canDelete(f) && (
                  <button type="button" className="acx-link acx-link-danger" onClick={async () => {
                    if (!window.confirm('Hapus umpan balik ini?')) return;
                    try { await feedback.remove(f.id); onChanged(); } catch (err) { setError(errorText(err)); }
                  }}>Hapus</button>
                )}
              </div>
              {f.body && <p className="fb-body">{f.body}</p>}
            </li>
          ))}
        </ul>
      )}
      {feedback && (
        <form className="fb-form" onSubmit={submit}>
          <Seg label="Jenis umpan balik" value={kind} options={FEEDBACK_KINDS} onChange={setKind} />
          <textarea className="sn-input acx-textarea" rows={3} maxLength={5000} value={body} aria-label="Isi umpan balik"
            placeholder={kind === 'approved' ? 'Catatan persetujuan (opsional)' : 'Apa yang sudah baik, apa yang perlu dilengkapi atau diperbaiki?'}
            onChange={(e) => setBody(e.target.value)} />
          {error && <div className="set-error" role="alert">{error}</div>}
          <div>
            <button type="submit" className="sn-btn primary" disabled={busy || (needsBody && !body.trim())}>
              <Icon name="check" size={15} /> Kirim umpan balik
            </button>
          </div>
        </form>
      )}
      {!feedback && error && <div className="set-error">{error}</div>}
    </Card>
  );
}

function Checklist({ data }) {
  const items = reportChecklist(data);
  const done = items.filter((i) => i.ok).length;
  return (
    <Card title="Kelengkapan laporan" sub={`${done} dari ${items.length} bagian sudah terisi`}>
      <ul className="chk-list">
        {items.map((i) => (
          <li key={i.id} className={i.ok ? 'ok' : 'todo'}>
            <Icon name={i.ok ? 'check' : 'info'} size={14} /> {i.label}
          </li>
        ))}
      </ul>
    </Card>
  );
}

export default function CaseView({
  data, readOnly = false, actions, onChanged, onDeleted, backTo, backLabel, reportTo, feedback,
}) {
  const { allAlerts } = useSentinel();
  const liveIds = useMemo(() => new Set((allAlerts || []).map((a) => String(a.id))), [allAlerts]);
  const [title, setTitle] = useState(data.title);
  const [summary, setSummary] = useState(data.summary);
  const [impact, setImpact] = useState(data.impact || '');
  const [recommendation, setRecommendation] = useState(data.recommendation);
  const [newNote, setNewNote] = useState('');
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setTitle(data.title);
    setSummary(data.summary);
    setImpact(data.impact || '');
    setRecommendation(data.recommendation);
  }, [data.id, data.title, data.summary, data.impact, data.recommendation]);

  const patch = async (fields, okText = 'Tersimpan') => {
    setError('');
    try {
      await actions.updateCase(data.id, fields);
      setStatus(okText);
      onChanged();
    } catch (err) {
      setError(errorText(err));
    }
  };

  const conclusionDirty = summary !== data.summary || impact !== (data.impact || '') || recommendation !== data.recommendation;
  const closed = data.status === 'closed';
  const reviewed = (data.feedback || []).length > 0;

  return (
    <div className="case-view">
      <div className="page-intro">
        <div className="page-intro-text">
          {backTo && <Link to={backTo} className="sn-card-link">← {backLabel || 'Kembali'}</Link>}
        </div>
        <div className="page-actions">
          {reportTo && (
            <Link to={reportTo} className="sn-btn"><Icon name="file" size={15} /> Laporan insiden</Link>
          )}
          {!readOnly && (
            <button type="button" className="sn-btn" onClick={() => patch({ status: closed ? 'open' : 'closed' }, closed ? 'Kasus dibuka lagi' : 'Kasus ditutup')}>
              <Icon name={closed ? 'refresh' : 'check'} size={15} /> {closed ? 'Buka lagi' : 'Tutup kasus'}
            </button>
          )}
          {!readOnly && !reviewed && (
            <button type="button" className="sn-btn acx-danger" onClick={async () => {
              if (!window.confirm(`Hapus kasus "${data.title}" beserta bukti dan catatannya?`)) return;
              try { await actions.deleteCase(data.id); onDeleted?.(); } catch (err) { setError(errorText(err)); }
            }}>
              <Icon name="trash" size={15} /> Hapus kasus
            </button>
          )}
        </div>
      </div>

      {readOnly && (
        <Notice icon="eye">Tampilan baca saja. Kasus ini milik siswa; akses Anda tercatat di audit log Academy.</Notice>
      )}
      {error && <Notice tone="warn" icon="alert">{error}</Notice>}

      <Card
        title={readOnly ? data.title : undefined}
        sub={`Dibuat ${fmtDateTime(data.created_at)} · diperbarui ${fmtDateTime(data.updated_at)}${closed && data.closed_at ? ` · ditutup ${fmtDateTime(data.closed_at)}` : ''}`}
        action={<span className={`case-status ${data.status}`}>{closed ? 'Ditutup' : 'Terbuka'}</span>}
      >
        {!readOnly && (
          <form className="case-title-form" onSubmit={(e) => { e.preventDefault(); if (title.trim() && title !== data.title) patch({ title }); }}>
            <label className="acx-field acx-grow">
              <span>Judul kasus</span>
              <input className="sn-input" value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} aria-label="Judul kasus" />
            </label>
            <button type="submit" className="sn-btn" disabled={!title.trim() || title === data.title}>Ganti judul</button>
          </form>
        )}
        <div className="case-assess">
          <div className="acx-field">
            <span>{readOnly ? 'Severity menurut analisis siswa' : 'Severity menurut analisis Anda'}</span>
            {readOnly
              ? <strong>{data.severity ? SEV_LABEL[data.severity] : 'Belum dinilai'}</strong>
              : <Seg label="Severity kasus" value={data.severity || ''}
                  options={[{ id: '', label: '–' }, ...CASE_SEVERITIES.map((s) => ({ id: s, label: SEV_LABEL[s] }))]}
                  onChange={(v) => patch({ severity: v || null })} />}
          </div>
          <div className="acx-field">
            <span>Penilaian</span>
            {readOnly
              ? <strong>{VERDICT_LABEL[data.verdict]}</strong>
              : <Seg label="Penilaian kasus" value={data.verdict} options={VERDICTS} onChange={(v) => patch({ verdict: v })} />}
          </div>
          <div className="acx-field">
            <span>Kategori insiden</span>
            {readOnly
              ? <strong>{data.category ? CATEGORY_LABEL[data.category] : 'Belum ditentukan'}</strong>
              : (
                <select className="sn-input acx-select" value={data.category || ''} aria-label="Kategori insiden"
                  onChange={(e) => patch({ category: e.target.value || null })}>
                  <option value="">Belum ditentukan</option>
                  {CASE_CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
                </select>
              )}
          </div>
          <div className="acx-field">
            <span>Keyakinan</span>
            {readOnly
              ? <strong>{data.confidence ? CONFIDENCE_LABEL[data.confidence] : 'Belum ditentukan'}</strong>
              : <Seg label="Keyakinan analisis" value={data.confidence || ''}
                  options={[{ id: '', label: '–' }, ...CONFIDENCE]} onChange={(v) => patch({ confidence: v || null })} />}
          </div>
        </div>
        {status && !error && <div className="acx-help" role="status">{status}</div>}
      </Card>

      <div className="grid-2">
        <Checklist data={data} />
        <FeedbackCard data={data} feedback={feedback} onChanged={onChanged} />
      </div>

      <Card title={`Bukti (${data.evidence.length})`} sub="Urut waktu kejadian, jadi sekaligus menjadi linimasa insiden. Salinan alert disimpan saat ditambahkan.">
        {data.evidence.length === 0 ? (
          <Empty icon="search" title="Belum ada bukti"
            text={readOnly ? 'Siswa belum menambahkan alert ke kasus ini.' : 'Buka detail sebuah alert di Security alerts, atau pilih IP di Penyerang, lalu pilih Tambah ke kasus.'}>
            {!readOnly && <Link to="/alerts" className="sn-card-link">Buka Security alerts →</Link>}
          </Empty>
        ) : (
          <ol className="ev-list">
            {data.evidence.map((ev) => (
              <EvidenceItem key={ev.id} ev={ev} readOnly={readOnly} actions={actions} onChanged={onChanged}
                present={liveIds.has(String(ev.alert_id))} />
            ))}
          </ol>
        )}
      </Card>

      <div className="grid-2">
        <Card title={`Catatan (${data.notes.length})`} sub="Langkah investigasi, hipotesis, dan temuan sementara.">
          {data.notes.length > 0 && (
            <ul className="note-list">
              {data.notes.map((n) => <NoteItem key={n.id} note={n} readOnly={readOnly} actions={actions} onChanged={onChanged} />)}
            </ul>
          )}
          {data.notes.length === 0 && readOnly && <div className="sn-empty-text">Belum ada catatan.</div>}
          {!readOnly && (
            <form className="note-new" onSubmit={async (e) => {
              e.preventDefault();
              if (!newNote.trim()) return;
              setError('');
              try { await actions.addNote(data.id, newNote); setNewNote(''); onChanged(); } catch (err) { setError(errorText(err)); }
            }}>
              <textarea className="sn-input acx-textarea" rows={3} maxLength={5000} value={newNote} placeholder="Tulis catatan baru…"
                onChange={(e) => setNewNote(e.target.value)} aria-label="Catatan baru" />
              <button type="submit" className="sn-btn" disabled={!newNote.trim()}><Icon name="plus" size={14} /> Tambah catatan</button>
            </form>
          )}
        </Card>

        <Card title="Kesimpulan" sub="Bagian utama laporan insiden: apa yang terjadi, dampaknya, dan respons yang disarankan.">
          {readOnly ? (
            <div className="conclusion-ro">
              <h3>Ringkasan insiden</h3>
              <p>{data.summary || <span className="sn-empty-text">Belum diisi.</span>}</p>
              <h3>Dampak dan cakupan</h3>
              <p>{data.impact || <span className="sn-empty-text">Belum diisi.</span>}</p>
              <h3>Rekomendasi respons</h3>
              <p>{data.recommendation || <span className="sn-empty-text">Belum diisi.</span>}</p>
            </div>
          ) : (
            <form className="conclusion-form" onSubmit={(e) => { e.preventDefault(); patch({ summary, impact, recommendation }, 'Kesimpulan tersimpan'); }}>
              <label className="acx-field">
                <span>Ringkasan insiden: apa yang terjadi?</span>
                <textarea className="sn-input acx-textarea" rows={4} maxLength={20000} value={summary} onChange={(e) => setSummary(e.target.value)} />
              </label>
              <label className="acx-field">
                <span>Dampak dan cakupan: sistem, akun, dan data apa yang terdampak?</span>
                <textarea className="sn-input acx-textarea" rows={3} maxLength={20000} value={impact} onChange={(e) => setImpact(e.target.value)} />
              </label>
              <label className="acx-field">
                <span>Rekomendasi respons: penahanan, pemulihan, pencegahan</span>
                <textarea className="sn-input acx-textarea" rows={3} maxLength={20000} value={recommendation} onChange={(e) => setRecommendation(e.target.value)} />
              </label>
              <div>
                <button type="submit" className="sn-btn primary" disabled={!conclusionDirty}>
                  <Icon name="check" size={15} /> Simpan kesimpulan
                </button>
              </div>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}
