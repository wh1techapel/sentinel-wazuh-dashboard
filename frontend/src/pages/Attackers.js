import React, { useMemo, useState } from 'react';
import Icon from '../components/Icon';
import { Card, SevTag, Empty, TrendBars, BarList } from '../components/ui';
import { useSentinel } from '../context';
import { navigate, buildUrl, Link } from '../utils/router';
import { aggregateSources, aggregateCountries, aggregateServices, topEntries, timeBuckets, isHostEvent } from '../utils/aggregate';
import { sevTier, sevColor } from '../utils/severity';
import { fmtRelative, fmtDateTime, fmtNumber, fmtShort } from '../utils/format';
import AddToCase from '../academy/AddToCase';
import { AlertTriageChip, TriageSummary } from '../academy/Triage';
import './pages.css';

const SORTS = {
  count: { label: 'Serangan', fn: (a, b) => b.count - a.count || b.maxLevel - a.maxLevel },
  level: { label: 'Level', fn: (a, b) => b.maxLevel - a.maxLevel || b.count - a.count },
  last: { label: 'Terakhir', fn: (a, b) => b.last - a.last },
};

function AttackerDetail({ src, alerts, onAnalyze }) {
  const { isAcademy, dataSource, canJagad } = useSentinel();
  // Academy dengan alert Wazuh sungguhan: triase pribadi dan bukti kasus untuk seluruh jejak IP ini.
  const workspace = isAcademy && dataSource === 'real';
  const [copied, setCopied] = useState(false);
  const own = useMemo(
    () => alerts.filter((a) => (a.source_ip || 'unknown') === src.ip)
      .sort((x, y) => new Date(y.timestamp) - new Date(x.timestamp)),
    [alerts, src.ip]
  );
  const buckets = useMemo(() => {
    const from = Math.min(src.first, Date.now() - 3600000);
    const to = Math.max(src.last, Date.now());
    const span = Math.max(to - from, 3600000);
    return timeBuckets(own, from, to, Math.ceil(span / 24));
  }, [own, src.first, src.last]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(src.ip);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch { /* clipboard tidak diizinkan (mis. bukan HTTPS) */ }
  };

  return (
    <Card className="atk-detail" bodyClassName="atk-detail-body">
      <div className="atk-head">
        <div className="atk-head-main">
          <div className="atk-ip mono">{src.ip}</div>
          <div className="atk-loc">
            {src.external
              ? <>{src.city !== 'Unknown' && src.city !== '-' ? `${src.city}, ` : ''}{src.country}</>
              : <>Segmen {src.city}</>}
            {!src.external && <span className="tag-soft warn" title="IP privat / jaringan internal">Internal</span>}
          </div>
        </div>
        <SevTag level={src.maxLevel} />
      </div>

      <div className="atk-stats">
        <div><span className="atk-stat-num">{fmtNumber(src.count)}</span><span className="atk-stat-lbl">Serangan</span></div>
        <div><span className="atk-stat-num crit">{fmtNumber(src.tiers.critical)}</span><span className="atk-stat-lbl">Critical</span></div>
        <div><span className="atk-stat-txt">{fmtShort(src.first)}</span><span className="atk-stat-lbl">Pertama</span></div>
        <div><span className="atk-stat-txt">{fmtRelative(src.last)}</span><span className="atk-stat-lbl">Terakhir</span></div>
      </div>

      <div className="atk-section">
        <div className="atk-section-title">Aktivitas</div>
        <TrendBars buckets={buckets} height={56} labelFor={fmtShort} />
      </div>

      <div className="atk-section">
        <div className="atk-section-title">Service yang diserang</div>
        <div className="sn-chips">
          {topEntries(src.services).map(([svc, n]) => (
            <Link key={svc} className="sn-chip" to={buildUrl('/alerts', { ip: src.ip, service: svc })}>
              {svc} <span className="sn-chip-count">{n}</span>
            </Link>
          ))}
        </div>
      </div>

      {src.techniques.size > 0 && (
        <div className="atk-section">
          <div className="atk-section-title">Teknik MITRE ATT&CK</div>
          <div className="sn-chips">
            {topEntries(src.techniques).map(([t, n]) => (
              <Link key={t} className="sn-chip" to={buildUrl('/alerts', { ip: src.ip, mitre: t })}>
                {t} <span className="sn-chip-count">{n}</span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {src.agents.size > 0 && (
        <div className="atk-section">
          <div className="atk-section-title">Target (agent)</div>
          <div className="sn-chips">
            {topEntries(src.agents).map(([name, n]) => (
              <span key={name} className="sn-chip static">{name} <span className="sn-chip-count">{n}</span></span>
            ))}
          </div>
        </div>
      )}

      {workspace && (
        <div className="atk-section">
          <div className="atk-section-title">Triase saya untuk IP ini</div>
          <TriageSummary alerts={own} baseQuery={{ ip: src.ip }} />
        </div>
      )}

      <div className="atk-section">
        <div className="atk-section-title">Event terbaru</div>
        <ul className="feed compact">
          {own.slice(0, 6).map((a) => (
            <li key={a.id}>
              <Link to={buildUrl('/alerts', { ip: src.ip, id: a.id })} className="feed-row">
                <span className={`sev-dot ${sevTier(a.rule_level)}`} />
                <span className="feed-main">
                  <span className="feed-desc">{a.rule_description}</span>
                  <span className="feed-meta">{fmtDateTime(a.timestamp)} · {a.service}</span>
                </span>
                {workspace && <AlertTriageChip alert={a} />}
              </Link>
            </li>
          ))}
        </ul>
      </div>

      <div className="atk-actions">
        <Link to={buildUrl('/alerts', { ip: src.ip })} className="sn-btn primary">
          Lihat semua alert <Icon name="arrowRight" size={14} />
        </Link>
        {workspace && (
          <AddToCase alerts={own} buttonClass="sn-btn" placement="inline"
            label={`Tambah ${fmtNumber(Math.min(own.length, 50))} alert ke kasus`}
            title={`Aktivitas mencurigakan dari ${src.ip}`} />
        )}
        {canJagad && (
          <button type="button" className="sn-btn" onClick={() => onAnalyze(own)}>
            <Icon name="eye" size={15} /> Analisis JAGAD
          </button>
        )}
        <button type="button" className={`sn-btn${copied ? ' ok' : ''}`} onClick={copy}>
          <Icon name={copied ? 'check' : 'copy'} size={15} /> {copied ? 'Tersalin' : 'Salin IP'}
        </button>
        {src.external && (
          <a
            className="sn-btn"
            href={`https://www.abuseipdb.com/check/${encodeURIComponent(src.ip)}`}
            target="_blank"
            rel="noopener noreferrer"
            title="Cek reputasi IP di AbuseIPDB (situs eksternal)"
          >
            AbuseIPDB <Icon name="external" size={13} />
          </a>
        )}
      </div>
    </Card>
  );
}

export default function Attackers() {
  const { alerts, query, openJagad, isLoading } = useSentinel();
  const [text, setText] = useState('');
  const [sort, setSort] = useState('count');

  const sources = useMemo(() => aggregateSources(alerts), [alerts]);
  const countries = useMemo(() => aggregateCountries(alerts), [alerts]);
  const hostCount = useMemo(() => alerts.filter(isHostEvent).length, [alerts]);
  const services = useMemo(() => topEntries(aggregateServices(alerts.filter((a) => !isHostEvent(a))), 6), [alerts]);

  const list = useMemo(() => {
    let l = sources;
    if (query.country) l = l.filter((s) => s.country === query.country);
    const t = text.trim().toLowerCase();
    if (t) l = l.filter((s) => s.ip.toLowerCase().includes(t) || s.country.toLowerCase().includes(t) || s.city.toLowerCase().includes(t));
    return [...l].sort(SORTS[sort].fn);
  }, [sources, query.country, text, sort]);

  // Tanpa ?ip= panel kanan otomatis menampilkan IP teratas, jadi tidak kosong.
  const selectedIp = query.ip || list[0]?.ip;
  const selected = selectedIp ? sources.find((s) => s.ip === selectedIp) : null;
  const go = (patch) => navigate(buildUrl('/attackers', { ...query, ...patch }), { replace: true });

  return (
    <>
      <div className="page-intro">
        <div className="page-intro-text">
          <strong>{fmtNumber(sources.length)} IP sumber</strong> dari <strong>{fmtNumber(countries.length)} negara</strong> pada
          data yang sedang dipantau. Pilih IP untuk melihat jejak serangannya.
          {hostCount > 0 && (
            <> {fmtNumber(hostCount)} event lokal host (mis. sudo, PAM, FIM) tidak punya IP sumber sehingga tidak dihitung di sini.</>
          )}
        </div>
      </div>

      <div className="sn-chips">
        <button type="button" className={`sn-chip${!query.country ? ' active' : ''}`} onClick={() => go({ country: undefined })}>
          Semua negara <span className="sn-chip-count">{sources.length}</span>
        </button>
        {countries.slice(0, 10).map((c) => (
          <button
            type="button"
            key={c.country}
            className={`sn-chip${query.country === c.country ? ' active' : ''}`}
            onClick={() => go({ country: query.country === c.country ? undefined : c.country })}
          >
            {c.country} <span className="sn-chip-count">{c.ips.size}</span>
          </button>
        ))}
      </div>

      <div className={`atk-layout${selectedIp ? ' has-detail' : ''}`}>
        <div className="atk-left">
        <Card
          className="atk-list"
          title="IP sumber serangan"
          sub={`${fmtNumber(list.length)} ditampilkan`}
          bodyClassName="atk-list-body"
          action={
            <div className="sn-search-mini">
              <Icon name="search" size={14} />
              <input
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Cari IP, kota, negara"
                aria-label="Cari IP penyerang"
              />
            </div>
          }
        >
          {list.length === 0 ? (
            <Empty
              icon="crosshair"
              title={isLoading ? 'Memuat…' : 'Tidak ada IP sumber'}
              text={isLoading ? '' : 'Tidak ada IP yang cocok dengan filter, atau belum ada serangan pada rentang waktu ini.'}
            />
          ) : (
            <div className="sn-table-wrap atk-table-wrap">
              <table className="sn-table">
                <thead>
                  <tr>
                    <th>IP</th>
                    <th>Lokasi</th>
                    <th className="num"><button type="button" className={sort === 'count' ? 'on' : ''} onClick={() => setSort('count')}>Serangan</button></th>
                    <th><button type="button" className={sort === 'level' ? 'on' : ''} onClick={() => setSort('level')}>Level</button></th>
                    <th className="hide-sm">Service</th>
                    <th><button type="button" className={sort === 'last' ? 'on' : ''} onClick={() => setSort('last')}>Terakhir</button></th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((s) => (
                    <tr
                      key={s.ip}
                      className={`clickable${selected?.ip === s.ip ? ' selected' : ''}`}
                      onClick={() => go({ ip: s.ip })}
                    >
                      <td className="ip-cell">
                        {s.ip}
                        {!s.external && <span className="tag-soft warn" style={{ marginLeft: 6 }}>Internal</span>}
                      </td>
                      <td style={{ whiteSpace: 'nowrap' }}>{s.city !== 'Unknown' && s.city !== '-' ? `${s.city}, ` : ''}{s.country}</td>
                      <td className="num mono">{fmtNumber(s.count)}</td>
                      <td><SevTag level={s.maxLevel} /></td>
                      <td className="hide-sm">{topEntries(s.services, 2).map(([k]) => k).join(', ')}</td>
                      <td className="muted" style={{ whiteSpace: 'nowrap' }}>{fmtRelative(s.last)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>


        {sources.length > 0 && (
          <Card title="Ringkasan sumber" className="atk-summary" bodyClassName="atk-summary-body">
            <div>
              <div className="atk-section-title">Negara asal</div>
              <BarList
                items={countries.slice(0, 6).map((c) => ({
                  key: c.country, label: c.country, sub: `${c.ips.size} IP`, value: c.count,
                  color: sevColor(c.maxLevel), onClick: () => go({ country: c.country, ip: undefined }),
                }))}
              />
            </div>
            <div>
              <div className="atk-section-title">Service yang diserang</div>
              <BarList items={services.map(([svc, n]) => ({ key: svc, label: svc, value: n }))} />
            </div>
          </Card>
        )}
        </div>

        {selected ? (
          <AttackerDetail
            key={selected.ip}
            src={selected}
            alerts={alerts}
            onAnalyze={(own) => openJagad(own, `IP ${selected.ip}`)}
          />
        ) : query.ip ? (
          <Card className="atk-detail">
            <Empty icon="crosshair" title={`IP ${query.ip} tidak ditemukan`} text="IP ini tidak ada pada data yang sedang dipantau. Coba perluas rentang waktu di Pengaturan atau ganti sumber data." />
          </Card>
        ) : null}
      </div>
    </>
  );
}
