"""DSP dasar untuk skor SENTINEL 90 detik: osilator band-limited, envelope, filter (termasuk filter yang bergerak),
panning, reverb konvolusi sintetis, delay, saturasi, limiter true-peak. Semua orisinal (numpy/scipy), tanpa sampel."""
import numpy as np
from scipy.signal import butter, sosfilt, sosfilt_zi, fftconvolve, resample_poly
from scipy.ndimage import minimum_filter1d

SR = 48000
RNG = np.random.default_rng(20261111)


def T(n):
    return np.arange(n) / SR


def ns(sec):
    return int(round(sec * SR))


# ── osilator ──────────────────────────────────────────────────────────────────
def _polyblep(t, dt):
    y = np.zeros_like(t)
    a = t < dt
    x = t[a] / dt[a] if np.ndim(dt) else t[a] / dt
    y[a] = x + x - x * x - 1
    b = t > 1 - dt
    x = (t[b] - 1) / (dt[b] if np.ndim(dt) else dt)
    y[b] = x * x + x + x + 1
    return y


def saw(freq, dur, phase0=None):
    """Gergaji band-limited (polyBLEP). freq boleh array (glide)."""
    n = ns(dur)
    f = np.broadcast_to(np.asarray(freq, float), (n,)) if np.ndim(freq) else np.full(n, float(freq))
    dt = f / SR
    ph = (np.cumsum(dt) + (RNG.random() if phase0 is None else phase0)) % 1.0
    return 2 * ph - 1 - _polyblep(ph, dt)


def sine(freq, dur, phase0=0.0):
    n = ns(dur)
    f = np.broadcast_to(np.asarray(freq, float), (n,)) if np.ndim(freq) else np.full(n, float(freq))
    return np.sin(2 * np.pi * (np.cumsum(f) / SR) + phase0)


def fm(freq, dur, ratio=2.0, index=2.0, idx_decay=0.15, amp_decay=None):
    """FM 2-operator: pluck/bel. index meluruh eksponensial (timbre makin lembut)."""
    n = ns(dur)
    t = T(n)
    I = index * np.exp(-t / idx_decay)
    y = np.sin(2 * np.pi * freq * t + I * np.sin(2 * np.pi * freq * ratio * t))
    if amp_decay:
        y *= np.exp(-t / amp_decay)
    return y


def noise(dur):
    return RNG.standard_normal(ns(dur))


def supersaw(freq, dur, voices=5, detune_cents=14.0, stereo=True):
    """Beberapa gergaji detune (lebar stereo)."""
    n = ns(dur)
    L = np.zeros(n)
    R = np.zeros(n)
    for k in range(voices):
        c = (k - (voices - 1) / 2) / max(1, (voices - 1) / 2) * detune_cents
        x = saw(freq * 2 ** (c / 1200), dur)
        p = (k / max(1, voices - 1)) * 2 - 1 if stereo else 0.0
        gl, gr = pan_gains(p * 0.8)
        L += x * gl
        R += x * gr
    return np.stack([L, R]) / voices


# ── envelope ──────────────────────────────────────────────────────────────────
def adsr(n, a=0.01, d=0.1, s=0.8, r=0.2, hold=None):
    """Envelope ADSR panjang n sampel. hold = durasi sebelum release (default: sampai n - r)."""
    e = np.zeros(n)
    na, nd, nr = max(1, ns(a)), max(1, ns(d)), max(1, ns(r))
    nh = n - nr if hold is None else min(n, ns(hold))
    i = 0
    seg = np.linspace(0, 1, na, endpoint=False)[: max(0, min(na, nh))]
    e[: len(seg)] = seg
    i = len(seg)
    seg = np.linspace(1, s, nd, endpoint=False)[: max(0, nh - i)]
    e[i : i + len(seg)] = seg
    i += len(seg)
    if i < nh:
        e[i:nh] = s
    last = e[nh - 1] if nh > 0 else 0
    rel = last * np.linspace(1, 0, nr) ** 2
    m = min(nr, n - nh)
    e[nh : nh + m] = rel[:m]
    return e


def expdecay(n, tau):
    return np.exp(-T(n) / tau)


def fade(x, fin=0.005, fout=0.02):
    x = x.copy()
    a, b = ns(fin), ns(fout)
    if a:
        x[..., :a] *= np.linspace(0, 1, a)
    if b:
        x[..., -b:] *= np.linspace(1, 0, b)
    return x


# ── filter ────────────────────────────────────────────────────────────────────
def _sos(kind, fc, order=2):
    fc = np.clip(fc, 10, SR / 2 * 0.95)
    return butter(order, fc / (SR / 2), kind, output="sos")


def lp(x, fc, order=2):
    return sosfilt(_sos("low", fc, order), x, axis=-1)


def hp(x, fc, order=2):
    return sosfilt(_sos("high", fc, order), x, axis=-1)


def bp(x, f1, f2, order=2):
    return sosfilt(butter(order, [max(20, f1) / (SR / 2), min(f2, SR / 2 * 0.95) / (SR / 2)], "band", output="sos"), x, axis=-1)


