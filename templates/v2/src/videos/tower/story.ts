// Timeline of "The Tower That Almost Fell" (Citicorp Center, New York, 1978). 20 shots cut from the narration word
// times (words.json next to this file): the hook opens mid-storm with the tower already swaying (frame 0), then the
// mystery (night welders, Red Cross plans, the hurricane), "You see..." the stilts + the church, the student's
// question, the engineer's maths, bolts vs welds, the 1-in-16-year storm, the welding, the hurricane turning away,
// the newspaper strike, 17 years of secret. Camera keys (cubic Hermite, clamped tangents), kicks, lens per shot.
import WORDS from "./words.json";
import { OFFICE, ENG, LEX, STREET_W } from "./places";

export const FPS = 30;
export const D0 = 0;
export type V3 = [number, number, number];
type Word = { w: string; s: number; e: number };
const WD = WORDS as Word[];
export const WORDS_T = WD;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z'-]/g, "");
/** index of the n-th occurrence (0-based) of a word in the narration */
export const wi = (w: string, n = 0) => {
  let k = -1;
  for (let i = 0; i < WD.length; i++) if (norm(WD[i].w) === w && ++k === n) return i;
  throw new Error("word not found: " + w + " #" + n);
};
export const ws = (i: number) => WD[Math.min(i, WD.length - 1)].s;
export const we = (i: number) => WD[Math.min(i, WD.length - 1)].e;
export const T = (w: string, n = 0) => ws(wi(w, n));
export const TE = (w: string, n = 0) => we(wi(w, n));
export const wf = (i: number, lead = 2) => Math.max(0, Math.round(ws(i) * FPS) - lead);
export const TOTAL = Math.round((WD[WD.length - 1].e + 1.3) * FPS);

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;

// ---------------- events (s) ----------------
export const E = {
  five: T("five"), welders: T("welders"), ripped: T("ripped"), dawn: T("dawn"),
  red: T("red"), evacuate: T("evacuate"), ten: T("ten"),
  hurricane: T("hurricane"), coast: T("coast"),
  stilts: T("stilts"), church: T("church"), corner: T("corner"),
  called: T("called"), engineer: T("engineer"), question: T("question"), wind: T("wind"), corners: T("corners"),
  math: T("math"), again: T("again"), money: T("money"), bolts: T("bolts"), welds: T("welds"),
  storm: T("storm"), knock: T("knock"), over: T("over"),
  welded: T("welded"), plates: T("plates"), joints: T("joints"),
  turned: T("turned"), sea: T("sea"), strike: T("strike"), secret: T("secret", 1), seventeen: T("seventeen"),
};
/** lightning strikes (s): the hook storm + the 16-year storm */
export const BOLTS = [0.0, 0.85, 2.3, T("storm") + 0.25, T("knock") + 0.05, T("over") + 0.2];
export const flashAt = (t: number) => {
  let a = 0;
  for (const b of BOLTS) { const d = t - b; if (d >= 0 && d < 0.5) a = Math.max(a, (d < 0.06 ? 1 : 0.55 * Math.exp(-(d - 0.06) / 0.08)) + (d > 0.14 && d < 0.2 ? 0.6 : 0)); }
  return Math.min(1, a);
};

// ---------------- shots ----------------
export type Light = "day" | "golden" | "indoor" | "night" | "lamp" | "dusk";
export type Place = "city" | "office" | "eng";
export type ShotDef = { id: number; a: number; b: number; light: Light; place: Place; storm: boolean };
const cut = (w: string, n = 0) => Math.max(0, Math.round(T(w, n) * FPS) - 3);
const cutT = (t: number) => Math.max(0, Math.round(t * FPS));
export const B = [0, cutT(1.4), cut("and"), cut("every"), cut("and", 1), cut("they"), cutT(T("red") - 0.15), cut("and", 3), cut("you"),
  cut("because"), cut("one"), cut("engineer"), cut("what"), cut("he"), cut("to", 1), cutT(T("storm") - 0.15), cut("so"), cut("then", 1),
  cut("and", 4), cutT(T("secret", 1) - 0.15)];
