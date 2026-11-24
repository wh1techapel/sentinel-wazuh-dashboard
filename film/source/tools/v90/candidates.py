"""Uji hipotesis ucapan pada potongan VO: skor CTC MMS_FA per kandidat teks (romanisasi fonetis).
Pemakaian: python tools/v90/candidates.py <wav> <start> <end> "<kandidat 1>" "<kandidat 2>" ...
"""
import sys, numpy as np, soundfile as sf, torch, torchaudio
wav, a, b = sys.argv[1], float(sys.argv[2]), float(sys.argv[3])
bundle = torchaudio.pipelines.MMS_FA
model = bundle.get_model(with_star=False).eval(); tok, aligner = bundle.get_tokenizer(), bundle.get_aligner()
x, sr = sf.read(wav, dtype="float32"); x = x[int(a * sr):int(b * sr)]
w = torchaudio.functional.resample(torch.from_numpy(x).unsqueeze(0), sr, bundle.sample_rate)
with torch.inference_mode():
    em, _ = model(w)
ratio = w.size(1) / em.size(1) / bundle.sample_rate
for cand in sys.argv[4:]:
    ws = cand.lower().split()
    spans = aligner(em[0], tok(ws))
    toks = [t for sp in spans for t in sp]
    sc = sum(t.score * (t.end - t.start) for t in toks) / sum(t.end - t.start for t in toks)
    # log-likelihood total per frame (lebih adil antar-panjang)
    print(f"{sc:.3f}  {cand}")
    print("      " + " ".join(f"{wd}@{a + sp[0].start * ratio:.2f}-{a + sp[-1].end * ratio:.2f}({np.mean([t.score for t in sp]):.2f})" for wd, sp in zip(ws, spans)))
# selubung energi 20 ms
env = []
hop = int(0.02 * sr)
for i in range(0, len(x) - hop, hop):
    env.append(20 * np.log10(np.sqrt(np.mean(x[i:i + hop] ** 2)) + 1e-9))
print("env dB per 20ms from", a)
print(" ".join(f"{a + i * 0.02:.2f}:{e:.0f}" for i, e in enumerate(env)))
