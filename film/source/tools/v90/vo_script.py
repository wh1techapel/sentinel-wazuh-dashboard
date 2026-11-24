"""Naskah referensi VO (dari prompt pemilik) dipecah per kalimat.
Setiap kata: (tampilan, bentuk ucap ter-romanisasi untuk forced alignment MMS).
"""
import re

SCRIPT = [
    ("L01", "Di Indonesia, BSSN mencatat ratusan juta anomali trafik pada dua ribu dua puluh tiga dan dua ribu dua puluh empat."),
    ("L02", "Sepanjang dua ribu dua puluh lima, jumlah yang terpantau mencapai sekitar lima koma enam belas miliar anomali."),
    ("L03", "Tidak semuanya merupakan serangan siber."),
    ("L04", "Namun, dampak kejahatan siber bisa sangat nyata."),
    ("L05", "Kasus pembobolan Bank Jambi menjadi salah satu pengingatnya."),
    ("L06", "Ketika aktivitas jaringan terus berjalan, bagaimana kita bisa menemukan hal yang mencurigakan dengan lebih cepat, tanpa memeriksa catatan satu per satu?"),
    ("L07", "Perkenalkan, SENTINEL."),
    ("L08", "Dashboard pemantauan keamanan yang membantu menyajikan informasi dalam satu tampilan yang lebih jelas."),
    ("L09", "Setelah masuk, halaman Overview menampilkan ringkasan aktivitas dan kondisi sistem."),
    ("L10", "Dari sini, Anda dapat menentukan bagian mana yang perlu diperiksa lebih lanjut."),
    ("L11", "Saat ada aktivitas tidak biasa, SENTINEL membantu menelusuri catatan yang tersedia, memeriksa detailnya, dan memahami konteks yang perlu ditinjau."),
    ("L12", "Melalui Security Alerts, peringatan dan informasi pendukung ditampilkan lebih terstruktur, sehingga pemeriksaan bisa dilakukan secara lebih terarah."),
    ("L13", "JAGAD AI melengkapi pemantauan dengan gambaran kondisi berdasarkan pemeriksaan terprogram, untuk membantu Anda menentukan langkah analisis berikutnya."),
    ("L14", "Karena keamanan seharusnya lebih mudah dipahami, bukan membuat Anda kewalahan."),
    ("L15", "SENTINEL."),
    ("L16", "Security, Without the Noise."),
]

# bentuk ucap untuk akronim (dipecah jadi beberapa sub-kata, lalu rentangnya digabung)
SPOKEN = {"bssn": ["be", "es", "es", "en"], "ai": ["ei", "ai"]}


def norm(w):
    return re.sub(r"[^a-z']", "", w.lower())


def words():
    out = []
    for lid, text in SCRIPT:
        for i, raw in enumerate(text.split()):
            n = norm(raw)
            if not n:
                continue
            out.append({"line": lid, "idx": i, "display": raw, "norm": n, "spoken": SPOKEN.get(n, [n])})
    return out
