import React, { useState } from 'react';
import Icon from '../components/Icon';
import { academyApi, errorText } from '../utils/academy';
import './academy.css';

/* Ganti kata sandi akun Academy. Aturan yang sama dengan backend: minimal 8 karakter dan tidak memuat username.
   Sesi di komputer lain diakhiri server setelah berhasil. */
export default function ChangePasswordForm({ user, onDone, submitLabel = 'Simpan kata sandi', currentLabel = 'Kata sandi saat ini' }) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [repeat, setRepeat] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setDone(false);
    if (next.length < 8) { setError('Kata sandi baru minimal 8 karakter'); return; }
    if (user?.username && next.toLowerCase().includes(user.username.toLowerCase())) {
      setError('Kata sandi baru tidak boleh memuat username');
      return;
    }
    if (next !== repeat) { setError('Ulangi kata sandi baru dengan tepat'); return; }
    setBusy(true);
    setError('');
    try {
      const r = await academyApi.changePassword(current, next);
      setCurrent(''); setNext(''); setRepeat('');
      setDone(true);
      onDone?.(r.user);
    } catch (err) {
      setError(errorText(err, 'Kata sandi gagal diganti'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="acx-pw" onSubmit={submit} noValidate>
      <label className="acx-field">
        <span>{currentLabel}</span>
        <input className="sn-input" type="password" autoComplete="current-password" value={current}
          onChange={(e) => setCurrent(e.target.value)} maxLength={200} required />
      </label>
      <label className="acx-field">
        <span>Kata sandi baru</span>
        <input className="sn-input" type="password" autoComplete="new-password" value={next}
          onChange={(e) => setNext(e.target.value)} maxLength={200} required />
      </label>
      <label className="acx-field">
        <span>Ulangi kata sandi baru</span>
        <input className="sn-input" type="password" autoComplete="new-password" value={repeat}
          onChange={(e) => setRepeat(e.target.value)} maxLength={200} required />
      </label>
      <div className="acx-help">Minimal 8 karakter dan tidak memuat username. Sesi di komputer lain akan diakhiri.</div>
      {error && <div className="set-error" role="alert">{error}</div>}
      {done && <div className="acx-ok" role="status"><Icon name="check" size={14} /> Kata sandi sudah diganti.</div>}
      <div>
        <button type="submit" className="sn-btn primary" disabled={busy || !current || !next || !repeat}>
          <Icon name="lock" size={15} /> {busy ? 'Menyimpan…' : submitLabel}
        </button>
      </div>
    </form>
  );
}
