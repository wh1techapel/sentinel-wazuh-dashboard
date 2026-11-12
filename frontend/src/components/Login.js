import React, { useState, useEffect, useLayoutEffect, useRef } from 'react';
import axios from 'axios';
import { auth } from '../utils/auth';
import { Wordmark } from './Logo';
import DotMatrixBackground from './DotMatrixBackground';
import './Login.css';

const API_PORT = process.env.REACT_APP_API_PORT || '3001';
// See App.js: REACT_APP_API_BASE overrides the derived base (empty string = same origin).
const API_BASE = process.env.REACT_APP_API_BASE ?? `http://${window.location.hostname}:${API_PORT}`;

/* Kurva gerak Material 3 (emphasized). Masuk = decelerate, keluar = accelerate,
   berpindah tempat (shared element) = emphasized. */
const EASE_EMPHASIZED = 'cubic-bezier(0.2, 0, 0, 1)';

/* Koreografi intro (ms sejak mount). Tiap tahap tumpang-tindih dengan tahap
   sebelumnya (±30–50%) supaya mengalir, bukan berurutan kaku:
     0     perisai tersusun (lihat IntroShield, ±1,6 dtk)
     900   logo "ditulis" dari kiri (1800ms)
     2200  tagline masuk
     3000  serah-terima: perisai & tagline keluar, logo terbang ke kartu (FLIP),
           kartu form muncul dari blur menjadi tajam sedikit setelahnya
     3650  form siap dipakai */
const T_TITLE = 900;
const T_TAG = 2200;
const T_HANDOFF = 3000;
const FLIP_MS = 650;

/* Perisai lencana: bingkai dua nada (sisi kiri terang, kanan gelap — kesan
   faset tanpa gradasi), pelat dalam navy gelap, garis tepi es, dan emblem "S"
   SENTINEL yang digambar seperti ditulis. Semua lapisan memakai SATU bentuk
   (SHIELD) yang diskalakan, jadi selalu sejajar. Urutan gerak (ms):
     0    dua belahan bingkai menyatu dari kiri & kanan (650ms, selisih 80ms)
     380  pelat dalam membesar
     520  garis tepi es tergambar mengelilingi pelat
     760  emblem "S" ditulis
     1500 satu garis pindai menyapu pelat dari atas ke bawah, perisai "mengunci" */
const SHIELD = 'M100 12 C124 26 150 33 178 35 L178 108 C178 162 145 199 100 224 C55 199 22 162 22 108 L22 35 C50 33 76 26 100 12 Z';
const inset = (k) => `translate(100 112) scale(${k}) translate(-100 -112)`;
const EMBLEM = 'M54 13 H24 A9.5 9.5 0 0 0 24 32 H40 A9.5 9.5 0 0 1 40 51 H8';

function IntroShield() {
  return (
    <svg className="lx-shield" viewBox="0 0 200 240" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <clipPath id="lxClipL"><rect x="0" y="0" width="100" height="240" /></clipPath>
        <clipPath id="lxClipR"><rect x="100" y="0" width="100" height="240" /></clipPath>
        <clipPath id="lxClipPlate"><path d={SHIELD} transform={inset(0.74)} /></clipPath>
      </defs>
      <g className="lx-shield-body">
        <g className="lx-half lx-half--l"><path d={SHIELD} fill="#4988C4" clipPath="url(#lxClipL)" /></g>
        <g className="lx-half lx-half--r"><path d={SHIELD} fill="#2B62A8" clipPath="url(#lxClipR)" /></g>
        <g className="lx-plate"><path d={SHIELD} transform={inset(0.74)} fill="#0C2148" /></g>
        <path className="lx-rim" d={SHIELD} transform={inset(0.84)} pathLength="1" />
        <g className="lx-scan-clip" clipPath="url(#lxClipPlate)">
          <rect className="lx-scan" x="0" y="30" width="200" height="2.5" />
        </g>
        <path className="lx-emblem" d={EMBLEM} pathLength="1" transform="translate(100 108) scale(1.2) translate(-31 -32)" />
      </g>
    </svg>
  );
}

