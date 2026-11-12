import React, { useMemo } from 'react';
import Icon from '../components/Icon';
import { Notice, SevTag } from '../components/ui';
import { Wordmark } from '../components/Logo';
import { Link } from '../utils/router';
import { fmtDateTime, fmtNumber, getDisplayTz } from '../utils/format';
import { SEV_LABEL } from '../utils/severity';
import { VERDICT_LABEL, CATEGORY_LABEL, CONFIDENCE_LABEL, FEEDBACK_LABEL } from '../utils/academy';
import { buildIncident, reportChecklist, wazuhArchiveHint } from '../utils/incident';
import '../pages/Reports.css';
import './academy.css';

/* Laporan insiden ala analis SOC (ADR-14), disusun dari kasus dan salinan alertnya, jadi tetap utuh setelah
   alerts.json dirotasi. Tampil sebagai dokumen dan dicetak bersih lewat gaya cetak halaman Laporan. */

const Missing = () => <span className="sn-empty-text">Belum diisi.</span>;

function Para({ text }) {
  return text && text.trim() ? <p className="report-p ir-pre">{text}</p> : <p className="report-p"><Missing /></p>;
}

export default function IncidentReport({ data, owner, backTo, backLabel = 'Kembali ke kasus' }) {
  const r = useMemo(() => buildIncident(data), [data]);
  const missing = reportChecklist(data).filter((i) => !i.ok);
  const latestReview = [...(data.feedback || [])].reverse().find((f) => f.kind !== 'comment');

  return (
    <div className="ir">
      <div className="page-intro no-print">
        <div className="page-intro-text">{backTo && <Link to={backTo} className="sn-card-link">← {backLabel}</Link>}</div>
        <div className="page-actions">
          <button type="button" className="sn-btn primary" onClick={() => window.print()}>
            <Icon name="printer" size={15} /> Cetak / simpan PDF
          </button>
        </div>
      </div>
      {missing.length > 0 && (
        <Notice tone="warn" icon="info">
          Laporan belum lengkap: {missing.map((m) => m.label.toLowerCase()).join('; ')}.
        </Notice>
      )}

      <article className="report ir-doc">
        <header className="report-head">
          <div>
            <div className="report-kicker">SENTINEL for School · Laporan insiden</div>
            <h2 className="report-title">{data.title}</h2>
            <div className="report-meta">
              <span>Kasus <b>#{data.id}</b></span>
              <span>Analis: <b>{owner?.display_name || owner?.username || '-'}</b>{owner?.class_name ? <> ({owner.class_name})</> : null}</span>
              <span>Status: <b>{data.status === 'closed' ? 'Ditutup' : 'Terbuka'}</b></span>
              <span>Dibuat: <b>{fmtDateTime(data.created_at)}</b></span>
              {data.closed_at && <span>Ditutup: <b>{fmtDateTime(data.closed_at)}</b></span>}
              <span>Zona waktu: <b>{getDisplayTz()}</b></span>
            </div>
          </div>
          <Wordmark height={26} className="report-mark" />
        </header>

        <section className="report-section">
          <h3 className="report-h">1. Ringkasan insiden</h3>
          <Para text={data.summary} />
          <dl className="ir-facts">
            <div><dt>Kategori</dt><dd>{data.category ? CATEGORY_LABEL[data.category] : '-'}</dd></div>
            <div><dt>Severity (analis)</dt><dd>{data.severity ? SEV_LABEL[data.severity] : '-'}</dd></div>
            <div><dt>Level rule tertinggi</dt><dd>{r.count ? <SevTag level={r.maxLevel} /> : '-'}</dd></div>
            <div><dt>Penilaian</dt><dd>{VERDICT_LABEL[data.verdict]}</dd></div>
            <div><dt>Keyakinan</dt><dd>{data.confidence ? CONFIDENCE_LABEL[data.confidence] : '-'}</dd></div>
            <div><dt>Periode aktivitas</dt><dd>{r.first ? `${fmtDateTime(r.first)} – ${fmtDateTime(r.last)}` : '-'}</dd></div>
            <div><dt>Bukti</dt><dd>{fmtNumber(r.count)} alert Wazuh</dd></div>
            {latestReview && <div><dt>Tinjauan guru</dt><dd>{FEEDBACK_LABEL[latestReview.kind]}</dd></div>}
          </dl>
        </section>

        <section className="report-section">
          <h3 className="report-h">2. Cakupan dan indikator (dari bukti)</h3>
          <div className="ir-grid">
            <div>
              <h4 className="ir-h4">Sumber</h4>
              {r.sources.length ? (
                <ul className="ir-list">{r.sources.map((s) => (
                  <li key={s.key}><span className="mono">{s.key}</span> · {fmtNumber(s.count)} alert
                    {s.external && s.country ? ` · ${s.city && s.city !== 'Unknown' ? `${s.city}, ` : ''}${s.country}` : ' · jaringan internal'}</li>
                ))}</ul>
              ) : <p className="ir-none">Tidak ada IP sumber di bukti (event lokal host).</p>}
            </div>
            <div>
              <h4 className="ir-h4">Aset terdampak</h4>
              {r.targets.length ? (
                <ul className="ir-list">{r.targets.map((t) => (
                  <li key={t.key}>{t.key}{t.ip ? <span className="mono"> ({t.ip})</span> : null} · {fmtNumber(t.count)} alert</li>
                ))}</ul>
              ) : <p className="ir-none">-</p>}
            </div>
            <div>
              <h4 className="ir-h4">Akun yang muncul di log</h4>
              {r.accounts.length ? (
                <ul className="ir-list">{r.accounts.map((a) => <li key={a.key}><span className="mono">{a.key}</span> · {fmtNumber(a.count)}×</li>)}</ul>
              ) : <p className="ir-none">-</p>}
            </div>
            <div>
              <h4 className="ir-h4">Berkas</h4>
              {r.files.length ? (
                <ul className="ir-list">{r.files.map((f) => <li key={f.key} className="mono">{f.key}</li>)}</ul>
              ) : <p className="ir-none">-</p>}
            </div>
            <div>
              <h4 className="ir-h4">Teknik MITRE ATT&amp;CK</h4>
              {r.techniques.length ? (
                <ul className="ir-list">{r.techniques.map((t) => <li key={t.key}><span className="mono">{t.key}</span> {t.name !== t.key ? t.name : ''} · {fmtNumber(t.count)}</li>)}</ul>
              ) : <p className="ir-none">-</p>}
            </div>
            <div>
              <h4 className="ir-h4">Rule Wazuh</h4>
              {r.rules.length ? (
                <ul className="ir-list">{r.rules.map((x) => <li key={x.key}><span className="mono">{x.key}</span> {x.description} · {fmtNumber(x.count)}</li>)}</ul>
              ) : <p className="ir-none">-</p>}
            </div>
          </div>
        </section>

        <section className="report-section">
          <h3 className="report-h">3. Linimasa</h3>
          {r.timeline.length ? (
            <div className="sn-table-wrap">
              <table className="sn-table ir-timeline">
                <thead><tr><th>Waktu</th><th>Jenis</th><th>Keterangan</th></tr></thead>
                <tbody>
                  {r.timeline.map((t) => (t.kind === 'alert' ? (
                    <tr key={`a${t.evidence.id}`}>
                      <td className="mono">{fmtDateTime(t.at)}</td>
                      <td><SevTag level={t.evidence.alert.rule_level} /></td>
                      <td>
                        <b>{t.evidence.alert.rule_description}</b>
                        <span className="ir-sub"> · rule {t.evidence.alert.rule_id}
                          {t.evidence.alert.has_source_ip !== false && t.evidence.alert.source_ip ? ` · dari ${t.evidence.alert.source_ip}` : ''}
                          {t.evidence.alert.agent_name ? ` · ${t.evidence.alert.agent_name}` : ''}</span>
                        {t.evidence.note && <div className="ir-note">Catatan: {t.evidence.note}</div>}
                      </td>
                    </tr>
                  ) : (
                    <tr key={`n${t.note.id}`} className="ir-analyst">
                      <td className="mono">{fmtDateTime(t.at)}</td>
                      <td>Catatan analis</td>
                      <td className="ir-pre">{t.note.body}</td>
                    </tr>
                  )))}
                </tbody>
              </table>
            </div>
          ) : <p className="report-p"><Missing /></p>}
        </section>

        <section className="report-section">
          <h3 className="report-h">4. Dampak dan cakupan</h3>
          <Para text={data.impact} />
        </section>

        <section className="report-section">
          <h3 className="report-h">5. Rekomendasi respons</h3>
          <Para text={data.recommendation} />
        </section>

        <section className="report-section">
          <h3 className="report-h">6. Lampiran bukti</h3>
          {(data.evidence || []).map((e, i) => {
            const a = e.alert || {};
            const archive = wazuhArchiveHint(a.timestamp);
            return (
              <div className="ir-evidence" key={e.id}>
                <div className="ir-ev-head">
                  <b>B{i + 1}.</b> {a.rule_description} <span className="ir-sub">· rule {a.rule_id} · level {a.rule_level}</span>
                </div>
                <div className="ir-sub mono">
                  Wazuh alert {e.alert_id} · {fmtDateTime(a.timestamp)}{archive ? ` · arsip ${archive}` : ''}
                </div>
                {a.full_log && <pre className="ld-log">{a.full_log}</pre>}
                {a.correlation?.previous_output && <pre className="ld-log ld-log-evidence">{a.correlation.previous_output}</pre>}
                {e.note && <div className="ir-note">Catatan analis: {e.note}</div>}
              </div>
            );
          })}
          {!(data.evidence || []).length && <p className="report-p"><Missing /></p>}
        </section>

        {(data.feedback || []).length > 0 && (
          <section className="report-section">
            <h3 className="report-h">7. Tinjauan guru</h3>
            <ul className="ir-list">
              {data.feedback.map((f) => (
                <li key={f.id}><b>{FEEDBACK_LABEL[f.kind]}</b> · {f.author_name || 'Guru'} · {fmtDateTime(f.created_at)}{f.body ? `: ${f.body}` : ''}</li>
              ))}
            </ul>
          </section>
        )}

        <footer className="report-foot">
          Disusun oleh SENTINEL for School dari salinan alert Wazuh yang disimpan saat bukti ditambahkan, sehingga tetap
          valid walau berkas alert Wazuh sudah dirotasi. Indikator akun dan berkas dibaca otomatis dari baris log bukti.
          Level severity: Critical ≥ 9, High 7–8, Medium 5–6, Low &lt; 5.
        </footer>
      </article>
    </div>
  );
}
