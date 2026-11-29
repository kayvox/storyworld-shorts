<div align="center">

# 🎬 StoryWorld Shorts

### Turn one true story into a finished animated YouTube Short, with Claude Code.

Flat cartoon characters · a full 3D world · action-first hooks · captions · sound design · ready to upload

![showcase](docs/showcase.jpg)

*Frames from five Shorts made end-to-end with this skill: Citicorp Center, the Exploding Whale, Henry Ford's wall, the Alaska Purchase and the Tower of Pisa.*

![Claude Code](https://img.shields.io/badge/Claude%20Code-skill-d97757) ![three.js](https://img.shields.io/badge/three.js-world-black) ![Remotion](https://img.shields.io/badge/Remotion-render-0b84f3) ![1080x1920](https://img.shields.io/badge/1080×1920-30fps-555) ![license MIT](https://img.shields.io/badge/license-MIT-green)

</div>

---

## ✨ What it does
You give Claude a topic, or let it pick one. You get back a **45-60 s vertical Short**:

| | |
|---|---|
| 🪝 **Hook in frame 0** | The story opens mid-action: a storm, a blast, a crash. A big hook line ("THIS TOWER ALMOST FELL") is on screen for the first 2.7 s. |
| 🌆 **A full world, not a backdrop** | Streets with lamps, hydrants, taxis and newsstands. Offices with desks, phones and TV maps. Rain, lightning, sparks. Three depth layers and blue distance haze. |
| 🧍 **Flat cartoon characters** | Bean-head 2D cards with 14 expressions, period outfits, walk cycles and contact shadows. Lit by the scene. |
| 🎙️ **Narration that drives the edit** | ElevenLabs voice line by line, with word timings from whisper. Every cut and effect lands on its word. |
| 💬 **Captions** | Bold 1-3 word blocks, numbers as digits, burned in. |
| 🔊 **Sound design** | Freesound CC0 clips plus numpy synths (thunder, rain, steel groans, welding, phone bells, traffic), mixed with your music to -14 LUFS. |
| 🎞️ **Robust render** | Resumable 200-frame chunks: it survives crashes, sleep and session ends. A QA pass checks every frame for black, white, frozen and pop frames, plus loudness. |
| 📤 **Upload** | Fills in title and description and schedules the YouTube upload through Claude in Chrome. |

No AI video generator: everything is rendered on your own PC from code.

## 🧠 The story formula
1. **Hook (0-2 s):** the most shocking true fact, said calmly, over action already going wrong.
2. **Mystery:** strange events with no explanation yet (secret night welders, evacuation plans, a hurricane).
3. **"You see…":** the cause, with one simple idea (four stilts, because a little church owned the corner).
4. **Escalation and a mid-twist**, with something new every 3-5 s.
5. **Payoff:** end on it. No moral, no "subscribe".

The story types that worked best: *"the disaster nobody knew about"* and *"everyone laughed, and then they were right"*.

## 🛠️ Pipeline
```
topic + facts → script (lines.py) → ElevenLabs voice → whisper word timings
     → shot plan (story.ts) → world (places/sets/world.ts) → characters + fx (cast.ts)
     → stills for every shot → fix → sound mix → captions → chunk render → QA → upload
```

## 📦 What's inside
| Path | |
|---|---|
| `SKILL.md` | The skill: rules, the full-world standard, the pipeline, the YouTube upload, and every gotcha we hit |
| `templates/v2/` | The complete source of a finished 52 s short (Citicorp Center 1978): Remotion + three.js world, cast, story, voice tools, sound cues and mix, render/finish/QA scripts, Blender prop builder |
| `templates/bridge/` | The original v1 source ("The Bridge That Fell for a Song") with the tuned look values |
| `references/` | The style study: a style bible, 7 measured reports (motion, depth, textures, characters, lighting, outlines, grade), 38 frames and 20 contact sheets |
| `docs/` | Showcase frames |
| `CHANGELOG.md` | What changed from v1 to v2, and why |

## 🚀 Install
```bash
git clone https://github.com/hmahmudjanov8-alt/storyworld-shorts ~/.claude/skills/storyworld-shorts
```
You need:
- Node 18+ and Remotion 4 with `@remotion/three`
- Python 3.10+ with numpy, scipy and faster-whisper
- ffmpeg
- Optional: Blender 5 for props, and an ElevenLabs key in `ELEVENLABS_API_KEY`

Then, in Claude Code:
> *Use storyworld-shorts and make a short about the skyscraper that almost fell in 1978.*

Paths in `templates/v2/scripts/*` point to the author's folders (`D:\ProjectZ\...`). Point them at your own project. Bring your own music file.

## 💡 Tips
- Render stills of every shot first and look at them: most fixes are camera placement. The portrait frame is only about ±13° wide.
- Keep the Remotion temp folder on a big drive: every bundle copies `public/`.
- Hooks decide everything. Shorts that opened on a calm shot lost 60 % of viewers in 2 s.

## 📄 License
MIT for the code and docs. The reference frames in `references/` are included for style study only. Story, characters and voice should be your own.

⭐ **If this helped you make a Short, star the repo!**
