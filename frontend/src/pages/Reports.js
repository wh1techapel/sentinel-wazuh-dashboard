import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Icon from '../components/Icon';
import { Wordmark } from '../components/Logo';
import KpiStrip from '../components/KpiStrip';
import { Card, BarList, Empty, Notice, SevTag, TrendBars } from '../components/ui';
import { useSentinel } from '../context';
import {
  summarize, aggregateSources, aggregateCountries, aggregateTechniques, aggregateRules,
  aggregateAgents, aggregateServices, topEntries, timeBuckets,
} from '../utils/aggregate';
import { SEV_HEX, SEV_LABEL, SEV_TIERS, sevTier } from '../utils/severity';
import { fmtDateTime, fmtNumber, fmtShort, fmtTime, fmtDay, getDisplayTz } from '../utils/format';
import { toCsv, downloadText } from '../utils/csv';
import './Reports.css';
import './pages.css';

const PERIODS = [
  { hours: 24, label: '24 jam', bucketH: 1 },
  { hours: 72, label: '3 hari', bucketH: 3 },
  { hours: 168, label: '7 hari', bucketH: 6 },
];
const REPORT_LIMIT = 5000;

const CSV_COLUMNS = [
  { label: 'timestamp', get: (a) => a.timestamp },
  { label: 'level', get: (a) => a.rule_level },
  { label: 'severity', get: (a) => SEV_LABEL[sevTier(a.rule_level)] },
  { label: 'rule_id', get: (a) => a.rule_id },
  { label: 'rule_description', get: (a) => a.rule_description },
  { label: 'source_ip', get: (a) => a.source_ip },
  { label: 'source_country', get: (a) => a.source_country },
  { label: 'source_city', get: (a) => a.source_city },
  { label: 'service', get: (a) => a.service },
  { label: 'port', get: (a) => a.port },
  { label: 'mitre_id', get: (a) => a.mitre_id },
  { label: 'mitre_technique', get: (a) => a.mitre_technique },
  { label: 'mitre_tactic', get: (a) => a.mitre_tactic },
  { label: 'agent_id', get: (a) => a.agent_id },
  { label: 'agent_name', get: (a) => a.agent_name },
  { label: 'destination_ip', get: (a) => a.destination_ip },
  { label: 'destination_source', get: (a) => a.destination_source },
  { label: 'destination_port', get: (a) => a.destination_port },
  { label: 'scenario', get: (a) => a.scenario?.code },
  { label: 'scenario_reason', get: (a) => a.scenario?.reason },
];

function executiveSummary({ s, periodLabel, sources, services, techniques }) {
  if (!s.total) return `Tidak ada alert yang tercatat selama ${periodLabel}.`;
  const parts = [
    `Selama ${periodLabel}, SENTINEL mencatat ${fmtNumber(s.total)} alert dari ${fmtNumber(s.ips)} IP sumber` +
      `${s.countries ? ` di ${fmtNumber(s.countries)} negara` : ''}, ` +
      `terdiri dari ${fmtNumber(s.critical)} critical, ${fmtNumber(s.high)} high, ${fmtNumber(s.medium)} medium, dan ${fmtNumber(s.low)} low.`,
  ];
  if (sources[0]) {
    parts.push(`Sumber paling aktif adalah ${sources[0].ip} (${sources[0].country}) dengan ${fmtNumber(sources[0].count)} alert.`);
  }
  if (services[0]) parts.push(`Layanan yang paling sering menjadi target: ${services[0][0]} (${fmtNumber(services[0][1])} alert).`);
  if (techniques[0]) {
    parts.push(`Teknik MITRE ATT&CK terbanyak: ${techniques[0].name}${techniques[0].id ? ` (${techniques[0].id})` : ''}, ${fmtNumber(techniques[0].count)} alert.`);
  }
  return parts.join(' ');
}

