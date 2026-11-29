# Changelog

## v2.0 (2026-11-28): our production pipeline (Pisa → Alaska → Ford → Whale → Citicorp)
| Area | v1 (bridge) | v2 | Why |
|---|---|---|---|
| Opening | Calm setting line | Frame 0 = physical action going wrong, big hook text 0-2.7 s, calm first line | Ball short: 42 % stayed; Pisa: 40 % (theatrical voice, reveal instead of action) |
| Format | Chronicle | Mystery first, then "You see…"; "mocked, then right"; stranger test | User's script brief |
| Captions | None | 1-3 word ASS blocks, Arial Black 108, digits, y=1350 | User asked |
| Voice | Any TTS + hand-fixed timings | ElevenLabs per line + faster-whisper word timings (assemble_voice.py, NUM map) | Exact sync, emotion per line |
| World | Kenney kit, painted town | Procedural sets.ts (Batch merge, canvas textures, unlit night windows, 12 point lamps) + Blender GLB props | Detail level, night scenes |
| Shots | CAMS with closures | `B` cuts from word times, `KEYS` Hermite keys, `DEF` light/place per shot | Faster to retime |
| Sound | Original march score | User's Hide and Sneak + Freesound CC0 clips (`ev`) + numpy synths (`evx`), -14 LUFS TP -1.7 | Music rule, realism |
| Export | 2K 1440x2560 crf 16 | 1080x1920 14M yuv420p tv | Speed; no gain on Shorts |
| Render | One remotion render | render_<n>.ps1, 200-frame resumable chunks, timeout 300 s | Hangs, session ends |
| Publish | — | Chrome extension upload + schedule 05:00 GMT+5 | Daily cadence |

- `templates/v2/` = the full Citicorp source (src, tools, audio, scripts, blender). Paths inside scripts point to D:\ProjectZ\citicorp-short: change them per project.
- Renamed to **StoryWorld Shorts** (storyworld-shorts). New "full world" standard in SKILL.md; showcase in docs/.
- The v1 skill text is in `SKILL_v1_bridge.md`. `templates/bridge/` and all `references/` images are unchanged.
