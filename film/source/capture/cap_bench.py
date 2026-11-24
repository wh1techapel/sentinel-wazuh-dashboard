"""Ukur laju screencast nyata (frame/detik) pada DPR tertentu di halaman login stack rekam. Tidak menyimpan frame."""
import os, time
from playwright.sync_api import sync_playwright
SCALE = float(os.environ.get("CAP_SCALE", "2.56"))
with sync_playwright() as p:
    br = p.chromium.launch(args=["--force-color-profile=srgb", f"--force-device-scale-factor={SCALE}", "--window-size=1600,900"])
    ctx = br.new_context(no_viewport=True, ignore_https_errors=True, color_scheme="dark")
    page = ctx.new_page(); cdp = ctx.new_cdp_session(page)
    page.goto("https://127.0.0.1:9447/", wait_until="load"); page.wait_for_timeout(4000)
    n = {"c": 0, "b": 0}
    def on(ev):
        n["c"] += 1; n["b"] += len(ev["data"]) * 3 // 4
        cdp.send("Page.screencastFrameAck", {"sessionId": ev["sessionId"]})
    cdp.on("Page.screencastFrame", on)
    cdp.send("Page.startScreencast", {"format": "jpeg", "quality": 93, "maxWidth": int(1600 * SCALE), "maxHeight": int(900 * SCALE), "everyNthFrame": 1})
    t0 = time.time(); page.wait_for_timeout(6000); dt = time.time() - t0
    cdp.send("Page.stopScreencast")
    print(f"scale {SCALE}: {n['c'] / dt:.1f} frame/s nyata, rata-rata {n['b'] / max(1, n['c']) / 1e6:.2f} MB/frame")
    br.close()
