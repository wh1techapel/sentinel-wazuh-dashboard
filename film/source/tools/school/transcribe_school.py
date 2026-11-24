"""Transkripsi VO teaser SENTINEL for School dengan faster-whisper (timestamp kata) — hanya untuk timing.
Model: faster-whisper small (cache offline ~/iotshield-film-v2/.home/hf, dipasang read-only di /hf).
Pemakaian (toolbox):
  sudo docker run --rm --user 1000:1000 -e HOME=/work/.home -e HF_HOME=/hf -e HF_HUB_OFFLINE=1 \
    -v "$PWD:/work" -v ~/iotshield-film-v2/.home/hf:/hf:ro -w /work iotshield-film:tools \
    /opt/py/bin/python tools/school/transcribe_school.py public/assets/audio/vo-school/vo-school-work-44k1.wav docs/school/audio/whisper-small.json
"""
import json
import sys
import time

from faster_whisper import WhisperModel

wav, out = sys.argv[1], sys.argv[2]
model_name = sys.argv[3] if len(sys.argv) > 3 else "small"
t0 = time.time()
model = WhisperModel(model_name, device="cpu", compute_type="int8", cpu_threads=6)
segments, info = model.transcribe(
    wav,
    language="id",
    beam_size=5,
    word_timestamps=True,
    vad_filter=False,
    condition_on_previous_text=False,
    temperature=0.0,
    initial_prompt="SENTINEL for School. Coming Soon. SOC.",
)
res = {"model": f"faster-whisper {model_name} int8", "language": info.language, "duration": info.duration, "segments": []}
for s in segments:
    res["segments"].append(
        {
            "start": round(s.start, 3),
            "end": round(s.end, 3),
            "text": s.text.strip(),
            "avg_logprob": round(s.avg_logprob, 3),
            "no_speech_prob": round(s.no_speech_prob, 3),
            "words": [{"w": w.word.strip(), "s": round(w.start, 3), "e": round(w.end, 3), "p": round(w.probability, 3)} for w in s.words],
        }
    )
    print(f"[{s.start:7.2f}-{s.end:7.2f}] {s.text.strip()}", flush=True)
res["elapsed_s"] = round(time.time() - t0, 1)
json.dump(res, open(out, "w"), ensure_ascii=False, indent=1)
print("elapsed", res["elapsed_s"])
