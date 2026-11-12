"""E2E Tahap 3: guru memulai sesi Attack Replay di halaman Latihan, Wazuh Academy membuat alert dari event sintetisnya,
siswa menyelidikinya di Personal SOC Workspace (tahap 1 dan 2), lalu guru meninjau kasus siswa di samping kunci jawaban.

Dijalankan oleh `run-e2e.sh academy-replay` setelah `make-env.sh` (database baru) dan `stack.sh up academy-wazuh`
(Wazuh Academy kosong, Replay Engine mode serve dengan kecepatan "uji"). Nilai sesi (IP penyerang, akun) tidak diketahui
sebelumnya: dibaca dari kunci jawaban yang dibuka guru di GUI, seperti guru di kelas."""
import os
import re
import sys
from playwright.sync_api import sync_playwright

BASE = "https://127.0.0.1:9447"
OUT = "/out"
ADMIN_PW = os.environ["T_PW"]
TARGET = "lab-srv-01"
ADMIN_IP = "10.20.0.5"
SCENARIO = "SSH brute force terhadap server lab"
GURU_PW = "Guru-Replay-kuat-2026"
SARI_PW = "Sari-Replay-kuat-2026"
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


def low(page, sel):
    return page.inner_text(sel).lower()


def login(page, username, password):
    nav(page, BASE + "/")
    page.wait_for_selector("input[autocomplete=username]", timeout=30000)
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


def path_now(page):
    return page.evaluate("location.pathname + location.search")


def sidebar_items(page):
    return [t.strip().lower() for t in page.locator(".sn-sidebar .sb-item").all_inner_texts()]


def detail_field(page, key):
    f = page.locator(".log-detail .ld-field", has=page.locator(".ld-key", has_text=re.compile(f"^{re.escape(key)}$")))
    return f.first.locator(".ld-val").inner_text().strip()


def row_chip(page, text):
    return page.locator("tbody tr.log-row", has_text=text).first.locator("td.col-triage").inner_text().strip().lower()


def add_to_case(page, scope_sel):
    page.locator(f"{scope_sel} .atc > button").first.click()
    page.wait_for_selector(".atc-pop", timeout=10000)
    page.wait_for_function("() => !document.querySelector('.atc-pop select').disabled", timeout=10000)
    page.get_by_role("button", name="Simpan bukti").click()
    page.wait_for_selector(".atc-done", timeout=15000)
    return low(page, ".atc-done")


def truth_dict(page, scope=""):
    return page.evaluate("""(scope) => {
      const out = {};
      const dl = document.querySelector(`${scope} .rpl-truth-list`);
      if (!dl) return out;
      const dts = dl.querySelectorAll('dt');
      dts.forEach((dt) => { out[dt.innerText.trim()] = dt.nextElementSibling ? dt.nextElementSibling.innerText.trim() : ''; });
      return out;
    }""", scope)


def accounts(page):
    login(page, "admin", ADMIN_PW)
    check("Banner menyebut Wazuh Academy sandbox dan replay sintetis", "replay sintetis" in low(page, ".env-banner"))
    goto(page, "/classes", ".acx-inline-form")
    page.fill("input[aria-label='Username staf']", "guru.replay")
    page.fill("input[aria-label='Nama lengkap staf']", "Guru Replay")
    page.select_option("select[aria-label='Peran']", "teacher")
    page.get_by_role("button", name="Buat akun").click()
    page.wait_for_selector(".acx-slip .acx-secret", timeout=10000)
    guru_pw = page.inner_text(".acx-slip .acx-secret").strip()
    page.get_by_role("button", name="Selesai").click()
    logout(page)
    login(page, "guru.replay", guru_pw)
    change_initial(page, guru_pw, GURU_PW)
    goto(page, "/classes", ".acx-inline-form")
    page.fill("input[aria-label='Nama kelas baru']", "XI TJKT Replay")
    page.get_by_role("button", name="Buat kelas").click()
    page.wait_for_selector("textarea[aria-label='Daftar siswa']", timeout=10000)
    page.fill("textarea[aria-label='Daftar siswa']", "sari.e2e, Sari E2E")
    page.get_by_role("button", name=re.compile(r"Tambah 1 siswa")).click()
    page.wait_for_selector(".acx-slip-table tbody tr", timeout=20000)
    cells = page.locator(".acx-slip-table tbody tr").first.locator("td").all_inner_texts()
    page.get_by_role("button", name="Selesai").click()
    return cells[2].strip()


