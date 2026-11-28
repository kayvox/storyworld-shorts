"""Fetch CC0 sound-effect previews (128 kbps mp3) from Freesound search pages.
Usage: python fetch_sfx.py  -> audio/dl/<tag>_<id>.mp3 + audio/dl/credits.tsv (id, tag, title, user, duration, url)."""
import os, re, sys, time, html, urllib.request, urllib.parse

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "audio", "dl")
os.makedirs(OUT, exist_ok=True)
UA = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"}
# tag: (query, how many)
Q = {
    "paper": ("newspaper rustle", 3),
    "paperslap": ("paper slap", 2),
    "newsboy": ("newsboy shouting extra", 2),
    "coins": ("coins clink pile", 3),
    "kaching": ("cash register ka-ching", 2),
    "bear": ("bear growl", 3),
    "arctic": ("arctic wind snow", 3),
    "snowsteps": ("footsteps snow crunch", 2),
    "sparkle": ("sparkle twinkle", 3),
    "pickaxe": ("pickaxe digging", 2),
    "gusher": ("oil gusher geyser", 2),
    "cheer": ("crowd cheering", 3),
    "envelope": ("envelope open paper", 2),
    "quill": ("quill pen writing", 2),
    "clock": ("clock ticking", 2),
    "toll": ("funeral bell toll", 2),
    "whisper": ("whispering crowd", 3),
    "carriage": ("horse carriage street", 2),
    "camp": ("campfire crackle", 2),
    "pump": ("oil pump jack machine", 2),
    "kids": ("children laughing", 2),
}

def get(url):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=40) as r:
        return r.read()

def main(only=None):
    cred = open(os.path.join(OUT, "credits.tsv"), "a", encoding="utf8")
    for tag, (q, n) in Q.items():
        if only and tag not in only:
            continue
        url = "https://freesound.org/search/?" + urllib.parse.urlencode({"q": q, "f": 'license:"Creative Commons 0"', "s": "Downloads desc"})
        try:
            page = get(url).decode("utf8", "replace")
        except Exception as e:
            print("ERR", tag, e); continue
        blocks = page.split('data-mp3="')[1:]
        got = 0
        for b in blocks:
            if got >= n:
                break
            mp3 = b.split('"', 1)[0].replace("-lq.mp3", "-hq.mp3")
            m = re.search(r"previews/\d+/(\d+)_", mp3)
            if not m:
                continue
            sid = m.group(1)
            title = re.search(r'title="([^"]{1,120})"', b)
            dur = re.search(r'data-duration="([\d.]+)"', b)
            user = re.search(r"/people/([^/]+)/", b)
            dst = os.path.join(OUT, f"{tag}_{sid}.mp3")
            if not os.path.exists(dst):
                try:
                    open(dst, "wb").write(get(mp3)); time.sleep(0.3)
                except Exception as e:
                    print("ERR dl", tag, sid, e); continue
            cred.write("\t".join([sid, tag, html.unescape(title.group(1)) if title else "", user.group(1) if user else "",
                                  dur.group(1) if dur else "", f"https://freesound.org/s/{sid}/"]) + "\n")
            got += 1
        print(tag, got)
        time.sleep(0.8)
    cred.close()

if __name__ == "__main__":
    main(set(sys.argv[1:]) or None)
