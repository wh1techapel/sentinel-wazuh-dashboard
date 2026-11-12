import React, { useMemo } from 'react';
import Icon from '../components/Icon';
import { Card, Empty, Notice } from '../components/ui';
import { useSentinel } from '../context';
import { navigate, buildUrl } from '../utils/router';
import { aggregateTechniques, aggregateTactics, topEntries } from '../utils/aggregate';
import { sevTier, sevColor, SEV_LABEL } from '../utils/severity';
import { fmtNumber, fmtRelative } from '../utils/format';
import AddToCase from '../academy/AddToCase';
import './pages.css';

// Urutan taktik Enterprise ATT&CK (alur serangan dari kiri ke kanan).
const TACTICS = [
  'Reconnaissance', 'Resource Development', 'Initial Access', 'Execution', 'Persistence',
  'Privilege Escalation', 'Defense Evasion', 'Credential Access', 'Discovery', 'Lateral Movement',
  'Collection', 'Command and Control', 'Exfiltration', 'Impact',
];

const attackUrl = (id) => {
  const [base, sub] = id.split('.');
  return `https://attack.mitre.org/techniques/${base}/${sub ? `${sub}/` : ''}`;
};

export default function Mitre() {
  const { alerts, query, isLoading, isAcademy, dataSource } = useSentinel();
  const tactic = query.tactic || '';
  // Academy dengan alert Wazuh sungguhan: alert satu teknik bisa langsung dijadikan bukti kasus.
  const workspace = isAcademy && dataSource === 'real';

  const tacticCounts = useMemo(() => aggregateTactics(alerts), [alerts]);
  const scoped = useMemo(
    () => (tactic ? alerts.filter((a) => (a.mitre_tactic || []).includes(tactic)) : alerts),
    [alerts, tactic]
  );
  const techniques = useMemo(() => aggregateTechniques(scoped), [scoped]);
  const unmapped = useMemo(() => alerts.filter((a) => !(a.mitre_technique || []).length).length, [alerts]);
  const hasTacticData = tacticCounts.size > 0;
  const allTechCount = useMemo(() => aggregateTechniques(alerts).length, [alerts]);

  const columns = useMemo(() => {
    const extra = [...tacticCounts.keys()].filter((t) => !TACTICS.includes(t));
    return [...TACTICS, ...extra];
  }, [tacticCounts]);
  const maxTactic = Math.max(...tacticCounts.values(), 1);
  const maxTech = techniques[0]?.count || 1;

  const setTactic = (t) => navigate(buildUrl('/mitre', { tactic: t === tactic ? undefined : t }), { replace: true });

  if (!isLoading && alerts.length > 0 && techniques.length === 0 && !tactic) {
    return (
      <Card>
        <Empty
          icon="grid"
          title="Belum ada pemetaan MITRE ATT&CK"
          text="Tidak ada alert pada rentang waktu ini yang memiliki teknik MITRE dari rule Wazuh."
        />
      </Card>
    );
  }

  return (
    <>
      <div className="page-intro">
        <div className="page-intro-text">
          <strong>{fmtNumber(allTechCount)} teknik</strong> dari{' '}
          <strong>{fmtNumber(tacticCounts.size)} taktik</strong> terdeteksi.
          {unmapped > 0 && <> {fmtNumber(unmapped)} alert tidak memiliki pemetaan MITRE.</>}
          {' '}Klik taktik untuk menyaring, klik teknik untuk melihat alert-nya.
        </div>
      </div>

      {!hasTacticData && techniques.length > 0 && (
        <Notice>Data taktik belum tersedia dari backend versi ini; teknik tetap ditampilkan.</Notice>
      )}

      {hasTacticData && (
        <Card title="Alur taktik serangan" sub="Jumlah alert per taktik, urut sesuai rantai serangan ATT&CK" bodyClassName="tactic-body">
          <div className="tactic-strip">
            {columns.map((t) => {
              const n = tacticCounts.get(t) || 0;
              const heat = n ? 0.12 + 0.6 * (n / maxTactic) : 0;
              return (
                <button
                  type="button"
                  key={t}
                  className={`tactic${n ? '' : ' zero'}${tactic === t ? ' active' : ''}`}
                  onClick={() => n && setTactic(t)}
                  disabled={!n}
                  style={{ '--heat': heat }}
                  aria-pressed={tactic === t}
                  title={n ? `${t}: ${n} alert` : `${t}: tidak ada alert`}
                >
                  <span className="tactic-name">{t}</span>
                  <span className="tactic-count">{n ? fmtNumber(n) : '–'}</span>
                </button>
              );
            })}
          </div>
        </Card>
      )}

      <Card
        title={tactic ? `Teknik · ${tactic}` : 'Teknik terdeteksi'}
        sub={`${fmtNumber(techniques.length)} teknik, diurutkan dari yang paling sering`}
        action={tactic && (
          <div className="page-actions">
            <button type="button" className="sn-card-link" onClick={() => navigate(buildUrl('/alerts', { tactic }))}>
              Lihat alert taktik ini
            </button>
            <button type="button" className="sn-card-link" onClick={() => setTactic(tactic)}>
              Semua taktik
            </button>
          </div>
        )}
      >
        {techniques.length === 0 ? (
          <Empty icon="grid" title={isLoading ? 'Memuat…' : 'Tidak ada teknik'} text={isLoading ? '' : 'Belum ada alert dengan teknik MITRE pada rentang waktu ini.'} />
        ) : (
          <div className="tech-grid">
            {techniques.map((t) => {
              const tier = sevTier(t.maxLevel);
              return (
                <div
                  key={t.id || t.name}
                  className="tech-card"
                  style={{ '--sev': sevColor(t.maxLevel), '--heat': 0.05 + 0.25 * (t.count / maxTech) }}
                >
                  <button
                    type="button"
                    className="tech-main"
                    onClick={() => navigate(buildUrl('/alerts', { mitre: t.name }))}
                    title={`Lihat alert dengan teknik ${t.name}`}
                  >
                    <span className="tech-top">
                      <span className="tech-id mono">{t.id || '—'}</span>
                      <span className={`sev-tag ${tier}`}>{SEV_LABEL[tier]}</span>
                    </span>
                    <span className="tech-name">{t.name}</span>
                    <span className="tech-count"><b>{fmtNumber(t.count)}</b> alert · {t.ips.size} IP · {fmtRelative(t.last)}</span>
                    {t.ips.size > 0 && (
                      <span className="tech-ips mono">{topEntries(t.ips, 2).map(([ip]) => ip).join(', ')}{t.ips.size > 2 ? ' …' : ''}</span>
                    )}
                    {t.tactics.size > 0 && (
                      <span className="tech-tactics">
                        {[...t.tactics].map((tc) => <span key={tc} className="tag-soft">{tc}</span>)}
                      </span>
                    )}
                  </button>
                  {t.id && (
                    <a className="tech-ext" href={attackUrl(t.id)} target="_blank" rel="noopener noreferrer" title="Buka di attack.mitre.org" aria-label={`Referensi ${t.id} di attack.mitre.org`}>
                      <Icon name="external" size={14} />
                    </a>
                  )}
                  {workspace && (
                    <div className="tech-actions">
                      <AddToCase
                        alerts={scoped.filter((a) => (a.mitre_technique || []).includes(t.name))}
                        buttonClass="sn-btn" placement="inline" label="Tambah ke kasus"
                        title={`Teknik ${t.id ? `${t.id} ` : ''}${t.name}`}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </>
  );
}
