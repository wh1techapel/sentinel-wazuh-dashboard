"""Tangkapan layar UI ASLI SENTINEL for School (build academy-4249779) untuk teaser "Coming Soon".
Hanya terhadap stack rekam lokal 127.0.0.1:9449 (compose.yml di folder ini, data demonstrasi, database baru).

Alur:
  1. Seed lewat API yang sama dengan GUI: admin -> guru -> kelas "XI TJKT 1" -> 4 siswa (kata sandi awal diganti).
  2. Setiap siswa menilai alert korelasi brute force SSH (rule 5712) yang SAMA dengan hasil berbeda (triase per workspace).
     Andi menilai lewat GUI (klik nyata "True positive" + catatan), siswa lain lewat API.
  3. Andi menyusun kasus + bukti + laporan; guru memberi umpan balik.
  4. Screenshot 1600x900 CSS px pada DPR 2,4 -> 3840x2160 (tajam sampai zoom 2x di keluaran 1080p) + kotak elemen.
Pemakaian: sudo ./run-py.sh capture.py            (hasil: out/shots/*.png, out/shots/shots.json)
"""
import json
import os
import secrets
import time
from datetime import datetime, timedelta, timezone

from playwright.sync_api import sync_playwright

BASE = "https://127.0.0.1:9449"
OUT = "/out/shots"
ADMIN_PW = os.environ["CAP_PW"]
W, H, SCALE = 1600, 900, 2.4
CLASS = "XI TJKT 1"
TEACHER = ("guru.tjkt", "Sari Wulandari")
STUDENTS = [
    ("andi.pratama", "Andi Pratama"),
    ("bunga.lestari", "Bunga Lestari"),
    ("citra.maharani", "Citra Maharani"),
    ("dimas.saputra", "Dimas Saputra"),
]
PW = {}
SHOTS = {}

PREFS = """try { if (!sessionStorage.getItem('__cap')) {
  localStorage.setItem('sn_sidebar','full');
  localStorage.setItem('sn_settings', JSON.stringify({refreshSec:60,hours:24,limit:1000,tz:'WIB',wazuhUrl:''}));
  sessionStorage.setItem('__cap','1'); } } catch(e) {}"""
# Sama dengan rekaman iklan pertama: panel skenario lab (IoT Shield) disembunyikan; tanpa wajah JAGAD.
HIDE = """(() => { const add = () => { if (document.getElementById('__cap_css')) return;
  const s = document.createElement('style'); s.id = '__cap_css';
  s.textContent = '.scn-panel{display:none !important} *{caret-color:transparent !important} ::-webkit-scrollbar{width:0 !important;height:0 !important}';
  (document.head || document.documentElement).appendChild(s); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', add); else add(); })();"""


def strong_pw():
    return "Sx-" + secrets.token_urlsafe(12) + "-26"


# ── API (endpoint yang sama dengan yang dipakai GUI) ─────────────────────────
class Api:
    def __init__(self, p):
        self.r = p.request.new_context(base_url=BASE, ignore_https_errors=True)

    def call(self, method, path, token=None, body=None, ok=(200, 201, 204)):
        headers = {"Content-Type": "application/json"}
        if token:
            headers["Authorization"] = f"Bearer {token}"
        res = self.r.fetch(path, method=method, headers=headers, data=json.dumps(body) if body is not None else None)
        if res.status not in ok:
            raise RuntimeError(f"{method} {path} -> {res.status}: {res.text()[:300]}")
        return res.json() if res.status != 204 and res.text() else {}

    def login(self, username, password):
        return self.call("POST", "/api/auth/login", body={"username": username, "password": password})["token"]

    def activate(self, username, initial):
        """Login dengan kata sandi awal lalu ganti (wajib ganti saat pertama masuk)."""
        tok = self.login(username, initial)
        new = strong_pw()
        self.call("POST", "/api/auth/password", tok, {"current_password": initial, "new_password": new})
        PW[username] = new
        return self.login(username, new)


