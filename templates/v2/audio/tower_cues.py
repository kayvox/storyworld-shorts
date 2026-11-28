# Cue sheet for "The Tower That Almost Fell" (Citicorp Center, 1978): imported by tower_sound.py. File clips from dl/
# (Freesound CC0) + numpy-synthesized thunder, rain, steel groans, welding, a 1970s phone bell, TV static, traffic.
import numpy as np
from dsp import SR, ns, rng, bp, lp, hp, pan, fades

R = rng(31)

def thunder(big=1.0, dur=5.0):
    """close lightning: a white crack, a ripping tear, then a long low roll (stereo)"""
    n = ns(dur); t = np.arange(n) / SR
    crack = hp(R.standard_normal(n), 1500) * np.exp(-t / 0.03) * 1.4
    tear = bp(R.standard_normal(n), 300, 3000) * np.exp(-t / 0.25) * (1 + np.sign(np.sin(2 * np.pi * 23 * t)) * 0.4)
    roll = lp(R.standard_normal(n), 140) * np.exp(-t / 1.6) * (1 + 0.6 * np.sin(2 * np.pi * 1.3 * t + 1)) * 3.2 * big
    L = crack + tear + roll
    Rr = crack * 0.9 + bp(R.standard_normal(n), 300, 3000) * np.exp(-t / 0.25) + roll
    return np.stack([fades(c, 0.001, 1.0) for c in (L, Rr)])

def rain(dur, heavy=1.0):
    """steady heavy rain: band-limited hiss + random drops"""
    n = ns(dur); y = []
    for _ in range(2):
        h = bp(R.standard_normal(n), 900, 9000) * 0.6 + lp(R.standard_normal(n), 400) * 0.35 * heavy
        drops = np.zeros(n); idx = R.integers(0, n, int(dur * 90))
        drops[idx] = R.uniform(0.3, 1.0, len(idx)); drops = hp(np.convolve(drops, np.exp(-np.arange(80) / 12), "same"), 2000) * 0.5
        y.append(fades(h + drops, 0.4, 0.4))
    return np.stack(y)

def groan(dur=2.5, f0=55.0, depth=1.0):
    """a steel frame under load: low bowed metal groan with beating partials and creaks"""
    n = ns(dur); t = np.arange(n) / SR
    f = f0 * (1 + 0.12 * np.sin(2 * np.pi * 0.35 * t) + 0.03 * np.sin(2 * np.pi * 5.1 * t))
    ph = 2 * np.pi * np.cumsum(f) / SR
    v = np.sin(ph) + 0.6 * np.sin(2.01 * ph) + 0.4 * np.sin(3.03 * ph) + 0.25 * np.sin(4.7 * ph)
    v = v * (0.6 + 0.4 * np.abs(np.sin(2 * np.pi * 0.7 * t))) + 0.3 * bp(R.standard_normal(n), 200, 900) * np.abs(np.sin(2 * np.pi * 2.3 * t)) ** 4
    v *= np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 0.5 * depth
    return fades(v, 0.05, 0.4)

def weld(dur):
    """arc welding: a frying crackle + buzzing hum, with stuttering bursts"""
    n = ns(dur); t = np.arange(n) / SR
    fry = np.zeros(n); idx = R.integers(0, n, int(dur * 900)); fry[idx] = R.standard_normal(len(idx))
    fry = bp(np.convolve(fry, np.exp(-np.arange(40) / 6), "same"), 1500, 9000)
    hum = (np.sin(2 * np.pi * 120 * t) + 0.5 * np.sin(2 * np.pi * 240 * t)) * 0.15
    gate = (np.sin(2 * np.pi * 0.45 * t + R.uniform(0, 6)) > -0.4).astype(float)
    gate = np.convolve(gate, np.ones(400) / 400, "same")
    return fades((fry * 1.2 + hum) * gate, 0.05, 0.1)

