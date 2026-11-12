"""Uji E2E SENTINEL Academy tahap 1, hanya terhadap stack uji 127.0.0.1:9447 dengan fixture sintetis.
T_MODE=academy: admin membuat guru, guru membuat kelas dan siswa, siswa menyelidiki dan menyimpan kasus, siswa lain
terisolasi, guru meninjau. T_MODE=protect: tampilan Protect tetap seperti build -13 dengan kode yang sama."""
import os
import re
import sys
from playwright.sync_api import sync_playwright

BASE = "https://127.0.0.1:9447"
OUT = "/out"
ADMIN_PW = os.environ["T_PW"]
MODE = os.environ.get("T_MODE", "academy")
res = []


def check(name, ok, detail=""):
    res.append(bool(ok))
    print(("PASS " if ok else "FAIL ") + name + (f"  [{detail}]" if detail else ""), flush=True)


def login_form(page):
    page.goto(BASE + "/")
    page.wait_for_selector("input[autocomplete=username]", timeout=30000)


def login(page, username, password):
    login_form(page)
    page.fill("input[autocomplete=username]", username)
    page.fill("input[autocomplete=current-password]", password)
    page.click("button.lx-submit")
    page.wait_for_selector(".sn-sidebar, .acx-gate", timeout=30000)
    page.wait_for_timeout(1200)


def logout(page):
    page.click(".sb-logout")
    page.wait_for_selector("input[autocomplete=username]", timeout=20000)


def change_initial(page, initial, new):
    page.wait_for_selector(".acx-gate", timeout=10000)
    pw = page.locator(".acx-gate input[type=password]")
    pw.nth(0).fill(initial)
    pw.nth(1).fill(new)
    pw.nth(2).fill(new)
    page.get_by_role("button", name="Simpan dan lanjutkan").click()
    page.wait_for_selector(".sn-sidebar", timeout=20000)
    page.wait_for_timeout(1000)


def goto(page, path, wait=".sn-page"):
    page.goto(BASE + path)
    page.wait_for_selector(wait, timeout=20000)
    page.wait_for_timeout(700)


def groups(page):
    return [g.strip().lower() for g in page.locator(".sb-group-label").all_inner_texts()]


def low(page, sel):
    # innerText mengikuti text-transform CSS (label kapital), jadi semua cek teks dibuat tidak peka huruf.
    return page.inner_text(sel).lower()


def path_now(page):
    return page.evaluate("location.pathname + location.search")


