"""Forced alignment naskah referensi terhadap VO asli dengan model CTC berlisensi Apache-2.0:
indonesian-nlp/wav2vec2-large-xlsr-indonesian (XLSR-53 fine-tune Common Voice Indonesia) + torchaudio.functional.forced_align.
Menggantikan MMS_FA (bobot CC-BY-NC 4.0, tidak cocok untuk produksi iklan).

Pemakaian (toolbox, venv-align): HF_HOME=/work/.home/hf HF_HUB_OFFLINE=1 python tools/v90/force_align_w2v.py <wav> <out.json>
"""
import json, re, sys, time
import numpy as np, soundfile as sf, torch, torchaudio
from transformers import Wav2Vec2ForCTC, Wav2Vec2Processor
sys.path.insert(0, "tools/v90")
from vo_script import words

M = "indonesian-nlp/wav2vec2-large-xlsr-indonesian"
# Bentuk ucap untuk model berbahasa Indonesia (akronim dan kata Inggris ditulis kira-kira sesuai bunyinya).
SPOKEN_ID = {
    "bssn": ["be", "es", "es", "en"], "ai": ["ei", "ai"], "sentinel": ["sentinel"], "dashboard": ["desbor"],
    "overview": ["overviu"], "security": ["sekyuriti"], "alerts": ["alerts"], "without": ["widaut"], "the": ["de"],
    "noise": ["nois"], "jagad": ["jagat"],
}
wav, out = sys.argv[1], sys.argv[2]
t0 = time.time()
torch.set_num_threads(8)
proc = Wav2Vec2Processor.from_pretrained(M)
model = Wav2Vec2ForCTC.from_pretrained(M).eval()
vocab = proc.tokenizer.get_vocab()
blank = proc.tokenizer.pad_token_id
sep = vocab.get("|")
x, sr = sf.read(wav, dtype="float32")
if x.ndim > 1:
    x = x.mean(axis=1)
w = torchaudio.functional.resample(torch.from_numpy(x)[None], sr, 16000)
feats = proc(w[0].numpy(), sampling_rate=16000, return_tensors="pt").input_values
with torch.inference_mode():
    lp = torch.log_softmax(model(feats).logits, dim=-1)  # (1, T, V)
T = lp.shape[1]
stride = w.shape[1] / T / 16000  # detik per frame (±0,02)

W = words()
targets, owner = [], []  # token id dan indeks kata pemiliknya
for wi, wd in enumerate(W):
    subs = SPOKEN_ID.get(wd["norm"], [wd["norm"]])
    for si, sub in enumerate(subs):
        for ch in re.sub(r"[^a-z']", "", sub):
            if ch in vocab:
                targets.append(vocab[ch]); owner.append(wi)
        if sep is not None and not (wi == len(W) - 1 and si == len(subs) - 1):
            targets.append(sep); owner.append(-1)
tg = torch.tensor([targets], dtype=torch.int32)
ali, scores = torchaudio.functional.forced_align(lp, tg, blank=blank)
spans = torchaudio.functional.merge_tokens(ali[0], scores[0].exp(), blank=blank)
assert len(spans) == len(targets), (len(spans), len(targets))
res = []
for wi, wd in enumerate(W):
    ss = [sp for sp, o in zip(spans, owner) if o == wi]
    sc = float(sum(s.score * (s.end - s.start) for s in ss) / max(1, sum(s.end - s.start for s in ss)))
    res.append({"line": wd["line"], "idx": wd["idx"], "display": wd["display"], "norm": wd["norm"],
                "s": round(ss[0].start * stride, 3), "e": round(ss[-1].end * stride, 3), "score": round(sc, 3)})
json.dump({"method": f"{M} (Apache-2.0) + torchaudio {torchaudio.__version__} forced_align, frame {stride*1000:.1f} ms",
           "frame_s": round(stride, 5), "elapsed_s": round(time.time() - t0, 1), "words": res},
          open(out, "w"), ensure_ascii=False, indent=1)
print("words", len(res), "frames", T, "stride", round(stride, 4), "elapsed", round(time.time() - t0, 1))
