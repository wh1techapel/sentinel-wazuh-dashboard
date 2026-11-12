"""Uji E2E SENTINEL Academy (tahap 1 dan 2), hanya terhadap stack uji 127.0.0.1:9447 dengan fixture sintetis.
T_MODE=academy          admin membuat guru, guru membuat kelas dan siswa, siswa menyelidiki (triase, kasus, bukti dari
                        Security alerts/Penyerang/MITRE, analisis log, laporan insiden), siswa lain terisolasi, guru
                        meninjau dan memberi umpan balik, siswa membaca umpan balik.
T_MODE=academy-rotated  dijalankan setelah alerts.json diganti (simulasi rotasi Wazuh): bukti, triase, laporan, dan
                        tinjauan guru tetap terbaca dari salinan.
T_MODE=protect          tampilan Protect tetap seperti build -13 dengan kode yang sama."""
import os
import re
import sys
from playwright.sync_api import sync_playwright

BASE = "https://127.0.0.1:9447"
OUT = "/out"
ADMIN_PW = os.environ["T_PW"]
MODE = os.environ.get("T_MODE", "academy")
GURU_PW = "Guru-E2E-kuat-2026"
ANI_PW = "Ani-E2E-kuat-2026"
BUDI_PW = "Budi-E2E-kuat-2026"
CASE2 = "Aktivitas mencurigakan dari 10.99.0.50"
res = []


def nav(page, url):
    """page.goto dengan ulang untuk error jaringan sementara: Chromium (network host) membatalkan navigasi bila
    jaringan Docker baru saja dibuat atau dihapus (net::ERR_NETWORK_CHANGED)."""
    for attempt in range(4):
        try:
            return page.goto(url)
        except Exception as e:  # noqa: BLE001
            if "ERR_NETWORK_CHANGED" not in str(e) or attempt == 3:
                raise
            page.wait_for_timeout(1500)


def check(name, ok, detail=""):
    res.append(bool(ok))
    print(("PASS " if ok else "FAIL ") + name + (f"  [{detail}]" if detail else ""), flush=True)


def login_form(page):
    nav(page, BASE + "/")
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
    nav(page, BASE + path)
    page.wait_for_selector(wait, timeout=20000)
    page.wait_for_timeout(800)


def groups(page):
    return [g.strip().lower() for g in page.locator(".sb-group-label").all_inner_texts()]


def low(page, sel):
    # innerText mengikuti text-transform CSS (label kapital), jadi semua cek teks dibuat tidak peka huruf.
    return page.inner_text(sel).lower()


def path_now(page):
    return page.evaluate("location.pathname + location.search")


def row_chip(page, text):
    """Teks chip triase pada baris alert pertama yang memuat text."""
    return page.locator("tbody tr.log-row", has_text=text).first.locator("td.col-triage").inner_text().strip().lower()


def add_to_case(page, scope_sel, title_contains=None):
    """Buka "Tambah ke kasus" di dalam scope_sel, simpan ke kasus terpilih (atau kasus baru), kembalikan teks toast."""
    page.locator(f"{scope_sel} .atc > button").first.click()
    page.wait_for_selector(".atc-pop", timeout=10000)
    page.wait_for_function("() => !document.querySelector('.atc-pop select').disabled", timeout=10000)
    if title_contains is not None:
        check(f"Judul kasus baru otomatis berisi \"{title_contains}\"", title_contains.lower() in page.input_value(".atc-pop input.sn-input").lower())
    page.get_by_role("button", name="Simpan bukti").click()
    page.wait_for_selector(".atc-done", timeout=15000)
    return low(page, ".atc-done")


