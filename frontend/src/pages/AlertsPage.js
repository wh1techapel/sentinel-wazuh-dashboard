import React, { useMemo } from 'react';
import AlertsTable from '../components/AlertsTable';
import KpiStrip from '../components/KpiStrip';
import DataNotice from '../components/DataNotice';
import Icon from '../components/Icon';
import AddToCase from '../academy/AddToCase';
import SavedQueries from '../academy/SavedQueries';
import { TriageBar, TriagePanel, AlertTriageChip } from '../academy/Triage';
import LogSearch, { matchesLog } from '../academy/LogSearch';
import { filterByTriage } from '../utils/triage';
import { useSentinel } from '../context';
import { navigate, buildUrl } from '../utils/router';
import { summarize, matchesText } from '../utils/aggregate';
import { sevTier, SEV_LABEL } from '../utils/severity';
import './pages.css';

// Filter terstruktur yang bisa datang dari halaman lain (klik negara, IP,
// teknik MITRE, KPI severity). Semuanya hidup di URL agar bisa dibagikan.
const FILTERS = [
  { key: 'scenario', label: 'Skenario', test: (a, v) => a.scenario?.code === v },
  { key: 'level', label: 'Severity', fmt: (v) => SEV_LABEL[v] || v, test: (a, v) => sevTier(a.rule_level) === v },
  { key: 'ip', label: 'IP', test: (a, v) => a.source_ip === v },
  { key: 'country', label: 'Negara', test: (a, v) => a.source_country === v },
  { key: 'service', label: 'Service', test: (a, v) => a.service === v },
  { key: 'mitre', label: 'Teknik', test: (a, v) => (a.mitre_technique || []).includes(v) || (a.mitre_id || []).includes(v) },
  { key: 'tactic', label: 'Taktik', test: (a, v) => (a.mitre_tactic || []).includes(v) },
];

export default function AlertsPage() {
  // allAlerts memuat event uji stack-verify (berlabel), alerts tidak. Tabel menampilkan semuanya agar tidak ada
  // yang disembunyikan; ringkasan di atasnya hanya menghitung event nyata.
  const {
    alerts: realAlerts, allAlerts: alerts, alertsMeta, isLoading, query, openJagad, isAcademy, dataSource, triage,
  } = useSentinel();
  // Academy dengan alert Wazuh sungguhan: triase pribadi dan bukti kasus. Data contoh tidak pernah ikut (ADR-09).
  const workspace = isAcademy && dataSource === 'real';
  const detailActions = workspace ? (a) => <AddToCase alert={a} /> : undefined;
  const detailTop = workspace ? (a) => <TriagePanel alert={a} /> : undefined;
  const extraColumn = workspace ? { key: 'triage', label: 'Triase', render: (a) => <AlertTriageChip alert={a} /> } : undefined;

  const active = FILTERS.filter((f) => query[f.key]);
  const q = query.q || '';

  // Semua filter kecuali status triase; chip triase menghitung di atas daftar ini.
  const logTerm = isAcademy ? (query.log || '').trim() : '';
  const baseFiltered = useMemo(() => {
    let list = alerts;
    for (const f of FILTERS) {
      const v = query[f.key];
      if (v) list = list.filter((a) => f.test(a, v));
    }
    if (q.trim()) list = list.filter((a) => matchesText(a, q.trim()));
    if (logTerm) list = list.filter((a) => matchesLog(a, logTerm));
    return list;
  }, [alerts, query, q, logTerm]);
  const triageFilter = workspace ? query.triage || '' : '';
  const filtered = useMemo(
    () => (triageFilter ? filterByTriage(baseFiltered, triage.marks, triageFilter) : baseFiltered),
    [baseFiltered, triageFilter, triage]
  );

  // Tanpa filter, ringkasan mencakup alert berulang yang diringkas backend.
  const unfiltered = active.length === 0 && !q.trim() && !triageFilter && !logTerm;
  const summary = useMemo(
    () => summarize(filtered.filter((a) => !a.synthetic), unfiltered ? alertsMeta?.rollups : undefined),
    [filtered, unfiltered, alertsMeta]
  );

  const setQuery = (patch, replace = true) => navigate(buildUrl('/alerts', { ...query, ...patch }), { replace });

  return (
    <>
      <KpiStrip
        summary={summary}
        totalAll={unfiltered ? summary.total : realAlerts.length}
        loading={isLoading && !alerts.length}
        capped={alertsMeta?.read?.stoppedBecause === 'max-alerts'}
      />
      <DataNotice meta={alertsMeta} />

      {isAcademy && <SavedQueries path="/alerts" />}
      {isAcademy && <LogSearch />}
      {workspace && <TriageBar alerts={baseFiltered} visible={filtered} />}

      {active.length > 0 && (
        <div className="filter-bar">
          <span className="filter-bar-label"><Icon name="filter" size={13} /> Filter</span>
          {active.map((f) => (
            <span className="filter-pill" key={f.key}>
              {f.label}: <b>{f.fmt ? f.fmt(query[f.key]) : query[f.key]}</b>
              <button type="button" onClick={() => setQuery({ [f.key]: undefined })} aria-label={`Hapus filter ${f.label}`}>
                <Icon name="close" size={12} />
              </button>
            </span>
          ))}
          <button type="button" className="sn-card-link" onClick={() => navigate(buildUrl('/alerts', { q }))}>
            Hapus semua filter
          </button>
        </div>
      )}

      <AlertsTable
        alerts={filtered}
        allAlerts={alerts}
        searchTerm={q}
        onSearch={(v) => setQuery({ q: v })}
        loading={isLoading}
        selectedId={query.id}
        onSelectId={(id) => setQuery({ id: id ?? undefined })}
        onInvestigateIp={(ip) => navigate(buildUrl('/attackers', { ip }))}
        onAnalyzeIp={(ip) => openJagad(realAlerts.filter((a) => a.source_ip === ip), `IP ${ip}`)}
        detailActions={detailActions}
        detailTop={detailTop}
        extraColumn={extraColumn}
      />
    </>
  );
}
