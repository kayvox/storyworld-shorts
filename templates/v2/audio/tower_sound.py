# Sound for "The Tower That Almost Fell": the voice (ElevenLabs) + Hide and Sneak (user's music file) ducked under
# speech + Freesound CC0 SFX placed on the picture events (times from voice/words.json, same lookups as story.ts).
# Mix: voice unchanged, music bed -10 LU vs voice, SFX bus -12 LU vs voice, master -14 LUFS, <= -1 dBTP.
# Writes ../mix.wav + stems + cues.md.
import os, json, re, subprocess
import numpy as np
from dsp import SR, ns, dbg, st, read_wav, write_wav, integrated, true_peak, fades, make_ir, convolve_st

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
DL = os.path.join(HERE, "dl")
MUSIC = r"D:\NewBro\pigwar\assets\music\hide_and_sneak.mp3"
W = json.load(open(os.path.join(ROOT, "src", "videos", "tower", "words.json"), encoding="utf-8"))
FPS = 30
TOTAL = round((W[-1]["e"] + 1.3) * FPS)
DUR = TOTAL / FPS
N = ns(DUR)
norm = lambda s: re.sub(r"[^a-z']", "", s.lower().replace("’", "'"))

def T(w, n=0):
    k = -1
    for x in W:
        if norm(x["w"]) == w:
            k += 1
            if k == n: return x["s"]
    raise KeyError(w)

cut = lambda w, n=0: (max(0, round(T(w, n) * FPS) - 3)) / FPS
cutT = lambda t: max(0, round(t * FPS)) / FPS
def TE(w, n=0):
    k = -1
    for x in W:
        if norm(x["w"]) == w:
            k += 1
            if k == n: return x["e"]
    raise KeyError(w)
B = [0, cutT(1.4), cut("and"), cut("every"), cut("and", 1), cut("they"), cutT(T("red") - 0.15), cut("and", 3), cut("you"),
     cut("because"), cut("one"), cut("engineer"), cut("what"), cut("he"), cut("to", 1), cutT(T("storm") - 0.15), cut("so"), cut("then", 1),
     cut("and", 4), cutT(T("secret", 1) - 0.15), DUR]
E = dict(five=T("five"), welders=T("welders"), ripped=T("ripped"), dawn=T("dawn"), ten=T("ten"), hurricane=T("hurricane"),
         you=T("you"), church=T("church"), called=T("called"), engineer=T("engineer"), question=T("question"), wind=T("wind"),
         corners=T("corners"), math=T("math"), again=T("again"), money=T("money"), bolts=T("bolts"), welds=T("welds"),
         storm=T("storm"), knock=T("knock"), over=T("over"), welded=T("welded"), plates=T("plates"), turned=T("turned"), sea=T("sea"),
         strike=T("strike"), secret=T("secret", 1), seventeen=T("seventeen"))
E["bolts3"] = [E["storm"] + 0.25, E["knock"] + 0.05, E["over"] + 0.2]

