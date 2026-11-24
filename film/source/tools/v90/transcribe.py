"""Transkripsi VO ElevenLabs (Roger) dengan faster-whisper large-v3 + timestamp kata.
Pemakaian (di toolbox): HF_HOME=/work/.home/hf HF_HUB_OFFLINE=1 python tools/v90/transcribe.py <wav> <out.json>
"""
import json, sys, time
from faster_whisper import WhisperModel

wav, out = sys.argv[1], sys.argv[2]
t0 = time.time()
model = WhisperModel("large-v3", device="cpu", compute_type="int8", cpu_threads=8)
segments, info = model.transcribe(
    wav, language="id", beam_size=5, word_timestamps=True, vad_filter=False,
    condition_on_previous_text=False, temperature=0.0,
)
res = {"model": "faster-whisper large-v3 int8", "language": info.language,
       "duration": info.duration, "segments": []}
for s in segments:
    res["segments"].append({
        "start": round(s.start, 3), "end": round(s.end, 3), "text": s.text.strip(),
        "avg_logprob": round(s.avg_logprob, 3), "no_speech_prob": round(s.no_speech_prob, 3),
        "words": [{"w": w.word.strip(), "s": round(w.start, 3), "e": round(w.end, 3), "p": round(w.probability, 3)} for w in s.words],
    })
    print(f"[{s.start:7.2f}-{s.end:7.2f}] {s.text.strip()}", flush=True)
res["elapsed_s"] = round(time.time() - t0, 1)
json.dump(res, open(out, "w"), ensure_ascii=False, indent=1)
print("elapsed", res["elapsed_s"])