def teacher_runs_session(page):
    """Guru (masih login) memulai sesi, menunggu selesai dan terverifikasi, lalu membuka kunci jawaban."""
    check("Sidebar guru: Latihan di grup Kelas", "latihan" in sidebar_items(page), str(sidebar_items(page)))
    goto(page, "/latihan", ".rpl-scn")
    card = page.locator(".rpl-scn", has_text=SCENARIO)
    check("Pustaka skenario menampilkan SSH brute force dengan tujuan pembelajaran", card.count() == 1 and card.locator(".rpl-goals li").count() >= 3)
    check("Engine dan Wazuh Academy siap (tanpa peringatan)", page.locator(".sn-notice.warn").count() == 0)
    check("Tidak ada isian teks bebas di halaman Latihan", page.locator(".sn-page input[type=text], .sn-page textarea").count() == 0)
    card.locator(".rpl-speeds button", has_text="Uji").click()
    card.get_by_role("button", name="Mulai latihan").click()
    page.wait_for_selector(".sn-notice:has-text('dimulai')", timeout=15000)
    check("Sesi dimulai dari GUI guru", "sesi #1 dimulai" in low(page, ".sn-page"))
    page.wait_for_selector(".rpl-session .rpl-status.st-running", timeout=30000)
    page.wait_for_function("() => /([1-9]\\d*) \\/ 62 event/.test(document.querySelector('.rpl-session')?.innerText || '')", timeout=30000)
    check("Sesi berjalan: progres event dan status Wazuh Academy tampil",
          page.locator(".rpl-progress").count() == 1 and "wazuh academy menerima event" in low(page, ".rpl-session"))
    check("Tombol Mulai terkunci selama sesi kelas ini berjalan", card.get_by_role("button", name="Mulai latihan").is_disabled())
    page.screenshot(path=f"{OUT}/20-latihan-berjalan.png", full_page=True)

    page.wait_for_selector(".rpl-session .rpl-status.st-done", timeout=120000)
    page.wait_for_selector(".rpl-verify-head", timeout=120000)
    head = low(page, ".rpl-verify-head")
    check("Verifikasi engine: 11/11 alert yang diharapkan muncul di Wazuh Academy", "11/11" in head, head)
    check("Riwayat sesi mencatat sesi selesai", page.locator(".sn-table tbody tr", has_text="Selesai").count() == 1)
    check("Tombol Mulai aktif lagi setelah sesi selesai", card.get_by_role("button", name="Mulai latihan").is_enabled())
    page.screenshot(path=f"{OUT}/21-latihan-selesai.png", full_page=True)

    page.get_by_role("button", name="Buka kunci jawaban (hanya guru)").click()
    page.wait_for_selector(".rpl-truth-list", timeout=10000)
    truth = truth_dict(page, ".rpl-session")
    params = {"attacker": truth.get("Penyerang", ""), "victim": truth.get("Akun yang dikuasai", ""),
              "backdoor": truth.get("Akun cadangan penyerang", "")}
    check("Kunci jawaban: penyerang, akun dikuasai, akun cadangan, dan yang tidak terdeteksi",
          re.fullmatch(r"10\.99\.0\.\d{1,3}", params["attacker"]) is not None and params["victim"] and params["backdoor"]
          and "usermod" in truth.get("Tidak terdeteksi Wazuh", ""), str(params))
    page.screenshot(path=f"{OUT}/22-latihan-kunci-jawaban.png", full_page=True)
    logout(page)
    return params


