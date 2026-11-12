import React, { useCallback, useEffect, useState } from 'react';
import Icon from '../../components/Icon';
import { Card, Empty, Notice } from '../../components/ui';
import { useSentinel } from '../../context';
import { Link, navigate, buildUrl } from '../../utils/router';
import { fmtDateTime, fmtNumber } from '../../utils/format';
import { academyApi, errorText, ROLE_LABEL } from '../../utils/academy';
import '../academy.css';
import '../../pages/pages.css';

/* Kelola kelas dan akun (guru dan admin). Guru hanya melihat kelasnya sendiri; admin melihat semua kelas,
   dan mengelola akun guru serta admin. Akun tidak dihapus, hanya dinonaktifkan, agar hasil kerja siswa tetap ada. */

function printSlip() {
  document.body.classList.add('acx-printing');
  const done = () => { document.body.classList.remove('acx-printing'); window.removeEventListener('afterprint', done); };
  window.addEventListener('afterprint', done);
  window.print();
  setTimeout(done, 1500);
}

// Kata sandi awal hanya dikirim server sekali; tampilkan untuk dicatat atau dicetak, lalu tutup.
function CredentialSlip({ title, rows, onClose }) {
  if (!rows?.length) return null;
  return (
    <Card title={title} className="acx-slip" action={
      <div className="page-actions">
        <button type="button" className="sn-btn" onClick={printSlip}><Icon name="printer" size={15} /> Cetak</button>
        <button type="button" className="sn-btn primary" onClick={onClose}><Icon name="check" size={15} /> Selesai</button>
      </div>
    }>
      <Notice tone="warn" icon="key">
        Kata sandi awal hanya ditampilkan sekali. Bagikan ke pemiliknya; mereka wajib menggantinya saat login pertama.
      </Notice>
      <div className="acx-print">
        <div className="acx-print-head">SENTINEL for School · {title}</div>
        <table className="sn-table acx-slip-table">
          <thead><tr><th>Nama</th><th>Username</th><th>Kata sandi awal</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.user.id}>
                <td>{r.user.display_name}</td>
                <td className="mono">{r.user.username}</td>
                <td className="mono acx-secret">{r.initial_password}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function StatusTag({ active }) {
  return <span className={`case-status ${active ? 'open' : 'closed'}`}>{active ? 'Aktif' : 'Nonaktif'}</span>;
}

function AccountActions({ account, onSlip, onChanged, setError, self }) {
  if (self) return <span className="acx-help">Akun Anda</span>;
  const reset = async () => {
    if (!window.confirm(`Reset kata sandi ${account.display_name}? Sesi yang sedang terbuka akan diakhiri.`)) return;
    try {
      const r = await academyApi.resetPassword(account.id);
      onSlip([{ user: r.user, initial_password: r.initial_password }]);
      onChanged();
    } catch (err) { setError(errorText(err)); }
  };
  const toggle = async () => {
    const verb = account.active ? 'Nonaktifkan' : 'Aktifkan';
    if (account.active && !window.confirm(`${verb} akun ${account.display_name}? Hasil kerjanya tetap tersimpan.`)) return;
    try { await academyApi.updateUser(account.id, { active: !account.active }); onChanged(); } catch (err) { setError(errorText(err)); }
  };
  return (
    <div className="acx-row-actions">
      <button type="button" className="sn-btn" onClick={reset}><Icon name="key" size={14} /> Reset kata sandi</button>
      <button type="button" className={`sn-btn${account.active ? ' acx-danger' : ''}`} onClick={toggle}>
        {account.active ? 'Nonaktifkan' : 'Aktifkan'}
      </button>
    </div>
  );
}

function ClassOverview({ isAdmin, me }) {
  const [classes, setClasses] = useState(null);
  const [staff, setStaff] = useState([]);
  const [name, setName] = useState('');
  const [teacherId, setTeacherId] = useState('');
  const [staffForm, setStaffForm] = useState({ username: '', display_name: '', role: 'teacher' });
  const [slip, setSlip] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    academyApi.classes().then((r) => setClasses(r.classes)).catch((err) => { setClasses([]); setError(errorText(err)); });
    if (isAdmin) {
      academyApi.users().then((r) => setStaff(r.users.filter((u) => u.role !== 'student'))).catch(() => {});
    }
  }, [isAdmin]);
  useEffect(() => { load(); }, [load]);

  const teachers = staff.filter((u) => u.role === 'teacher' && u.active);

  const createClass = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const payload = { name: name.trim() };
      if (isAdmin && teacherId) payload.teacher_id = Number(teacherId);
      const r = await academyApi.createClass(payload);
      setName('');
      navigate(buildUrl('/classes', { id: r.class.id }));
    } catch (err) { setError(errorText(err, 'Kelas gagal dibuat')); }
  };

  const createStaff = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const r = await academyApi.createUser({ ...staffForm, username: staffForm.username.trim(), display_name: staffForm.display_name.trim() });
      setSlip({ title: `Akun ${ROLE_LABEL[r.user.role].toLowerCase()} baru`, rows: [r] });
      setStaffForm({ username: '', display_name: '', role: staffForm.role });
      load();
    } catch (err) { setError(errorText(err, 'Akun gagal dibuat')); }
  };

  return (
    <>
      <div className="page-intro">
        <div className="page-intro-text">
          {isAdmin
            ? 'Kelola kelas, guru, dan admin SENTINEL for School. Siswa ditambahkan dari halaman masing-masing kelas.'
            : 'Kelas yang Anda ajar. Buka kelas untuk menambah siswa, me-reset kata sandi, atau menonaktifkan akun.'}
        </div>
      </div>
      {error && <Notice tone="warn" icon="alert">{error}</Notice>}
      {slip && <CredentialSlip title={slip.title} rows={slip.rows} onClose={() => setSlip(null)} />}

      <Card title="Kelas" sub={classes ? `${fmtNumber(classes.length)} kelas` : 'Memuat…'}>
        <form className="acx-inline-form" onSubmit={createClass}>
          <input className="sn-input" value={name} maxLength={60} placeholder="Nama kelas baru, mis. XI TJKT 1"
            onChange={(e) => setName(e.target.value)} aria-label="Nama kelas baru" />
          {isAdmin && (
            <select className="sn-input acx-select" value={teacherId} onChange={(e) => setTeacherId(e.target.value)} aria-label="Guru kelas">
              <option value="">Tanpa guru</option>
              {teachers.map((t) => <option key={t.id} value={t.id}>{t.display_name}</option>)}
            </select>
          )}
          <button type="submit" className="sn-btn primary" disabled={!name.trim()}><Icon name="plus" size={15} /> Buat kelas</button>
        </form>
        {classes && classes.length === 0 && (
          <Empty icon="users" title="Belum ada kelas" text="Buat kelas dulu, lalu tambahkan siswa ke dalamnya." />
        )}
        {classes && classes.length > 0 && (
          <div className="sn-table-wrap">
            <table className="sn-table">
              <thead><tr><th>Kelas</th><th>Guru</th><th className="num">Siswa aktif</th><th>Status</th></tr></thead>
              <tbody>
                {classes.map((c) => (
                  <tr key={c.id} className="clickable" tabIndex={0}
                    onClick={() => navigate(buildUrl('/classes', { id: c.id }))}
                    onKeyDown={(e) => { if (e.key === 'Enter') navigate(buildUrl('/classes', { id: c.id })); }}>
                    <td className="case-title-cell">{c.name}</td>
                    <td>{c.teacher_name || <span className="acx-help">Belum ada</span>}</td>
                    <td className="num">{fmtNumber(c.active_students)} / {fmtNumber(c.student_count)}</td>
                    <td>{c.archived ? <span className="case-status closed">Arsip</span> : <span className="case-status open">Aktif</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {isAdmin && (
        <Card title="Guru dan admin" sub="Akun staf. Kata sandi awal wajib diganti saat login pertama.">
          <form className="acx-inline-form" onSubmit={createStaff}>
            <input className="sn-input" value={staffForm.username} maxLength={32} placeholder="username"
              onChange={(e) => setStaffForm({ ...staffForm, username: e.target.value })} aria-label="Username staf" />
            <input className="sn-input" value={staffForm.display_name} maxLength={80} placeholder="Nama lengkap"
              onChange={(e) => setStaffForm({ ...staffForm, display_name: e.target.value })} aria-label="Nama lengkap staf" />
            <select className="sn-input acx-select" value={staffForm.role} onChange={(e) => setStaffForm({ ...staffForm, role: e.target.value })} aria-label="Peran">
              <option value="teacher">Guru</option>
              <option value="admin">Administrator</option>
            </select>
            <button type="submit" className="sn-btn primary" disabled={!staffForm.username.trim() || !staffForm.display_name.trim()}>
              <Icon name="plus" size={15} /> Buat akun
            </button>
          </form>
          <div className="sn-table-wrap">
            <table className="sn-table">
              <thead><tr><th>Nama</th><th>Username</th><th>Peran</th><th>Status</th><th>Login terakhir</th><th /></tr></thead>
              <tbody>
                {staff.map((u) => (
                  <tr key={u.id}>
                    <td>{u.display_name}</td>
                    <td className="mono">{u.username}</td>
                    <td>{ROLE_LABEL[u.role]}</td>
                    <td><StatusTag active={u.active} /></td>
                    <td className="mono">{u.last_login_at ? fmtDateTime(u.last_login_at) : '-'}</td>
                    <td><AccountActions account={u} self={u.id === me?.id} setError={setError} onChanged={load}
                      onSlip={(rows) => setSlip({ title: 'Kata sandi baru', rows })} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </>
  );
}

function ClassDetail({ id, me }) {
  const [cls, setCls] = useState(undefined);
  const [students, setStudents] = useState([]);
  const [bulk, setBulk] = useState('');
  const [rowErrors, setRowErrors] = useState([]);
  const [rename, setRename] = useState('');
  const [slip, setSlip] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    academyApi.classes()
      .then((r) => {
        const found = r.classes.find((c) => c.id === id) || null;
        setCls(found);
        if (found) setRename(found.name);
      })
      .catch((err) => { setCls(null); setError(errorText(err)); });
    academyApi.users({ class_id: id }).then((r) => setStudents(r.users)).catch(() => setStudents([]));
  }, [id]);
  useEffect(() => { load(); }, [load]);

  const addStudents = async (e) => {
    e.preventDefault();
    setError('');
    setRowErrors([]);
    setBusy(true);
    try {
      const r = await academyApi.bulkStudents(id, bulk);
      setSlip({ title: `Siswa baru ${cls?.name || ''}`.trim(), rows: r.created });
      setBulk('');
      load();
    } catch (err) {
      setError(errorText(err, 'Siswa gagal ditambahkan'));
      setRowErrors(err?.response?.data?.errors || []);
    } finally {
      setBusy(false);
    }
  };

  const update = async (patch) => {
    setError('');
    try { await academyApi.updateClass(id, patch); load(); } catch (err) { setError(errorText(err)); }
  };

  if (cls === undefined) return <div className="sn-empty"><span className="sn-empty-text">Memuat kelas…</span></div>;
  if (cls === null) {
    return (
      <Empty icon="users" title="Kelas tidak ditemukan" text={error || 'Kelas ini tidak ada atau bukan kelas Anda.'}>
        <Link to="/classes" className="sn-card-link">← Semua kelas</Link>
      </Empty>
    );
  }

  const lines = bulk.split('\n').filter((l) => l.trim() && !l.trim().startsWith('#')).length;

  return (
    <>
      <div className="page-intro">
        <div className="page-intro-text"><Link to="/classes" className="sn-card-link">← Semua kelas</Link></div>
        <div className="page-actions">
          <Link to={buildUrl('/review', { class: id })} className="sn-btn"><Icon name="clipboard" size={15} /> Tinjau hasil kerja kelas</Link>
          <button type="button" className="sn-btn" onClick={() => update({ archived: !cls.archived })}>
            {cls.archived ? 'Aktifkan kelas' : 'Arsipkan kelas'}
          </button>
        </div>
      </div>
      {error && <Notice tone="warn" icon="alert">{error}{rowErrors.length > 0 && (
        <ul className="acx-row-errors">{rowErrors.map((r) => <li key={r.line}>Baris {r.line}: {r.error}</li>)}</ul>
      )}</Notice>}
      {slip && <CredentialSlip title={slip.title} rows={slip.rows} onClose={() => setSlip(null)} />}

      <Card title={cls.name} sub={`Guru: ${cls.teacher_name || 'belum ada'} · ${fmtNumber(cls.active_students)} siswa aktif dari ${fmtNumber(cls.student_count)}`}>
        <form className="acx-inline-form" onSubmit={(e) => { e.preventDefault(); if (rename.trim() && rename !== cls.name) update({ name: rename.trim() }); }}>
          <input className="sn-input" value={rename} maxLength={60} onChange={(e) => setRename(e.target.value)} aria-label="Nama kelas" />
          <button type="submit" className="sn-btn" disabled={!rename.trim() || rename === cls.name}>Ganti nama</button>
        </form>
      </Card>

      <div className="grid-2">
        <Card title="Tambah siswa" sub="Satu siswa per baris: username, Nama Lengkap. Maksimal 100 baris sekali tambah.">
          <form className="acx-bulk" onSubmit={addStudents}>
            <textarea className="sn-input acx-textarea mono" rows={8} value={bulk} onChange={(e) => setBulk(e.target.value)}
              placeholder={'ani.lestari, Ani Lestari\nbudi.santoso, Budi Santoso'} aria-label="Daftar siswa" />
            <div className="acx-help">Username: 3–32 karakter, huruf kecil, angka, titik, garis bawah, atau strip.</div>
            <div>
              <button type="submit" className="sn-btn primary" disabled={busy || lines === 0}>
                <Icon name="plus" size={15} /> {busy ? 'Membuat akun…' : `Tambah ${lines || ''} siswa`}
              </button>
            </div>
          </form>
        </Card>

        <Card title="Cara kerja akun siswa">
          <ul className="acx-steps">
            <li>Setiap siswa mendapat kata sandi awal acak. Cetak atau catat sebelum menutup daftarnya.</li>
            <li>Saat login pertama siswa wajib membuat kata sandi sendiri.</li>
            <li>Lupa kata sandi? Pakai <strong>Reset kata sandi</strong>; workspace siswa tidak terhapus.</li>
            <li>Akun yang dinonaktifkan langsung keluar dari semua sesi, tetapi kasus dan catatannya tetap tersimpan.</li>
          </ul>
        </Card>
      </div>

      <Card title="Siswa" sub={`${fmtNumber(students.length)} akun`}>
        {students.length === 0 ? (
          <Empty icon="users" title="Belum ada siswa" text="Tambahkan siswa lewat formulir di atas." />
        ) : (
          <div className="sn-table-wrap">
            <table className="sn-table">
              <thead><tr><th>Nama</th><th>Username</th><th>Status</th><th>Login terakhir</th><th /></tr></thead>
              <tbody>
                {students.map((s) => (
                  <tr key={s.id}>
                    <td>{s.display_name}{s.must_change_password && <span className="acx-help"> · belum ganti kata sandi</span>}</td>
                    <td className="mono">{s.username}</td>
                    <td><StatusTag active={s.active} /></td>
                    <td className="mono">{s.last_login_at ? fmtDateTime(s.last_login_at) : '-'}</td>
                    <td><AccountActions account={s} self={s.id === me?.id} setError={setError} onChanged={load}
                      onSlip={(rows) => setSlip({ title: 'Kata sandi baru', rows })} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}

export default function Classes() {
  const { query, user } = useSentinel();
  const id = Number(query.id);
  if (Number.isInteger(id) && id > 0) return <ClassDetail id={id} me={user} />;
  return <ClassOverview isAdmin={user?.role === 'admin'} me={user} />;
}