def seed(api):
    adm = api.login("admin", ADMIN_PW)
    PW["admin"] = ADMIN_PW
    r = api.call("POST", "/api/academy/users", adm, {"role": "teacher", "username": TEACHER[0], "display_name": TEACHER[1]})
    guru = api.activate(TEACHER[0], r["initial_password"])
    cls = api.call("POST", "/api/academy/classes", guru, {"name": CLASS})["class"]
    text = "\n".join(f"{u}, {n}" for u, n in STUDENTS)
    created = api.call("POST", "/api/academy/users/bulk", guru, {"class_id": cls["id"], "text": text})["created"]
    tok = {}
    ids = {}
    for c in created:
        u = c["user"]["username"]
        ids[u] = c["user"]["id"]
        tok[u] = api.activate(u, c["initial_password"])
    alerts = api.call("GET", "/api/alerts?hours=24&limit=1000", tok["andi.pratama"])["alerts"]
    by_rule = {}
    for a in alerts:
        by_rule.setdefault(str(a.get("rule_id")), []).append(a)
    corr = by_rule["5712"][0]["id"]
    ok = by_rule["5715"][0]["id"]
    sudo = [a for a in by_rule["5402"] if "labuser" in (a.get("full_log") or "")][0]["id"]
    fim = by_rule["550"][0]["id"]
    scan = by_rule["31151"][0]["id"]
    tri = lambda u, ids_, st, note="": api.call("PUT", "/api/workspace/triage", tok[u], {"alert_ids": ids_, "status": st, "note": note, "hours": 24, "limit": 1000})
    # Siswa lain: alert yang SAMA (5712), penilaian berbeda.
    tri("bunga.lestari", [corr], "investigating", "Cek login yang berhasil setelah rangkaian percobaan gagal")
    tri("citra.maharani", [corr], "escalated", "Ada perubahan /etc/passwd setelah login berhasil")
    tri("dimas.saputra", [corr], "false_positive", "Mungkin pengguna lupa username")
    tri("bunga.lestari", [ok], "investigating")
    tri("citra.maharani", [ok, fim], "true_positive")
    tri("citra.maharani", [scan], "investigating")
    # Bunga & Citra juga membuat kasus (ringkasan kelas guru terisi wajar).
    for u, title, evid in (("bunga.lestari", "Login mencurigakan ke lab-target", [corr, ok]), ("citra.maharani", "Perubahan /etc/passwd setelah brute force", [corr, ok, fim])):
        c = api.call("POST", "/api/workspace/cases", tok[u], {"title": title})["case"]
        for aid in evid:
            api.call("POST", f"/api/workspace/cases/{c['id']}/evidence", tok[u], {"alert_id": aid, "note": "", "hours": 24, "limit": 1000})
    return {"tok": tok, "guru": guru, "ids": ids, "cls": cls, "alerts": {"corr": corr, "ok": ok, "sudo": sudo, "fim": fim, "scan": scan}}


def andi_case(api, st):
    """Kasus Andi + bukti + laporan (dipanggil SETELAH tangkapan layar 'sebelum triase')."""
    t = st["tok"]["andi.pratama"]
    a = st["alerts"]
    c = api.call("POST", "/api/workspace/cases", t, {"title": "Brute force SSH dari 10.99.0.50"})["case"]
    notes = {
        a["corr"]: "8 username berbeda dalam 2 menit dari satu IP",
        a["ok"]: "Login labuser berhasil 7 menit setelah percobaan gagal",
        a["sudo"]: "labuser membuka /etc/passwd sebagai root",
        a["fim"]: "Isi /etc/passwd berubah",
    }
    for aid, note in notes.items():
        api.call("POST", f"/api/workspace/cases/{c['id']}/evidence", t, {"alert_id": aid, "note": note, "hours": 24, "limit": 1000})
    api.call("POST", f"/api/workspace/cases/{c['id']}/notes", t, {"body": "Urutan: percobaan login gagal (8 username) -> login berhasil sebagai labuser -> sudo -> /etc/passwd berubah."})
    api.call("PATCH", f"/api/workspace/cases/{c['id']}", t, {
        "severity": "high", "verdict": "true_positive", "category": "brute_force", "confidence": "high",
        "summary": "Host 10.99.0.50 mencoba 8 username tidak dikenal lewat SSH dalam 2 menit, lalu berhasil masuk sebagai labuser dan mengubah /etc/passwd dengan sudo.",
        "impact": "Akun labuser dikuasai dan berkas akun sistem di lab-target berubah.",
        "recommendation": "Ganti kata sandi labuser, periksa /etc/passwd, batasi SSH hanya dari jaringan admin, aktifkan pemblokiran setelah beberapa kali gagal.",
    })
    for aid, stt in ((a["ok"], "true_positive"), (a["sudo"], "true_positive"), (a["fim"], "escalated")):
        api.call("PUT", "/api/workspace/triage", t, {"alert_ids": [aid], "status": stt, "note": "", "hours": 24, "limit": 1000})
    st["andi_case"] = c["id"]
    return c["id"]