# ════════════════════════════════════════════════════════════════════════════
def stage1_accounts(page):
    login_form(page)
    page.wait_for_function("() => (document.querySelector('.lx-sub')?.innerText || '').toLowerCase().includes('for school')", timeout=10000)
    check("Halaman login menyebut SENTINEL for School", "for school" in low(page, ".lx-sub"))
    page.screenshot(path=f"{OUT}/01-login-academy.png")

    login(page, "admin", ADMIN_PW)
    check("Sidebar admin: Pantau, Selidiki, Workspace, Analisis, Kelas, Sistem",
          groups(page) == ["pantau", "selidiki", "workspace", "analisis", "kelas", "sistem"], str(groups(page)))
    check("Penanda Academy di topbar", page.locator(".tb-academy").count() == 1)
    check("JAGAD AI tersedia untuk admin (tombol topbar)", page.locator(".jagad-trigger-btn").count() == 1)
    check("Banner LINGKUNGAN UJI tampil", page.locator(".env-banner").count() == 1)
    check("Link Wazuh dashboard tidak ada di Academy", page.locator("a.sb-item", has_text="Wazuh dashboard").count() == 0)
    check("Peran Administrator di sidebar", "administrator" in low(page, ".sb-user-role"))

    goto(page, "/status", ".acx-stack")
    check("Admin: halaman Status sistem memuat kartu kesehatan",
          page.locator(".sn-card-title", has_text="Replay Engine").count() == 1)

    goto(page, "/classes", ".acx-inline-form")
    page.fill("input[aria-label='Username staf']", "guru.e2e")
    page.fill("input[aria-label='Nama lengkap staf']", "Guru E2E")
    page.select_option("select[aria-label='Peran']", "teacher")
    page.get_by_role("button", name="Buat akun").click()
    page.wait_for_selector(".acx-slip .acx-secret", timeout=10000)
    guru_pw = page.inner_text(".acx-slip .acx-secret").strip()
    check("Admin membuat akun guru; kata sandi awal tampil", re.fullmatch(r"[a-z2-9]{4}-[a-z2-9]{4}", guru_pw) is not None)
    page.get_by_role("button", name="Selesai").click()
    logout(page)

    login(page, "guru.e2e", guru_pw)
    check("Guru wajib mengganti kata sandi awal sebelum masuk", page.locator(".acx-gate").count() == 1)
    change_initial(page, guru_pw, GURU_PW)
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
    page.get_by_role("button", name="Selesai").click()
    logout(page)
    return creds


def stage1_first_case(page, creds):
    login(page, "ani.e2e", creds["ani.e2e"])
    change_initial(page, creds["ani.e2e"], ANI_PW)
    check("Sidebar siswa tanpa grup Kelas", groups(page) == ["pantau", "selidiki", "workspace", "analisis"], str(groups(page)))
    check("JAGAD AI disembunyikan untuk siswa (topbar)", page.locator(".jagad-trigger-btn").count() == 0,
          f"jagad btn={page.locator('.jagad-trigger-btn').count()}")
    page.click(".sb-source-btn")
    page.wait_for_selector(".sb-pop")
    check("Siswa tidak ditawari Demo data", page.locator(".sb-pop-item", has_text="Demo data").count() == 0)
    page.keyboard.press("Escape")

    goto(page, "/alerts?q=brute", "tbody tr.log-row")
    page.locator("tbody tr.log-row", has_text="brute force trying").first.click()
    page.wait_for_selector(".log-detail")
    toast = add_to_case(page, ".ld-actions", "brute force")
    check("Bukti pertama tersimpan dari panel detail alert", "bukti masuk" in toast)
    goto(page, "/alerts?q=authentication%20success", "tbody tr.log-row")
    page.locator("tbody tr.log-row", has_text="authentication success").first.click()
    page.wait_for_selector(".log-detail")
    toast = add_to_case(page, ".ld-actions")
    page.locator(".atc-done a", has_text="Buka kasus").click()
    page.wait_for_selector(".case-view", timeout=10000)
    page.wait_for_timeout(600)
    case1 = re.search(r"id=(\d+)", path_now(page)).group(1)
    rules = page.locator(".ev-item .ev-rule").all_inner_texts()
    check("Kasus 1: 2 bukti urut waktu kejadian", len(rules) == 2 and "5712" in rules[0] and "5715" in rules[1], str(rules))
    page.fill("textarea[aria-label='Catatan baru']", "Penyerang mencoba 8 username lalu berhasil masuk sebagai labuser.")
    page.get_by_role("button", name="Tambah catatan").click()
    page.wait_for_selector(".note-item", timeout=10000)
    page.locator("[aria-label='Penilaian kasus'] button", has_text="True positive").click()
    page.wait_for_timeout(500)
    page.get_by_role("button", name="Tutup kasus").click()
    page.wait_for_timeout(800)
    check("Kasus 1 ditutup", "ditutup" in low(page, ".case-view .case-status"))
    return case1