def bell(dur):
    """a 1970s desk phone: two bell gongs hammered at ~20 Hz, 2 s on / 4 s off"""
    n = ns(dur); t = np.arange(n) / SR
    g = np.sin(2 * np.pi * 980 * t) + 0.7 * np.sin(2 * np.pi * 1180 * t) + 0.3 * np.sin(2 * np.pi * 2650 * t)
    ham = (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 20 * t))) * np.exp(-((t * 20) % 1) * 3)
    on = ((t % 3.0) < 1.6).astype(float)
    return fades(g * ham * on, 0.002, 0.15)

def static(dur):
    n = ns(dur); t = np.arange(n) / SR
    return fades(bp(R.standard_normal(n), 2000, 8000) * (0.7 + 0.3 * np.sin(2 * np.pi * 50 * t)), 0.02, 0.1)

def beeps(n=3, f=1400.0):
    """weather-bulletin alert beeps"""
    out = []
    for k in range(n):
        t = np.arange(ns(0.12)) / SR; out += [np.sin(2 * np.pi * f * t) * np.hanning(len(t)), np.zeros(ns(0.08))]
    return np.concatenate(out)

def clicks(dur, rate=7.0):
    """calculator keys: short plastic clicks"""
    y = np.zeros(ns(dur) + ns(0.1)); tm = 0.0
    while tm < dur:
        a = ns(tm); m = ns(0.02); c = hp(R.standard_normal(m), 2500) * np.exp(-np.arange(m) / (SR * 0.003))
        y[a:a + m] += c * R.uniform(0.6, 1.0); tm += R.exponential(1 / rate) + 0.05
    return y

def traffic(dur, density=1.0):
    """1970s Midtown: engine rumble bed + passing cars (filtered noise swells) + distant horns"""
    n = ns(dur); t = np.arange(n) / SR
    bed = lp(R.standard_normal(n), 300) * 0.5
    y = np.stack([bed, lp(R.standard_normal(n), 300) * 0.5])
    tm = R.uniform(0, 1)
    while tm < dur:
        d = R.uniform(1.5, 3.0); m = ns(d); tt = np.arange(m) / SR
        sw = bp(R.standard_normal(m), 200, 1800) * np.exp(-((tt - d / 2) / (d / 5)) ** 2) * R.uniform(0.6, 1.2)
        p = np.linspace(-0.8, 0.8, m) * (1 if R.random() > 0.5 else -1)
        a = ns(tm); k = min(m, n - a)
        if k > 0: y[0, a:a + k] += sw[:k] * np.sqrt(0.5 - p[:k] / 2); y[1, a:a + k] += sw[:k] * np.sqrt(0.5 + p[:k] / 2)
        tm += R.exponential(1.4 / density)
    for _ in range(int(dur * 0.25 * density) + 1):
        a = ns(R.uniform(0, max(0.1, dur - 0.6))); m = ns(R.uniform(0.25, 0.5)); tt = np.arange(m) / SR
        f = R.choice([350.0, 415.0, 440.0])
        h = (np.sign(np.sin(2 * np.pi * f * tt)) + np.sign(np.sin(2 * np.pi * f * 1.26 * tt))) * 0.08
        h = lp(h, 2500) * np.hanning(m); k = min(m, n - a)
        if k > 0: y[:, a:a + k] += pan(h[:k], R.uniform(-0.6, 0.6))
    return np.stack([fades(c, 0.3, 0.3) for c in y])

def murmur(dur, voices=10):
    n = ns(dur); y = np.zeros((2, n))
    for _ in range(voices):
        t = np.arange(n) / SR; f = R.uniform(110, 220)
        v = bp(R.standard_normal(n), f, f * 6) * (0.5 + 0.5 * np.sin(2 * np.pi * R.uniform(2, 4) * t + R.uniform(0, 6))) ** 2
        y += pan(v, R.uniform(-0.7, 0.7))
    return np.stack([fades(c, 0.4, 0.4) for c in y])