# ── browser ──────────────────────────────────────────────────────────────────
def boxes(page, sels):
    out = {}
    for k, sel in sels.items():
        try:
            loc = page.locator(sel).first
            if loc.count() == 0:
                continue
            b = loc.bounding_box(timeout=1500)
            if b:
                out[k] = {"x": round(b["x"], 1), "y": round(b["y"], 1), "w": round(b["width"], 1), "h": round(b["height"], 1)}
        except Exception:  # noqa: BLE001
            pass
    return out


def shot(page, name, sels=None, full=False, settle=900):
    page.wait_for_timeout(settle)
    path = f"{OUT}/{name}.png"
    page.screenshot(path=path, full_page=full, animations="disabled", caret="hide")
    meta = {"file": f"{name}.png", "full": full, "url": page.evaluate("location.pathname + location.search"),
            "scroll": page.evaluate("[scrollX, scrollY]"), "boxes": boxes(page, sels or {})}
    if full:
        meta["page_h"] = page.evaluate("document.documentElement.scrollHeight")
    SHOTS[name] = meta
    print("shot", name, flush=True)


def new_ctx(br, fixed):
    ctx = br.new_context(no_viewport=True, ignore_https_errors=True, color_scheme="dark", locale="id-ID", timezone_id="Asia/Jakarta")
    ctx.add_init_script(PREFS)
    ctx.add_init_script(HIDE)
    ctx.route("**/jagad-face.png", lambda route: route.abort())
    page = ctx.new_page()
    page.clock.set_fixed_time(fixed)
    return ctx, page


def ui_login(page, user):
    page.goto(BASE + "/")
    page.wait_for_selector("input[autocomplete=username]", timeout=30000)
    page.wait_for_function("() => { const b = document.querySelector('button.lx-submit'); return b && getComputedStyle(b).opacity === '1'; }", timeout=20000)
    page.fill("input[autocomplete=username]", user)
    page.fill("input[autocomplete=current-password]", PW[user])
    page.click("button.lx-submit")
    page.wait_for_selector(".sn-sidebar", timeout=30000)
    page.wait_for_timeout(1500)


def goto(page, path, wait=".sn-page"):
    page.goto(BASE + path)
    page.wait_for_selector(wait, timeout=20000)
    page.wait_for_timeout(1200)


ALERT_SELS = {
    "row_corr": "tbody tr.log-row:has-text('brute force trying')",
    "table": "table",
    "kpi": ".kpi-strip, .sn-kpis",
    "sidebar": ".sn-sidebar",
    "brand": ".sb-brand",
    "user": ".sb-user, .sb-foot-user",
    "topbar": ".sn-topbar, .tb",
    "tri_bar": ".tri-bar",
    "log_search": ".log-search",
}
DETAIL_SELS = {
    **ALERT_SELS,
    "detail": ".log-detail",
    "ld_header": ".ld-header",
    "tri_panel": ".tri-panel",
    "tri_seg": ".tri-seg",
    "tri_note": ".tri-note",
    "tri_help": ".tri-panel .acx-help",
    "tri_active": ".tri-seg .seg-btn.active",
    "full_log": ".ld-field:has(.ld-key:text-is('Full Log')), .ld-field:has-text('Full log')",
    "atc": ".log-detail .atc",
}


def filter_ip(page, ip="10.99.0.50"):
    search = page.locator("input[placeholder^='Cari serangan']").first
    search.click()
    search.fill(ip)
    page.wait_for_timeout(700)
    search.press("Escape")
    page.wait_for_timeout(500)
    page.mouse.move(5, 895)
    page.wait_for_timeout(500)


def detail_scroll(page, where):
    page.locator(".log-detail").evaluate("(el, w) => { el.scrollTop = w === 'top' ? 0 : (w === 'end' ? el.scrollHeight : el.querySelector('.ld-field-log').offsetTop - 12); }", where)
    page.wait_for_timeout(500)


def open_corr(page):
    row = page.locator("tbody tr.log-row", has_text="brute force trying").first
    row.scroll_into_view_if_needed()
    row.click()
    page.wait_for_selector(".log-detail", timeout=10000)
    page.wait_for_timeout(900)


