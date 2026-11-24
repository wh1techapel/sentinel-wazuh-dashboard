"""Forced alignment naskah referensi terhadap VO asli memakai torchaudio MMS_FA (wav2vec2 CTC multibahasa).
Pemakaian (toolbox, venv-align): TORCH_HOME=/work/.home/torch python tools/v90/force_align.py <wav> <out.json>
"""
import json, sys, time
import numpy as np, soundfile as sf, torch, torchaudio
sys.path.insert(0, "tools/v90")
from vo_script import words

wav_path, out = sys.argv[1], sys.argv[2]
t0 = time.time()
bundle = torchaudio.pipelines.MMS_FA
model = bundle.get_model(with_star=False).eval()
tok, aligner = bundle.get_tokenizer(), bundle.get_aligner()
x, sr = sf.read(wav_path, dtype="float32")
if x.ndim > 1:
    x = x.mean(axis=1)
w = torchaudio.functional.resample(torch.from_numpy(x).unsqueeze(0), sr, bundle.sample_rate)
with torch.inference_mode():
    emission, _ = model(w)
ratio = w.size(1) / emission.size(1) / bundle.sample_rate  # detik per frame emisi
W = words()
flat = [s for wd in W for s in wd["spoken"]]
spans = aligner(emission[0], tok(flat))
k = 0
res = []
for wd in W:
    ss = spans[k:k + len(wd["spoken"])]
    k += len(wd["spoken"])
    toks = [t for sp in ss for t in sp]
    score = float(sum(t.score * (t.end - t.start) for t in toks) / max(1, sum(t.end - t.start for t in toks)))
    res.append({**{kk: wd[kk] for kk in ("line", "idx", "display", "norm")},
                "s": round(ss[0][0].start * ratio, 3), "e": round(ss[-1][-1].end * ratio, 3), "score": round(score, 3)})
json.dump({"method": "torchaudio 2.5.1 MMS_FA (wav2vec2 CTC, 16 kHz, frame 20 ms)", "frame_s": round(ratio, 5),
           "elapsed_s": round(time.time() - t0, 1), "words": res}, open(out, "w"), ensure_ascii=False, indent=1)
print("words", len(res), "elapsed", round(time.time() - t0, 1))