# ════════════════════════════════════════════════════════════════════════════
def stage2_triage(page):
    goto(page, "/alerts", "tbody tr.log-row")
    check("Kolom Triase muncul di Security alerts", "triase" in low(page, "table.alerts-table thead"))
    check("Bar Triase saya dan pencarian log tampil", page.locator(".tri-bar").count() == 1 and page.locator(".log-search").count() == 1)
    check("Alert yang dijadikan bukti otomatis berstatus Diselidiki", row_chip(page, "brute force trying") == "diselidiki", row_chip(page, "brute force trying"))

    page.locator("tbody tr.log-row", has_text="brute force trying").first.click()
    page.wait_for_selector(".tri-panel")
    page.locator("[aria-label='Status triase'] button", has_text="True positive").click()
    page.wait_for_timeout(700)
    page.fill("input[aria-label='Alasan triase']", "8 username berbeda dalam 2 menit dari satu IP")
    page.locator(".tri-panel .ld-key").click()  # blur: simpan alasan
    page.wait_for_timeout(900)
    check("Triase per alert dari panel detail tersimpan", row_chip(page, "brute force trying") == "tp", row_chip(page, "brute force trying"))
    page.screenshot(path=f"{OUT}/10-triase-panel.png")

    goto(page, "/alerts?log=Accepted%20password", "tbody tr.log-row")
    n = page.locator("tbody tr.log-row").count()
    check("Cari di baris log menemukan login yang berhasil (1 alert)", n == 1 and "authentication success" in low(page, "tbody"), str(n))

    goto(page, "/alerts?ip=203.0.113.77", "tbody tr.log-row")
    n = page.locator("tbody tr.log-row").count()
    page.select_option("select[aria-label='Status triase massal']", "escalated")
    page.get_by_role("button", name="Terapkan").click()
    page.wait_for_timeout(1500)
    chips = [c.strip().lower() for c in page.locator("tbody tr.log-row td.col-triage").all_inner_texts()]
    check(f"Triase massal: {n} alert pemindaian web ditandai Dieskalasi", n == 6 and all(c == "eskalasi" for c in chips), str(chips[:3]))
    check("Status hasil triase massal dilaporkan", "6 alert ditandai" in low(page, ".tri-bulk"))
    page.screenshot(path=f"{OUT}/11-triase-massal.png")

    goto(page, "/alerts?triage=new", ".tri-bar")
    check("Filter triase Baru tidak memuat alert yang sudah ditandai",
          page.locator("tbody tr.log-row", has_text="brute force trying").count() == 0 and page.locator("tbody tr.log-row", has_text="203.0.113.77").count() == 0)


def stage2_investigation_pages(page):
    goto(page, "/attackers?ip=10.99.0.50", ".atk-detail")
    check("Penyerang: ringkasan triase untuk IP terpilih", page.locator(".atk-detail .tri-summary .sn-chip").count() >= 2)
    toast = add_to_case(page, ".atk-actions", "10.99.0.50")
    check("Penyerang: 10 alert IP ditambahkan ke kasus baru sekaligus", "10 bukti masuk" in toast, toast)
    page.screenshot(path=f"{OUT}/12-penyerang-tambah-kasus.png")

    goto(page, "/mitre", ".tech-card")
    card = ".tech-card:has-text('Stored Data Manipulation')"
    check("MITRE ATT&CK: tombol Tambah ke kasus per teknik", page.locator(f"{card} .atc button").count() == 1)
    toast = add_to_case(page, card)
    check("MITRE ATT&CK: alert teknik T1565.001 masuk ke kasus terbuka", "1 bukti masuk" in toast and CASE2.lower()[:20] in toast, toast)

    goto(page, "/agents", ".agent-card")
    check("Agents: tombol Tambah ke kasus per agent", page.locator(".agent-card:has-text('web-01') .atc button").count() == 1)
    check("Agents: tautan Wazuh dashboard tidak ada di Academy", page.locator("a", has_text="Status koneksi di Wazuh").count() == 0)


