import React, { useEffect, useState } from 'react';
import { Card, Empty, Notice } from '../../components/ui';
import { useSentinel } from '../../context';
import { Link, navigate, buildUrl } from '../../utils/router';
import { fmtDateTime, fmtNumber } from '../../utils/format';
import { academyApi, errorText } from '../../utils/academy';
import CaseView from '../CaseView';
import { CaseTable } from './Cases';
import { ActivityTable } from './History';
import '../academy.css';
import '../../pages/pages.css';

/* Tinjauan guru: membaca hasil kerja siswa di kelasnya, tanpa bisa mengubahnya. Setiap akses tercatat di audit log
   Academy (ADR-06). Admin dapat meninjau semua kelas. */

const valid = (n) => Number.isInteger(n) && n > 0;

function useLoad(fn, deps) {
  const [state, setState] = useState({ data: null, error: '' });
  useEffect(() => {
    let cancelled = false;
    setState({ data: null, error: '' });
    fn().then((data) => { if (!cancelled) setState({ data, error: '' }); })
      .catch((err) => { if (!cancelled) setState({ data: null, error: errorText(err, 'Data gagal dimuat') }); });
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
                  <th>Siswa</th><th className="num">Kasus</th><th className="num">Terbuka</th><th className="num">Bukti</th>
                  <th className="num">Catatan</th><th>Aktivitas terakhir</th>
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
                    <td className="num">{fmtNumber(s.cases_total)}</td>
                    <td className="num">{fmtNumber(s.cases_open)}</td>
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
      <Card title="Riwayat aktivitas" sub="200 aktivitas terakhir">
        <ActivityTable activity={data.activity} linkCases={false} />
      </Card>
    </>
  );
}

function ReviewCase({ userId, caseId, classId }) {
  const { data, error } = useLoad(() => academyApi.reviewCase(userId, caseId), [userId, caseId]);
  const back = buildUrl('/review', { user: userId, class: valid(classId) ? classId : undefined });
  if (error) return <Empty icon="briefcase" title="Kasus tidak bisa dibuka" text={error}><Link to={back} className="sn-card-link">← Kembali</Link></Empty>;
  if (!data) return <Loading />;
  return (
    <>
      <div className="acx-review-owner">Kasus milik <strong>{data.user.display_name}</strong> <span className="mono">({data.user.username})</span></div>
      <CaseView data={data.case} readOnly backTo={back} backLabel={`Semua kasus ${data.user.display_name}`} />
    </>
  );
}

export default function Review() {
  const { query } = useSentinel();
  const userId = Number(query.user);
  const caseId = Number(query.case);
  const classId = Number(query.class);
  if (valid(userId) && valid(caseId)) return <ReviewCase userId={userId} caseId={caseId} classId={classId} />;
  if (valid(userId)) return <ReviewStudent userId={userId} classId={classId} />;
  if (valid(classId)) return <ReviewClass classId={classId} />;
  return <ReviewHome />;
}
