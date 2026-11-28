"""ElevenLabs narration, one request per line (emotion per line via style/stability, prosody continuity via
previous_text/next_text). Lines/pauses come from tts_chatter.LINES. -> voice/lines_el/lXX.wav + lines.json
Usage: python tools/tts_eleven.py [voice_id] [line numbers to redo...]"""
import ast, json, os, subprocess, sys, urllib.request
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "voice", "lines_el"); os.makedirs(OUT, exist_ok=True)
src = open(os.path.join(HERE, "lines.py"), encoding="utf-8").read()
LINES = ast.literal_eval(src.split("LINES = ", 1)[1].split("\n]", 1)[0] + "\n]")
args = sys.argv[1:]
voice = args.pop(0) if args and not args[0].isdigit() else "nPczCjzI2devNBz1zQrb"
redo = {int(a) for a in args}
key = os.environ["ELEVENLABS_API_KEY"]
for i, (text, ex, _cfg, _p) in enumerate(LINES):
    wav = os.path.join(OUT, f"l{i:02d}.wav")
    if redo and i not in redo: continue
    if not redo and os.path.exists(wav): continue
    k = max(0.0, min(1.0, (ex - 0.55) / 0.45))
    body = {"text": text, "model_id": "eleven_multilingual_v2",
            "previous_text": LINES[i - 1][0] if i else None, "next_text": LINES[i + 1][0] if i + 1 < len(LINES) else None,
            "voice_settings": {"stability": 0.62 - 0.2 * k, "similarity_boost": 0.8, "style": 0.05 + 0.4 * k, "use_speaker_boost": True, "speed": 1.08}}
    req = urllib.request.Request(f"https://api.elevenlabs.io/v1/text-to-speech/{voice}?output_format=mp3_44100_128",
                                 data=json.dumps(body).encode(), headers={"xi-api-key": key, "Content-Type": "application/json"})
    mp3 = wav[:-4] + ".mp3"
    open(mp3, "wb").write(urllib.request.urlopen(req, timeout=120).read())
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", mp3, "-ar", "48000", "-ac", "1", wav], check=True)
    print("made", i, flush=True)
json.dump([{"text": t, "pause": p} for t, _, _, p in LINES], open(os.path.join(OUT, "lines.json"), "w"), indent=1)
