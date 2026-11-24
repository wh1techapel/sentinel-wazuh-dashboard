"""CP-07 — rekaman nyata SENTINEL build 2e59b5f-13 untuk SENTINEL Solo Commercial (diadaptasi dari perekam V2).

Satu sesi browser yang berkesinambungan pada stack rekam lokal (data demonstrasi, akun "demo"):
login sungguhan → Overview → klik Agents → klik Security alerts → buka detail satu alert → klik JAGAD AI →
Mulai Analisis → chip Risk Score. Semua perpindahan halaman adalah klik mouse nyata pada aplikasi.

Kehalusan gambar: perekam layar headless hanya mampu ±11 frame/detik pada 3200×1800. Karena itu jam halaman
diperlambat K kali selama merekam (seperti kamera high-speed): animasi CSS/WAAPI lewat CDP
Animation.setPlaybackRate, dan jam JavaScript (performance.now, Date, requestAnimationFrame, setTimeout,
setInterval) lewat skrip awal. Input (gerak kursor, ketikan, klik) juga dijalankan K kali lebih lambat, sehingga
dalam "waktu video" (waktu nyata × K) semuanya bergerak dengan kecepatan normal. Logika aplikasi, permintaan ke
backend, dan data tidak diubah.

Tidak ada elemen yang disuntikkan ke halaman: kursor TIDAK digambar di rekaman. Perekam mencatat posisi mouse
dan klik yang sebenarnya (waktu video), lalu Remotion menggambar kursor dari catatan itu. Tidak ada elemen UI
SENTINEL yang ditambahkan atau diubah. Dua pengecualian yang diputuskan pemilik (take 7+): avatar wajah JAGAD tidak
dimuat (aplikasi memakai fallback "AI" bawaan) dan panel lab "Skenario deteksi IoT Shield" disembunyikan dengan CSS.

Jadwal: setiap aksi ditunggu sampai waktu tertentu relatif terhadap momen 'handoff' intro login, supaya klik nyata
jatuh di frame yang direncanakan TIMELINE.json (film_detik = 25,333 + (rekaman_detik - handoff)).

Pemakaian (di image Playwright):  TAKE=take1 python record_v2.py
Keluaran: /out/<TAKE>/frames/*.jpg, /out/<TAKE>/frames.json (stempel waktu, penanda, K, skala)."""
import base64
import json
import math
import os
import random
import time

from playwright.sync_api import sync_playwright

BASE = "https://127.0.0.1:9447"
TAKE = os.environ.get("TAKE", "take1")
OUT = f"/out/{TAKE}"
FRAMES = f"{OUT}/frames"
PW = os.environ["CAP_PW"]
USER = "demo"
W, H, SCALE = 1600, 900, 2.0
H_VIEW = H
K = float(os.environ.get("CAP_K", "0.2"))  # 0.2 = jam halaman 5× lebih lambat selama merekam
STEP_V = 1000 / 60  # langkah gerak kursor dalam waktu video (ms)
random.seed(20261111)

PREFS = """try { if (!sessionStorage.getItem('__cap')) {
  localStorage.setItem('sn_dataSource','real'); localStorage.setItem('sn_agentScope','all'); localStorage.setItem('sn_sidebar','full');
  localStorage.setItem('sn_settings', JSON.stringify({refreshSec:5,hours:6,limit:500,tz:'WIB',wazuhUrl:''}));
  sessionStorage.setItem('__cap','1'); } } catch(e) {}"""

TIME_SHIM = """(() => { const K = %s; if (window.__vt) return; window.__vt = 1;
  const pNow = performance.now.bind(performance); const p0 = pNow(); const d0 = Date.now();
  performance.now = () => p0 + (pNow() - p0) * K;
  const RD = Date; const vnow = () => d0 + (pNow() - p0) * K;
  function VDate(...a) { if (!(this instanceof VDate)) return new RD(vnow()).toString(); return a.length ? new RD(...a) : new RD(vnow()); }
  VDate.prototype = RD.prototype; VDate.now = vnow; VDate.parse = RD.parse; VDate.UTC = RD.UTC;
  Object.setPrototypeOf(VDate, RD); window.Date = VDate;
  const rAF = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (cb) => rAF((t) => cb(p0 + (t - p0) * K));
  const sT = window.setTimeout.bind(window), sI = window.setInterval.bind(window);
  window.setTimeout = (fn, d, ...a) => sT(fn, (+d || 0) / K, ...a);
  window.setInterval = (fn, d, ...a) => sI(fn, (+d || 0) / K, ...a);
})();""" % K