def stage2_report(page):
    goto(page, "/cases", ".sn-table")
    page.locator("tbody tr", has_text=CASE2).first.click()
    page.wait_for_selector(".case-view", timeout=10000)
    page.wait_for_timeout(600)
    case2 = re.search(r"id=(\d+)", path_now(page)).group(1)
    check("Kasus 2 berisi 11 bukti dari Penyerang dan MITRE", page.locator(".ev-item").count() == 11, str(page.locator(".ev-item").count()))
    check("Referensi Wazuh tiap bukti: masih ada di data yang dimuat", page.locator(".ev-live").count() == 11)

    page.select_option("select[aria-label='Kategori insiden']", "brute_force")
    page.wait_for_timeout(500)
    page.locator("[aria-label='Severity kasus'] button", has_text="High").click()
    page.wait_for_timeout(400)
    page.locator("[aria-label='Penilaian kasus'] button", has_text="True positive").click()
    page.wait_for_timeout(400)
    page.locator("[aria-label='Keyakinan analisis'] button", has_text="Tinggi").click()
    page.wait_for_timeout(400)
    page.fill("textarea[aria-label='Catatan baru']", "Login labuser berhasil setelah 8 percobaan; lanjut sudo dan ubah /etc/passwd.")
    page.get_by_role("button", name="Tambah catatan").click()
    page.wait_for_selector(".note-item", timeout=10000)
    ta = page.locator(".conclusion-form textarea")
    ta.nth(0).fill("Brute force SSH dari 10.99.0.50 ke lab-target berhasil: login labuser diterima, lalu /etc/passwd diubah.")
    ta.nth(1).fill("Akun labuser dikuasai; integritas /etc/passwd di lab-target tidak lagi terjamin.")
    ta.nth(2).fill("Blokir 10.99.0.50, reset kata sandi labuser, pulihkan /etc/passwd, wajibkan login SSH berbasis kunci.")
    page.get_by_role("button", name="Simpan kesimpulan").click()
    page.wait_for_timeout(900)
    ok = page.locator(".chk-list li.ok").count()
    check("Kelengkapan laporan 8/8 setelah semua bagian diisi", ok == 8, f"{ok}/8")
    page.screenshot(path=f"{OUT}/13-kasus-lengkap.png", full_page=True)

    page.get_by_role("link", name="Laporan insiden").click()
    page.wait_for_selector(".ir-doc", timeout=10000)
    page.wait_for_timeout(600)
    doc = low(page, ".ir-doc")
    check("Laporan insiden: bagian ala SOC lengkap",
          all(s in doc for s in ["ringkasan insiden", "cakupan dan indikator", "linimasa", "dampak dan cakupan", "rekomendasi respons", "lampiran bukti"]))
    check("Laporan insiden: indikator dari bukti (IP, akun, berkas, teknik)",
          all(s in doc for s in ["10.99.0.50", "labuser", "root", "/etc/passwd", "t1110", "t1565.001"]))
    rows = page.locator(".ir-timeline tbody tr").count()
    check("Laporan insiden: linimasa memuat 11 alert dan 1 catatan analis", rows == 12, str(rows))
    check("Laporan insiden: referensi arsip Wazuh per bukti", "ossec-alerts-" in doc)
    page.screenshot(path=f"{OUT}/14-laporan-insiden.png", full_page=True)
    return case2


def budi_isolation(page, creds, case1):
    login(page, "budi.e2e", creds["budi.e2e"])
    change_initial(page, creds["budi.e2e"], BUDI_PW)
    goto(page, "/cases", ".sn-card")
    check("Workspace Budi kosong; kasus Ani tidak terlihat", "belum ada kasus" in low(page, ".sn-page"))
    goto(page, f"/cases?id={case1}", ".sn-empty")
    check("Budi tidak bisa membuka kasus Ani lewat URL", "tidak bisa dibuka" in low(page, ".sn-page"))
    goto(page, "/alerts?q=brute", "tbody tr.log-row")
    check("Triase Ani tidak terlihat di workspace Budi (alert yang sama masih Baru)", row_chip(page, "brute force trying") == "baru", row_chip(page, "brute force trying"))
    nav(page, BASE + "/classes")
    page.wait_for_selector(".sn-page", timeout=20000)
    page.wait_for_timeout(1000)
    check("Siswa tidak bisa membuka Kelola kelas", path_now(page) == "/", path_now(page))
    logout(page)