const DEF: [Light, Place, boolean][] = [
  ["night", "city", true], ["night", "city", true], ["day", "city", false], ["dusk", "city", false], ["night", "city", false],   // 1-5
  ["lamp", "office", false], ["indoor", "eng", false], ["indoor", "eng", false], ["day", "city", false], ["day", "city", false],  // 6-10
  ["day", "city", false], ["indoor", "eng", false], ["day", "city", false], ["indoor", "eng", false], ["lamp", "office", false], // 11-15
  ["night", "city", true], ["lamp", "office", false], ["indoor", "eng", false], ["day", "city", false], ["golden", "city", false]]; // 16-20
export const SHOTS: ShotDef[] = DEF.map(([light, place, storm], i) => ({ id: i + 1, a: B[i], b: i + 1 < B.length ? B[i + 1] : TOTAL, light, place, storm }));
export const XFADE: Record<number, number> = {};
export const FLASH_AT = -100;
export const shotAt = (f: number) => { let s = SHOTS[0]; for (const x of SHOTS) if (f >= x.a) s = x; return s; };
export const layersAt = (f: number): { id: number; alpha: number }[] => [{ id: shotAt(f).id, alpha: 1 }];
export const shotStart = (id: number) => SHOTS[id - 1].a / FPS;
export const shotEnd = (id: number) => SHOTS[id - 1].b / FPS;