# Gulir halus dalam WAKTU VIDEO. Flag --disable-smooth-scrolling mematikan animasi gulir bawaan Chrome (yang berjalan
# di waktu nyata dan akan tampak 5× terlalu cepat). Pengganti ini meniru gulir halus Chrome (±520 ms, ease-in-out)
# memakai requestAnimationFrame dan performance.now yang sudah diperlambat, untuk scrollIntoView({behavior:'smooth'})
# milik aplikasi dan untuk gulir yang dilakukan "pengguna" di skrip ini. Logika aplikasi tidak berubah.
SMOOTH = """(() => { if (window.__vs) return; window.__vs = 1;
  const ease = (t) => t < .5 ? 4*t*t*t : 1 - Math.pow(-2*t + 2, 3) / 2;
  const scroller = (el) => { let p = el && el.parentElement; while (p) { const cs = getComputedStyle(p);
      if (/(auto|scroll)/.test(cs.overflowY) && p.scrollHeight > p.clientHeight + 1) return p; p = p.parentElement; }
    return document.scrollingElement; };
  window.__scroller = scroller;
  window.__vscrollTo = (sc, top, ms) => new Promise((res) => { const y0 = sc.scrollTop, dy = top - y0, t0 = performance.now();
    const step = () => { const t = Math.min(1, (performance.now() - t0) / ms); sc.scrollTop = y0 + dy * ease(t);
      if (t < 1) requestAnimationFrame(step); else res(); }; requestAnimationFrame(step); });
  const orig = Element.prototype.scrollIntoView;
  Element.prototype.scrollIntoView = function (arg) {
    if (arg && typeof arg === 'object' && arg.behavior === 'smooth') {
      const sc = scroller(this); const r = this.getBoundingClientRect();
      const top0 = sc === document.scrollingElement ? 0 : sc.getBoundingClientRect().top;
      const h = sc === document.scrollingElement ? innerHeight : sc.clientHeight;
      let top = sc.scrollTop + (r.top - top0);
      if (arg.block === 'center') top -= (h - r.height) / 2;
      top = Math.max(0, Math.min(top, sc.scrollHeight - sc.clientHeight));
      window.__vscrollTo(sc, top, 520); return; }
    return orig.apply(this, arguments); };
})();"""


HIDE_SCENARIO = """(() => { const add = () => { if (document.getElementById('__cap_hide_scn')) return;
    const s = document.createElement('style'); s.id = '__cap_hide_scn'; s.textContent = '.scn-panel{display:none !important}';
    (document.head || document.documentElement).appendChild(s); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', add); else add(); })();"""


