import React, { useEffect, useState } from 'react';
import { Card, Empty, Notice } from '../../components/ui';
import { Link, buildUrl } from '../../utils/router';
import { fmtDateTime } from '../../utils/format';
import { academyApi, activityText, errorText } from '../../utils/academy';
import '../academy.css';
import '../../pages/pages.css';

export function ActivityTable({ activity, linkCases = true }) {
  if (!activity.length) return <Empty icon="clock" title="Belum ada riwayat" text="Aktivitas di workspace akan tercatat di sini." />;
  return (
    <div className="sn-table-wrap">
      <table className="sn-table">
        <thead><tr><th>Waktu</th><th>Aktivitas</th><th>Detail</th></tr></thead>
        <tbody>
          {activity.map((a) => {
            const t = activityText(a);
            const caseLink = linkCases && a.case_id && a.action !== 'case.delete';
            return (
              <tr key={a.id}>
                <td className="mono">{fmtDateTime(a.at)}</td>
                <td>{t.label}</td>
                <td>
                  {caseLink ? <Link to={buildUrl('/cases', { id: a.case_id })}>{t.detail || `Kasus #${a.case_id}`}</Link> : t.detail}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default function History() {
  const [activity, setActivity] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    academyApi.activity().then((r) => setActivity(r.activity)).catch((err) => { setActivity([]); setError(errorText(err)); });
  }, []);
  return (
    <>
      <div className="page-intro">
        <div className="page-intro-text">
          Riwayat kerja Anda di Academy: kapan masuk, kasus yang dibuat, bukti dan catatan yang ditambahkan.
          Riwayat ini ikut terlihat oleh guru kelas Anda saat meninjau.
        </div>
      </div>
      {error && <Notice tone="warn" icon="alert">{error}</Notice>}
      <Card title="Riwayat aktivitas" sub="200 aktivitas terakhir">
        {activity === null ? <div className="sn-empty"><span className="sn-empty-text">Memuat…</span></div> : <ActivityTable activity={activity} />}
      </Card>
    </>
  );
}
