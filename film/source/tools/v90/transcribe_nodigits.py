"""Transkripsi ulang potongan VO dengan token angka ditekan, agar Whisper menulis bilangan sebagaimana diucapkan.
Pemakaian: python tools/v90/transcribe_nodigits.py <wav> <start_s> <end_s> <lang>
"""
import sys, numpy as np, soundfile as sf
from faster_whisper import WhisperModel
from faster_whisper.audio import decode_audio
wav, a, b, lang = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]), sys.argv[4]
m = WhisperModel("large-v3", device="cpu", compute_type="int8", cpu_threads=8)
x = decode_audio(wav, sampling_rate=16000)[int(a * 16000):int(b * 16000)]
tk = m.hf_tokenizer
sup = [-1] + [i for i in range(tk.get_vocab_size()) if any(c.isdigit() for c in tk.decode([i]))]
segs, info = m.transcribe(x, language=lang, beam_size=5, word_timestamps=True, suppress_tokens=sup,
                          condition_on_previous_text=False, temperature=0.0)
for s in segs:
    print(f"[{lang}] avg_logprob={s.avg_logprob:.3f} :: {s.text.strip()}")
    print("   ", " ".join(f"{w.word.strip()}@{a + w.start:.2f}-{a + w.end:.2f}" for w in s.words))
