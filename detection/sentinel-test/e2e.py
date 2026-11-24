"""Uji integrasi SENTINEL (branch detection-scenarios) di browser, hanya terhadap stack uji 127.0.0.1:9446.
Data: alert asli dari analysisd sandbox (fixture). Membuktikan pipeline alerts.json -> backend -> dashboard,
BUKAN bahwa serangan jaringan nyata sudah terdeteksi."""
import json, os, re, sys, time, datetime as dt
from playwright.sync_api import sync_playwright
BASE = "https://127.0.0.1:9446"; OUT = "/out"; PW = os.environ["T_PW"]; FIXTURE = "/fixture/alerts.json"
CONTAINER_IP = "172.30.46.10"
res = []
def check(name, ok, detail=""):
    res.append(ok); print(("PASS " if ok else "FAIL ") + name + (f"  [{detail}]" if detail else ""), flush=True)

def open_row(page, scenario, text):
    page.goto(f"{BASE}/alerts?scenario={scenario}"); page.wait_for_selector("tbody tr", timeout=15000); page.wait_for_timeout(800)
    row = page.locator("tbody tr.log-row", has_text=text).first
    row.click(); page.wait_for_selector(".log-detail", timeout=5000); page.wait_for_timeout(500)
    return page.inner_text(".log-detail")

def field(page, key):
    """Nilai satu kolom detail, dibaca dari DOM (label tampil kapital lewat CSS)."""
    f = page.locator(".log-detail .ld-field").filter(has=page.locator(".ld-key", has_text=re.compile(f"^{key}$", re.I)))
    return f.first.locator(".ld-val").inner_text().replace("\n", " ").strip() if f.count() else ""