def run_academy(page):
    login_form(page)
    page.wait_for_function("() => (document.querySelector('.lx-sub')?.innerText || '').toLowerCase().includes('academy')", timeout=10000)
    check("Halaman login menyebut SENTINEL Academy", "academy" in low(page, ".lx-sub"))
    page.screenshot(path=f"{OUT}/01-login-academy.png")

    # ── Admin ──
    login(page, "admin", ADMIN_PW)
    check("Sidebar admin: Pantau, Selidiki, Workspace, Analisis, Kelas",
          groups(page) == ["pantau", "selidiki", "workspace", "analisis", "kelas"], str(groups(page)))
    check("Penanda Academy di topbar", page.locator(".tb-academy").count() == 1)
    check("Banner LINGKUNGAN UJI tampil", page.locator(".env-banner").count() == 1)
    check("Link Wazuh dashboard tidak ada di Academy", page.locator("a.sb-item", has_text="Wazuh dashboard").count() == 0)
    check("Peran Administrator di sidebar", "administrator" in low(page, ".sb-user-role"))
    page.screenshot(path=f"{OUT}/02-overview-admin.png")

    goto(page, "/classes", ".acx-inline-form")
    page.fill("input[aria-label='Username staf']", "guru.e2e")
    page.fill("input[aria-label='Nama lengkap staf']", "Guru E2E")
    page.select_option("select[aria-label='Peran']", "teacher")
    page.get_by_role("button", name="Buat akun").click()
    page.wait_for_selector(".acx-slip .acx-secret", timeout=10000)
    guru_pw = page.inner_text(".acx-slip .acx-secret").strip()
    check("Admin membuat akun guru; kata sandi awal tampil", re.fullmatch(r"[a-z2-9]{4}-[a-z2-9]{4}", guru_pw) is not None)
    page.screenshot(path=f"{OUT}/03-admin-akun-guru.png", full_page=True)
    page.get_by_role("button", name="Selesai").click()
    logout(page)

    # ── Guru ──
    login(page, "guru.e2e", guru_pw)
    check("Guru wajib mengganti kata sandi awal sebelum masuk", page.locator(".acx-gate").count() == 1)
    page.screenshot(path=f"{OUT}/04-ganti-kata-sandi-awal.png")
    change_initial(page, guru_pw, "Guru-E2E-kuat-2026")
    check("Sidebar guru punya grup Kelas", "kelas" in groups(page), str(groups(page)))

    goto(page, "/classes", ".acx-inline-form")
    page.fill("input[aria-label='Nama kelas baru']", "XI TJKT E2E")
    page.get_by_role("button", name="Buat kelas").click()
    page.wait_for_selector("textarea[aria-label='Daftar siswa']", timeout=10000)
    page.fill("textarea[aria-label='Daftar siswa']", "ani.e2e, Ani E2E\nbudi.e2e, Budi E2E")
    page.get_by_role("button", name=re.compile(r"Tambah 2 siswa")).click()
    page.wait_for_selector(".acx-slip-table tbody tr", timeout=20000)
    creds = {}
    rows = page.locator(".acx-slip-table tbody tr")
    for i in range(rows.count()):
        cells = rows.nth(i).locator("td").all_inner_texts()
        creds[cells[1].strip()] = cells[2].strip()
    check("Guru menambah 2 siswa sekaligus", sorted(creds) == ["ani.e2e", "budi.e2e"], str(sorted(creds)))
    page.screenshot(path=f"{OUT}/05-guru-tambah-siswa.png", full_page=True)
    page.get_by_role("button", name="Selesai").click()
    page.wait_for_timeout(500)
    check("Tabel siswa kelas berisi 2 akun", page.locator(".sn-page .sn-table tbody tr").count() == 2)
    page.click(".sb-source-btn")
    page.wait_for_selector(".sb-pop")
    check("Guru masih bisa memilih Demo data untuk presentasi", page.locator(".sb-pop-item", has_text="Demo data").count() == 1)
    page.keyboard.press("Escape")
    logout(page)

    # ── Siswa A: investigasi ──
    login(page, "ani.e2e", creds["ani.e2e"])
    change_initial(page, creds["ani.e2e"], "Ani-E2E-kuat-2026")
    check("Sidebar siswa tanpa grup Kelas", groups(page) == ["pantau", "selidiki", "workspace", "analisis"], str(groups(page)))
    role = low(page, ".sb-user-role")
    check("Peran dan kelas siswa di sidebar", "siswa" in role and "xi tjkt e2e" in role, role)
    page.click(".sb-source-btn")
    page.wait_for_selector(".sb-pop")
    check("Siswa tidak ditawari Demo data", page.locator(".sb-pop-item", has_text="Demo data").count() == 0)
    page.keyboard.press("Escape")

    goto(page, "/alerts?q=brute", "tbody tr.log-row")
    page.locator("tbody tr.log-row", has_text="brute force").first.click()
    page.wait_for_selector(".log-detail")
    page.click(".atc > button.ld-action")
    page.wait_for_selector(".atc-pop")
    page.wait_for_function("() => !document.querySelector('.atc-pop select').disabled")
    check("Kasus baru dengan judul otomatis dari alert", "brute force" in page.input_value(".atc-pop input.sn-input"))
    page.fill(".atc-pop textarea", "8 kegagalan login dari 10.99.0.50 dalam waktu singkat")
    page.screenshot(path=f"{OUT}/06-tambah-ke-kasus.png")
    page.get_by_role("button", name="Simpan bukti").click()
    page.wait_for_selector(".atc-done", timeout=10000)
    check("Bukti pertama tersimpan", "bukti masuk" in low(page, ".atc-done"))

    goto(page, "/alerts?q=authentication%20success", "tbody tr.log-row")
    page.locator("tbody tr.log-row", has_text="authentication success").first.click()
    page.wait_for_selector(".log-detail")
    page.click(".atc > button.ld-action")
    page.wait_for_function("() => !document.querySelector('.atc-pop select').disabled")
    check("Kasus terbuka dipilih otomatis untuk bukti berikutnya", page.input_value(".atc-pop select") != "new")
    page.get_by_role("button", name="Simpan bukti").click()
    page.wait_for_selector(".atc-done", timeout=10000)
    page.locator(".atc-done a", has_text="Buka kasus").click()
    page.wait_for_selector(".case-view", timeout=10000)
    page.wait_for_timeout(600)
    case_id = re.search(r"id=(\d+)", path_now(page)).group(1)
    rules = page.locator(".ev-item .ev-rule").all_inner_texts()
    check("Kasus berisi 2 bukti, urut waktu kejadian (linimasa)", len(rules) == 2 and "5712" in rules[0] and "5715" in rules[1], str(rules))
    page.locator(".ev-log summary").first.click()
    page.wait_for_timeout(300)
    first = low(page, ".ev-item >> nth=0")
    check("Snapshot bukti memuat baris log asli dan baris korelasi", "invalid user user from 10.99.0.50" in first and "invalid user x from" in first)

    page.fill("textarea[aria-label='Catatan baru']", "Penyerang mencoba 8 username lalu berhasil masuk sebagai labuser.")
    page.get_by_role("button", name="Tambah catatan").click()
    page.wait_for_selector(".note-item", timeout=10000)
    page.locator("[aria-label='Penilaian kasus'] button", has_text="True positive").click()
    page.wait_for_timeout(600)
    ta = page.locator(".conclusion-form textarea")
    ta.nth(0).fill("Brute force SSH dari 10.99.0.50 berhasil: login labuser diterima, lalu /etc/passwd diubah.")
    ta.nth(1).fill("Blokir 10.99.0.50, reset kata sandi labuser, matikan login SSH dengan password.")
    page.get_by_role("button", name="Simpan kesimpulan").click()
    page.wait_for_timeout(700)
    page.get_by_role("button", name="Tutup kasus").click()
    page.wait_for_timeout(900)
    verdict = page.locator("[aria-label='Penilaian kasus'] button", has_text="True positive").get_attribute("aria-checked")
    check("Kasus ditutup dengan penilaian True positive", "ditutup" in low(page, ".case-view .case-status") and verdict == "true")
    page.screenshot(path=f"{OUT}/07-kasus-siswa.png", full_page=True)

    goto(page, "/alerts?q=sshd", ".sq-bar")
    page.get_by_role("button", name="Simpan filter ini").click()
    page.fill("input[aria-label='Nama filter']", "Semua log sshd")
    page.locator(".sq-form").get_by_role("button", name="Simpan").click()
    page.wait_for_selector(".sq-chip", timeout=10000)
    check("Filter tersimpan muncul di Security alerts", "semua log sshd" in low(page, ".sq-bar"))

    goto(page, "/settings", ".set-row")
    page.locator("[aria-label='Zona waktu'] button", has_text="WITA").click()
    page.wait_for_timeout(1800)
    logout(page)
    login(page, "ani.e2e", "Ani-E2E-kuat-2026")
    goto(page, "/settings", ".set-row")
    page.wait_for_timeout(1500)
    wita = page.locator("[aria-label='Zona waktu'] button", has_text="WITA").get_attribute("aria-checked")
    check("Preferensi ikut akun: WITA tetap setelah keluar dan masuk lagi", wita == "true" and "wita" in low(page, ".clock-tz-badge"))
    check("Kartu Akun di Pengaturan", page.locator(".sn-card", has_text="Kata sandi baru").count() == 1)

    goto(page, "/history", ".sn-table")
    hist = low(page, ".sn-page .sn-table")
    check("Riwayat mencatat login, kasus, bukti, dan penutupan",
          all(x in hist for x in ["masuk", "membuat kasus", "menambah bukti", "menutup kasus", "menyimpan filter"]))
    page.screenshot(path=f"{OUT}/08-riwayat.png")
    logout(page)

    # ── Siswa B: isolasi workspace ──
    login(page, "budi.e2e", creds["budi.e2e"])
    change_initial(page, creds["budi.e2e"], "Budi-E2E-kuat-2026")
    goto(page, "/cases", ".sn-card")
    check("Workspace Budi kosong; kasus Ani tidak terlihat", "belum ada kasus" in low(page, ".sn-page"))
    goto(page, f"/cases?id={case_id}", ".sn-empty")
    check("Budi tidak bisa membuka kasus Ani lewat URL", "tidak bisa dibuka" in low(page, ".sn-page"))
    page.goto(BASE + "/classes")
    page.wait_for_selector(".sn-page", timeout=20000)
    page.wait_for_timeout(1000)
    check("Siswa tidak bisa membuka Kelola kelas", path_now(page) == "/", path_now(page))
    logout(page)

    # ── Guru meninjau ──
    login(page, "guru.e2e", "Guru-E2E-kuat-2026")
    goto(page, "/review", ".sn-table")
    page.locator("tbody tr", has_text="XI TJKT E2E").click()
    page.wait_for_selector("tbody tr:has-text('Ani E2E')", timeout=10000)
    nums = [c.strip() for c in page.locator("tbody tr", has_text="Ani E2E").locator("td.num").all_inner_texts()]
    check("Ringkasan kelas: Ani 1 kasus, 0 terbuka, 2 bukti, 1 catatan", nums == ["1", "0", "2", "1"], str(nums))
    page.locator("tbody tr", has_text="Ani E2E").click()
    page.wait_for_selector(".sn-notice", timeout=10000)
    page.locator(".sn-page tbody tr", has_text="brute force").first.click()
    page.wait_for_selector(".case-view", timeout=10000)
    page.wait_for_timeout(600)
    body = low(page, ".sn-page")
    check("Guru melihat kasus Ani dalam mode baca saja",
          "baca saja" in body and page.locator(".case-view textarea").count() == 0 and page.locator(".ev-item").count() == 2)
    check("Kesimpulan siswa terlihat oleh guru", "reset kata sandi labuser" in body)
    page.screenshot(path=f"{OUT}/09-guru-tinjau-kasus.png", full_page=True)


