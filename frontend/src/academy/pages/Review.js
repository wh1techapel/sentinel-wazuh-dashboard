import React, { useEffect, useState } from 'react';
import { Card, Empty, Notice } from '../../components/ui';
import { useSentinel } from '../../context';
import { Link, navigate, buildUrl } from '../../utils/router';
import { fmtDateTime, fmtNumber } from '../../utils/format';
import { academyApi, errorText } from '../../utils/academy';
import CaseView from '../CaseView';
import IncidentReport from '../IncidentReport';
import { CaseTable } from './Cases';
import { ActivityTable, TriageTable } from './History';
import { ReplayStatus, ReplayTruth } from './Latihan';
import { sessionsInEvidence, expectedSummary } from '../../utils/replay';
import '../academy.css';
import '../../pages/pages.css';

/* Tinjauan guru: membaca hasil kerja siswa di kelasnya, tanpa bisa mengubahnya. Setiap akses tercatat di audit log
   Academy (ADR-06). Admin dapat meninjau semua kelas. */

const valid = (n) => Number.isInteger(n) && n > 0;

// Memuat data saat deps berubah. Data lama tetap tampil selama memuat ulang data yang sama (resetKey sama),
// misalnya setelah guru mengirim umpan balik; berganti ke data lain (resetKey berbeda) mengosongkannya dulu.
function useLoad(fn, deps, resetKey = deps.join('|')) {
  const [state, setState] = useState({ data: null, error: '', key: null });
  useEffect(() => {
    let cancelled = false;
    setState((s) => (s.key === resetKey ? { ...s, error: '' } : { data: null, error: '', key: resetKey }));
    fn().then((data) => { if (!cancelled) setState({ data, error: '', key: resetKey }); })
      .catch((err) => { if (!cancelled) setState({ data: null, error: errorText(err, 'Data gagal dimuat'), key: resetKey }); });
    return () => { cancelled = true; };
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps
  return state;
}

const Loading = () => <div className="sn-empty"><span className="sn-empty-text">Memuat…</span></div>;

function ReviewHome() {
  const { data, error } = useLoad(() => academyApi.classes(), []);
  return (
    <>
      <div className="page-intro">
        <div className="page-intro-text">
          Pilih kelas untuk melihat kasus, bukti, dan kesimpulan setiap siswa. Tampilan ini baca saja, dan setiap
          akses tercatat di audit log Academy.
        </div>
      </div>
      {error && <Notice tone="warn" icon="alert">{error}</Notice>}
      <Card title="Kelas">
        {!data ? <Loading /> : data.classes.length === 0 ? (
          <Empty icon="users" title="Belum ada kelas" text="Buat kelas dan tambahkan siswa di Kelola kelas.">
            <Link to="/classes" className="sn-card-link">Buka Kelola kelas →</Link>
          </Empty>
        ) : (
          <div className="sn-table-wrap">
            <table className="sn-table">
              <thead><tr><th>Kelas</th><th>Guru</th><th className="num">Siswa aktif</th></tr></thead>
              <tbody>
                {data.classes.map((c) => (
                  <tr key={c.id} className="clickable" tabIndex={0}
                    onClick={() => navigate(buildUrl('/review', { class: c.id }))}
                    onKeyDown={(e) => { if (e.key === 'Enter') navigate(buildUrl('/review', { class: c.id })); }}>
                    <td className="case-title-cell">{c.name}{c.archived ? ' (arsip)' : ''}</td>
                    <td>{c.teacher_name || '-'}</td>
                    <td className="num">{fmtNumber(c.active_students)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}

function ReviewClass({ classId }) {
  const { data, error } = useLoad(() => academyApi.reviewClass(classId), [classId]);
  if (error) return <Empty icon="users" title="Kelas tidak bisa dibuka" text={error}><Link to="/review" className="sn-card-link">← Semua kelas</Link></Empty>;
  if (!data) return <Loading />;
  return (
    <>
      <div className="page-intro">
        <div className="page-intro-text"><Link to="/review" className="sn-card-link">← Semua kelas</Link></div>
        <div className="page-actions"><Link to={buildUrl('/classes', { id: classId })} className="sn-btn">Kelola kelas ini</Link></div>
      </div>
      <Card title={data.class.name} sub={`${fmtNumber(data.students.length)} siswa · klik baris untuk melihat hasil kerjanya`}>
        {data.students.length === 0 ? <Empty icon="users" title="Belum ada siswa" /> : (
          <div className="sn-table-wrap">
            <table className="sn-table">
              <thead>
                <tr>
                  <th>Siswa</th><th className="num" title="Alert yang sudah diberi status triase">Triase</th>
                  <th className="num">Kasus</th><th className="num">Terbuka</th><th className="num" title="Kasus yang sudah diberi Disetujui atau Perlu perbaikan">Ditinjau</th>
                  <th className="num">Bukti</th><th className="num">Catatan</th><th>Aktivitas terakhir</th>
                </tr>
              </thead>
              <tbody>
                {data.students.map((s) => (
                  <tr key={s.id} className="clickable" tabIndex={0}
                    onClick={() => navigate(buildUrl('/review', { user: s.id, class: classId }))}
                    onKeyDown={(e) => { if (e.key === 'Enter') navigate(buildUrl('/review', { user: s.id, class: classId })); }}>
                    <td>
                      <span className="case-title-cell">{s.display_name}</span>
                      <span className="acx-help mono"> {s.username}{s.active ? '' : ' · nonaktif'}</span>
                    </td>
                    <td className="num" title={`TP ${s.triage_tp} · FP ${s.triage_fp} · dieskalasi ${s.triage_escalated}`}>{fmtNumber(s.triage_total)}</td>
                    <td className="num">{fmtNumber(s.cases_total)}</td>
                    <td className="num">{fmtNumber(s.cases_open)}</td>
                    <td className="num">{fmtNumber(s.cases_reviewed)}</td>
                    <td className="num">{fmtNumber(s.evidence_total)}</td>
                    <td className="num">{fmtNumber(s.notes_total)}</td>
                    <td className="mono">{s.last_activity_at ? fmtDateTime(s.last_activity_at) : '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}

function ReviewStudent({ userId, classId }) {
  const { data, error } = useLoad(() => academyApi.reviewUser(userId), [userId]);
  const back = valid(classId) ? buildUrl('/review', { class: classId }) : '/review';
  if (error) return <Empty icon="users" title="Siswa tidak bisa dibuka" text={error}><Link to={back} className="sn-card-link">← Kembali</Link></Empty>;
  if (!data) return <Loading />;
  const u = data.user;
  return (
    <>
      <div className="page-intro">
        <div className="page-intro-text"><Link to={back} className="sn-card-link">← {u.class_name || 'Kelas'}</Link></div>
      </div>
      <Notice icon="eye">Tampilan baca saja. Akses Anda ke workspace siswa tercatat di audit log Academy.</Notice>
      <Card title={u.display_name} sub={`${u.username} · ${u.class_name || 'tanpa kelas'} · login terakhir ${u.last_login_at ? fmtDateTime(u.last_login_at) : 'belum pernah'}`}>
        <CaseTable cases={data.cases} emptyText="Siswa ini belum membuat kasus."
          onOpen={(c) => navigate(buildUrl('/review', { user: u.id, case: c.id, class: classId || undefined }))} />
      </Card>
      <Card title="Triase alert" sub="Keputusan triase siswa ini, dari salinan alert yang disimpan saat ditandai (tetap terbaca setelah rotasi).">
        <TriageTable items={data.triage?.items || []} summary={data.triage?.summary} />
      </Card>
      <Card title="Riwayat aktivitas" sub="200 aktivitas terakhir">
        <ActivityTable activity={data.activity} linkCases={false} />
      </Card>
    </>
  );
}

// Sesi latihan yang alert-nya dipakai siswa sebagai bukti: guru bisa membuka kunci jawaban sesi itu di samping kasus,
// sebagai bahan diskusi (ADR-22). Siswa tidak pernah melihat panel ini.
function ReplaySessionsPanel({ evidence }) {
  const ids = sessionsInEvidence(evidence);
  const [sessions, setSessions] = useState({});
  useEffect(() => {
    let cancelled = false;
    ids.forEach((id) => {
      academyApi.replaySession(id)
        .then((r) => { if (!cancelled) setSessions((s) => ({ ...s, [id]: r.session })); })
        .catch(() => { if (!cancelled) setSessions((s) => ({ ...s, [id]: null })); });
    });
    return () => { cancelled = true; };
  }, [ids.join(',')]); // eslint-disable-line react-hooks/exhaustive-deps
  if (ids.length === 0) return null;
  return (
    <Card title="Sesi latihan terkait" className="rpl-review"
      sub="Bukti di kasus ini berasal dari sesi Attack Replay berikut. Bandingkan kesimpulan siswa dengan kunci jawabannya.">
      {ids.map((id) => {
        const s = sessions[id];
        if (s === undefined) return <div key={id} className="acx-help">Memuat sesi #{id}…</div>;
        if (s === null) return <div key={id} className="acx-help">Sesi #{id} tidak bisa dibuka (bukan kelas Anda).</div>;
        const sum = expectedSummary(s.verify);
        return (
          <div key={id} className="rpl-review-item">
            <div className="rpl-review-head">
              <strong>Sesi #{s.id}</strong> · {s.scenario_title} · {s.class_name} · {fmtDateTime(s.started_at || s.created_at)}
              {' '}<ReplayStatus status={s.status} />
              {sum && <span className="acx-help"> · {sum.ok}/{sum.total} alert yang diharapkan muncul</span>}
            </div>
            {s.has_truth && <ReplayTruth session={s} />}
          </div>
        );
      })}
    </Card>
  );
}

function ReviewCase({ userId, caseId, classId, view }) {
  const { user } = useSentinel();
  const [tick, setTick] = useState(0);
  const { data, error } = useLoad(() => academyApi.reviewCase(userId, caseId), [userId, caseId, tick], `${userId}|${caseId}`);
  const cls = valid(classId) ? classId : undefined;
  const back = buildUrl('/review', { user: userId, class: cls });
  const here = buildUrl('/review', { user: userId, case: caseId, class: cls });
  if (error) return <Empty icon="briefcase" title="Kasus tidak bisa dibuka" text={error}><Link to={back} className="sn-card-link">← Kembali</Link></Empty>;
  if (!data) return <Loading />;
  if (view === 'report') {
    return <IncidentReport data={data.case} owner={data.user} backTo={here} backLabel="Kembali ke tinjauan kasus" />;
  }
  const feedback = {
    add: (kind, body) => academyApi.addFeedback(userId, caseId, { kind, body }),
    remove: (id) => academyApi.deleteFeedback(id),
    canDelete: (f) => user?.role === 'admin' || f.author_id === user?.id,
  };
  return (
    <>
      <div className="acx-review-owner">Kasus milik <strong>{data.user.display_name}</strong> <span className="mono">({data.user.username})</span></div>
      <ReplaySessionsPanel evidence={data.case.evidence} />
      <CaseView data={data.case} readOnly backTo={back} backLabel={`Semua kasus ${data.user.display_name}`}
        reportTo={buildUrl('/review', { user: userId, case: caseId, class: cls, view: 'report' })}
        feedback={feedback} onChanged={() => setTick((t) => t + 1)} />
    </>
  );
}

export default function Review() {
  const { query } = useSentinel();
  const userId = Number(query.user);
  const caseId = Number(query.case);
  const classId = Number(query.class);
  if (valid(userId) && valid(caseId)) return <ReviewCase userId={userId} caseId={caseId} classId={classId} view={query.view} />;
  if (valid(userId)) return <ReviewStudent userId={userId} classId={classId} />;
  if (valid(classId)) return <ReviewClass classId={classId} />;
  return <ReviewHome />;
}
