"""Jadwal rekaman take 9 (detik FILM) dari waktu kata VO nyata → capture/plan_v90.json.
Perekam mengubah waktu film menjadi waktu video relatif terhadap handoff intro login (lihat capture/record_v90.py)."""
import json, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent / "audio"))
from cues import E, ws, we

P = {
    "handoff": E["handoff"],
    # login (relatif handoff, karena intro login berdurasi tetap)
    "to_user": E["handoff"] + 0.68, "to_password": E["handoff"] + 1.70, "to_masuk": E["handoff"] + 3.30,
    "click_masuk": E["click_masuk"],
    # Overview — "halaman Overview menampilkan ringkasan aktivitas dan kondisi sistem. Dari sini, … lebih lanjut."
    "to_kpi": ws("L09", 4) - 0.35, "to_kpi2": ws("L09", 6) - 0.30, "to_live": ws("L09", 7) - 0.15,
    "scroll": ws("L10", 0) + 0.02, "to_ip": ws("L10", 7) - 0.10, "click_ip": E["click_ip"],
    # Penyerang — "Saat ada aktivitas tidak biasa, SENTINEL membantu menelusuri catatan …, memeriksa detailnya, dan memahami konteks …"
    "to_activity": ws("L11", 1) + 0.40, "to_feed": ws("L11", 7) - 0.05, "to_event": ws("L11", 11) - 0.20,
    "scroll_detail": ws("L11", 13), "to_all_alerts": ws("L11", 17), "click_all_alerts": E["click_alerts"],
    # Security alerts — "Melalui Security Alerts, peringatan … lebih terstruktur, sehingga pemeriksaan … lebih terarah."
    "to_search": ws("L12", 2) + 0.10, "click_search": ws("L12", 3) + 0.05, "enter": ws("L12", 7) - 0.40,
    "to_rows": ws("L12", 7) + 0.05, "to_row": ws("L12", 9) + 0.30, "click_row": ws("L12", 10) + 0.05,
    "to_detail": ws("L12", 11) + 0.20, "to_jagad_btn": ws("L12", 15) + 0.15, "click_jagad": E["click_jagad"],
    # JAGAD — "JAGAD AI melengkapi pemantauan dengan gambaran kondisi berdasarkan pemeriksaan terprogram, untuk membantu …"
    "to_risk": ws("L13", 2) - 0.15, "click_risk": ws("L13", 3) - 0.05, "cursor_away": ws("L13", 3) + 1.35,
    "to_reko": ws("L13", 9) + 0.25, "click_reko": ws("L13", 10) - 0.02, "cursor_away2": ws("L13", 10) + 1.45,
    "end": 83.4,
}
P["cut_jagad_film"] = P["click_jagad"] + 0.10  # potongan tersembunyi: klik → panel JAGAD yang sudah termuat
P = {k: round(v, 3) for k, v in P.items()}
out = Path(__file__).resolve().parents[2] / "capture/plan_v90.json"
out.write_text(json.dumps({"note": "detik film; dibuat tools/v90/make_capture_plan.py", "search_term": "brute", **P}, indent=1))
for k, v in P.items():
    print(f"{k:16} {v:7.3f}")
