import React from 'react';
import { Wordmark } from '../components/Logo';
import ChangePasswordForm from './ChangePasswordForm';
import { roleLabel } from '../utils/academy';
import './academy.css';

/* Layar wajib saat akun Academy masih memakai kata sandi awal dari guru atau admin (ADR-05).
   Data dashboard belum dimuat sampai kata sandi diganti; server juga menolaknya. */
export default function ForcedPasswordChange({ user, onDone, onLogout }) {
  return (
    <div className="acx-gate">
      <div className="acx-gate-card" role="main">
        <Wordmark height={28} />
        <div className="acx-gate-kicker acx-gate-kicker--brand">for School</div>
        <h1 className="acx-gate-title">Ganti kata sandi awal</h1>
        <p className="acx-gate-text">
          Halo, <strong>{user?.display_name || user?.username}</strong> ({roleLabel(user)}). Akun Anda masih memakai
          kata sandi awal. Buat kata sandi pribadi dulu; setelah itu workspace Anda terbuka.
        </p>
        <ChangePasswordForm user={user} onDone={onDone} currentLabel="Kata sandi awal" submitLabel="Simpan dan lanjutkan" />
        <button type="button" className="acx-link" onClick={onLogout}>Keluar</button>
      </div>
    </div>
  );
}
