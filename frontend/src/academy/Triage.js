import React, { useEffect, useMemo, useState } from 'react';
import Icon from '../components/Icon';
import { useSentinel } from '../context';
import { navigate, buildUrl } from '../utils/router';
import { fmtNumber } from '../utils/format';
import { TRIAGE, TRIAGE_LABEL, TRIAGE_SHORT, errorText } from '../utils/academy';
import { countByTriage, triageStatusOf, TRIAGE_BATCH } from '../utils/triage';
import './academy.css';

/* Triase per workspace (ADR-13): setiap siswa memberi status sendiri pada alert Wazuh yang sama.
   Tanda hanya terlihat oleh pemiliknya dan guru kelasnya. */

export function TriageChip({ status, title }) {
  const s = status || 'new';
  return <span className={`tri-chip tri-${s}`} title={title || TRIAGE_LABEL[s]}>{TRIAGE_SHORT[s]}</span>;
}

// Chip untuk satu alert berdasarkan peta tanda di konteks.
export function AlertTriageChip({ alert }) {
  const { triage } = useSentinel();
  const mark = triage?.marks?.[alert.id];
  return <TriageChip status={mark?.status} title={mark?.note ? `${TRIAGE_LABEL[mark.status]}: ${mark.note}` : undefined} />;
}

const useScope = () => {
  const { settings, agentScope } = useSentinel();
  return { hours: settings.hours, limit: settings.limit, agent: agentScope };
};

/* Panel di detail alert: pilih status dan tulis alasan singkat. */
export function TriagePanel({ alert }) {
  const { triage } = useSentinel();
  const scope = useScope();
  const mark = triage.marks[alert.id];
  const status = mark?.status || 'new';
  const [note, setNote] = useState(mark?.note || '');
  const [state, setState] = useState('');

  useEffect(() => { setNote(mark?.note || ''); setState(''); }, [alert.id, mark?.note]);

  const save = async (next, nextNote = note) => {
    setState('Menyimpan…');
    try {
      const r = await triage.update({ ids: [String(alert.id)], status: next === 'new' ? null : next, note: next === 'new' ? '' : nextNote, scope });
      setState(next !== 'new' && r.missing?.length ? 'Alert tidak ditemukan di data Wazuh saat ini.' : 'Tersimpan');
    } catch (err) {
      setState(errorText(err, 'Triase gagal disimpan'));
    }
  };

  return (
    <div className="ld-field ld-field-wide tri-panel">
      <span className="ld-key">Triase saya</span>
      <div className="tri-panel-body">
        <div className="seg tri-seg" role="radiogroup" aria-label="Status triase">
          {TRIAGE.map((t) => (
            <button key={t.id} type="button" role="radio" aria-checked={status === t.id}
              className={`seg-btn tri-opt tri-opt-${t.id}${status === t.id ? ' active' : ''}`} onClick={() => save(t.id)}>
              {t.label}
            </button>
          ))}
        </div>
        <input className="sn-input tri-note" value={note} maxLength={500} aria-label="Alasan triase"
          placeholder={status === 'new' ? 'Pilih status dulu, lalu tulis alasan singkat (opsional)' : 'Alasan singkat, mis. "pemindaian terjadwal dari server internal"'}
          disabled={status === 'new'}
          onChange={(e) => { setNote(e.target.value); setState(''); }}
          onBlur={() => { if (status !== 'new' && note !== (mark?.note || '')) save(status, note); }} />
        <span className="acx-help" role="status">{state || 'Status ini milik Anda saja; siswa lain menilai alert yang sama secara mandiri.'}</span>
      </div>
    </div>
  );
}