def student_investigates(page, sari_initial, p):
    atk, victim, backdoor = p["attacker"], p["victim"], p["backdoor"]
    login(page, "sari.e2e", sari_initial)
    change_initial(page, sari_initial, SARI_PW)
    check("Sidebar siswa tanpa Latihan", "latihan" not in sidebar_items(page))
    nav(page, BASE + "/latihan")
    page.wait_for_selector(".sn-page", timeout=20000)
    page.wait_for_timeout(800)
    check("Siswa tidak bisa membuka halaman Latihan", path_now(page) == "/", path_now(page))

    goto(page, "/alerts?q=followed%20by%20a%20success", "tbody tr.log-row")
    rows = page.locator("tbody tr.log-row", has_text="followed by a success")
    check("Alert korelasi Wazuh 40112 tampil di Security alerts", rows.count() == 1, str(rows.count()))
    rows.first.click()
    page.wait_for_selector(".log-detail")
    check("Detail: agent pelapor adalah host lab virtual", TARGET in detail_field(page, "Agent"), detail_field(page, "Agent"))
    check("Detail: Source IP adalah IP penyerang sesi ini", atk in detail_field(page, "Source IP"), detail_field(page, "Source IP"))
    check("Detail: label Latihan yang netral (tanpa nama skenario atau jawaban)",
          page.locator(".log-detail .ld-training").count() == 1
          and "brute" not in low(page, ".log-detail .ld-training") and atk not in low(page, ".log-detail .ld-training"))
    check("Detail: baris log asli memuat login yang berhasil", f"accepted password for {victim}" in low(page, ".log-detail"))
    page.locator(".log-detail .ld-training").scroll_into_view_if_needed()
    page.wait_for_timeout(400)
    page.screenshot(path=f"{OUT}/23-replay-detail-40112.png")
    page.locator("[aria-label='Status triase'] button", has_text="True positive").click()
    page.wait_for_timeout(700)
    page.fill("input[aria-label='Alasan triase']", "Login berhasil setelah rangkaian kegagalan dari IP yang sama")
    page.locator(".tri-panel .ld-key").click()
    page.wait_for_timeout(900)
    check("Triase True positive tersimpan untuk alert replay", row_chip(page, "followed by a success") == "tp")
    toast = add_to_case(page, ".ld-actions")
    check("Alert replay masuk ke kasus baru dari panel detail", "bukti masuk" in toast, toast)

    goto(page, "/alerts?log=Accepted%20publickey", "tbody tr.log-row")
    check("Cari di baris log: login admin dengan kunci publik (1 alert)", page.locator("tbody tr.log-row").count() == 1)
    page.locator("tbody tr.log-row").first.click()
    page.wait_for_selector(".tri-panel")
    check("Login admin berasal dari workstation admin lab", ADMIN_IP in detail_field(page, "Source IP"), detail_field(page, "Source IP"))
    page.locator("[aria-label='Status triase'] button", has_text="Aktivitas sah").click()
    page.wait_for_timeout(900)
    check("Login admin ditandai Aktivitas sah", row_chip(page, "authentication success") == "sah")

    goto(page, "/alerts?log=new%20user", "tbody tr.log-row")
    page.locator("tbody tr.log-row", has_text="New user added").first.click()
    page.wait_for_selector(".log-detail")
    check(f"Baris log useradd menyebut akun cadangan {backdoor}", f"name={backdoor}" in low(page, ".log-detail"))
    toast = add_to_case(page, ".ld-actions")
    check("Alert pembuatan akun masuk ke kasus yang sama", "bukti masuk" in toast and "multiple authentication failures" in toast, toast)

    goto(page, "/alerts?q=addition%20of%20an%20user", "tbody tr.log-row")
    page.locator("tbody tr.log-row", has_text="addition of an user").first.click()
    page.wait_for_selector(".log-detail")
    check("Korelasi Wazuh 40501 level 15: serangan diikuti penambahan akun", detail_field(page, "Rule ID") == "40501")
    page.screenshot(path=f"{OUT}/24-replay-detail-40501.png")

    goto(page, f"/attackers?ip={atk}", ".atk-detail")
    toast = add_to_case(page, ".atk-actions")
    m = re.search(r"(\d+) bukti masuk", toast)
    check("Penyerang: alert IP penyerang ditambahkan ke kasus sekaligus", m is not None and int(m.group(1)) >= 20, toast)
    page.screenshot(path=f"{OUT}/25-replay-penyerang.png")
    goto(page, "/agents", ".agent-card")
    card = page.locator(".agent-card", has_text=TARGET)
    check("Agents: host lab virtual terdaftar dan punya alert", card.count() == 1 and int(card.locator(".agent-num").first.inner_text().replace(".", "") or 0) > 0)
    page.screenshot(path=f"{OUT}/26-replay-agents.png")

    goto(page, "/cases", ".sn-table")
    page.locator("tbody tr").first.click()
    page.wait_for_selector(".case-view", timeout=10000)
    page.wait_for_timeout(600)
    ev = page.locator(".ev-item").count()
    check("Kasus memuat bukti dari alert Wazuh Academy", ev >= 20, str(ev))
    check("Setiap bukti dari replay diberi tanda latihan", page.locator(".ev-item .syn-tag", has_text="latihan").count() == ev)
    page.select_option("select[aria-label='Kategori insiden']", "brute_force")
    page.locator("[aria-label='Severity kasus'] button", has_text="High").click()
    page.locator("[aria-label='Penilaian kasus'] button", has_text="True positive").click()
    page.locator("[aria-label='Keyakinan analisis'] button", has_text="Tinggi").click()
    page.wait_for_timeout(500)
    page.fill("textarea[aria-label='Catatan baru']", f"Login {ADMIN_IP} dengan kunci publik adalah admin lab yang sah.")
    page.get_by_role("button", name="Tambah catatan").click()
    page.wait_for_selector(".note-item", timeout=10000)
    ta = page.locator(".conclusion-form textarea")
    ta.nth(0).fill(f"Brute force SSH dari {atk} ke {TARGET} berhasil dengan akun {victim}; penyerang membuat akun {backdoor}.")
    ta.nth(1).fill(f"Akun {victim} dikuasai; akun {backdoor} dibuat sebagai pintu belakang.")
    ta.nth(2).fill(f"Blokir {atk}, nonaktifkan {victim}, hapus {backdoor}, wajibkan login SSH berbasis kunci.")
    page.get_by_role("button", name="Simpan kesimpulan").click()
    page.wait_for_timeout(900)
    page.screenshot(path=f"{OUT}/27-replay-kasus.png", full_page=True)
    page.get_by_role("link", name="Laporan insiden").click()
    page.wait_for_selector(".ir-doc", timeout=10000)
    page.wait_for_timeout(600)
    doc = low(page, ".ir-doc")
    check("Laporan insiden: indikator dari bukti replay (IP, host, akun, teknik)",
          all(s.lower() in doc for s in [atk, TARGET, victim, "t1110"]))
    check("Siswa tidak pernah melihat kunci jawaban", "kunci jawaban" not in low(page, "body") and "tidak terdeteksi wazuh" not in low(page, "body"))
    logout(page)


