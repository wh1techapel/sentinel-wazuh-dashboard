import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Icon from '../components/Icon';
import { Card, Empty, Notice, TrendBars } from '../components/ui';
import { useSentinel } from '../context';
import { navigate } from '../utils/router';
import { aggregateAgents, topEntries, timeBuckets } from '../utils/aggregate';
import { fmtNumber, fmtRelative, fmtShort } from '../utils/format';
import { wazuhDashboardUrl } from '../utils/settings';
import AddToCase from '../academy/AddToCase';
import './pages.css';

export default function Agents() {
  const {
    alerts, agents, agentScope, dataSource, changeSource, fetchAlertsRaw, settings, lastFetch, isAcademy,
  } = useSentinel();
  // Academy: alert satu agent bisa langsung dijadikan bukti kasus. Halaman ini memuat semua agent, jadi server
  // mencari alert dengan cakupan "all" (bukan pilihan sumber di sidebar).
  const workspace = isAcademy && dataSource === 'real';
  const allScope = { hours: settings.hours, limit: settings.limit, agent: 'all' };

  // Statistik per agent butuh alert dari SEMUA sumber. Bila sumber aktif sudah
  // "semua", pakai data global; bila tidak, ambil sekali secara terpisah.
  const [allAlerts, setAllAlerts] = useState(null);
  const [loadError, setLoadError] = useState(false);
  const needOwnFetch = dataSource === 'real' && agentScope !== 'all';

  const load = useCallback(async () => {
    try {
      const data = await fetchAlertsRaw({ agent: 'all' });
      setAllAlerts(data.alerts || []);
      setLoadError(false);
    } catch {
      setLoadError(true);
    }
  }, [fetchAlertsRaw]);

  useEffect(() => {
    if (needOwnFetch) load();
  }, [needOwnFetch, load, lastFetch]);

  const sourceAlerts = useMemo(
    () => (needOwnFetch ? (allAlerts || []) : alerts),
    [needOwnFetch, allAlerts, alerts]
  );
  const stats = useMemo(() => aggregateAgents(sourceAlerts), [sourceAlerts]);

  // Tren per agent pada rentang yang sama dengan data (48 ember).
  const trends = useMemo(() => {
    const to = Date.now();
    const from = to - settings.hours * 3600000;
    const bucket = Math.ceil((to - from) / 48);
    const byAgent = new Map();
    for (const a of sourceAlerts) {
      const id = a.agent_id || '000';
      if (!byAgent.has(id)) byAgent.set(id, []);
      byAgent.get(id).push(a);
    }
    return new Map([...byAgent].map(([id, list]) => [id, timeBuckets(list, from, to, bucket)]));
  }, [sourceAlerts, settings.hours]);

  if (dataSource !== 'real') {
    return (
      <Card>
        <Empty
          icon="server"
          title="Agents hanya tersedia di mode Real alerts"
          text="Mode demo memakai data contoh tanpa agent Wazuh. Beralih ke Real alerts untuk melihat manager dan agent yang terdaftar."
        >
          <button type="button" className="sn-btn primary" onClick={() => changeSource('real')}>
            Beralih ke Real alerts
          </button>
        </Empty>
      </Card>
    );
  }

  const reporting = agents.filter((a) => stats.get(a.id)?.count).length;

  return (
    <>
      <div className="page-intro">
        <div className="page-intro-text">
          <strong>{fmtNumber(agents.length)} sumber terdaftar</strong> (manager + agent).{' '}
          <strong>{fmtNumber(reporting)}</strong> mengirim alert dalam {fmtNumber(settings.hours)} jam terakhir.
        </div>
        {/* Wazuh Academy tidak memakai Wazuh dashboard (ADR-09, ADR-10). */}
        {!isAcademy && (
          <div className="page-actions">
            <a className="sn-btn" href={wazuhDashboardUrl(settings)} target="_blank" rel="noopener noreferrer">
              Status koneksi di Wazuh <Icon name="external" size={13} />
            </a>
          </div>
        )}
      </div>

      <Notice>
        SENTINEL membaca daftar agent dari Wazuh, tetapi tidak menerima status koneksinya.
        &ldquo;Event terakhir&rdquo; adalah waktu alert terakhir dari agent, bukan tanda agent online.
      </Notice>

      {loadError && <Notice tone="warn" icon="alert">Gagal memuat statistik semua agent. Angka di bawah mungkin tidak lengkap.</Notice>}

      {agents.length === 0 ? (
        <Card><Empty icon="server" title="Daftar agent belum tersedia" text="Backend belum mengembalikan daftar agent. Coba muat ulang data." /></Card>
      ) : (
        <div className="agent-grid">
          {agents.map((a) => {
            const st = stats.get(a.id);
            const active = agentScope === a.id;
            const topRule = st ? topEntries(st.rules, 1)[0] : null;
            return (
              <section key={a.id} className={`sn-card agent-card${active ? ' active' : ''}`}>
                <div className="agent-head">
                  <span className="agent-icon"><Icon name={a.local ? 'shield' : 'server'} size={20} /></span>
                  <div className="agent-title">
                    <div className="agent-name">{a.name}</div>
                    <div className="agent-meta mono">
                      #{a.id} · {a.local ? 'manager (local)' : (a.ip && a.ip !== 'any' ? a.ip : 'IP dinamis')}
                    </div>
                  </div>
                  {active && <span className="tag-soft" style={{ color: 'var(--accent-2)' }}>Sumber aktif</span>}
                </div>

                <div className="agent-stats">
                  <div><span className="agent-num">{fmtNumber(st?.count || 0)}</span><span className="agent-lbl">Alert</span></div>
                  <div><span className="agent-num crit">{fmtNumber(st?.critical || 0)}</span><span className="agent-lbl">Critical</span></div>
                  <div><span className="agent-num high">{fmtNumber(st?.high || 0)}</span><span className="agent-lbl">High</span></div>
                </div>

                <div className="agent-last">
                  <span className={`sb-dot ${st?.count ? 'online' : 'idle'}`} />
                  {st?.count ? `Event terakhir ${fmtRelative(st.last)}` : `Tidak ada alert dalam ${fmtNumber(settings.hours)} jam`}
                </div>
                {topRule && <div className="agent-rule" title={topRule[0]}>Paling sering: {topRule[0]}</div>}

                <div className="agent-actions">
                  <button
                    type="button"
                    className="sn-btn"
                    onClick={() => { changeSource('real', a.id); navigate('/'); }}
                  >
                    <Icon name="globe" size={15} /> Pantau di peta
                  </button>
                  <button
                    type="button"
                    className="sn-btn"
                    onClick={() => { changeSource('real', a.id); navigate('/alerts'); }}
                  >
                    <Icon name="alert" size={15} /> Lihat alert
                  </button>
                  {workspace && st?.count > 0 && (
                    <AddToCase
                      alerts={sourceAlerts.filter((x) => (x.agent_id || '000') === a.id)}
                      buttonClass="sn-btn" placement="inline" label="Tambah ke kasus" scope={allScope}
                      title={`Aktivitas pada ${a.name}`}
                    />
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {agents.length > 0 && (
        <Card title="Aktivitas per sumber" sub={`Alert per ember waktu, ${fmtNumber(settings.hours)} jam terakhir`}>
          <div className="agent-trends">
            {agents.map((a) => (
              <div className="agent-trend-row" key={a.id}>
                <div className="agent-trend-name">
                  <span>{a.name}</span>
                  <span className="mono muted">#{a.id} · {fmtNumber(stats.get(a.id)?.count || 0)} alert</span>
                </div>
                {trends.get(a.id)
                  ? <TrendBars buckets={trends.get(a.id)} height={44} labelFor={fmtShort} />
                  : <div className="agent-trend-empty">Tidak ada alert pada rentang ini</div>}
              </div>
            ))}
          </div>
        </Card>
      )}
    </>
  );
}