/* Bar triase di Security alerts: filter per status (di URL) dan tandai banyak alert yang sedang tampil. */
export function TriageBar({ alerts, visible }) {
  const { triage, query } = useSentinel();
  const scope = useScope();
  const counts = useMemo(() => countByTriage(alerts, triage.marks), [alerts, triage.marks]);
  const active = query.triage || '';
  const [bulk, setBulk] = useState('investigating');
  const [state, setState] = useState('');
  const [busy, setBusy] = useState(false);

  const setFilter = (v) => navigate(buildUrl('/alerts', { ...query, triage: v || undefined, id: undefined }), { replace: true });
  const tooMany = visible.length > TRIAGE_BATCH;

  const apply = async () => {
    const n = visible.length;
    const label = bulk === 'new' ? 'Baru (hapus tanda)' : TRIAGE_LABEL[bulk];
    if (!n || tooMany) return;
    if (!window.confirm(`Tandai ${fmtNumber(n)} alert yang sedang tampil sebagai "${label}"?`)) return;
    setBusy(true);
    setState('');
    try {
      const ids = visible.map((a) => String(a.id));
      const r = await triage.update({ ids, status: bulk === 'new' ? null : bulk, scope });
      const done = bulk === 'new' ? r.cleared : r.updated;
      setState(`${fmtNumber(done)} alert ditandai${r.missing?.length ? `, ${fmtNumber(r.missing.length)} tidak ditemukan di data Wazuh` : ''}.`);
    } catch (err) {
      setState(errorText(err, 'Triase gagal disimpan'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="tri-bar">
      <span className="filter-bar-label"><Icon name="check" size={13} /> Triase saya</span>
      <div className="sn-chips">
        <button type="button" className={`sn-chip${!active ? ' active' : ''}`} onClick={() => setFilter('')}>
          Semua <span className="sn-chip-count">{fmtNumber(alerts.length)}</span>
        </button>
        {TRIAGE.filter((t) => t.id === 'new' || counts[t.id] > 0 || active === t.id).map((t) => (
          <button key={t.id} type="button" className={`sn-chip tri-filter tri-f-${t.id}${active === t.id ? ' active' : ''}`}
            onClick={() => setFilter(active === t.id ? '' : t.id)} aria-pressed={active === t.id}>
            {t.label} <span className="sn-chip-count">{fmtNumber(counts[t.id])}</span>
          </button>
        ))}
      </div>
      <div className="tri-bulk">
        <span>Tandai {fmtNumber(visible.length)} alert yang tampil sebagai</span>
        <select className="sn-input acx-select" value={bulk} onChange={(e) => setBulk(e.target.value)} aria-label="Status triase massal">
          {TRIAGE.filter((t) => t.id !== 'new').map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
          <option value="new">Baru (hapus tanda)</option>
        </select>
        <button type="button" className="sn-btn" disabled={busy || !visible.length || tooMany} onClick={apply}
          title={tooMany ? `Persempit filter: maksimal ${TRIAGE_BATCH} alert sekali tandai` : undefined}>
          {busy ? 'Menyimpan…' : 'Terapkan'}
        </button>
        {tooMany && <span className="acx-help">Maksimal {fmtNumber(TRIAGE_BATCH)} alert; persempit filter dulu.</span>}
        {state && <span className="acx-help" role="status">{state}</span>}
      </div>
    </div>
  );
}

/* Ringkasan triase untuk sekumpulan alert (mis. satu IP di halaman Penyerang), dengan tautan ke daftar alertnya. */
export function TriageSummary({ alerts, baseQuery }) {
  const { triage } = useSentinel();
  const counts = useMemo(() => countByTriage(alerts, triage.marks), [alerts, triage.marks]);
  return (
    <div className="sn-chips tri-summary">
      {TRIAGE.filter((t) => counts[t.id] > 0).map((t) => (
        <button key={t.id} type="button" className={`sn-chip tri-filter tri-f-${t.id}`}
          onClick={() => navigate(buildUrl('/alerts', { ...baseQuery, triage: t.id }))}>
          {t.label} <span className="sn-chip-count">{fmtNumber(counts[t.id])}</span>
        </button>
      ))}
    </div>
  );
}

export { triageStatusOf };
