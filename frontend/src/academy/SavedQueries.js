import React, { useEffect, useMemo, useState } from 'react';
import Icon from '../components/Icon';
import { Link } from '../utils/router';
import { useSentinel } from '../context';
import { academyApi, errorText } from '../utils/academy';
import './academy.css';

// Query aktif tanpa id detail alert, dalam bentuk yang sama dengan yang disimpan server.
export function currentQueryString(query) {
  const sp = new URLSearchParams();
  Object.entries(query || {}).forEach(([k, v]) => { if (k !== 'id' && v) sp.append(k, v); });
  return sp.toString();
}

/* Filter tersimpan milik akun ini (Personal SOC Workspace). Menyimpan kombinasi filter dan pencarian
   Security alerts supaya bisa dipakai lagi di sesi berikutnya. */
export default function SavedQueries({ path = '/alerts' }) {
  const { query } = useSentinel();
  const [list, setList] = useState([]);
  const [naming, setNaming] = useState(false);
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const current = useMemo(() => currentQueryString(query), [query]);

  useEffect(() => {
    let cancelled = false;
    academyApi.queries()
      .then((r) => { if (!cancelled) setList(r.queries.filter((q) => q.path === path)); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [path]);

  const save = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const r = await academyApi.saveQuery({ name: name.trim(), path, query: current });
      setList((l) => [...l, r.query].sort((a, b) => a.name.localeCompare(b.name, 'id')));
      setNaming(false);
      setName('');
    } catch (err) {
      setError(errorText(err, 'Filter gagal disimpan'));
    }
  };

  const remove = async (id) => {
    setError('');
    try {
      await academyApi.deleteQuery(id);
      setList((l) => l.filter((q) => q.id !== id));
    } catch (err) {
      setError(errorText(err, 'Filter gagal dihapus'));
    }
  };

  return (
    <div className="sq-bar">
      <span className="filter-bar-label"><Icon name="bookmark" size={13} /> Filter tersimpan</span>
      {list.length === 0 && !naming && <span className="sq-empty">Belum ada</span>}
      {list.map((q) => (
        <span className={`sn-chip sq-chip${q.query === current ? ' active' : ''}`} key={q.id}>
          <Link to={q.query ? `${q.path}?${q.query}` : q.path}>{q.name}</Link>
          <button type="button" onClick={() => remove(q.id)} aria-label={`Hapus filter ${q.name}`}>
            <Icon name="close" size={11} />
          </button>
        </span>
      ))}
      {naming ? (
        <form className="sq-form" onSubmit={save}>
          <input className="sn-input" autoFocus placeholder="Nama filter" maxLength={60} value={name}
            onChange={(e) => setName(e.target.value)} aria-label="Nama filter" />
          <button type="submit" className="sn-btn primary" disabled={!name.trim()}>Simpan</button>
          <button type="button" className="sn-btn" onClick={() => { setNaming(false); setName(''); }}>Batal</button>
        </form>
      ) : (
        <button type="button" className="sn-btn sq-save" disabled={!current} onClick={() => setNaming(true)}
          title={current ? 'Simpan filter dan pencarian yang sedang aktif' : 'Pasang filter atau pencarian dulu'}>
          <Icon name="plus" size={14} /> Simpan filter ini
        </button>
      )}
      {error && <span className="set-error" role="alert">{error}</span>}
    </div>
  );
}
