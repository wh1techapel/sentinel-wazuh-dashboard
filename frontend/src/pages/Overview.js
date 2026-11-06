import React, { useMemo } from 'react';
import Map2D from '../components/Map2D';
import KpiStrip from '../components/KpiStrip';
import DataNotice from '../components/DataNotice';
import ScenarioPanel from '../components/ScenarioPanel';
import { Card, CardLink, BarList, Empty } from '../components/ui';
import { useSentinel } from '../context';
import { aggregateCountries, aggregateSources } from '../utils/aggregate';
import { navigate, buildUrl, Link } from '../utils/router';
import { sevTier, sevColor } from '../utils/severity';
import { fmtRelative } from '../utils/format';
import './pages.css';

export default function Overview() {
  const { alerts, alertsKey, alertsMeta, summary, isLoading, dataSource } = useSentinel();

  const countries = useMemo(() => aggregateCountries(alerts).slice(0, 5), [alerts]);
  const sources = useMemo(() => aggregateSources(alerts).slice(0, 5), [alerts]);
  const recent = useMemo(
    () => [...alerts].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)).slice(0, 6),
    [alerts]
  );

  return (
    <>
      <KpiStrip summary={summary} loading={isLoading && !alerts.length} capped={alertsMeta?.read?.stoppedBecause === 'max-alerts'} />
      <DataNotice meta={alertsMeta} />

      <ScenarioPanel alerts={alerts} meta={alertsMeta} demo={dataSource === 'demo'} />

      <Map2D
        alerts={alerts}
        sourceKey={alertsKey}
        onInvestigate={(ip) => navigate(buildUrl('/attackers', { ip }))}
      />

      <div className="grid-3">
        <Card title="Negara asal teratas" action={<CardLink to="/attackers">Penyerang</CardLink>}>
          <BarList
            items={countries.map((c) => ({
              key: c.country,
              label: c.country,
              sub: `${c.ips.size} IP`,
              value: c.count,
              color: sevColor(c.maxLevel),
              to: buildUrl('/attackers', { country: c.country }),
            }))}
          />
        </Card>

        <Card title="IP penyerang teratas" action={<CardLink to="/attackers">Semua IP</CardLink>}>
          <BarList
            items={sources.map((s) => ({
              key: s.ip,
              label: <span className="mono">{s.ip}</span>,
              sub: `${s.city !== 'Unknown' ? s.city + ', ' : ''}${s.country}`,
              value: s.count,
              dot: sevTier(s.maxLevel),
              color: sevColor(s.maxLevel),
              to: buildUrl('/attackers', { ip: s.ip }),
            }))}
          />
        </Card>

        <Card title="Aktivitas terbaru" action={<CardLink to="/alerts">Security alerts</CardLink>}>
          {recent.length === 0 ? (
            <Empty icon="activity" text="Belum ada event pada rentang waktu ini." />
          ) : (
            <ul className="feed">
              {recent.map((a) => (
                <li key={a.id}>
                  <Link to={buildUrl('/alerts', { id: a.id })} className="feed-row">
                    <span className={`sev-dot ${sevTier(a.rule_level)}`} />
                    <span className="feed-main">
                      <span className="feed-desc">{a.rule_description}</span>
                      <span className="feed-meta">
                        <span className="mono">{a.source_ip}</span> · {a.service} · {fmtRelative(a.timestamp)}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