def teacher_review(page):
    login(page, "guru.e2e", GURU_PW)
    goto(page, "/review", ".sn-table")
    page.locator("tbody tr", has_text="XI TJKT E2E").click()
    page.wait_for_selector("tbody tr:has-text('Ani E2E')", timeout=10000)
    nums = [c.strip() for c in page.locator("tbody tr", has_text="Ani E2E").locator("td.num").all_inner_texts()]
    # Triase, Kasus, Terbuka, Ditinjau, Bukti, Catatan
    check("Ringkasan kelas: triase 17, kasus 2 (1 terbuka), bukti 13, catatan 2", nums == ["17", "2", "1", "0", "13", "2"], str(nums))
    page.screenshot(path=f"{OUT}/15-guru-ringkasan-kelas.png")
    page.locator("tbody tr", has_text="Ani E2E").click()
    page.wait_for_selector(".sn-notice", timeout=10000)
    page.wait_for_timeout(500)
    tri = page.locator(".sn-card:has-text('Triase alert') tbody tr").count()
    check("Guru melihat 17 keputusan triase Ani", tri == 17, str(tri))

    page.locator(".sn-page tbody tr", has_text=CASE2).first.click()
    page.wait_for_selector(".case-view", timeout=10000)
    page.wait_for_timeout(600)
    check("Tinjauan guru baca saja: tanpa isian kesimpulan dan catatan bukti",
          page.locator(".case-view .conclusion-form").count() == 0 and page.locator(".case-view .ev-note textarea").count() == 0)
    page.locator("[aria-label='Jenis umpan balik'] button", has_text="Perlu perbaikan").click()
    page.fill("textarea[aria-label='Isi umpan balik']", "Bagus. Tambahkan dari mana penyerang tahu username labuser.")
    page.get_by_role("button", name="Kirim umpan balik").click()
    page.wait_for_selector(".fb-item", timeout=10000)
    page.wait_for_timeout(500)
    check("Umpan balik Perlu perbaikan tersimpan", "perlu perbaikan" in low(page, ".fb-list") and "username labuser" in low(page, ".fb-list"))
    page.screenshot(path=f"{OUT}/16-guru-umpan-balik.png", full_page=True)

    page.get_by_role("link", name="Laporan insiden").click()
    page.wait_for_selector(".ir-doc", timeout=10000)
    check("Guru membuka laporan insiden siswa, termasuk bagian tinjauan", "tinjauan guru" in low(page, ".ir-doc"))

    goto(page, "/review", ".sn-table")
    page.locator("tbody tr", has_text="XI TJKT E2E").click()
    page.wait_for_selector("tbody tr:has-text('Ani E2E')", timeout=10000)
    page.locator("tbody tr", has_text="Ani E2E").click()
    page.wait_for_selector(".sn-notice", timeout=10000)
    page.locator(".sn-page tbody tr", has_text="brute force").first.click()
    page.wait_for_selector(".fb-form", timeout=10000)
    page.locator("[aria-label='Jenis umpan balik'] button", has_text="Disetujui").click()
    page.get_by_role("button", name="Kirim umpan balik").click()
    page.wait_for_selector(".fb-item", timeout=10000)
    check("Kasus 1 disetujui guru (tanpa komentar wajib)", "disetujui" in low(page, ".fb-list"))
    logout(page)


def ani_reads_feedback(page):
    login(page, "ani.e2e", ANI_PW)
    goto(page, "/cases", ".sn-table")
    table = low(page, ".sn-table")
    check("Daftar kasus siswa menampilkan status tinjauan guru", "perlu perbaikan" in table and "disetujui" in table)
    page.locator("tbody tr", has_text=CASE2).first.click()
    page.wait_for_selector(".case-view", timeout=10000)
    page.wait_for_timeout(600)
    check("Siswa membaca umpan balik guru di kasusnya", "username labuser" in low(page, ".fb-list"))
    check("Kasus yang sudah ditinjau tidak bisa dihapus siswa", page.get_by_role("button", name="Hapus kasus").count() == 0)
    check("Siswa tidak bisa menulis umpan balik", page.locator(".fb-form").count() == 0)
    page.screenshot(path=f"{OUT}/17-siswa-baca-umpan-balik.png", full_page=True)
    goto(page, "/history", ".sn-table")
    hist = low(page, ".sn-page")
    check("Riwayat: triase dan bukti massal tercatat", all(x in hist for x in ["menandai triase", "menambah bukti sekaligus", "dieskalasi"]))


def run_academy(page):
    creds = stage1_accounts(page)
    case1 = stage1_first_case(page, creds)
    stage2_triage(page)
    stage2_investigation_pages(page)
    stage2_report(page)
    logout(page)
    budi_isolation(page, creds, case1)
    teacher_review(page)
    ani_reads_feedback(page)


