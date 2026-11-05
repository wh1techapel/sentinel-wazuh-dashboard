import React from 'react';
import { navigate, buildUrl } from '../utils/router';
import { fmtNumber } from '../utils/format';
import './KpiStrip.css';

/* KPI yang sama untuk semua halaman (satu definisi: lihat utils/severity).
   Kotak severity bisa diklik → Security alerts terfilter level tsb. */
export default function KpiStrip({ summary, totalAll, loading, capped = false, linkable = true }) {
  const filtered = totalAll !== undefined && totalAll !== summary.total;
  const totalSub = filtered ? `dari ${fmtNumber(totalAll)}` : capped ? 'batas' : null;
  const boxes = [
    { id: 'total', label: filtered ? 'Hasil filter' : 'Total alert', value: summary.total, sub: totalSub, to: '/alerts',
      hint: capped ? 'Jumlah alert mencapai batas di Pengaturan; alert yang lebih lama tidak dimuat.' : null },
    { id: 'critical', label: 'Critical', value: summary.critical, sev: 'critical', to: buildUrl('/alerts', { level: 'critical' }) },
    { id: 'high', label: 'High', value: summary.high, sev: 'high', to: buildUrl('/alerts', { level: 'high' }) },
    { id: 'medium', label: 'Medium', value: summary.medium, sev: 'medium', to: buildUrl('/alerts', { level: 'medium' }) },
    { id: 'ips', label: 'IP sumber', value: summary.ips, to: '/attackers', hint: 'IP asal serangan (event lokal host tanpa IP sumber tidak dihitung)' },
    { id: 'countries', label: 'Negara', value: summary.countries, to: '/attackers' },
  ];
  return (
    <div className="kpi-strip">
      {boxes.map((b) => {
        const body = (
          <>
            <span className="kpi-num">
              {loading ? <span className="sk" style={{ width: 44, height: 24 }} /> : fmtNumber(b.value)}
              {b.sub && !loading && <span className="kpi-num-sub">{b.sub}</span>}
            </span>
            <span className="kpi-label">{b.label}</span>
          </>
        );
        return linkable ? (
          <button type="button" key={b.id} className="kpi" data-sev={b.sev} onClick={() => navigate(b.to)} title={b.hint || `Buka ${b.label.toLowerCase()} di halaman terkait`}>
            {body}
          </button>
        ) : (
          <div key={b.id} className="kpi static" data-sev={b.sev}>{body}</div>
        );
      })}
    </div>
  );
}
