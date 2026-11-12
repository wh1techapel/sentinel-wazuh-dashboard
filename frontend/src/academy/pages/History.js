import React, { useEffect, useState } from 'react';
import { Card, Empty, Notice, SevTag } from '../../components/ui';
import { Link, buildUrl } from '../../utils/router';
import { fmtDateTime, fmtNumber } from '../../utils/format';
import { academyApi, activityText, errorText, TRIAGE } from '../../utils/academy';
import { TriageChip } from '../Triage';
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

/* Keputusan triase dari salinan ringkas alert (ADR-13), jadi tetap terbaca walau alert-nya sudah dirotasi Wazuh. */
export function TriageTable({ items, summary }) {
  return (
    <>
      {summary && summary.total > 0 && (
        <div className="sn-chips tri-summary">
          {TRIAGE.filter((t) => t.id !== 'new' && summary[t.id] > 0).map((t) => (
            <span key={t.id} className={`sn-chip static tri-filter tri-f-${t.id}`}>
              {t.label} <span className="sn-chip-count">{fmtNumber(summary[t.id])}</span>
            </span>
          ))}
        </div>
      )}
      {!items.length ? (
        <Empty icon="check" title="Belum ada triase" text="Status triase diberi dari panel detail alert atau bar Triase saya di Security alerts." />
      ) : (
        <div className="sn-table-wrap">
          <table className="sn-table">
            <thead><tr><th>Waktu alert</th><th>Status</th><th>Alert</th><th>Sumber</th><th>Alasan</th><th>Ditandai</th></tr></thead>
            <tbody>
              {items.map((t) => (
                <tr key={t.alert_id}>
                  <td className="mono">{t.alert?.timestamp ? fmtDateTime(t.alert.timestamp) : '-'}</td>
                  <td><TriageChip status={t.status} /></td>
                  <td>
                    {t.alert?.rule_level !== undefined && <SevTag level={t.alert.rule_level} withLevel={false} />}{' '}
                    {t.alert?.rule_description || t.alert_id}
                    <span className="acx-help mono"> · rule {t.alert?.rule_id || '-'}</span>
                  </td>
                  <td className="mono">{t.alert?.has_source_ip === false ? 'host lokal' : t.alert?.source_ip || '-'}</td>
                  <td>{t.note || <span className="acx-help">–</span>}</td>
                  <td className="mono">{fmtDateTime(t.updated_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

export default function History() {
  const [activity, setActivity] = useState(null);
  const [triage, setTriage] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    academyApi.activity().then((r) => setActivity(r.activity)).catch((err) => { setActivity([]); setError(errorText(err)); });
    academyApi.triageList({ limit: 200 }).then(setTriage).catch(() => setTriage({ items: [], summary: null }));
  }, []);
  return (
    <>
      <div className="page-intro">
        <div className="page-intro-text">
          Riwayat kerja Anda di Academy: keputusan triase, kasus, bukti, dan catatan. Riwayat ini ikut terlihat oleh
          guru kelas Anda saat meninjau.
        </div>
      </div>
      {error && <Notice tone="warn" icon="alert">{error}</Notice>}
      <Card title="Alert yang sudah saya triase" sub="200 keputusan terakhir, dari salinan alert yang disimpan saat ditandai">
        {triage === null ? <div className="sn-empty"><span className="sn-empty-text">Memuat…</span></div>
          : <TriageTable items={triage.items} summary={triage.summary} />}
      </Card>
      <Card title="Riwayat aktivitas" sub="200 aktivitas terakhir">
        {activity === null ? <div className="sn-empty"><span className="sn-empty-text">Memuat…</span></div> : <ActivityTable activity={activity} />}
      </Card>
    </>
  );
}
