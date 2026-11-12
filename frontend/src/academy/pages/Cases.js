import React, { useCallback, useEffect, useState } from 'react';
import Icon from '../../components/Icon';
import { Card, Empty, Notice } from '../../components/ui';
import { useSentinel } from '../../context';
import { navigate, buildUrl } from '../../utils/router';
import { fmtDateTime, fmtNumber } from '../../utils/format';
import { academyApi, errorText, VERDICT_LABEL } from '../../utils/academy';
import CaseView, { ReviewBadge } from '../CaseView';
import IncidentReport from '../IncidentReport';
import '../academy.css';
import '../../pages/pages.css';

// Aksi kasus milik siswa sendiri. Server membatasi semuanya ke pemilik kasus (404 untuk kasus orang lain).
const ownActions = {
  updateCase: academyApi.updateCase,
  deleteCase: academyApi.deleteCase,
  addNote: academyApi.addNote,
  updateNote: academyApi.updateNote,
  deleteNote: academyApi.deleteNote,
  updateEvidence: academyApi.updateEvidence,
  deleteEvidence: academyApi.deleteEvidence,
};

export function CaseTable({ cases, onOpen, emptyText }) {
  if (!cases.length) return <div className="sn-empty"><span className="sn-empty-text">{emptyText}</span></div>;
  return (
    <div className="sn-table-wrap">
      <table className="sn-table">
        <thead>
          <tr>
            <th>Judul</th><th>Status</th><th>Penilaian</th><th className="num">Bukti</th><th className="num">Catatan</th>
            <th>Tinjauan guru</th><th>Diperbarui</th>
          </tr>
        </thead>
        <tbody>
          {cases.map((c) => (
            <tr key={c.id} className="clickable" onClick={() => onOpen(c)} tabIndex={0}
              onKeyDown={(e) => { if (e.key === 'Enter') onOpen(c); }}>
              <td className="case-title-cell">{c.title}</td>
              <td><span className={`case-status ${c.status}`}>{c.status === 'closed' ? 'Ditutup' : 'Terbuka'}</span></td>
              <td>{VERDICT_LABEL[c.verdict]}</td>
              <td className="num">{fmtNumber(c.evidence_count)}</td>
              <td className="num">{fmtNumber(c.note_count)}</td>
              <td>
                {c.review_state ? <ReviewBadge state={c.review_state} />
                  : c.feedback_count ? <span className="acx-help">{fmtNumber(c.feedback_count)} komentar</span>
                    : <span className="acx-help">–</span>}
              </td>
              <td className="mono">{fmtDateTime(c.updated_at)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function CaseList() {
  const [cases, setCases] = useState(null);
  const [title, setTitle] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    academyApi.cases().then((r) => setCases(r.cases)).catch((err) => { setCases([]); setError(errorText(err)); });
  }, []);

  const create = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const r = await academyApi.createCase(title.trim());
      navigate(buildUrl('/cases', { id: r.case.id }));
    } catch (err) {
      setError(errorText(err, 'Kasus gagal dibuat'));
    }
  };

  const open = cases ? cases.filter((c) => c.status === 'open').length : 0;

  return (
    <>
      <div className="page-intro">
        <div className="page-intro-text">
          Kasus investigasi pribadi Anda. <strong>Hanya Anda yang bisa mengubahnya</strong>; guru kelas Anda dapat
          membacanya. Bukti diambil dari alert Wazuh lewat tombol <strong>Tambah ke kasus</strong> di Security alerts.
        </div>
        <form className="page-actions case-new" onSubmit={create}>
          <input className="sn-input" value={title} maxLength={120} placeholder="Judul kasus baru"
            onChange={(e) => setTitle(e.target.value)} aria-label="Judul kasus baru" />
          <button type="submit" className="sn-btn primary" disabled={!title.trim()}>
            <Icon name="plus" size={15} /> Buat kasus
          </button>
        </form>
      </div>
      {error && <Notice tone="warn" icon="alert">{error}</Notice>}
      <Card title="Kasus saya" sub={cases ? `${fmtNumber(cases.length)} kasus · ${fmtNumber(open)} terbuka` : 'Memuat…'}>
        {cases === null ? (
          <div className="sn-empty"><span className="sn-empty-text">Memuat kasus…</span></div>
        ) : cases.length === 0 ? (
          <Empty icon="briefcase" title="Belum ada kasus"
            text="Mulai dari Security alerts: buka detail alert yang mencurigakan, lalu pilih Tambah ke kasus. Atau buat kasus kosong di atas." />
        ) : (
          <CaseTable cases={cases} onOpen={(c) => navigate(buildUrl('/cases', { id: c.id }))} emptyText="Belum ada kasus" />
        )}
      </Card>
    </>
  );
}

function CaseEditor({ id, view }) {
  const { user } = useSentinel();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    academyApi.getCase(id)
      .then((r) => { setData(r.case); setError(''); })
      .catch((err) => setError(errorText(err, 'Kasus gagal dimuat')));
  }, [id]);

  useEffect(() => { setData(null); load(); }, [load]);

  if (error && !data) {
    return (
      <Empty icon="briefcase" title="Kasus tidak bisa dibuka" text={error}>
        <a href="/cases" className="sn-card-link" onClick={(e) => { e.preventDefault(); navigate('/cases'); }}>← Semua kasus</a>
      </Empty>
    );
  }
  if (!data) return <div className="sn-empty"><span className="sn-empty-text">Memuat kasus…</span></div>;
  if (view === 'report') {
    return <IncidentReport data={data} owner={user} backTo={buildUrl('/cases', { id })} />;
  }
  return (
    <CaseView
      data={data}
      actions={ownActions}
      onChanged={load}
      onDeleted={() => navigate('/cases')}
      backTo="/cases"
      backLabel="Semua kasus"
      reportTo={buildUrl('/cases', { id, view: 'report' })}
    />
  );
}

export default function Cases() {
  const { query } = useSentinel();
  const id = Number(query.id);
  return Number.isInteger(id) && id > 0 ? <CaseEditor id={id} view={query.view} /> : <CaseList />;
}