/** the tower's lean (rad, about z through the west stilt foot): the hook storm + the imagined 16-year storm */
export const tiltAt = (id: number, t: number) => {
  if (id === 1) return 0.035 + 0.02 * Math.sin(t * 3.1) + 0.01 * t;
  if (id === 2) { const u = smooth((t - shotStart(2)) / (shotEnd(2) - shotStart(2))); return 0.05 + 0.11 * u + 0.012 * Math.sin(t * 4); }
  if (id === 16) { const u = smooth((t - E.knock + 0.3) / (E.over + 0.6 - E.knock)); return 0.008 * Math.sin(t * 2.6) + 0.24 * u * u; }
  return 0;
};
/** the hurricane on the TV map: 0..1 along its track up the coast; after "turned" it curls away east */
export const stormTrack = (id: number, t: number) => id === 8 ? 0.15 + 0.45 * clamp01((t - shotStart(8)) / (shotEnd(8) - shotStart(8))) : id === 18 ? 0.62 + 0.38 * smooth((t - E.turned + 0.2) / 1.6) : 0;

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type K = { t: number; p: V3; l: V3; fov: number; roll?: number; ease?: boolean };
const st = (id: number) => shotStart(id), en = (id: number) => shotEnd(id);
const [ox, , oz] = OFFICE, [ex, , ez] = ENG;
const O = (x: number, y: number, z: number): V3 => [ox + x, y, oz + z];
const G = (x: number, y: number, z: number): V3 => [ex + x, y, ez + z];
export const KEYS: Record<number, K[]> = {
  1: [ // hook: storm, from the street straight up the swaying tower, rain, lightning
    { t: 0, p: [-30, 1.4, 52], l: [-6, 120, 0], fov: 62, roll: 0.06 },
    { t: en(1), p: [-29, 1.6, 50], l: [-8, 135, 0], fov: 60, roll: 0.03 },
  ],
  2: [ // hook: wide over the rooftops, the tower leaning out over the city
    { t: st(2), p: [-210, 70, 260], l: [-10, 120, 0], fov: 44 },
    { t: en(2), p: [-200, 66, 248], l: [-18, 118, 0], fov: 42 },
  ],
  3: [ // ...and nobody knew: a calm day on Lexington, people walking past under the stilts
    { t: st(3), p: [LEX + STREET_W + 1.6, 1.7, 30], l: [14, 16, 4], fov: 54 },
    { t: en(3), p: [LEX + STREET_W + 1.4, 1.75, 27.5], l: [14, 19, 2], fov: 52 },
  ],
  4: [ // five o'clock: the office workers stream out into the sunken plaza
    { t: st(4), p: [-5, 1.6, 36], l: [-12, 2.6, 14], fov: 46 },
    { t: en(4), p: [-6.5, 1.7, 33], l: [-12, 2.8, 14], fov: 44 },
  ],
  5: [ // night: the welders' truck at the kerb, men with tanks walk in past the guard
    { t: st(5), p: [8, 1.5, 38], l: [-8, 1.8, 30], fov: 46 },
    { t: en(5), p: [6.5, 1.55, 37], l: [-9, 1.9, 29], fov: 44 },
  ],
  6: [ // the office floor at night: drywall ripped open, a welder at the steel brace, sparks
    { t: st(6), p: O(-5.5, 1.5, 1.0), l: O(0, 1.9, 8), fov: 50 },
    { t: en(6), p: O(-4.2, 1.55, 2.4), l: O(0, 1.9, 8), fov: 48 },
  ],
  7: [ // the Red Cross map of the blocks around the tower, the red circle drawn
    { t: st(7), p: G(4.6, 2.6, 5.2), l: G(6.4, 0.95, 2.6), fov: 46 },
    { t: en(7), p: G(4.9, 2.4, 4.8), l: G(6.4, 0.95, 2.6), fov: 44 },
  ],
  8: [ // the TV weather map: the hurricane coming up the coast
    { t: st(8), p: G(-5.2, 1.45, 4.4), l: G(-7, 1.4, 3), fov: 42 },
    { t: en(8), p: G(-5.6, 1.42, 4.0), l: G(-7, 1.4, 3), fov: 40 },
  ],
  9: [ // "You see": low from 53rd St, rising - the tower stands on four stilts in the middle of its sides
    { t: st(9), p: [-34, 1.6, 66], l: [0, 22, 0], fov: 54 },
    { t: en(9), p: [-36, 9, 70], l: [0, 34, 0], fov: 52, ease: true },
  ],
  10: [ // the little church under the corner, the tower hanging over it
    { t: st(10), p: [LEX + 2, 1.6, -44], l: [22, 8, -15], fov: 54 },
    { t: en(10), p: [LEX + 1, 1.7, -42], l: [20, 13, -15], fov: 52 },
  ],
  11: [ // a student at a phone booth on the corner
    { t: st(11), p: [LEX - 15.6, 1.65, 33.2], l: [LEX - 13, 1.55, 28.6], fov: 44 },
    { t: en(11), p: [LEX - 15.1, 1.65, 32.4], l: [LEX - 13, 1.55, 28.6], fov: 40 },
  ],
  12: [ // the engineer picks up the phone
    { t: st(12), p: G(1.6, 1.45, 3.4), l: G(0, 1.35, 0.6), fov: 44 },
    { t: en(12), p: G(1.3, 1.45, 2.9), l: G(0, 1.35, 0.6), fov: 42 },
  ],
  13: [ // aerial: the wind hits the tower's corners
    { t: st(13), p: [80, 205, 178], l: [52, 165, 0], fov: 50 },
    { t: en(13), p: [70, 210, 168], l: [48, 165, 0], fov: 48 },
  ],
  14: [ // the maths, then the maths again
    { t: st(14), p: G(-0.2, 1.75, 1.9), l: G(0, 0.85, 0.2), fov: 46 },
    { t: E.again - 0.1, p: G(0.3, 1.6, 1.6), l: G(0, 1.0, 0.2), fov: 44 },
    { t: en(14), p: G(0.4, 1.5, 1.4), l: G(0, 1.25, 0.2), fov: 40 },
  ],
  15: [ // the joint: bolts where welds should be
    { t: st(15), p: O(-1.4, 1.95, 6.3), l: O(0.2, 1.95, 8), fov: 44 },
    { t: en(15), p: O(-1.0, 1.95, 6.6), l: O(0.2, 1.95, 8), fov: 40 },
  ],
  16: [ // the 16-year storm: the tower tips toward the city
    { t: st(16), p: [-230, 72, 300], l: [-20, 110, 0], fov: 44 },
    { t: en(16), p: [-240, 68, 310], l: [-50, 95, 0], fov: 46 },
  ],
  17: [ // night after night: the whole floor of welders, sparks, the plates going on
    { t: st(17), p: O(-8, 2.2, -2), l: O(0, 1.6, 8), fov: 52 },
    { t: en(17), p: O(-5, 2.0, -0.5), l: O(1, 1.7, 8), fov: 50 },
  ],
  18: [ // the hurricane turns out to sea; the engineer breathes out
    { t: st(18), p: G(-4.8, 1.5, 5.2), l: G(-7, 1.4, 3), fov: 46 },
    { t: en(18), p: G(-4.2, 1.55, 5.8), l: G(-6.6, 1.4, 3), fov: 50 },
  ],
  19: [ // the newspapers: the newsstand on Lexington, empty racks, ON STRIKE
    { t: st(19), p: [LEX + 7, 1.6, 9.5], l: [LEX + 12.4, 1.5, 4.0], fov: 46 },
    { t: en(19), p: [LEX + 6.6, 1.6, 10.6], l: [LEX + 12.4, 1.6, 4.0], fov: 46 },
  ],
  20: [ // golden hour: from the corner, rising up the tower to the slanted crown
    { t: st(20), p: [-175, 58, 205], l: [-4, 140, 0], fov: 46 },
    { t: en(20), p: [-190, 68, 222], l: [-4, 175, 0], fov: 44, ease: true },
  ],
};
const herm = (p1: number, p2: number, m1: number, m2: number, u: number) => {
  const u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * p1 + (u3 - 2 * u2 + u) * m1 + (-2 * u3 + 3 * u2) * p2 + (u3 - u2) * m2;
};
const path = (keys: K[], t: number) => {
  if (t <= keys[0].t) return { pos: keys[0].p, look: keys[0].l, fov: keys[0].fov, roll: keys[0].roll ?? 0 };
  let i = 0;
  while (i < keys.length - 2 && t >= keys[i + 1].t) i++;
  const k1 = keys[i], k2 = keys[i + 1], k0 = keys[Math.max(0, i - 1)], k3 = keys[Math.min(keys.length - 1, i + 2)];
  const dt = Math.max(1e-3, k2.t - k1.t), u = clamp01((t - k1.t) / dt);
  const v = (sel: (k: K) => V3) => [0, 1, 2].map((j) => {
    const lim = 1.5 * Math.abs(sel(k2)[j] - sel(k1)[j]) + 0.05;
    const tan = (a: K, b: K, ease?: boolean) => (ease || b.t === a.t ? 0 : ((sel(b)[j] - sel(a)[j]) / (b.t - a.t)) * dt);
    const m1 = Math.max(-lim, Math.min(lim, tan(k0, k2, k1.ease)));
    const m2 = Math.max(-lim, Math.min(lim, tan(k1, k3, k2.ease)));
    return herm(sel(k1)[j], sel(k2)[j], m1, m2, u);
  }) as V3;
  const sm = u * u * (3 - 2 * u);
  return { pos: v((k) => k.p), look: v((k) => k.l), fov: k1.fov + (k2.fov - k1.fov) * sm, roll: (k1.roll ?? 0) + ((k2.roll ?? 0) - (k1.roll ?? 0)) * sm };
};
// impact kicks (flip sign every frame, decay over 7 f); the blast shakes for longer
const KICKS: Record<number, [number, number][]> = {
  1: [[0, 2.0], [0.85, 1.4]], 2: [[2.3, 1.2]], 14: [[E.again, 0.5]], 16: [[BOLTS[3], 1.2], [BOLTS[4], 1.6], [BOLTS[5], 1.4]],
  5: [[E.welders + 0.3, 0.3]],
};
export const kickAt = (id: number, t: number) => {
  let a = 0;
  for (const [t0, gg] of KICKS[id] ?? []) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += gg * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};
export const camAt = (id: number, f: number): Cam => {
  const t = f / FPS, c = path(KEYS[id], t), a = kickAt(id, t);
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
};
export const keyEnd = (_id: number, f: number) => f;

// ---------------- lens ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
const DV = [2, 0, 7, 8, 7, 10, 9, 10, 3, 4, 12, 11, 0, 12, 12, 0, 8, 10, 9, 2];
export const DOF: Dof[] = DV.map((c, i) => ({ f: B[i], cInf: c }));
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
export const focusAt = (id: number, f: number): V3 => { const d = dofAt(f); return d.focus ? d.focus(f) : camAt(id, f).look; };
export type Fg = { a: number; b: number; kit: string; pos: V3; s?: number; yaw?: number };
export const FOREGROUND: Fg[] = [];