def main(p):
    os.makedirs(OUT, exist_ok=True)
    api = Api(p)
    st = seed(api)
    # Jam layar dibekukan SETELAH semua peristiwa seed/kasus (± 7 menit rekam), supaya jam topbar konsisten di semua shot
    # dan tidak lebih awal dari cap waktu kasus/umpan balik.
    fixed = (datetime.now(timezone.utc) + timedelta(minutes=9)).replace(microsecond=0)
    br = p.chromium.launch(args=["--force-color-profile=srgb", f"--force-device-scale-factor={SCALE}", f"--window-size={W},{H}",
                                 "--disable-smooth-scrolling", "--font-render-hinting=none", "--hide-scrollbars"])
    # Login (layar merek "for School"): intro dan kartu.
    ctx, page = new_ctx(br, fixed)
    page.goto(BASE + "/")
    page.wait_for_selector(".lx-tagline--in", timeout=20000)
    page.wait_for_timeout(700)
    shot(page, "login-intro", {"wordmark": ".lx-wordmark", "tagline": ".lx-tagline"}, settle=200)
    page.wait_for_function("() => { const b = document.querySelector('button.lx-submit'); return b && getComputedStyle(b).opacity === '1'; }", timeout=20000)
    shot(page, "login-card", {"card": ".lx-card", "logo": ".lx-card-logo", "sub": ".lx-sub"})
    ctx.close()

    # ── Andi: sebelum triase → klik "True positive" (GUI) ──
    ctx, page = new_ctx(br, fixed)
    ui_login(page, "andi.pratama")
    goto(page, "/alerts")
    shot(page, "andi-alerts", ALERT_SELS)
    filter_ip(page)
    shot(page, "andi-alerts-ip", ALERT_SELS)
    open_corr(page)
    page.mouse.move(5, 895)
    shot(page, "andi-ip-detail-new", {**DETAIL_SELS, "ld_log": ".ld-field-log", "ld_evidence": ".ld-log-evidence"})
    detail_scroll(page, "log")
    shot(page, "andi-ip-detail-log", {**DETAIL_SELS, "ld_log": ".ld-field-log", "ld_evidence": ".ld-log-evidence"})
    detail_scroll(page, "end")
    shot(page, "andi-ip-detail-end", {**DETAIL_SELS, "ld_log": ".ld-field-log", "ld_evidence": ".ld-log-evidence"})
    detail_scroll(page, "top")
    page.locator(".tri-seg .seg-btn", has_text="True positive").click()
    page.wait_for_timeout(900)
    page.mouse.move(5, 895)
    shot(page, "andi-ip-detail-tp-empty", {**DETAIL_SELS, "ld_log": ".ld-field-log", "ld_evidence": ".ld-log-evidence"})
    page.locator(".tri-note").click()
    page.locator(".tri-note").type("8 username berbeda dalam 2 menit dari satu IP", delay=20)
    page.locator(".tri-note").press("Enter")
    page.wait_for_timeout(1200)
    page.locator(".tri-note").blur()
    page.mouse.move(5, 895)
    shot(page, "andi-ip-detail-tp", {**DETAIL_SELS, "ld_log": ".ld-field-log", "ld_evidence": ".ld-log-evidence"})
    # Pola: cari di baris log mentah.
    goto(page, "/alerts?log=Invalid%20user")
    shot(page, "andi-logsearch", ALERT_SELS)
    # Bukti: Penyerang 10.99.0.50.
    goto(page, "/attackers?ip=10.99.0.50")
    page.wait_for_selector(".atk-detail", timeout=15000)
    shot(page, "andi-attacker", {"detail": ".atk-detail", "ip": ".atk-ip", "stats": ".atk-stats", "list": ".atk-list",
                                 "activity": ".atk-section:has(.atk-section-title:text-is('Aktivitas'))",
                                 "recent": ".atk-section:has(.atk-section-title:text-is('Event terbaru'))",
                                 "mitre": ".atk-section:has(.atk-section-title:text-is('Teknik MITRE ATT&CK'))",
                                 "triage_ip": ".atk-section:has(.atk-section-title:text-is('Triase saya untuk IP ini'))"})
    shot(page, "andi-attacker-full", {"detail": ".atk-detail"}, full=True)
    ctx.close()

    # ── Kasus + laporan Andi (API), lalu umpan balik guru ──
    cid = andi_case(api, st)
    fb = api.call("POST", f"/api/academy/review/users/{st['ids']['andi.pratama']}/cases/{cid}/feedback", st["guru"],
                  {"kind": "approved", "body": "Urutan bukti runtut dan kesimpulan didukung log. Bagus."})
    did = None
    dcase = api.call("POST", "/api/workspace/cases", st["tok"]["dimas.saputra"], {"title": "Percobaan login SSH gagal"})["case"]
    api.call("POST", f"/api/workspace/cases/{dcase['id']}/evidence", st["tok"]["dimas.saputra"], {"alert_id": st["alerts"]["corr"], "note": "", "hours": 24, "limit": 1000})
    api.call("POST", f"/api/academy/review/users/{st['ids']['dimas.saputra']}/cases/{dcase['id']}/feedback", st["guru"],
             {"kind": "revision", "body": "Periksa lagi: ada login berhasil dari IP yang sama setelah percobaan gagal."})

    ctx, page = new_ctx(br, fixed)
    ui_login(page, "andi.pratama")
    goto(page, "/alerts")
    filter_ip(page)
    open_corr(page)
    page.mouse.move(5, 895)
    shot(page, "andi-ip-detail-final", {**DETAIL_SELS, "ld_log": ".ld-field-log", "ld_evidence": ".ld-log-evidence"})
    goto(page, "/cases")
    shot(page, "andi-cases", {"list": ".sn-page"})
    page.locator("text=Brute force SSH dari 10.99.0.50").first.click()
    page.wait_for_timeout(1500)
    shot(page, "andi-case", {"page": ".sn-page"})
    shot(page, "andi-case-full", {"page": ".sn-page"}, full=True)
    rep = page.locator("button:has-text('Laporan insiden'), a:has-text('Laporan insiden')")
    if rep.count():
        rep.first.click()
        page.wait_for_timeout(1500)
        shot(page, "andi-report", {"report": ".incident-report, .report"})
        shot(page, "andi-report-full", {"report": ".incident-report, .report"}, full=True)
    goto(page, "/history")
    shot(page, "andi-history", {"page": ".sn-page"})

    ctx.close()

    # ── Siswa lain: alert yang sama, Log Detail masing-masing ──
    for u, _ in STUDENTS[1:]:
        ctx, page = new_ctx(br, fixed)
        ui_login(page, u)
        goto(page, "/alerts")
        filter_ip(page)
        open_corr(page)
        page.mouse.move(5, 895)
        shot(page, f"{u.split('.')[0]}-ip-detail", {**DETAIL_SELS, "ld_log": ".ld-field-log", "ld_evidence": ".ld-log-evidence"})
        ctx.close()

    # ── Guru: ringkasan kelas + tinjauan kasus Andi ──
    ctx, page = new_ctx(br, fixed)
    ui_login(page, TEACHER[0])
    goto(page, "/review")
    shot(page, "guru-review", {"page": ".sn-page"})
    try:
        page.locator("tr", has_text=CLASS).first.click()
        page.wait_for_selector("tr:has-text('Andi Pratama')", timeout=15000)
        page.wait_for_timeout(1200)
        shot(page, "guru-class", {"page": ".sn-page", "table": "table", "andi": "tr:has-text('Andi Pratama')"})
        page.locator("tr", has_text="Andi Pratama").first.click()
        page.wait_for_timeout(1800)
        shot(page, "guru-andi", {"page": ".sn-page"})
        page.locator("text=Brute force SSH dari 10.99.0.50").first.click()
        page.wait_for_timeout(1800)
        shot(page, "guru-andi-case", {"page": ".sn-page"})
        shot(page, "guru-andi-case-full", {"page": ".sn-page"}, full=True)
    except Exception as e:  # noqa: BLE001
        print("guru review flow:", e, flush=True)
        shot(page, "guru-review-fallback", {"page": ".sn-page"})
    ctx.close()
    br.close()
    json.dump(PW, open("/out/.pw.json", "w"))
    json.dump({"captured_at": fixed.isoformat(), "viewport": [W, H], "scale": SCALE, "build": "academy-4249779", "shots": SHOTS,
               "users": {u: n for u, n in STUDENTS}, "teacher": TEACHER[1], "class": CLASS, "alerts": st["alerts"]},
              open(f"{OUT}/shots.json", "w"), indent=1)
    print("selesai:", len(SHOTS), "shot", flush=True)


with sync_playwright() as pw:
    main(pw)