def sweep(x, fc_curve, kind="low", block=256, order=2):
    """Filter yang frekuensinya bergerak (fc_curve sepanjang x, Hz). Diproses per blok dengan state berlanjut."""
    mono = x.ndim == 1
    X = x[None] if mono else x
    out = np.zeros_like(X)
    for c in range(X.shape[0]):
        zi = None
        for i in range(0, X.shape[1], block):
            fc = float(np.mean(fc_curve[i : i + block]))
            if kind == "band":
                lo, hi = fc / 1.5, fc * 1.5
                sos = butter(order, [max(20, lo) / (SR / 2), min(hi, SR / 2 * 0.95) / (SR / 2)], "band", output="sos")
            else:
                sos = _sos(kind, fc, order)
            if zi is None:
                zi = sosfilt_zi(sos) * 0.0
            y, zi = sosfilt(sos, X[c, i : i + block], zi=zi)
            out[c, i : i + block] = y
    return out[0] if mono else out


# ── ruang dan stereo ──────────────────────────────────────────────────────────
def pan_gains(p):
    """Constant-power: p -1 (kiri) .. 1 (kanan)."""
    a = (p + 1) * np.pi / 4
    return np.cos(a), np.sin(a)


def pan(x, p):
    gl, gr = pan_gains(p)
    return np.stack([x * gl, x * gr])


def stereo(x):
    return x if x.ndim == 2 else np.stack([x, x])


def make_ir(rt_low=3.0, rt_mid=2.4, rt_high=1.3, length=4.2, predelay=0.022, seed=7):
    """IR stereo sintetis: noise terdekorrelasi dengan peluruhan berbeda per pita + refleksi awal."""
    g = np.random.default_rng(seed)
    n = ns(length)
    t = T(n)
    out = []
    for ch in range(2):
        nz = g.standard_normal(n)
        lo = lp(nz, 700) * np.exp(-6.91 * t / rt_low)
        mi = bp(nz, 700, 4000) * np.exp(-6.91 * t / rt_mid)
        hi = hp(nz, 4000) * np.exp(-6.91 * t / rt_high)
        ir = lo + mi + 0.6 * hi
        er = np.zeros(n)
        for d, a in ((0.011, 0.5), (0.019, 0.35), (0.027, 0.3), (0.041, 0.22), (0.057, 0.16)):
            er[ns(d + 0.003 * ch)] += a * (1 if g.random() > 0.5 else -1)
        ir = ir * np.clip(t / 0.03, 0, 1) + er
        ir = np.concatenate([np.zeros(ns(predelay)), ir])
        out.append(ir)
    ir = np.stack(out)
    return ir / np.sqrt(np.sum(ir ** 2) / 2)


def reverb(x, ir, wet=0.3):
    X = stereo(x)
    y = np.stack([fftconvolve(X[c], ir[c])[: X.shape[1]] for c in range(2)])
    return y * wet


def delay(x, time, fb=0.35, taps=4, lp_fc=3500, pingpong=True):
    X = stereo(x).copy()
    out = X.copy()
    d = ns(time)
    for k in range(1, taps + 1):
        g = fb ** k
        sh = np.zeros_like(X)
        if d * k < X.shape[1]:
            sh[:, d * k :] = X[:, : -d * k]
        sh = lp(sh, lp_fc * (0.85 ** k))
        if pingpong and k % 2 == 1:
            sh = sh[::-1]
        out += sh * g
    return out


def sat(x, drive=1.5):
    return np.tanh(x * drive) / np.tanh(drive)


# ── penempatan ────────────────────────────────────────────────────────────────
def place(buf, x, at):
    """Tambahkan x (mono/stereo) ke buf stereo (2, N) mulai detik `at`."""
    X = stereo(x)
    i = ns(at)
    if i >= buf.shape[1]:
        return
    j0 = max(0, -i)
    i = max(0, i)
    m = min(buf.shape[1] - i, X.shape[1] - j0)
    if m > 0:
        buf[:, i : i + m] += X[:, j0 : j0 + m]


def db(x):
    return 20 * np.log10(np.maximum(x, 1e-12))


def undb(d):
    return 10 ** (d / 20)


def smooth_curve(times, values, n, kind="linear"):
    """Kurva kontrol sepanjang n sampel dari titik (detik, nilai)."""
    t = T(n)
    return np.interp(t, times, values)


# ── limiter true-peak (look-ahead, 4× oversampling) ──────────────────────────
def tp_limit(x, ceiling_db=-1.2, look=0.004, release=0.09):
    X = stereo(x)
    ceil = undb(ceiling_db)
    up = np.abs(resample_poly(X, 4, 1, axis=1))
    pk = up.reshape(2, -1, 4).max(axis=2).max(axis=0)[: X.shape[1]]
    blk = 48  # 1 ms
    nb = int(np.ceil(len(pk) / blk))
    pkb = np.pad(pk, (0, nb * blk - len(pk))).reshape(nb, blk).max(axis=1)
    need = np.minimum(1.0, ceil / np.maximum(pkb, 1e-9))
    L = max(1, int(look * 1000))
    need = minimum_filter1d(need, size=2 * L + 1, origin=-L)  # lihat ke depan
    g = np.empty(nb)
    cur = 1.0
    rc = np.exp(-1.0 / (release * 1000))
    for k in range(nb):
        cur = need[k] if need[k] < cur else need[k] + (cur - need[k]) * rc
        g[k] = cur
    gb = np.minimum(g, np.concatenate([g[1:], g[-1:]]))
    gs = np.repeat(gb, blk)[: X.shape[1]]
    k = np.ones(blk) / blk
    gs = np.minimum(gs, np.convolve(gs, k, mode="same"))
    y = X * gs
    return np.clip(y, -ceil, ceil), gs
