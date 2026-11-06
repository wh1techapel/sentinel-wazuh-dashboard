import React, { useMemo } from 'react';
import { Card } from './ui';
import { Link, buildUrl } from '../utils/router';
import { sevTier } from '../utils/severity';
import { fmtRelative, fmtDateTime, fmtNumber } from '../utils/format';
import { SCENARIO_ORDER, SCENARIO_INFO, summarizeScenarios, destinationText } from '../utils/scenarios';

/* Empat skenario lab. Isi kartu murni dari alert Wazuh di rentang yang sedang dimuat: tidak ada status
   "aktif" atau "aman" buatan. Kartu tanpa alert berkata begitu apa adanya. */
export default function ScenarioPanel({ alerts, meta, demo }) {
  const sum = useMemo(() => summarizeScenarios(alerts), [alerts]);
  const hours = meta?.window_hours;
  const fileAt = meta?.file?.mtime;

  const sub = demo
    ? 'Mode demo: data contoh, bukan hasil deteksi'
    : fileAt
      ? `Dari alert Wazuh · alerts.json terakhir ditulis ${fmtRelative(fileAt)} (${fmtDateTime(fileAt)})`
      : 'Dari alert Wazuh di alerts.json';

  return (
    <Card title="Skenario deteksi IoT Shield" sub={sub} className="scn-panel" bodyClassName="scn-grid">
      {SCENARIO_ORDER.map((code) => {
        const s = sum[code];
        const info = SCENARIO_INFO[code];
        const last = s.last;
        const dst = last ? destinationText(last) : null;
        return (
          <div className={`scn-tile ${s.count ? `has-alert ${sevTier(s.maxLevel)}` : 'empty'}`} key={code}>
            <div className="scn-tile-head">
              <span className="scn-badge">{code}</span>
              <span className="scn-name">{info.name}</span>
            </div>
            {s.count ? (
              <>
                <div className="scn-count">
                  <b>{fmtNumber(s.count)}</b> alert{hours ? ` dalam ${hours} jam` : ''}
                </div>
                <div className="scn-last">
                  Terakhir {fmtRelative(last.timestamp)}:{' '}
                  <span className="mono">{last.source_ip}</span> →{' '}
                  <span className={`mono${dst.known ? '' : ' scn-unknown'}`}>{dst.known ? dst.short : 'tujuan tidak diketahui'}</span>
                </div>
                <div className="scn-meta">Rule {last.rule_id} · level {last.rule_level}</div>
                <Link className="sn-card-link" to={buildUrl('/alerts', { scenario: code })}>Lihat alert</Link>
              </>
            ) : (
              <>
                <div className="scn-count scn-none">Belum ada alert{hours ? ` dalam ${hours} jam terakhir` : ''}</div>
                <div className="scn-meta">Rule {info.rules}</div>
                <div className="scn-meta">Sumber log: {info.source}</div>
              </>
            )}
          </div>
        );
      })}
    </Card>
  );
}