def steps(dur, rate=3.5):
    y = np.zeros(ns(dur) + ns(0.2)); tm = 0.0
    while tm < dur:
        a = ns(tm); m = ns(0.07); c = bp(R.standard_normal(m), 150, 2500) * np.exp(-np.arange(m) / (SR * 0.012))
        y[a:a + m] += c * R.uniform(0.5, 1.0); tm += 1 / rate * R.uniform(0.8, 1.2)
    return y

def build(ev, evx, B, E, DUR):
    b = B
    # ---- 1-2 hook: storm, the tower sways and groans (frame 0 = thunder crack) ----
    evx(0.0, thunder(1.3), -1, 0.0, "thunder hook")
    evx(0.0, rain(b[2] + 0.3), -10, 0.0, "rain")
    ev(0.0, "wind_877972", -11, dur=b[2] + 0.4, fout=0.4)
    evx(0.05, groan(2.6, 48, 1.0), -6, -0.2, "steel groan")
    ev(0.1, "creak_578491", -9, dur=2.0)
    evx(0.85, thunder(0.7, 3.0), -7, 0.4, "thunder 2")
    evx(b[1], groan(2.4, 41, 1.0), -5, 0.2, "steel groan big")
    evx(2.3, thunder(1.0, 3.5), -4, -0.3, "thunder 3")
    ev(b[1], "rumble_473725", -9, dur=b[2] - b[1] + 0.3, fout=0.3)
    # ---- 3 calm day ----
    evx(b[2], traffic(b[3] - b[2] + 0.3, 0.8), -13, 0.0, "traffic day")
    ev(b[2] + 0.2, "pigeons_741562", -16, dur=b[3] - b[2])
    # ---- 4 five o'clock ----
    evx(b[3], traffic(b[4] - b[3] + 0.2, 0.6), -17, 0.0, "traffic dusk")
    ev(b[3], "tourists_195725", -14, dur=b[4] - b[3] + 0.2, fout=0.3)
    evx(b[3], steps(b[4] - b[3], 6), -16, 0.0, "crowd steps")
    ev(E["five"] - 0.05, "ding_877981", -10, dur=1.6)
    # ---- 5 night: welders' truck ----
    ev(b[4], "night_400353", -14, dur=b[5] - b[4] + 0.2, fout=0.2)
    ev(b[4] + 0.15, "impact_177242", -12, dur=0.6)                 # truck door slams
    evx(b[4] + 0.4, steps(b[5] - b[4] - 0.4, 4), -15, -0.2, "boots")
    ev(E["welders"] + 0.3, "rattle_232244", -16, dur=1.0)            # gas bottles clank
    # ---- 6 office: ripping the wall, welding ----
    ev(E["ripped"] - 0.05, "crack_426852", -8, dur=0.9)
    evx(b[5] + 0.6, weld(b[6] - b[5] - 0.6), -9, 0.1, "weld")
    ev(b[5], "construction_193351", -20, dur=b[6] - b[5], fout=0.2)
    # ---- 7 Red Cross map ----
    evx(E["ten"] - 0.05, hp(R.standard_normal(ns(0.25)), 3000) * np.exp(-np.arange(ns(0.25)) / (SR * 0.06)), -18, 0.2, "marker squeak")
    ev(b[6], "riser_711068", -18, dur=b[7] - b[6], fout=0.5)
    # ---- 8 TV hurricane ----
    evx(b[7], static(0.35), -16, 0.0, "tv on")
    evx(b[7] + 0.4, beeps(3), -15, 0.0, "alert beeps")
    ev(b[7], "wind_726319", -15, dur=b[8] - b[7], fout=0.4)
    # ---- 9 "You see": whoosh into the day, the stilts ----
    ev(b[8] - 0.3, "whoosh_267951", -10, dur=1.2)
    evx(b[8], traffic(b[10] - b[8] + 0.3, 1.0), -15, 0.0, "traffic day 2")
    # ---- 10 church bells ----
    ev(b[9] + 0.1, "bells_426642", -12, dur=b[10] - b[9], fout=0.6)
    # ---- 11 phone booth: coin + dial ----
    ev(b[10] + 0.1, "cupfall_507806", -18, dur=0.4)
    evx(b[10] + 0.5, clicks(0.8, 9), -18, 0.0, "dial")
    # ---- 12 the engineer's phone rings ----
    evx(b[11], bell(max(0.3, E["engineer"] + 0.25 - b[11])), -11, 0.25, "phone bell")
    # ---- 13 aerial wind on the corners ----
    ev(b[12], "wind_667701", -9, dur=b[13] - b[12], fout=0.4)
    ev(E["corners"] - 0.25, "whoosh_219095", -10, dur=1.0)
    # ---- 14 maths, then again ----
    evx(b[13] + 0.2, clicks(E["again"] - b[13] - 0.3, 8), -15, -0.1, "calculator")
    ev(E["again"] - 0.05, "impact_719831", -9, dur=1.2)
    ev(E["again"] + 0.1, "gasp_264376", -12, dur=0.8)
    # ---- 15 bolts, not welds ----
    ev(E["money"], "ding_880778", -15, dur=0.8)
    for k in range(3): evx(E["bolts"] + 0.1 * k, hp(R.standard_normal(ns(0.08)), 2000) * np.exp(-np.arange(ns(0.08)) / (SR * 0.01)), -15, 0.0, "bolt tick")
    ev(E["welds"] - 0.05, "impact_816376", -12, dur=0.8)
    # ---- 16 the 16-year storm: the tower tips ----
    evx(b[15], rain(b[16] - b[15] + 0.3, 1.3), -9, 0.0, "rain storm")
    ev(b[15], "wind_877972", -9, dur=b[16] - b[15] + 0.3, fout=0.4)
    for k, tb in enumerate(E["bolts3"]): evx(tb, thunder(0.9 + 0.2 * k, 3.5), -4 + k, (-0.3, 0.3, 0.0)[k], "thunder storm")
    evx(E["knock"] - 0.2, groan(2.8, 38, 1.0), -4, 0.0, "steel groan tip")
    ev(E["knock"], "quake_199803", -8, dur=b[16] - E["knock"] + 0.2, fout=0.3)
    ev(E["over"] - 0.1, "creak_844329", -7, dur=1.4)
    # ---- 17 welding every night ----
    evx(b[16] + 0.2, weld(b[17] - b[16] - 0.2), -9, -0.3, "weld L")
    evx(b[16] + 0.6, weld(b[17] - b[16] - 0.6), -11, 0.35, "weld R")
    for k in range(3): ev(E["welded"] + 0.2 + 0.55 * k, "impact_804682", -14, dur=0.5)
    # ---- 18 the hurricane turns ----
    evx(b[17], static(0.3), -17, 0.0, "tv")
    ev(E["turned"], "whoosh_701104", -13, dur=1.4)
    ev(E["sea"] + 0.3, "laughmen_482830", -22, dur=1.2)          # a breath of relief in the room
    # ---- 19 newspaper strike ----
    evx(b[18], traffic(b[19] - b[18] + 0.2, 0.7), -16, 0.0, "traffic")
    evx(b[18], murmur(b[19] - b[18], 8), -17, 0.0, "picket")
    # ---- 20 golden: calm city, the secret ----
    evx(b[19], traffic(DUR - b[19], 0.4), -20, 0.0, "traffic far")
    ev(b[19] + 0.2, "pigeons_741563", -20, dur=DUR - b[19] - 0.2, fout=1.0)
    ev(E["seventeen"] - 0.2, "riser_826672", -16, dur=DUR - E["seventeen"], fout=0.6)