const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export default function Login({ onLoginSuccess, mode = 'protect' }) {
  const academy = mode === 'academy';
  // intro → title → tag → handoff → form (lalu shake / success)
  const [phase, setPhase] = useState(() => (reducedMotion() ? 'form' : 'intro'));
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPwd, setShowPwd] = useState(false);
  const [flipDone, setFlipDone] = useState(() => reducedMotion());
  const introLogoRef = useRef(null);
  const cardLogoRef = useRef(null);

  useEffect(() => {
    if (reducedMotion()) return undefined;
    const t = [
      setTimeout(() => setPhase('title'), T_TITLE),
      setTimeout(() => setPhase('tag'), T_TAG),
      setTimeout(() => setPhase('handoff'), T_HANDOFF),
      setTimeout(() => setPhase('form'), T_HANDOFF + FLIP_MS),
    ];
    return () => t.forEach(clearTimeout);
  }, []);

  /* FLIP: logo intro (First) dipindah ke posisi logo di kartu (Last) dengan
     transform saja — satu logo yang sama mengalir ke form, bukan dua logo
     yang muncul bergantian. */
  // Dijalankan sekali saat fase 'handoff'. Animasi TIDAK dibatalkan saat fase
  // berganti (fase 'form' jatuh tepat di akhir animasi) — hanya saat unmount.
  const flipRef = useRef(null);
  useLayoutEffect(() => {
    if (phase !== 'handoff' || flipRef.current) return;
    const from = introLogoRef.current;
    const to = cardLogoRef.current;
    if (!from || !to || !from.animate) { setFlipDone(true); return; }
    const a = from.getBoundingClientRect();
    const b = to.getBoundingClientRect();
    const scale = b.height / a.height;
    const dx = b.left - a.left;
    const dy = b.top - a.top;
    flipRef.current = from.animate(
      [
        { transform: 'translate(0, 0) scale(1)' },
        { transform: `translate(${dx}px, ${dy}px) scale(${scale})` },
      ],
      { duration: FLIP_MS, easing: EASE_EMPHASIZED, fill: 'forwards' }
    );
    flipRef.current.onfinish = () => setFlipDone(true);
  }, [phase]);
  useEffect(() => () => flipRef.current?.cancel(), []);

  const submit = async (e) => {
    e.preventDefault();
    if (!username.trim() || !password) { setError('Username dan password harus diisi'); return; }
    setError(''); setLoading(true);
    try {
      const r = await axios.post(`${API_BASE}/api/auth/login`, { username: username.trim(), password });
      auth.setToken(r.data.token, r.data.user);
      setPhase('success');
      setTimeout(() => onLoginSuccess(), 1400);
    } catch (err) {
      setError(err.response?.data?.error || 'Login gagal. Coba lagi.');
      setPassword('');
      setPhase('shake');
      setTimeout(() => setPhase('form'), 450);
    } finally { setLoading(false); }
  };

  const inIntro = ['intro', 'title', 'tag'].includes(phase);
  const writing = ['title', 'tag', 'handoff'].includes(phase);
  const tagIn = phase === 'tag';
  const cardIn = ['handoff', 'form', 'shake'].includes(phase);

  return (
    <div className={`lx-wrap lx-phase-${phase}`}>
      {/* Latar titik-titik animasi (dari template) + vignette agar form tetap terbaca */}
      <DotMatrixBackground />
      <div className="lx-vignette" aria-hidden="true" />

      {/* ── INTRO: perisai + tagline (logo terpisah supaya bisa terbang ke kartu) ── */}
      <div className={`lx-scene${inIntro ? '' : ' lx-scene--out'}`} aria-hidden="true">
        {!flipDone && (
          <div ref={introLogoRef} className="lx-intro-logo">
            <Wordmark height={46} className={`lx-wordmark${writing ? ' lx-wordmark--in' : ''}`} />
          </div>
        )}
        <IntroShield />
        <div className={`lx-tagline${academy ? ' lx-tagline--brand' : ''}${tagIn ? ' lx-tagline--in' : ''}`}>{academy ? 'for School' : 'Secure Operations Center'}</div>
      </div>

      {/* ── KARTU LOGIN ── */}
      <div className={`lx-card${cardIn ? ' lx-card--in' : ''}${phase === 'shake' ? ' lx-card--shake' : ''}${phase === 'success' ? ' lx-card--out' : ''}`}>
        <div className="lx-card-head">
          <div ref={cardLogoRef} className={`lx-card-logo${flipDone ? ' lx-card-logo--on' : ''}`}>
            <Wordmark height={30} />
          </div>
          <div className={`lx-sub${academy ? ' lx-sub--brand' : ''}`}>{academy ? 'for School' : 'Secure Operations Center'}</div>
        </div>

        <form className="lx-form" onSubmit={submit} autoComplete="off">
          <label className="lx-field" style={{ '--i': 0 }}>
            <span className="lx-label">Username</span>
            <input
              type="text" value={username} onChange={(e) => setUsername(e.target.value)}
              placeholder={academy ? 'username dari guru' : 'admin'} maxLength="50" autoComplete="username"
              disabled={loading} required
            />
          </label>

          <label className="lx-field" style={{ '--i': 1 }}>
            <span className="lx-label">Password</span>
            <span className="lx-pwd">
              <input
                type={showPwd ? 'text' : 'password'} value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••" maxLength="200" autoComplete="current-password"
                disabled={loading} required
              />
              <button type="button" className="lx-pwd-btn" onClick={() => setShowPwd((v) => !v)}
                aria-label={showPwd ? 'Sembunyikan password' : 'Tampilkan password'}>
                {showPwd ? 'Sembunyikan' : 'Tampilkan'}
              </button>
            </span>
          </label>

          {error && <div className="lx-error" role="alert">{error}</div>}

          <button type="submit" className="lx-submit" disabled={loading} style={{ '--i': 2 }}>
            {loading ? 'Memverifikasi…' : 'Masuk'}
          </button>

          <div className="lx-foot" style={{ '--i': 3 }}>
            <span className="lx-online"><span className="lx-dot" />Sistem online</span>
            <span>{academy ? 'Lupa kata sandi? Minta guru me-reset' : 'Akses tanpa izin dilarang'}</span>
          </div>
        </form>
      </div>

      {/* ── SUKSES ── */}
      {phase === 'success' && (
        <div className="lx-success" role="status">
          <svg viewBox="0 0 100 100" className="lx-suc-icon" aria-hidden="true">
            <circle cx="50" cy="50" r="44" className="lx-suc-circle" />
            <path d="M30 51 L45 65 L71 37" className="lx-suc-tick" />
          </svg>
          <div className="lx-suc-label">Akses diberikan</div>
          <div className="lx-suc-sub">Membuka dashboard…</div>
        </div>
      )}
    </div>
  );
}