export default function Reports() {
  const { dataSource, agentScope, scopeLabel, fetchAlertsRaw, user } = useSentinel();
  const [hours, setHours] = useState(24);
  const [state, setState] = useState({ loading: true, error: null, alerts: [], meta: null, generatedAt: 0 });

  const period = PERIODS.find((p) => p.hours === hours) || PERIODS[0];

  const generate = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const data = await fetchAlertsRaw({ agent: agentScope, hours, limit: REPORT_LIMIT });
      setState({ loading: false, error: null, alerts: data.alerts || [], meta: data.meta || null, generatedAt: Date.now() });
    } catch (err) {
      setState({ loading: false, error: err.response?.data?.error || err.message, alerts: [], meta: null, generatedAt: Date.now() });
    }
  }, [fetchAlertsRaw, agentScope, hours]);

  useEffect(() => { generate(); }, [generate]);

  const { alerts, meta, generatedAt } = state;
  const isDemo = dataSource === 'demo';

  const to = generatedAt || Date.now();
  const from = isDemo
    ? Math.min(...alerts.map((a) => new Date(a.timestamp).getTime() || to), to)
    : to - hours * 3600000;
  const periodLabel = isDemo ? 'periode data demo' : `${period.label} terakhir`;

  const r = useMemo(() => {
    const s = summarize(alerts);
    const sources = aggregateSources(alerts);
    const countries = aggregateCountries(alerts);
    const techniques = aggregateTechniques(alerts);
    const rules = aggregateRules(alerts);
    const services = topEntries(aggregateServices(alerts));
    const agents = [...aggregateAgents(alerts).values()].sort((a, b) => b.count - a.count);
    return { s, sources, countries, techniques, rules, services, agents };
  }, [alerts]);

  const bucketMs = isDemo ? Math.max(60000, Math.ceil((to - from) / 24)) : period.bucketH * 3600000;
  const buckets = useMemo(() => timeBuckets(alerts, from, to, bucketMs), [alerts, from, to, bucketMs]);
  const bucketLabel = (t) => (bucketMs >= 86400000 ? fmtDay(t) : hours > 24 && !isDemo ? fmtShort(t) : fmtTime(t));

  const truncated = meta?.read && ['max-alerts', 'byte-budget'].includes(meta.read.stoppedBecause);

  const exportCsv = () => {
    const stamp = new Date(to).toISOString().slice(0, 16).replace(/[:T]/g, '-');
    const sorted = [...alerts].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    downloadText(`sentinel-alerts-${isDemo ? 'demo' : `${hours}h`}-${stamp}.csv`, toCsv(sorted, CSV_COLUMNS));
  };

  return (
    <>
      <div className="page-intro no-print">
        <div className="page-intro-text">
          Ringkasan siap cetak untuk sumber <strong>{scopeLabel}</strong>. Simpan sebagai PDF lewat tombol Cetak,
          atau unduh data mentahnya sebagai CSV.
        </div>
        <div className="page-actions">
          <div className="seg" role="radiogroup" aria-label="Periode laporan">
            {PERIODS.map((p) => (
              <button
                key={p.hours}
                type="button"
                role="radio"
                aria-checked={hours === p.hours}
                className={`seg-btn${hours === p.hours ? ' active' : ''}`}
                onClick={() => setHours(p.hours)}
                disabled={isDemo}
                title={isDemo ? 'Data demo tidak memiliki rentang waktu' : undefined}
              >
                {p.label}
              </button>
            ))}
          </div>
          <button type="button" className="sn-btn" onClick={generate} disabled={state.loading}>
            <Icon name="refresh" size={15} className={state.loading ? 'spin' : ''} /> Buat ulang
          </button>
          <button type="button" className="sn-btn" onClick={exportCsv} disabled={state.loading || !alerts.length}>
            <Icon name="download" size={15} /> Unduh CSV
          </button>
          <button type="button" className="sn-btn primary" onClick={() => window.print()} disabled={state.loading}>
            <Icon name="printer" size={15} /> Cetak / PDF
          </button>
        </div>
      </div>

      {isDemo && <Notice tone="warn" icon="alert">Mode demo: laporan dibuat dari data contoh, bukan serangan nyata.</Notice>}
      {truncated && (
        <Notice tone="warn" icon="alert">
          Laporan hanya memuat {fmtNumber(alerts.length)} alert terbaru (batas pembacaan tercapai), jadi awal periode mungkin tidak tercakup.
        </Notice>
      )}
      {state.error && <Notice tone="warn" icon="alert">Gagal membuat laporan: {state.error}</Notice>}

      <article className="report" aria-busy={state.loading}>
        <header className="report-head">
          <div>
            <div className="report-kicker">Project SENTINEL · Laporan keamanan</div>
            <h2 className="report-title">Ringkasan ancaman {isDemo ? '(demo)' : period.label}</h2>
            <div className="report-meta">
              <span>Periode: <b>{fmtDateTime(from)}</b> – <b>{fmtDateTime(to)}</b> ({getDisplayTz()})</span>
              <span>Sumber: <b>{isDemo ? 'Demo data' : `Real alerts · ${scopeLabel}`}</b></span>
              <span>Dibuat: <b>{fmtDateTime(to)}</b>{user?.username ? <> oleh <b>{user.username}</b></> : null}</span>
            </div>
          </div>
          <Wordmark height={26} className="report-mark" />
        </header>

        {state.loading && !alerts.length ? (
          <Empty icon="file" title="Menyusun laporan…" />
        ) : (
          <>
            <section className="report-section">
              <h3 className="report-h">Ringkasan eksekutif</h3>
              <p className="report-p">{executiveSummary({ s: r.s, periodLabel, sources: r.sources, services: r.services, techniques: r.techniques })}</p>
              <KpiStrip summary={r.s} linkable={false} />
            </section>

            {r.s.total > 0 && (
              <>
                <section className="report-section">
                  <h3 className="report-h">Tren alert per {bucketMs >= 3600000 ? `${Math.round(bucketMs / 3600000)} jam` : `${Math.round(bucketMs / 60000)} menit`}</h3>
                  <TrendBars buckets={buckets} height={120} labelFor={bucketLabel} />
                  <div className="trend-axis">
                    <span>{bucketLabel(buckets[0].t)}</span>
                    <span>{bucketLabel(buckets[Math.floor(buckets.length / 2)].t)}</span>
                    <span>{bucketLabel(buckets[buckets.length - 1].t)}</span>
                  </div>
                  <div className="trend-legend">
                    {SEV_TIERS.map((t) => <span key={t}><i style={{ background: SEV_HEX[t] }} />{SEV_LABEL[t]}</span>)}
                  </div>
                </section>

                <div className="grid-2 report-grid">
                  <Card title="Distribusi severity">
                    <BarList items={SEV_TIERS.map((t) => ({ key: t, label: SEV_LABEL[t], dot: t, value: r.s[t], color: SEV_HEX[t] }))} />
                  </Card>
                  <Card title="Layanan yang diserang">
                    <BarList items={r.services.slice(0, 6).map(([svc, n]) => ({ key: svc, label: svc, value: n }))} />
                  </Card>
                </div>

                <Card title="10 IP sumber teratas" className="report-section" bodyClassName="">
                  <div className="sn-table-wrap">
                    <table className="sn-table">
                      <thead><tr><th>IP</th><th>Lokasi</th><th className="num">Alert</th><th>Level maks</th><th>Service</th><th>Terakhir</th></tr></thead>
                      <tbody>
                        {r.sources.slice(0, 10).map((s) => (
                          <tr key={s.ip}>
                            <td className="ip-cell">{s.ip}</td>
                            <td>{s.city !== 'Unknown' && s.city !== '-' ? `${s.city}, ` : ''}{s.country}</td>
                            <td className="num mono">{fmtNumber(s.count)}</td>
                            <td><SevTag level={s.maxLevel} /></td>
                            <td>{topEntries(s.services, 3).map(([k]) => k).join(', ')}</td>
                            <td className="muted">{fmtShort(s.last)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </Card>

                <div className="grid-2 report-grid">
                  <Card title="Negara asal">
                    <BarList items={r.countries.slice(0, 8).map((c) => ({ key: c.country, label: c.country, sub: `${c.ips.size} IP`, value: c.count, color: SEV_HEX[sevTier(c.maxLevel)] }))} />
                  </Card>
                  <Card title="Teknik MITRE ATT&CK">
                    <BarList
                      emptyText="Tidak ada alert dengan pemetaan MITRE"
                      items={r.techniques.slice(0, 8).map((t) => ({
                        key: t.id || t.name,
                        label: <>{t.id && <span className="mono muted">{t.id}</span>} {t.name}</>,
                        sub: [...t.tactics].join(', '),
                        value: t.count,
                        color: SEV_HEX[sevTier(t.maxLevel)],
                      }))}
                    />
                  </Card>
                </div>

                <Card title="Rule Wazuh paling sering" className="report-section" bodyClassName="">
                  <div className="sn-table-wrap">
                    <table className="sn-table">
                      <thead><tr><th>Rule</th><th>Deskripsi</th><th>Level</th><th className="num">Alert</th></tr></thead>
                      <tbody>
                        {r.rules.slice(0, 10).map((x) => (
                          <tr key={`${x.rule_id}|${x.description}`}>
                            <td className="mono">{x.rule_id}</td>
                            <td>{x.description}</td>
                            <td><SevTag level={x.level} /></td>
                            <td className="num mono">{fmtNumber(x.count)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </Card>

                {!isDemo && r.agents.length > 0 && (
                  <Card title="Per sumber (agent)" className="report-section" bodyClassName="">
                    <div className="sn-table-wrap">
                      <table className="sn-table">
                        <thead><tr><th>Agent</th><th className="num">Alert</th><th className="num">Critical</th><th className="num">High</th><th>Event terakhir</th></tr></thead>
                        <tbody>
                          {r.agents.map((a) => (
                            <tr key={a.id}>
                              <td>{a.name} <span className="mono muted">#{a.id}</span></td>
                              <td className="num mono">{fmtNumber(a.count)}</td>
                              <td className="num mono">{fmtNumber(a.critical)}</td>
                              <td className="num mono">{fmtNumber(a.high)}</td>
                              <td className="muted">{fmtDateTime(a.last)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </Card>
                )}
              </>
            )}

            <footer className="report-foot">
              Dibuat otomatis oleh SENTINEL dari alert Wazuh{isDemo ? ' (data demo)' : ''}. Level severity: Critical ≥ 9,
              High 7–8, Medium 5–6, Low &lt; 5. {fmtNumber(alerts.length)} alert dianalisis.
            </footer>
          </>
        )}
      </article>
    </>
  );
}