_cache = {}
def load(name):
    if name not in _cache:
        p = name if os.path.isabs(name) else os.path.join(DL, name + ".mp3")
        raw = subprocess.run(["ffmpeg", "-v", "error", "-i", p, "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
        _cache[name] = np.frombuffer(raw, np.float32).reshape(-1, 2).T.astype(np.float64)
    return _cache[name]

def onset(x, thr_db=-24):
    e = np.abs(x).max(0); pk = e.max() + 1e-9
    i = int(np.argmax(e > pk * 10 ** (thr_db / 20)))
    return max(0, i - ns(0.03))

SFX = np.zeros((2, N + ns(6)))
CUES = []
def ev(t, name, g_db=0.0, dur=None, start=None, fin=0.01, fout=0.3, auto=True):
    """place clip `name` at t (s): from its onset (or `start` s), `dur` s long, gain g_db, fades in/out"""
    try: x = load(name)
    except Exception as e: print("skip", name, e); return
    a = ns(start) if start is not None else (onset(x) if auto else 0)
    b = len(x[0]) if dur is None else min(len(x[0]), a + ns(dur))
    y = x[:, a:b].copy()
    if y.shape[1] < 10: return
    y = np.stack([fades(c, fin, min(fout, y.shape[1] / SR / 2)) for c in y])
    y /= max(1e-6, np.abs(y).max())                   # every clip peak-normalised, then the event gain
    i0 = max(0, ns(t)); n = min(y.shape[1], SFX.shape[1] - i0)
    SFX[:, i0:i0 + n] += y[:, :n] * dbg(g_db)
    CUES.append((t, f"{name} {g_db:+.0f} dB"))


from dsp import pan
def evx(t, y, g_db=0.0, p=0.0, name="synth"):
    y = np.asarray(y, float)
    if y.ndim == 1: y = pan(y, p)
    y = y / max(1e-6, np.abs(y).max())
    i0 = max(0, ns(t)); n = min(y.shape[1], SFX.shape[1] - i0)
    SFX[:, i0:i0 + n] += y[:, :n] * dbg(g_db)
    CUES.append((t, f"{name} {g_db:+.0f} dB"))

def build_sfx():
    import tower_cues
    tower_cues.build(ev, evx, B, E, DUR)
    return SFX[:, :N]

def speech_env():
    ctrl = 1000; nc = int(DUR * ctrl) + 2
    va = np.zeros(nc)
    for w in W: va[max(0, int((w["s"] - 0.08) * ctrl)): int((w["e"] + 0.12) * ctrl)] = 1
    env, e = np.zeros(nc), 0.0
    ka, kr = 1 - np.exp(-1 / 70), 1 - np.exp(-1 / 450)
    for i in range(nc):
        e += (va[i] - e) * (ka if va[i] > e else kr); env[i] = e
    return np.interp(np.arange(N) / SR, np.arange(nc) / ctrl, env)

if __name__ == "__main__":
    from mix import limiter
    print("dur", DUR, "frames", TOTAL, "cuts", [round(x, 2) for x in B])
    v, sr = read_wav(os.path.join(ROOT, "voice", "voice.wav")); assert sr == SR
    vm = np.zeros(N); vv = v.mean(0)[:N] if v.ndim > 1 else v[:N]; vm[:len(vv)] = vv
    V = st(vm); Lv = integrated(V)
    m = load(MUSIC)
    m = np.pad(m, ((0, 0), (0, max(0, N - m.shape[1]))))[:, :N]
    m = np.stack([fades(c, 0.05, 2.0) for c in m])
    tt_ = np.arange(N) / SR      # music held low under the hook storm, full from ~3.7 s
    m *= (0.3 + 0.7 * np.clip((tt_ - 3.2) / 0.6, 0, 1))[None, :]
    m_d = m * dbg(-4.0 * speech_env())[None, :]
    m_d *= dbg(Lv - 10.0 - integrated(m_d))
    s = build_sfx()
    s = s + 0.1 * convolve_st(s, make_ir(0.7, 9, hf=1.5))
    s *= dbg(Lv - 9.0 - integrated(s))
    mix = V + m_d + s
    g = dbg(-14.0 - integrated(mix))
    out = limiter(mix * g, -1.7)[0]
    for _ in range(3):
        g *= dbg(-14.0 - integrated(out)); out = limiter(mix * g, -1.7)[0]
    out = np.stack([fades(c, 0.005, 0.4) for c in out])
    os.makedirs(os.path.join(ROOT, "out", "tower"), exist_ok=True); write_wav(os.path.join(ROOT, "out", "tower", "mix.wav"), out)
    for nm, x in (("voice", V), ("music", m_d), ("sfx", s)): write_wav(os.path.join(HERE, f"stem_{nm}.wav"), x * g)
    with open(os.path.join(HERE, "cues.md"), "w", encoding="utf-8") as f:
        f.write(f"# Tower cues\n\nlength {DUR:.3f} s ({TOTAL} frames), {integrated(out):.2f} LUFS, TP {true_peak(out):.2f} dBTP\n\n")
        f.write("SFX: Freesound CC0 previews, https://freesound.org/s/<id> (id = file name suffix). Music: Hide and Sneak (user's file).\n\n")
        for t, nm in sorted(CUES): f.write(f"- {t:6.2f}  {nm}\n")
    print("LUFS", round(integrated(out), 2), "TP", round(true_peak(out), 2), "len", out.shape[1] / SR)