def teacher_reviews(page, p):
    login(page, "guru.replay", GURU_PW)
    goto(page, "/review", ".sn-table")
    page.locator("tbody tr", has_text="XI TJKT Replay").click()
    page.wait_for_selector("tbody tr:has-text('Sari E2E')", timeout=10000)
    page.locator("tbody tr", has_text="Sari E2E").click()
    page.wait_for_selector(".sn-table tbody tr", timeout=10000)
    page.locator(".sn-card").first.locator("tbody tr").first.click()   # kartu pertama: daftar kasus siswa
    page.wait_for_selector(".case-view", timeout=10000)
    page.wait_for_selector(".rpl-review", timeout=10000)
    check("Tinjau kasus: panel Sesi latihan terkait muncul untuk guru", "sesi #1" in low(page, ".rpl-review"))
    page.locator(".rpl-review").get_by_role("button", name="Buka kunci jawaban (hanya guru)").click()
    page.wait_for_selector(".rpl-review .rpl-truth-list", timeout=10000)
    truth = truth_dict(page, ".rpl-review")
    check("Guru membandingkan kasus siswa dengan kunci jawaban sesi yang sama", truth.get("Penyerang") == p["attacker"], str(truth.get("Penyerang")))
    page.locator(".rpl-review").screenshot(path=f"{OUT}/28-guru-tinjau-dengan-kunci.png")
    logout(page)


with sync_playwright() as pw:
    browser = pw.chromium.launch()
    ctx = browser.new_context(ignore_https_errors=True, viewport={"width": 1440, "height": 900})
    page = ctx.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    try:
        initial = accounts(page)
        params = teacher_runs_session(page)
        student_investigates(page, initial, params)
        teacher_reviews(page, params)
    except Exception as e:  # noqa: BLE001 - laporkan langkah yang gagal sebagai satu cek
        check("Langkah E2E selesai tanpa pengecualian", False, str(e)[:300])
        page.screenshot(path=f"{OUT}/replay-error.png", full_page=True)
    check("Tidak ada error JavaScript di halaman", not errors, "; ".join(errors[:2]))
    browser.close()

passed = sum(res)
print(f"\n{passed}/{len(res)} cek lolos (academy-replay)")
sys.exit(0 if passed == len(res) else 1)