class Rec:
    def __init__(self, page, cdp):
        self.page, self.cdp = page, cdp
        self.ts, self.marks, self.mouse = [], [], []
        self.x, self.y = 1290.0, 770.0
        self.t_ref = None

    # ── waktu video ──
    def vwait(self, ms):
        if ms > 0:
            self.page.wait_for_timeout(ms / K)

    def vnow(self):
        return (time.time() - self.t_ref) * K if self.t_ref else 0.0

    def mark(self, k, **extra):
        m = {"k": k, "wall": time.time(), "v": round(self.vnow(), 3), **extra}
        self.marks.append(m)
        print(f"{m['v']:7.2f}s  {k}", flush=True)

    # ── screencast ──
    def start(self):
        os.makedirs(FRAMES, exist_ok=True)

        def on(ev):
            with open(os.path.join(FRAMES, f"{len(self.ts):05d}.jpg"), "wb") as f:
                f.write(base64.b64decode(ev["data"]))
            self.ts.append(ev["metadata"]["timestamp"])
            try:
                self.cdp.send("Page.screencastFrameAck", {"sessionId": ev["sessionId"]})
            except Exception:  # noqa: BLE001
                pass

        self.cdp.on("Page.screencastFrame", on)
        self.t_ref = time.time()
        self.cdp.send("Page.startScreencast", {"format": "jpeg", "quality": 92, "maxWidth": int(W * SCALE), "maxHeight": int(H * SCALE), "everyNthFrame": 1})

    def stop(self):
        self.cdp.send("Page.stopScreencast")
        self.page.wait_for_timeout(400)

    # ── input dengan tempo manusia (dalam waktu video) ──
    def glide(self, x, y, dur=600, arc=0.08):
        """Gerak kursor ease-in-out dengan lengkung tipis, 60 langkah per detik waktu video."""
        x0, y0 = self.x, self.y
        dx, dy = x - x0, y - y0
        dist = math.hypot(dx, dy)
        nx, ny = (-dy / dist, dx / dist) if dist > 1 else (0, 0)
        bend = arc * dist * random.choice((-1, 1))
        n = max(2, int(dur / STEP_V))
        start = time.time()
        for i in range(1, n + 1):
            t = i / n
            e = t * t * (3 - 2 * t)  # smoothstep
            off = math.sin(math.pi * t) * bend
            px, py = x0 + dx * e + nx * off, y0 + dy * e + ny * off
            self.page.mouse.move(px, py)
            self.mouse.append([time.time(), round(px, 2), round(py, 2), "m"])
            due = start + (i * STEP_V / 1000) / K
            left = (due - time.time()) * 1000
            if left > 1:
                self.page.wait_for_timeout(left)
        self.x, self.y = x, y

    def to(self, loc, fx=0.5, fy=0.5, dur=600, arc=0.08):
        loc.wait_for(state="visible", timeout=60000)
        b = loc.bounding_box()
        self.glide(b["x"] + b["width"] * fx, b["y"] + b["height"] * fy, dur, arc)

    def click(self):
        self.mouse.append([time.time(), round(self.x, 2), round(self.y, 2), "down"])
        self.page.mouse.down()
        self.vwait(85)
        self.page.mouse.up()
        self.mouse.append([time.time(), round(self.x, 2), round(self.y, 2), "up"])

    def type(self, text, per=110, jitter=0.25):
        for ch in text:
            self.page.keyboard.type(ch)
            self.vwait(per * (1 + random.uniform(-jitter, jitter)))

    def wheel(self, dy_total, dur=1200):
        """Gulir halus: banyak langkah kecil (smooth scrolling browser dimatikan) dengan ease-in-out."""
        n = max(2, int(dur / STEP_V))
        done = 0.0
        start = time.time()
        for i in range(1, n + 1):
            t = i / n
            e = t * t * (3 - 2 * t)
            target = dy_total * e
            step = round(target - done)
            if step:
                self.page.mouse.wheel(0, step)
                done += step
            due = start + (i * STEP_V / 1000) / K
            left = (due - time.time()) * 1000
            if left > 1:
                self.page.wait_for_timeout(left)


    def vscroll(self, loc, dy, dur=1200):
        """Gulir wadah yang memuat elemen `loc` sejauh dy px CSS dalam `dur` ms waktu video (halus, ease-in-out)."""
        h = loc.element_handle()
        self.page.evaluate("([el, dy, ms]) => { const sc = window.__scroller(el); window.__vscrollTo(sc, sc.scrollTop + dy, ms); }", [h, dy, dur])
        self.vwait(dur + 40)

