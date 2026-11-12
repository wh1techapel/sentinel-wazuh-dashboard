import React, { useEffect, useState } from 'react';
import Icon from '../components/Icon';
import { Card, Empty, Notice, SevTag } from '../components/ui';
import { Link, buildUrl } from '../utils/router';
import { fmtDateTime } from '../utils/format';
import { destinationText } from '../utils/scenarios';
import { SEV_LABEL } from '../utils/severity';
import { VERDICTS, VERDICT_LABEL, CASE_SEVERITIES, errorText } from '../utils/academy';
import './academy.css';

/* Satu kasus investigasi: penilaian, bukti (urut waktu kejadian = linimasa), catatan, dan kesimpulan.
   readOnly dipakai guru saat meninjau; tanpa readOnly, actions berisi pemanggil API milik siswa sendiri. */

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

function EvidenceItem({ ev, readOnly, actions, onChanged }) {
  const a = ev.alert || {};
  const [note, setNote] = useState(ev.note || '');
  const [state, setState] = useState('');
  useEffect(() => { setNote(ev.note || ''); }, [ev.note]);
  const dst = destinationText(a);
  const source = a.has_source_ip === false ? 'Tidak ada di log (event lokal host)' : `${a.source_ip || '-'}${a.source_port ? `:${a.source_port}` : ''}`;
  const where = a.has_external_ip ? ` · ${a.source_city || '?'}, ${a.source_country || '?'}` : '';
  const mitre = (a.mitre_technique || []).map((t, i) => (a.mitre_id?.[i] ? `${a.mitre_id[i]} ${t}` : t)).join(', ');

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
          {a.scenario && <span className="scn-badge" title={a.scenario.name}>{a.scenario.code}</span>}
        </div>
        <dl className="ev-grid">
          <dt>Sumber</dt><dd className="mono">{source}{where}</dd>
          <dt>Tujuan</dt><dd>{dst.main}{dst.note ? <span className="ld-sub"> · {dst.note}</span> : null}</dd>
          <dt>Agent</dt><dd>{a.agent_name ? `${a.agent_name} (#${a.agent_id})` : '-'}</dd>
          {mitre && <><dt>MITRE</dt><dd>{mitre}</dd></>}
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
              <Link to={buildUrl('/alerts', { id: ev.alert_id })} className="sn-card-link">Cari di Security alerts</Link>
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

export default function CaseView({ data, readOnly = false, actions, onChanged, onDeleted, backTo, backLabel }) {
  const [title, setTitle] = useState(data.title);
  const [summary, setSummary] = useState(data.summary);
  const [recommendation, setRecommendation] = useState(data.recommendation);
  const [newNote, setNewNote] = useState('');
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setTitle(data.title);
    setSummary(data.summary);
    setRecommendation(data.recommendation);
  }, [data.id, data.title, data.summary, data.recommendation]);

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

  const conclusionDirty = summary !== data.summary || recommendation !== data.recommendation;
  const closed = data.status === 'closed';

  return (
    <div className="case-view">
      <div className="page-intro">
        <div className="page-intro-text">
          {backTo && <Link to={backTo} className="sn-card-link">← {backLabel || 'Kembali'}</Link>}
        </div>
        {!readOnly && (
          <div className="page-actions">
            <button type="button" className="sn-btn" onClick={() => patch({ status: closed ? 'open' : 'closed' }, closed ? 'Kasus dibuka lagi' : 'Kasus ditutup')}>
              <Icon name={closed ? 'refresh' : 'check'} size={15} /> {closed ? 'Buka lagi' : 'Tutup kasus'}
            </button>
            <button type="button" className="sn-btn acx-danger" onClick={async () => {
              if (!window.confirm(`Hapus kasus "${data.title}" beserta bukti dan catatannya?`)) return;
              try { await actions.deleteCase(data.id); onDeleted?.(); } catch (err) { setError(errorText(err)); }
            }}>
              <Icon name="trash" size={15} /> Hapus kasus
            </button>
          </div>
        )}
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
        </div>
        {status && !error && <div className="acx-help" role="status">{status}</div>}
      </Card>

      <Card title={`Bukti (${data.evidence.length})`} sub="Urut waktu kejadian, jadi sekaligus menjadi linimasa insiden. Salinan alert disimpan saat ditambahkan.">
        {data.evidence.length === 0 ? (
          <Empty icon="search" title="Belum ada bukti"
            text={readOnly ? 'Siswa belum menambahkan alert ke kasus ini.' : 'Buka detail sebuah alert di Security alerts, lalu pilih Tambah ke kasus.'}>
            {!readOnly && <Link to="/alerts" className="sn-card-link">Buka Security alerts →</Link>}
          </Empty>
        ) : (
          <ol className="ev-list">
            {data.evidence.map((ev) => (
              <EvidenceItem key={ev.id} ev={ev} readOnly={readOnly} actions={actions} onChanged={onChanged} />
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

        <Card title="Kesimpulan" sub="Apa yang terjadi, dampaknya, dan langkah respons yang Anda sarankan.">
          {readOnly ? (
            <div className="conclusion-ro">
              <h3>Apa yang terjadi</h3>
              <p>{data.summary || <span className="sn-empty-text">Belum diisi.</span>}</p>
              <h3>Rekomendasi respons</h3>
              <p>{data.recommendation || <span className="sn-empty-text">Belum diisi.</span>}</p>
            </div>
          ) : (
            <form className="conclusion-form" onSubmit={(e) => { e.preventDefault(); patch({ summary, recommendation }, 'Kesimpulan tersimpan'); }}>
              <label className="acx-field">
                <span>Apa yang terjadi?</span>
                <textarea className="sn-input acx-textarea" rows={5} maxLength={20000} value={summary} onChange={(e) => setSummary(e.target.value)} />
              </label>
              <label className="acx-field">
                <span>Rekomendasi respons</span>
                <textarea className="sn-input acx-textarea" rows={4} maxLength={20000} value={recommendation} onChange={(e) => setRecommendation(e.target.value)} />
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