seen_text = []
with sync_playwright() as p:
    br = p.chromium.launch(args=["--force-color-profile=srgb", "--force-device-scale-factor=1", "--window-size=1600,1000"])
    ctx = br.new_context(no_viewport=True, ignore_https_errors=True, locale="id-ID", timezone_id="Asia/Jakarta")
    page = ctx.new_page(); errors = []
    page.on("pageerror", lambda e: errors.append(str(e)[:160]))
    page.goto(BASE + "/"); page.wait_for_selector("input[autocomplete=username]", timeout=30000)
    page.fill("input[autocomplete=username]", "admin"); page.fill("input[autocomplete=current-password]", PW); page.click("button.lx-submit")
    page.wait_for_selector(".sn-sidebar", timeout=30000); page.wait_for_selector(".scn-panel", timeout=20000); page.wait_for_timeout(2500)
    body = page.inner_text("body"); seen_text.append(body)
    check("Banner LINGKUNGAN UJI tampil", page.locator(".env-banner").count() == 1 and "bukan serangan jaringan nyata" in page.inner_text(".env-banner"))
    tiles = {t.locator(".scn-badge").inner_text().strip(): t.inner_text() for t in page.locator(".scn-tile").all()}
    check("Empat kartu skenario S1/S3/S4/S6", sorted(tiles) == ["S1", "S3", "S4", "S6"], str(sorted(tiles)))
    for code in ("S1", "S3", "S4", "S6"):
        check(f"Kartu {code} menghitung alert Wazuh", "alert dalam 24 jam" in tiles.get(code, "") and "Belum ada" not in tiles.get(code, ""), tiles.get(code, "").replace("\n", " | ")[:140])
    check("Event uji sistem dijelaskan, tidak dihitung", "1 event uji sistem" in body)
    page.screenshot(path=f"{OUT}/01-overview-skenario.png", full_page=False)

    d = open_row(page, "S3", "10.10.99.253"); seen_text.append(d)
    check("S3: skenario dan jenis ancaman", "S3 Port Scanning" in d and "Pemindaian port" in d, field(page, "Skenario"))
    check("S3: Destination dari log MikroTik", field(page, "Destination").startswith("10.10.20.10:34"), field(page, "Destination"))
    check("S3: alasan deteksi tampil", "15 SYN atau lebih ke port tujuan berbeda" in d)
    check("S3: bukti korelasi (previous_output) tampil", "bukti korelasi" in d.lower() and "IOTS-SCAN" in d)
    check("S3: severity level 10", "Rule level 10" in d)
    page.screenshot(path=f"{OUT}/02-detail-S3.png")

    d = open_row(page, "S1", "10.10.99.253"); seen_text.append(d)
    check("S1 Kali -> Pi: Destination = IP agent pelapor", field(page, "Destination").startswith("10.10.20.10 · raspi-01"), field(page, "Destination"))
    check("S1 Kali -> Pi: level 12 dari segmen penyerang", "Rule level 12" in d and "VLAN 99" in d)
    page.screenshot(path=f"{OUT}/03-detail-S1-pi.png")

    d = open_row(page, "S1", "10.10.99.252"); seen_text.append(d)
    dst = field(page, "Destination")
    check("S1 Kali -> Mini PC: tujuan 'Tidak diketahui' + host pencatat", dst.startswith("Tidak diketahui") and "iotshield-soc" in dst, dst)
    check("S1 Kali -> Mini PC: agent manager dijelaskan", field(page, "Agent").startswith("Manager Wazuh"), field(page, "Agent"))
    page.screenshot(path=f"{OUT}/04-detail-S1-minipc.png")

    d = open_row(page, "S4", "10.10.99.253"); seen_text.append(d)
    check("S4: Destination broker 10.10.20.10:1883", field(page, "Destination").startswith("10.10.20.10:1883 · raspi-01"), field(page, "Destination"))
    check("S4: sumber log Mosquitto", "/var/log/mosquitto/mosquitto.log" in d)
    page.screenshot(path=f"{OUT}/05-detail-S4.png")

    d = open_row(page, "S4", "10.10.30.10"); seen_text.append(d)
    check("S4 ESP32: severity rendah + keterangan reconnect", "Rule level 6" in d and "reconnect" in d)

    d = open_row(page, "S6", "10.10.99.253"); seen_text.append(d)
    check("S6: Destination dari log MikroTik", field(page, "Destination").startswith("10.10.20.10"), field(page, "Destination"))
    check("S6: layanan ICMP", "ICMP" in field(page, "Service"), field(page, "Service"))
    page.screenshot(path=f"{OUT}/06-detail-S6.png")

    page.goto(BASE + "/alerts?q=203.0.113.99"); page.wait_for_selector("tbody tr", timeout=10000); page.wait_for_timeout(800)
    row = page.locator("tbody tr.log-row").first
    check("Event stack-verify berlabel 'uji sistem'", "uji sistem" in row.inner_text())
    row.click(); page.wait_for_timeout(500); d = page.inner_text(".log-detail"); seen_text.append(d)
    check("Detail event uji menjelaskan bukan serangan", "Bukan serangan" in d)
    page.screenshot(path=f"{OUT}/07-uji-sistem.png")
    page.goto(BASE + "/attackers"); page.wait_for_timeout(1500); t = page.inner_text("body"); seen_text.append(t)
    check("Event uji tidak muncul sebagai penyerang", "203.0.113.99" not in t)

    # Polling 5 detik: jumlah baris stabil (tidak ada duplikasi), alert baru muncul tepat sekali.
    page.goto(BASE + "/alerts"); page.wait_for_selector("tbody tr", timeout=10000); page.wait_for_timeout(1500)
    n0 = page.locator("tbody tr.log-row").count(); page.wait_for_timeout(12000)
    n1 = page.locator("tbody tr.log-row").count()
    check("Polling 12 detik tidak menggandakan baris", n0 == n1, f"{n0} -> {n1}")
    rows = [json.loads(l) for l in open(FIXTURE) if l.strip()]
    new = json.loads(json.dumps(next(a for a in rows if a["rule"]["id"] == "100280")))
    t = dt.datetime.now(dt.timezone.utc); new["timestamp"] = t.strftime('%Y-%m-%dT%H:%M:%S.') + f"{t.microsecond // 1000:03d}+0000"
    new["id"] = f"{int(time.time())}.e2e"; new["data"]["srcip"] = "10.10.99.77"
    with open(FIXTURE, "a") as f: f.write(json.dumps(new, separators=(",", ":")) + "\n")
    page.wait_for_timeout(9000)
    n2 = page.locator("tbody tr.log-row").count(); hits = page.locator("tbody tr.log-row", has_text="10.10.99.77").count()
    check("Alert baru muncul lewat polling tepat sekali", n2 == n1 + 1 and hits == 1, f"{n1} -> {n2}, baris baru {hits}")
    page.wait_for_timeout(6000)
    check("Polling berikutnya tetap tidak ganda", page.locator("tbody tr.log-row", has_text="10.10.99.77").count() == 1)

    allt = "\n".join(seen_text)
    check("IP container backend tidak pernah tampil", CONTAINER_IP not in allt)
    check("Tidak ada error JavaScript", not errors, "; ".join(errors[:2]))
    br.close()
print(f"{sum(res)}/{len(res)} lolos"); sys.exit(0 if all(res) else 1)