def main(p):
    os.makedirs(OUT, exist_ok=True)
    br = p.chromium.launch(args=["--force-color-profile=srgb", f"--force-device-scale-factor={SCALE}", f"--window-size={W},{H}",
                                 "--disable-smooth-scrolling", "--font-render-hinting=none"])
    ctx = br.new_context(no_viewport=True, ignore_https_errors=True, color_scheme="dark", locale="en-US", timezone_id="Asia/Jakarta")
    ctx.add_init_script(PREFS)
    ctx.add_init_script(TIME_SHIM)
    ctx.add_init_script(SMOOTH)
    # Arah product-first: tanpa wajah di frame mana pun. Avatar JAGAD (`/jagad-face.png`, kepala manusia bergaris
    # scanline) TIDAK dimuat di stack rekam ini, sehingga komponen JAGADAvatar milik aplikasi memakai fallback
    # bawaannya sendiri: badge teks "AI" (JAGAD.js:8-20, onError → .jagad-avatar-fallback). Kode aplikasi tidak
    # diubah; ini kondisi jaringan stack sekali pakai. CAP_JAGAD_FACE=1 untuk merekam avatar asli.
    if os.environ.get("CAP_JAGAD_FACE") != "1":
        ctx.route("**/jagad-face.png", lambda route: route.abort())
    # Keputusan pemilik 11 Nov 2026: tanpa branding IoT Shield. Panel lab "Skenario deteksi IoT Shield" di Overview
    # (ScenarioPanel.js, class .scn-panel) DISEMBUNYIKAN di stack rekam dengan satu aturan CSS. Hanya panel itu yang
    # disembunyikan; tidak ada elemen yang ditambahkan dan logika/data aplikasi tidak berubah. Diungkapkan di
    # PRODUCTION-STATUS.md dan FEATURE-AUDIT.md. CAP_SHOW_SCENARIO=1 untuk merekam panel asli.
    if os.environ.get("CAP_SHOW_SCENARIO") != "1":
        ctx.add_init_script(HIDE_SCENARIO)
    page = ctx.new_page()
    cdp = ctx.new_cdp_session(page)
    cdp.send("Animation.enable")
    cdp.send("Animation.setPlaybackRate", {"playbackRate": K})
    r = Rec(page, cdp)
    try:
        flow(page, cdp, r)
    finally:
        meta = {"timestamps": r.ts, "marks": r.marks, "mouse": r.mouse, "K": K, "scale": SCALE, "viewport": [W, H], "t_ref": r.t_ref,
                "build": "2e59b5f-13", "user": USER}
        with open(f"{OUT}/frames.json", "w") as f:
            json.dump(meta, f)
        print(len(r.ts), "frame", flush=True)
        br.close()