def run_protect(page):
    login_form(page)
    page.wait_for_timeout(1500)
    check("Login Protect tanpa label Academy", "academy" not in low(page, ".lx-sub"))
    login(page, "admin", ADMIN_PW)
    check("Sidebar Protect tetap Pantau, Selidiki, Analisis", groups(page) == ["pantau", "selidiki", "analisis"], str(groups(page)))
    check("Tidak ada penanda Academy", page.locator(".tb-academy").count() == 0)
    check("Link Wazuh dashboard tetap ada", page.locator("a.sb-item", has_text="Wazuh dashboard").count() == 1)
    check("Peran Administrator", "administrator" in low(page, ".sb-user-role"))
    page.screenshot(path=f"{OUT}/p1-overview-protect.png")

    page.click(".sb-source-btn")
    page.wait_for_selector(".sb-pop")
    page.locator(".sb-pop-item", has_text="Demo data").click()
    page.wait_for_selector(".demo-banner:not(.env-banner)", timeout=10000)
    check("Mode Demo tetap tersedia di Protect", "mode demo" in low(page, ".demo-banner:not(.env-banner)"))
    page.get_by_role("button", name="Beralih ke Real alerts").click()
    page.wait_for_timeout(800)

    goto(page, "/alerts", "tbody tr.log-row")
    page.locator("tbody tr.log-row").first.click()
    page.wait_for_selector(".log-detail")
    check("Panel detail alert tanpa tombol Tambah ke kasus", page.locator(".atc").count() == 0)
    check("Tidak ada filter tersimpan di Protect", page.locator(".sq-bar").count() == 0)
    page.goto(BASE + "/cases")
    page.wait_for_selector(".sn-page", timeout=20000)
    page.wait_for_timeout(1000)
    check("Halaman Kasus tidak ada di Protect", path_now(page) == "/", path_now(page))
    goto(page, "/settings", ".set-row")
    s = low(page, ".sn-page")
    check("Pengaturan Protect: kartu Integrasi ada, kartu Akun tidak", "integrasi" in s and "kata sandi baru" not in s)


with sync_playwright() as p:
    br = p.chromium.launch(args=["--force-color-profile=srgb", "--force-device-scale-factor=1"])
    ctx = br.new_context(viewport={"width": 1500, "height": 950}, ignore_https_errors=True, locale="id-ID",
                         timezone_id="Asia/Jakarta", reduced_motion="reduce")
    page = ctx.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)[:200]))
    try:
        run_academy(page) if MODE == "academy" else run_protect(page)
    except Exception as e:  # noqa: BLE001 - laporkan langkah yang gagal, simpan tangkapan layar
        check("Langkah E2E selesai tanpa pengecualian", False, f"{type(e).__name__}: {str(e)[:300]}")
        page.screenshot(path=f"{OUT}/zz-gagal-{MODE}.png", full_page=True)
    check("Tidak ada error JavaScript di halaman", not errors, "; ".join(errors[:3]))
    br.close()

passed = sum(res)
print(f"\n{passed}/{len(res)} cek lolos ({MODE})")
sys.exit(0 if passed == len(res) else 1)
