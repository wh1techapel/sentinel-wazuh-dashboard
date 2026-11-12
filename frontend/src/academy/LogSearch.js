import React, { useEffect, useState } from 'react';
import Icon from '../components/Icon';
import { useSentinel } from '../context';
import { navigate, buildUrl } from '../utils/router';
import './academy.css';

/* Analisis log (Academy): mencari di baris log mentah Wazuh (full_log dan baris korelasi), bukan hanya di deskripsi
   rule. Nilai hidup di URL (?log=) supaya bisa disimpan sebagai filter tersimpan. */
export function matchesLog(alert, term) {
  const q = term.trim().toLowerCase();
  if (!q) return true;
  return (alert.full_log || '').toLowerCase().includes(q)
    || (alert.correlation?.previous_output || '').toLowerCase().includes(q);
}

export default function LogSearch() {
  const { query } = useSentinel();
  const [value, setValue] = useState(query.log || '');

  useEffect(() => { setValue(query.log || ''); }, [query.log]);

  // Tunda sebentar agar URL tidak berganti di setiap ketukan.
  useEffect(() => {
    if (value === (query.log || '')) return undefined;
    const t = setTimeout(() => {
      navigate(buildUrl('/alerts', { ...query, log: value.trim() || undefined, id: undefined }), { replace: true });
    }, 350);
    return () => clearTimeout(t);
  }, [value]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <label className="log-search">
      <Icon name="file" size={14} />
      <span className="log-search-label">Cari di baris log</span>
      <input className="sn-input" value={value} maxLength={120} onChange={(e) => setValue(e.target.value)}
        placeholder='mis. "Accepted password", labuser, /etc/passwd' aria-label="Cari di baris log mentah" />
      {value && (
        <button type="button" className="acx-link" onClick={() => setValue('')} aria-label="Hapus pencarian log">Hapus</button>
      )}
    </label>
  );
}