def flow(page, cdp, r):
    side = lambda label: page.locator(".sb-item", has_text=label).first  # noqa: E731
    STORY_IP = "203.0.113.24"
    H = {}

    def at(delta, label):
        """Tunggu sampai handoff + delta (detik waktu video). Jika sudah lewat, catat keterlambatannya."""
        target = H["t"] + delta
        late = r.vnow() - target
        if late > 0.05:
            print(f"  ! {label} terlambat {late:.2f}s", flush=True)
        r.vwait((target - r.vnow()) * 1000)

    # ── PEMANASAN CACHE (tidak direkam) ──
    # Pengguna sungguhan yang sudah pernah membuka dashboard punya tile peta dan gambar di cache browser. Tanpa ini,
    # peta Overview tampil hitam ±1 detik saat pertama dimuat. Login sekali, muat peta, lalu keluar (hapus token).
    page.goto(BASE + "/", wait_until="load")
    page.wait_for_selector(".lx-wrap.lx-phase-form", timeout=180000)
    page.fill("input[autocomplete=username]", USER)
    page.fill("input[autocomplete=current-password]", PW)
    page.click("button.lx-submit")
    page.wait_for_selector(".sn-sidebar", timeout=180000)
    card = page.locator(".sn-card", has_text="IP penyerang teratas").first
    card.scroll_into_view_if_needed()
    try:
        page.wait_for_function("""()=>{const t=[...document.querySelectorAll('.leaflet-tile')];return t.length>4&&t.every(x=>x.classList.contains('leaflet-tile-loaded'))}""", timeout=120000)
    except Exception:  # noqa: BLE001
        print("  ! pemanasan: tile belum lengkap", flush=True)
    page.wait_for_timeout(1500)
    page.evaluate("localStorage.removeItem('sentinel_token'); localStorage.removeItem('sentinel_user');")
    print("  pemanasan cache selesai", flush=True)

    # ── LOGIN ──
    r.start()
    page.goto(BASE + "/", wait_until="commit")
    cdp.send("Animation.setPlaybackRate", {"playbackRate": K})
    r.mark("page_load")
    page.wait_for_selector(".lx-wrap", timeout=60000)
    page.mouse.move(r.x, r.y)
    r.mark("login_intro")
    page.wait_for_selector(".lx-wrap.lx-phase-handoff", timeout=120000)
    H["t"] = r.vnow()
    r.mark("login_handoff")
    page.wait_for_selector(".lx-wrap.lx-phase-form", timeout=120000)
    r.mark("login_form_ready")
    user = page.locator("input[autocomplete=username]")
    at(0.80, "to_user")
    r.to(user, 0.28, 0.5, dur=520)
    r.click()
    r.mark("type_user")
    r.vwait(100)
    r.type(USER, per=120)
    pwd = page.locator("input[autocomplete=current-password]")
    at(2.30, "to_password")
    r.to(pwd, 0.28, 0.5, dur=380, arc=0.03)
    r.click()
    r.mark("type_password")
    r.vwait(100)
    r.type(PW, per=70, jitter=0.3)
    btn = page.locator("button.lx-submit")
    at(4.05, "to_masuk")
    r.to(btn, 0.5, 0.55, dur=480, arc=0.04)
    at(4.67, "click_masuk")
    r.mark("click_masuk")
    r.click()
    page.wait_for_selector(".lx-success", timeout=60000)
    r.mark("login_success")
    page.wait_for_selector(".sn-sidebar", timeout=120000)
    r.mark("dashboard_mount")
    page.wait_for_function("document.querySelectorAll('.sk,.skeleton-row').length===0", timeout=120000)
    r.mark("dashboard_data")
    # Peta Overview menjalankan animasi "blackout" bawaan saat menggambar serangan (±1,2 s setelah dashboard
    # terpasang). Semua aksi berikutnya digeser +1,27 s; edit memotong periode itu sehingga jadwal film tetap sama.
    H["t"] += 1.27

    # ── OVERVIEW ──
    kpis = page.locator(".kpi")
    at(7.30, "to_kpi")
    r.to(kpis.nth(0), 0.45, 0.6, dur=900, arc=0.06)
    r.mark("hover_total")
    r.vwait(700)
    r.to(kpis.nth(1), 0.45, 0.6, dur=520, arc=0.02)
    r.mark("hover_critical")
    card = page.locator(".sn-card", has_text="IP penyerang teratas").first
    bb = card.bounding_box()
    scroll = max(0, int(bb["y"] - 330)) if bb else 760
    at(10.55, "scroll")
    r.mark("scroll_start", px=scroll)
    r.vscroll(card, scroll, dur=2200)
    r.mark("scroll_end")
    try:
        page.wait_for_function("""()=>{const t=[...document.querySelectorAll('.leaflet-tile')];return t.length>4&&t.every(x=>x.classList.contains('leaflet-tile-loaded'))}""", timeout=20000)
        r.mark("map_tiles_loaded")
    except Exception:  # noqa: BLE001
        r.mark("map_tiles_timeout")
    ip_row = card.locator(".bar-row", has_text=STORY_IP).first
    at(13.00, "to_ip")
    r.to(ip_row, 0.30, 0.38, dur=1000, arc=0.06)
    r.mark("hover_ip")
    at(14.67, "click_ip")
    r.mark("click_ip")
    r.click()

    # ── PENYERANG (jejak IP) ──
    page.wait_for_selector(".atk-detail", timeout=60000)
    r.mark("attackers_page")
    det = page.locator(".atk-detail").first
    act = det.locator(".atk-section", has_text="Aktivitas").first
    at(15.90, "to_activity")
    r.to(act, 0.55, 0.62, dur=900, arc=0.05)
    r.mark("hover_activity")
    feed = det.locator(".atk-section", has_text="Event terbaru").first
    at(18.90, "to_feed")
    r.to(feed, 0.42, 0.40, dur=1000, arc=0.05)
    r.mark("hover_feed")
    all_btn = det.locator("a.sn-btn", has_text="Lihat semua alert").first
    at(21.20, "scroll_detail")
    bb = all_btn.bounding_box()
    need = int(bb["y"] + bb["height"] - (H_VIEW - 40)) if bb else 0
    r.mark("scroll_detail", px=need)
    if need > 0:
        r.vscroll(all_btn, need, dur=1100)
    at(22.90, "to_all_alerts")
    r.to(all_btn, 0.45, 0.55, dur=1000, arc=0.05)
    at(24.27, "click_all_alerts")
    r.mark("click_all_alerts")
    r.click()

    # ── SECURITY ALERTS (terfilter IP) ──
    page.wait_for_function("document.querySelectorAll('.skeleton-row').length===0 && document.querySelectorAll('tbody tr.log-row').length>0", timeout=60000)
    r.mark("alerts_page")
    rows = page.locator("tbody tr.log-row")
    crit = page.locator("tbody tr.log-row.sev-critical", has_text="brute force").first
    target = crit if crit.count() else rows.first
    at(25.40, "to_rows")
    r.to(rows.first, 0.30, 0.5, dur=700, arc=0.05)
    r.mark("hover_rows", n=rows.count())
    at(26.40, "to_row")
    r.to(target, 0.40, 0.5, dur=500, arc=0.03)
    at(26.97, "click_row")
    r.mark("click_row", row=target.inner_text()[:160])
    r.click()
    page.wait_for_selector(".log-detail", timeout=60000)
    r.mark("detail_open")
    body = page.locator(".log-detail .ld-body").first
    at(28.40, "to_detail")
    r.to(body, 0.30, 0.22, dur=900, arc=0.05)
    r.mark("detail_read")
    jg = page.locator(".log-detail .ld-action", has_text="Analisis JAGAD").first
    at(30.60, "to_jagad_btn")
    r.to(jg, 0.5, 0.55, dur=900, arc=0.06)
    at(31.67, "click_jagad")
    r.mark("click_jagad")
    r.click()

    # ── JAGAD AI ──
    page.wait_for_selector(".jagad-cta-btn", timeout=60000)
    r.mark("jagad_intro")
    at(32.20, "to_mulai")
    r.to(page.locator(".jagad-cta-btn"), 0.5, 0.55, dur=750, arc=0.05)
    at(33.27, "click_mulai")
    r.mark("click_mulai")
    r.click()
    page.wait_for_selector(".jagad-panel", timeout=60000)
    r.mark("jagad_panel_mount")
    page.wait_for_selector(".jagad-chip", timeout=60000)
    page.wait_for_function("!document.querySelector('.jagad-intro-overlay')", timeout=60000)
    r.mark("jagad_panel_ready")
    # Tunggu animasi spread selesai (panel tampil penuh ±1,5 s setelah terpasang) sebelum interaksi berikutnya,
    # agar edit bisa memotong dari klik "Analisis JAGAD" langsung ke panel yang sudah termuat (intro berwajah dilewati).
    at(35.95, "panel_visible")
    r.mark("panel_visible")
    chip = page.locator(".jagad-chip", has_text="Risk Score").first
    at(36.25, "to_risk")
    r.to(chip, 0.5, 0.5, dur=620, arc=0.05)
    at(36.95, "click_risk")
    r.mark("click_risk")
    r.click()
    page.wait_for_selector(".jagad-typing", timeout=30000)
    r.mark("jagad_typing")
    page.wait_for_function("!document.querySelector('.jagad-typing')", timeout=60000)
    r.mark("jagad_answer")
    at(38.20, "cursor_away")
    r.glide(r.x - 200, r.y - 40, dur=900, arc=0.08)
    chip_t = page.locator(".jagad-chip", has_text="Timeline").first
    at(39.35, "to_timeline")
    r.to(chip_t, 0.5, 0.5, dur=620, arc=0.05)
    at(40.05, "click_timeline")
    r.mark("click_timeline")
    r.click()
    page.wait_for_selector(".jagad-typing", timeout=30000)
    page.wait_for_function("!document.querySelector('.jagad-typing')", timeout=60000)
    r.mark("timeline_answer")
    at(41.30, "cursor_away2")
    r.glide(r.x - 240, r.y + 90, dur=1000, arc=0.08)
    at(47.60, "end")
    r.mark("end")
    r.stop()


with sync_playwright() as pw:
    main(pw)
