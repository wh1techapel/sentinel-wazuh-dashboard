"""Take 9 — rekaman nyata SENTINEL build 2e59b5f-13 untuk iklan 90 detik (60 fps, 4096×2304, jadwal = VO).

Sama dengan perekam take 8 (record.py): satu sesi browser berkesinambungan, klik/ketik nyata, jam halaman diperlambat K kali
(CSS/WAAPI lewat CDP Animation.setPlaybackRate, JS lewat skrip awal), tidak ada elemen yang disuntikkan, kursor digambar
Remotion dari jejak mouse nyata. Pengecualian yang diputuskan pemilik tetap: avatar wajah JAGAD tidak dimuat (fallback "AI"
bawaan) dan panel lab "Skenario deteksi IoT Shield" disembunyikan dengan CSS.

Baru di take 9:
- DPR 2,56 → frame 4096×2304 (UI tetap tajam pada zoom kamera 1,6× di keluaran 2560×1440).
- K default 0,035 (±5,8 frame/s nyata pada 4096×2304 → ±166 frame/s virtual) dan hanya frame pertama per slot 1/60 detik virtual yang disimpan.
- Jadwal dari capture/plan_v90.json (detik FILM, dari waktu kata VO). Ketukan keyboard dan kotak elemen target dicatat.

Pemakaian (image Playwright): TAKE=take9 python record_v90.py
"""
import base64
import json
import math
import os
import random
import time

from playwright.sync_api import sync_playwright

BASE = "https://127.0.0.1:9447"
TAKE = os.environ.get("TAKE", "take9")
OUT = f"/out/{TAKE}"
FRAMES = f"{OUT}/frames"
PW = os.environ["CAP_PW"]
USER = "demo"
W, H, SCALE = 1600, 900, float(os.environ.get("CAP_SCALE", "2.56"))
K = float(os.environ.get("CAP_K", "0.035"))
SLOT_FPS = float(os.environ.get("CAP_SLOT_FPS", "60"))
PLAN = json.load(open("/work/plan_v90.json"))
BLACKOUT = 1.27  # detik animasi blackout peta Overview yang dipotong di edit
STEP_V = 1000 / 60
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

def box(loc):
    try:
        b = loc.bounding_box(timeout=2500)
        return {k: round(v, 1) for k, v in b.items()} if b else None
    except Exception:  # noqa: BLE001
        return None


class Rec:
    def __init__(self, page, cdp):
        self.page, self.cdp = page, cdp
        self.ts, self.marks, self.mouse = [], [], []
        self.x, self.y = 1290.0, 770.0
        self.t_ref = None
        self.first_ts = None
        self.last_slot = -1
        self.seen = 0

    def vwait(self, ms):
        if ms > 0:
            self.page.wait_for_timeout(ms / K)

    def vnow(self):
        return (time.time() - self.t_ref) * K if self.t_ref else 0.0

    def mark(self, k, **extra):
        m = {"k": k, "wall": time.time(), "v": round(self.vnow(), 3), **extra}
        self.marks.append(m)
        print(f"{m['v']:7.2f}s  {k}", flush=True)

    def start(self):
        os.makedirs(FRAMES, exist_ok=True)

        def on(ev):
            ts = ev["metadata"]["timestamp"]
            self.seen += 1
            if self.first_ts is None:
                self.first_ts = ts
            slot = int(math.floor((ts - self.first_ts) * K * SLOT_FPS))
            if slot != self.last_slot:  # simpan frame pertama di setiap slot virtual 1/60 s
                self.last_slot = slot
                with open(os.path.join(FRAMES, f"{len(self.ts):05d}.jpg"), "wb") as f:
                    f.write(base64.b64decode(ev["data"]))
                self.ts.append(ts)
            try:
                self.cdp.send("Page.screencastFrameAck", {"sessionId": ev["sessionId"]})
            except Exception:  # noqa: BLE001
                pass

        self.cdp.on("Page.screencastFrame", on)
        self.t_ref = time.time()
        self.cdp.send("Page.startScreencast", {"format": "jpeg", "quality": 93, "maxWidth": int(W * SCALE), "maxHeight": int(H * SCALE), "everyNthFrame": 1})

    def stop(self):
        self.cdp.send("Page.stopScreencast")
        self.page.wait_for_timeout(400)

    def glide(self, x, y, dur=600, arc=0.08):
        x0, y0 = self.x, self.y
        dx, dy = x - x0, y - y0
        dist = math.hypot(dx, dy)
        nx, ny = (-dy / dist, dx / dist) if dist > 1 else (0, 0)
        bend = arc * dist * random.choice((-1, 1))
        n = max(2, int(dur / STEP_V))
        start = time.time()
        for i in range(1, n + 1):
            t = i / n
            e = t * t * (3 - 2 * t)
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
            self.mouse.append([time.time(), round(self.x, 2), round(self.y, 2), "key"])  # waktu ketukan saja, bukan karakter
            self.vwait(per * (1 + random.uniform(-jitter, jitter)))

    def key(self, name):
        self.page.keyboard.press(name)
        self.mouse.append([time.time(), round(self.x, 2), round(self.y, 2), "key"])

    def vscroll(self, loc, dy, dur=1200):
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
    if os.environ.get("CAP_JAGAD_FACE") != "1":
        ctx.route("**/jagad-face.png", lambda route: route.abort())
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
        meta = {"timestamps": r.ts, "frames_seen": r.seen, "marks": r.marks, "mouse": r.mouse, "K": K, "scale": SCALE, "viewport": [W, H],
                "t_ref": r.t_ref, "slot_fps": SLOT_FPS, "build": "2e59b5f-13", "user": USER, "plan": PLAN}
        with open(f"{OUT}/frames.json", "w") as f:
            json.dump(meta, f)
        print(len(r.ts), "frame disimpan dari", r.seen, flush=True)
        br.close()


