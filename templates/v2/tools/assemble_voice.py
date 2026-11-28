"""Join voice/lines/lXX.wav (Chatterbox) into voice/voice.wav with the pauses from lines.json, check each line against its
text with faster-whisper (prints mismatches), then word timings of the whole take -> voice/words.json and
src/videos/pisa/words.json; copies the take to public/voice.wav.
Usage: python tools/assemble_voice.py [--check]   (--check: only transcribe each line and report)"""
import os, sys, json, re, shutil
import numpy as np, scipy.io.wavfile as wf
from scipy.signal import resample_poly

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LD = os.path.join(ROOT, "voice", os.environ.get("VOICE_LINES", "lines"))
SR = 48000
LEAD = 0.25

def load(p):
    sr, x = wf.read(p)
    x = x.astype(np.float32)
    if x.dtype != np.float32 or np.abs(x).max() > 2: x /= 32768.0
    if x.ndim > 1: x = x.mean(1)
    if sr != SR: x = resample_poly(x, SR, sr).astype(np.float32)
    return x

def trim(x, thr=0.012, pad=0.04):
    env = np.convolve(np.abs(x), np.ones(480) / 480, "same")
    idx = np.where(env > thr)[0]
    if len(idx) == 0: return x
    a, b = max(0, idx[0] - int(pad * SR)), min(len(x), idx[-1] + int(pad * 2 * SR))
    y = x[a:b].copy()
    f = int(0.01 * SR); y[:f] *= np.linspace(0, 1, f); y[-f:] *= np.linspace(1, 0, f)
    return y

norm = lambda s: re.sub(r"[^a-z' ]", " ", s.lower().replace("’", "'")).split()

def main():
    from faster_whisper import WhisperModel
    meta = json.load(open(os.path.join(LD, "lines.json")))
    model = WhisperModel("small.en", device="cpu", compute_type="int8")
    parts, bad = [], []
    for i, m in enumerate(meta):
        p = os.path.join(LD, f"l{i:02d}.wav")
        x = trim(load(p))
        segs, _ = model.transcribe(p, language="en", beam_size=5)
        got = " ".join(s.text for s in segs).strip()
        a, b = norm(m["text"]), norm(got)
        miss = [w for w in a if w not in b]
        extra = [w for w in b if w not in a]
        ok = len(miss) <= 1 and len(extra) <= 1
        print(f"{i:02d} {len(x)/SR:5.2f}s {'OK ' if ok else 'BAD'} | {got}" + ("" if ok else f"  [miss {miss} extra {extra}]"))
        if not ok: bad.append(i)
        parts.append((x, m["pause"]))
    if "--check" in sys.argv: print("BAD:", bad); return
    y = [np.zeros(int(LEAD * SR), np.float32)]
    for x, pause in parts: y += [x, np.zeros(int(pause * SR), np.float32)]
    y = np.concatenate(y + [np.zeros(int(0.6 * SR), np.float32)])
    y = y / max(1e-6, np.abs(y).max()) * 0.89
    out = os.path.join(ROOT, "voice", "voice.wav")
    wf.write(out, SR, (y * 32767).astype(np.int16))
    shutil.copy(out, os.path.join(ROOT, "public", "voice.wav"))
    segs, _ = model.transcribe(out, language="en", word_timestamps=True, beam_size=5)
    words = [{"w": w.word.strip(), "s": round(w.start, 3), "e": round(w.end, 3)} for sg in segs for w in sg.words]
    for dst in (os.path.join(ROOT, "voice", "words.json"), os.path.join(ROOT, "src", "videos", "tower", "words.json")):
        json.dump(words, open(dst, "w"), indent=0)
    print(len(words), "words, take", round(len(y) / SR, 2), "s; BAD lines:", bad)

if __name__ == "__main__":
    main()

# numbers whisper wrote as digits -> the spoken words (time split evenly), so story.ts word lookups find them
NUM = {"1978": ["nineteen", "seventy-eight"], "10": ["ten"], "16": ["sixteen"], "200": ["two", "hundred"], "17": ["seventeen"]}
def spell(path):
    W = json.load(open(path)); out = []
    for w in W:
        k = re.sub(r"[^0-9]", "", w["w"]); tail = re.sub(r"[0-9]", "", w["w"])
        if k in NUM:
            n = NUM[k]; d = (w["e"] - w["s"]) / len(n)
            for j, s in enumerate(n): out.append({"w": s + (tail if j == len(n) - 1 else ""), "s": round(w["s"] + j * d, 3), "e": round(w["s"] + (j + 1) * d, 3)})
        else: out.append(w)
    json.dump(out, open(path, "w"), indent=0)
if __name__ == "__main__" and "--check" not in sys.argv:
    for p in (os.path.join(ROOT, "voice", "words.json"), os.path.join(ROOT, "src", "videos", "tower", "words.json")): spell(p)
    print("numbers spelled")