def run_rotated(page):
    login(page, "ani.e2e", ANI_PW)
    goto(page, "/alerts", ".sn-page")
    page.wait_for_timeout(800)
    check("Setelah rotasi: alert lama dari 10.99.0.50 sudah tidak ada di data Wazuh", "10.99.0.50" not in low(page, ".sn-page"))
    goto(page, "/cases", ".sn-table")
    page.locator("tbody tr", has_text=CASE2).first.click()
    page.wait_for_selector(".case-view", timeout=10000)
    page.wait_for_timeout(800)
    check("Setelah rotasi: 11 bukti tetap ada", page.locator(".ev-item").count() == 11)
    check("Setelah rotasi: tiap bukti diberi keterangan jujur (tidak ada di data yang dimuat)", page.locator(".ev-gone").count() == 11)
    page.locator(".ev-log summary").first.click()
    page.wait_for_timeout(300)
    check("Setelah rotasi: baris log asli tetap terbaca dari salinan", "invalid user" in low(page, ".ev-item >> nth=0"))
    page.screenshot(path=f"{OUT}/18-setelah-rotasi-kasus.png", full_page=True)
    page.get_by_role("link", name="Laporan insiden").click()
    page.wait_for_selector(".ir-doc", timeout=10000)
    check("Setelah rotasi: laporan insiden tetap lengkap", page.locator(".ir-timeline tbody tr").count() == 12 and "labuser" in low(page, ".ir-doc"))
    goto(page, "/history", ".sn-table")
    rows = page.locator(".sn-card:has-text('Alert yang sudah saya triase') tbody tr").count()
    check("Setelah rotasi: 17 keputusan triase tetap terbaca dari salinan", rows == 17, str(rows))
    logout(page)
    login(page, "guru.e2e", GURU_PW)
    goto(page, "/review", ".sn-table")
    page.locator("tbody tr", has_text="XI TJKT E2E").click()
    page.wait_for_selector("tbody tr:has-text('Ani E2E')", timeout=10000)
    page.locator("tbody tr", has_text="Ani E2E").click()
    page.wait_for_selector(".sn-notice", timeout=10000)
    page.wait_for_timeout(500)
    check("Setelah rotasi: guru tetap melihat triase dan kasus siswa",
          page.locator(".sn-card:has-text('Triase alert') tbody tr").count() == 17 and CASE2.lower() in low(page, ".sn-page"))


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
    check("Panel detail alert tanpa Tambah ke kasus dan tanpa triase", page.locator(".atc").count() == 0 and page.locator(".tri-panel").count() == 0)
    check("Tabel alert Protect tanpa kolom Triase", "triase" not in low(page, "table.alerts-table thead"))
    check("Tidak ada filter tersimpan, bar triase, atau pencarian log di Protect",
          page.locator(".sq-bar").count() == 0 and page.locator(".tri-bar").count() == 0 and page.locator(".log-search").count() == 0)
    goto(page, "/attackers", ".atk-detail")
    check("Penyerang Protect tanpa tombol kasus dan ringkasan triase", page.locator(".atk-detail .atc").count() == 0 and page.locator(".tri-summary").count() == 0)
    goto(page, "/mitre", ".sn-page")
    check("MITRE Protect tanpa tombol kasus", page.locator(".tech-actions").count() == 0)
    goto(page, "/agents", ".sn-page")
    check("Agents Protect: tautan Wazuh tetap ada, tanpa tombol kasus",
          page.locator("a", has_text="Status koneksi di Wazuh").count() == 1 and page.locator(".agent-card .atc").count() == 0)
    nav(page, BASE + "/cases")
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
    page.on("dialog", lambda d: d.accept())  # konfirmasi tandai massal
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)[:200]))
    try:
        {"academy": run_academy, "academy-rotated": run_rotated, "protect": run_protect}[MODE](page)
    except Exception as e:  # noqa: BLE001 - laporkan langkah yang gagal, simpan tangkapan layar
        check("Langkah E2E selesai tanpa pengecualian", False, f"{type(e).__name__}: {str(e)[:300]}")
        page.screenshot(path=f"{OUT}/zz-gagal-{MODE}.png", full_page=True)
    check("Tidak ada error JavaScript di halaman", not errors, "; ".join(errors[:3]))
    br.close()

passed = sum(res)
print(f"\n{passed}/{len(res)} cek lolos ({MODE})")
sys.exit(0 if passed == len(res) else 1)
