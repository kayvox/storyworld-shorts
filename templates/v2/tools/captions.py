"""Caption blocks (1-3 words by phrase) from voice/words.json -> out/tower/captions.ass (burned in by ffmpeg).
Rules (Ricks-level standard): break after , . ! ? or a pause > 0.25 s, max 3 words / 14 chars, numbers as digits,
no ellipses; white Arial Black, 7 px black outline + soft shadow, centred at y = 1350 (1080x1920)."""
import json, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W = json.load(open(os.path.join(ROOT, "voice", "words.json"), encoding="utf-8"))
JOIN = {("nineteen", "seventy-eight"): "1978", ("two", "hundred"): "200"}
core = lambda s: re.sub(r"[^\w'-]", "", s.lower())
items, i = [], 0
while i < len(W):
    w = W[i]
    if i + 1 < len(W) and (core(w["w"]), core(W[i + 1]["w"])) in JOIN:
        tail = re.sub(r"[\w'-]", "", W[i + 1]["w"])
        items.append([JOIN[(core(w["w"]), core(W[i + 1]["w"]))] + tail, w["s"], W[i + 1]["e"]]); i += 2; continue
    ww = w["w"].replace("...", "").replace("…", "")
    DIG = {"ten": "10", "sixteen": "16", "seventeen": "17"}
    c0 = core(ww)
    if c0 in DIG: ww = re.sub(r"[\w'-]+", DIG[c0], ww, count=1)
    items.append([ww, w["s"], w["e"]]); i += 1
blocks = []
for t, a, b in items:
    nb = not blocks or len(blocks[-1]["w"]) >= 3 or blocks[-1]["w"][-1][-1] in ",.!?:" or a - blocks[-1]["e"] > 0.25 \
        or len(" ".join(blocks[-1]["w"] + [t])) > 14
    if nb: blocks.append({"w": [t], "s": a, "e": b})
    else: blocks[-1]["w"].append(t); blocks[-1]["e"] = b
ts = lambda x: f"{int(x // 3600)}:{int(x % 3600 // 60):02d}:{x % 60:05.2f}"
head = """[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cap,Arial Black,108,&H00FFFFFF,&H00FFFFFF,&H00000000,&H78000000,0,0,0,0,100,100,0,0,1,8,4,5,40,40,0,1
Style: Hook,Arial Black,92,&H0030D8FF,&H00FFFFFF,&H00000000,&H90000000,0,0,0,0,100,100,0,0,1,9,5,5,40,40,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
lines = [r"Dialogue: 1,0:00:00.00,0:00:02.70,Hook,,0,0,0,,{\pos(540,360)\fad(0,150)}THIS TOWER\N{\c&H00FFFFFF&}ALMOST FELL"]
for k, bl in enumerate(blocks):
    a = bl["s"]; e = bl["e"] + 8 / 30
    if k + 1 < len(blocks): e = min(e, blocks[k + 1]["s"])
    e = max(e, a + 4 / 30)
    txt = " ".join(bl["w"]).strip().rstrip(",")
    lines.append(f"Dialogue: 0,{ts(a)},{ts(e)},Cap,,0,0,0,,{{\\pos(540,1350)}}{txt}")
out = os.path.join(ROOT, "out", "tower", "captions.ass")
open(out, "w", encoding="utf-8").write(head + "\n".join(lines) + "\n")
print(len(blocks), "blocks:", " | ".join(" ".join(b["w"]) for b in blocks))