def flow(page, cdp, r):
    side = lambda label: page.locator(".sb-item", has_text=label).first  # noqa: E731
    STORY_IP = "203.0.113.24"
    Hh = {}
    J = {}

    def at(film, label):
        """Tunggu sampai waktu video yang memetakan ke detik FILM `film` (sebelum potongan JAGAD)."""
        target = Hh["t"] + (film - PLAN["handoff"])
        late = r.vnow() - target
        if late > 0.05:
            print(f"  ! {label} terlambat {late:.2f}s", flush=True)
        r.vwait((target - r.vnow()) * 1000)

    def atj(film, label):
        """Setelah potongan JAGAD: waktu video = akhir spread panel + (film - film potongan)."""
        target = J["t0"] + (film - PLAN["cut_jagad_film"])
        late = r.vnow() - target
        if late > 0.05:
            print(f"  ! {label} terlambat {late:.2f}s", flush=True)
        r.vwait((target - r.vnow()) * 1000)

    # ── PEMANASAN CACHE (tidak direkam) ──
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
    Hh["t"] = r.vnow()
    r.mark("login_handoff", bbox_intro_logo=box(page.locator(".lx-intro-logo").first))
    page.wait_for_selector(".lx-wrap.lx-phase-form", timeout=120000)
    user = page.locator("input[autocomplete=username]")
    pwd = page.locator("input[autocomplete=current-password]")
    btn = page.locator("button.lx-submit")
    r.mark("login_form_ready", bbox_user=box(user), bbox_pwd=box(pwd), bbox_submit=box(btn), bbox_card=box(page.locator(".lx-card").first),
           bbox_card_logo=box(page.locator(".lx-card-logo").first))
    at(PLAN["to_user"], "to_user")
    r.to(user, 0.28, 0.5, dur=450)
    r.click()
    r.mark("type_user")
    r.vwait(90)
    r.type(USER, per=110)
    at(PLAN["to_password"], "to_password")
    r.to(pwd, 0.28, 0.5, dur=350, arc=0.03)
    r.click()
    r.mark("type_password")
    r.vwait(90)
    r.type(PW, per=58, jitter=0.25)
    at(max(PLAN["to_masuk"], PLAN["handoff"] + (r.vnow() - Hh["t"]) + 0.05), "to_masuk")
    r.to(btn, 0.5, 0.55, dur=450, arc=0.04)
    at(PLAN["click_masuk"], "click_masuk")
    r.mark("click_masuk")
    r.click()
    page.wait_for_selector(".lx-success", timeout=60000)
    r.mark("login_success")
    page.wait_for_selector(".sn-sidebar", timeout=120000)
    r.mark("dashboard_mount")
    page.wait_for_function("document.querySelectorAll('.sk,.skeleton-row').length===0", timeout=120000)
    kpis = page.locator(".kpi")
    r.mark("dashboard_data", bbox_kpi0=box(kpis.nth(0)), bbox_kpi1=box(kpis.nth(1)), bbox_kpi5=box(kpis.nth(5)),
           bbox_live=box(page.locator(".hdr-live-pill").first), bbox_updated=box(page.locator(".tb-updated").first),
           bbox_status=box(page.locator(".sb-status").first), bbox_topbar=box(page.locator(".tb-right").first))
    Hh["t"] += BLACKOUT

    # ── OVERVIEW ──
    at(PLAN["to_kpi"], "to_kpi")
    r.to(kpis.nth(0), 0.45, 0.6, dur=800, arc=0.06)
    r.mark("hover_total")
    at(PLAN["to_kpi2"], "to_kpi2")
    r.to(kpis.nth(1), 0.45, 0.6, dur=450, arc=0.02)
    r.mark("hover_critical")
    live = page.locator(".hdr-live-pill").first
    at(PLAN["to_live"], "to_live")
    r.to(live, 0.5, 0.5, dur=750, arc=0.05)
    r.mark("hover_live", bbox_live=box(live), bbox_updated=box(page.locator(".tb-updated").first))
    card = page.locator(".sn-card", has_text="IP penyerang teratas").first
    bb = card.bounding_box()
    scroll = max(0, int(bb["y"] - 330)) if bb else 760
    at(PLAN["scroll"], "scroll")
    r.mark("scroll_start", px=scroll)
    r.vscroll(card, scroll, dur=2000)
    ip_row = card.locator(".bar-row", has_text=STORY_IP).first
    r.mark("scroll_end", bbox_map=box(page.locator(".leaflet-container").first), bbox_ipcard=box(card), bbox_iprow=box(ip_row),
           bbox_country=box(page.locator(".sn-card", has_text="Negara asal teratas").first))
    try:
        page.wait_for_function("""()=>{const t=[...document.querySelectorAll('.leaflet-tile')];return t.length>4&&t.every(x=>x.classList.contains('leaflet-tile-loaded'))}""", timeout=20000)
        r.mark("map_tiles_loaded")
    except Exception:  # noqa: BLE001
        r.mark("map_tiles_timeout")
    at(PLAN["to_ip"], "to_ip")
    r.to(ip_row, 0.30, 0.38, dur=1050, arc=0.06)
    r.mark("hover_ip", bbox_iprow=box(ip_row))
    at(PLAN["click_ip"], "click_ip")
    r.mark("click_ip")
    r.click()

    # ── PENYERANG ──
    page.wait_for_selector(".atk-detail", timeout=60000)
    det = page.locator(".atk-detail").first
    act = det.locator(".atk-section", has_text="Aktivitas").first
    feed = det.locator(".atk-section", has_text="Event terbaru").first
    r.mark("attackers_page", bbox_detail=box(det), bbox_head=box(det.locator(".atk-head").first), bbox_stats=box(det.locator(".atk-stats").first),
           bbox_activity=box(act), bbox_feed=box(feed))
    at(PLAN["to_activity"], "to_activity")
    r.to(act, 0.55, 0.62, dur=850, arc=0.05)
    r.mark("hover_activity", bbox_activity=box(act))
    at(PLAN["to_feed"], "to_feed")
    r.to(feed, 0.42, 0.30, dur=900, arc=0.05)
    r.mark("hover_feed", bbox_feed=box(feed))
    ev_rows = feed.locator("li, .atk-feed-item, .atk-event").all()
    at(PLAN["to_event"], "to_event")
    if ev_rows:
        r.to(ev_rows[min(1, len(ev_rows) - 1)], 0.40, 0.5, dur=480, arc=0.03)
    r.mark("hover_event", bbox_event=box(ev_rows[min(1, len(ev_rows) - 1)]) if ev_rows else None)
    all_btn = det.locator("a.sn-btn", has_text="Lihat semua alert").first
    at(PLAN["scroll_detail"], "scroll_detail")
    bb = all_btn.bounding_box()
    need = int(bb["y"] + bb["height"] - (H - 40)) if bb else 0
    r.mark("scroll_detail", px=need)
    if need > 0:
        r.vscroll(all_btn, need, dur=1100)
    r.mark("scroll_detail_end", bbox_detail=box(det), bbox_mitre=box(det.locator(".atk-section", has_text="MITRE").first),
           bbox_target=box(det.locator(".atk-section", has_text="Target").first), bbox_all=box(all_btn))
    at(PLAN["to_all_alerts"], "to_all_alerts")
    r.to(all_btn, 0.45, 0.55, dur=900, arc=0.05)
    at(PLAN["click_all_alerts"], "click_all_alerts")
    r.mark("click_all_alerts")
    r.click()

    # ── SECURITY ALERTS ──
    page.wait_for_function("document.querySelectorAll('.skeleton-row').length===0 && document.querySelectorAll('tbody tr.log-row').length>0", timeout=60000)
    search = page.locator("#alerts-search-input")
    r.mark("alerts_page", bbox_search=box(search), bbox_table=box(page.locator("tbody").first),
           bbox_filter=box(page.locator(".filter-bar").first))
    at(PLAN["to_search"], "to_search")
    r.to(search, 0.25, 0.5, dur=650, arc=0.04)
    at(PLAN["click_search"], "click_search")
    r.click()
    r.mark("click_search")
    r.vwait(140)
    r.type(PLAN["search_term"], per=125, jitter=0.2)
    r.mark("typed_search", bbox_suggest=box(page.locator(".search-suggestions").first), bbox_table=box(page.locator("tbody").first))
    at(PLAN["enter"], "enter")
    r.key("Enter")
    r.mark("search_enter")
    rows = page.locator("tbody tr.log-row")
    crit = page.locator("tbody tr.log-row.sev-critical").first
    target = crit if crit.count() else rows.first
    at(PLAN["to_rows"], "to_rows")
    r.to(rows.first, 0.30, 0.5, dur=750, arc=0.05)
    r.mark("hover_rows", n=rows.count(), bbox_rows=box(page.locator("tbody").first))
    at(PLAN["to_row"], "to_row")
    r.to(target, 0.40, 0.5, dur=450, arc=0.03)
    at(PLAN["click_row"], "click_row")
    r.mark("click_row", bbox_row=box(target), row=target.inner_text()[:160])
    r.click()
    page.wait_for_selector(".log-detail", timeout=60000)
    body = page.locator(".log-detail .ld-body").first
    jg = page.locator(".log-detail .ld-action", has_text="Analisis JAGAD").first
    r.mark("detail_open", bbox_detail=box(page.locator(".log-detail").first), bbox_body=box(body), bbox_jagad_btn=box(jg))
    at(PLAN["to_detail"], "to_detail")
    r.to(body, 0.30, 0.22, dur=850, arc=0.05)
    r.mark("detail_read", bbox_body=box(body))
    at(PLAN["to_jagad_btn"], "to_jagad_btn")
    r.to(jg, 0.5, 0.55, dur=850, arc=0.06)
    r.mark("hover_jagad_btn", bbox_jagad_btn=box(jg))
    at(PLAN["click_jagad"], "click_jagad")
    r.mark("click_jagad")
    r.click()

    # ── JAGAD AI (intro + spread dipotong di edit) ──
    page.wait_for_selector(".jagad-cta-btn", timeout=60000)
    r.mark("jagad_intro")
    r.vwait(250)
    r.to(page.locator(".jagad-cta-btn"), 0.5, 0.55, dur=600, arc=0.05)
    r.mark("click_mulai")
    r.click()
    page.wait_for_selector(".jagad-panel", timeout=60000)
    r.mark("jagad_panel_mount")
    J["t0"] = r.vnow() + 2.1  # animasi spread panel selesai (JAGADSpread.js 2 s)
    page.wait_for_selector(".jagad-chip", timeout=60000)
    page.wait_for_function("!document.querySelector('.jagad-intro-overlay')", timeout=60000)
    r.mark("jagad_panel_ready")
    r.vwait(max(0.0, (J["t0"] - r.vnow()) * 1000))
    panel = page.locator(".jagad-panel").first
    chip_r = page.locator(".jagad-chip", has_text="Risk Score").first
    chip_k = page.locator(".jagad-chip", has_text="Saran").first  # chip "◆ Saran" = perintah rekomendasi
    r.mark("panel_visible", bbox_panel=box(panel), bbox_chip_risk=box(chip_r), bbox_chip_reko=box(chip_k))
    atj(PLAN["to_risk"], "to_risk")
    r.to(chip_r, 0.5, 0.5, dur=600, arc=0.05)
    atj(PLAN["click_risk"], "click_risk")
    r.mark("click_risk")
    r.click()
    page.wait_for_selector(".jagad-typing", timeout=30000)
    r.mark("jagad_typing")
    page.wait_for_function("!document.querySelector('.jagad-typing')", timeout=60000)
    r.mark("jagad_answer", bbox_card=box(page.locator(".jagad-data-card").last), bbox_msg=box(page.locator(".jagad-msg").last), bbox_panel=box(panel))
    atj(PLAN["cursor_away"], "cursor_away")
    r.glide(r.x - 220, r.y - 60, dur=900, arc=0.08)
    atj(PLAN["to_reko"], "to_reko")
    r.mark("before_reko", bbox_chip_reko=box(chip_k))
    r.to(chip_k, 0.5, 0.5, dur=650, arc=0.05)
    atj(PLAN["click_reko"], "click_reko")
    r.mark("click_reko")
    r.click()
    page.wait_for_selector(".jagad-typing", timeout=30000)
    page.wait_for_function("!document.querySelector('.jagad-typing')", timeout=60000)
    r.mark("reko_answer", bbox_recs=box(page.locator(".jagad-recs").last), bbox_card=box(page.locator(".jagad-data-card").last),
           bbox_msg=box(page.locator(".jagad-msg").last), bbox_panel=box(panel))
    atj(PLAN["cursor_away2"], "cursor_away2")
    r.glide(r.x - 260, r.y + 80, dur=1000, arc=0.08)
    atj(PLAN["end"], "end")
    r.mark("end")
    r.stop()


with sync_playwright() as pw:
    main(pw)
