// The cast as lit flat cards in the 3D world (pool / Actor / Fx machinery kept from the skill's template): each frame
// every character asks for a drawing (key + draw call); the pool keeps one canvas per distinct drawing. Characters are
// yaw-only billboards shaded by cardShade(); standing ones get a multiply contact blob. Effects are unlit cards.
// Cards, effects and blobs live on the NOINK layer so the world ink pass never outlines their quads.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, volunteer, fxShadow, fxContact, Outfit, Expr, FrontOpts, SideOpts, Prop, SKINS, fxBurst, townsfolk } from "./toon";
import { FPS, SHOTS, V3, clamp01, E, shotStart, shotEnd, smooth, T, flashAt, stormTrack } from "./story";
import { LightName } from "./lights";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";
import { OFFICE, ENG, LEX, ST53, STREET_W, HALF, CROWN } from "./places";
import type { Lamp } from "./sets";

// ---------------- canvas pool ----------------
type Entry = { cv: HTMLCanvasElement; tex: THREE.CanvasTexture; w: number; h: number };
export type Req = { key: string; w: number; h: number; k: number; draw: (p: Pen) => void; tex?: THREE.CanvasTexture };
const makeEntry = (w: number, h: number): Entry => {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return { cv, tex, w, h };
};
export class Pool {
  private live = new Map<string, Entry>();
  private free: Entry[] = [];
  private reqs: Req[] = [];
  req(key: string, w: number, h: number, k: number, draw: (p: Pen) => void) {
    const r: Req = { key: `${w}x${h}|${key}`, w, h, k, draw };
    this.reqs.push(r);
    return r;
  }
  flush() {
    const want = new Map<string, Req[]>();
    for (const r of this.reqs) { const l = want.get(r.key); if (l) l.push(r); else want.set(r.key, [r]); }
    for (const [key, e] of this.live) if (!want.has(key)) { this.live.delete(key); this.free.push(e); }
    for (const [key, rs] of want) {
      let e = this.live.get(key);
      if (!e) {
        const r = rs[0], i = this.free.findIndex((x) => x.w === r.w && x.h === r.h);
        e = i >= 0 ? this.free.splice(i, 1)[0] : makeEntry(r.w, r.h);
        const g = e.cv.getContext("2d")!;
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, e.w, e.h); g.setTransform(r.k, 0, 0, r.k, 0, 0);
        r.draw(new Pen(g));
        e.tex.needsUpdate = true;
        this.live.set(key, e);
      }
      for (const r of rs) r.tex = e.tex;
    }
    this.reqs = [];
  }
}

// ---------------- sprite meshes ----------------
const blank = (() => { const c = document.createElement("canvas"); c.width = c.height = 2; return new THREE.CanvasTexture(c); })();
export const SU = 0.00216; // metres per design unit: 1000 units = 2.16 m
const BODY = (() => { const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU); g.translate(0, (975 - 500) * SU, 0); return g; })();
const CARD = new THREE.PlaneGeometry(1, 1);

export class Actor {
  mesh: THREE.Mesh; mat: THREE.MeshLambertMaterial; dmat: THREE.MeshDepthMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D, geo: THREE.BufferGeometry = BODY) {
    this.mat = cardShade(new THREE.MeshLambertMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide }));
    this.mat.alphaToCoverage = false;
    this.dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.customDepthMaterial = this.dmat;
    this.mesh.onBeforeRender = (r) => { const rt = r.getRenderTarget(); CARD_K.uPx.value = (rt ? rt.height : r.domElement.height) / 1920; };
    this.mesh.castShadow = false; this.mesh.receiveShadow = true; this.mesh.visible = false;
    this.mesh.rotation.order = "YXZ"; this.mesh.renderOrder = 1; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  bind() { const t = this.r?.tex; if (t) { this.mat.map = t; this.dmat.map = t; } }
}
export class Fx {
  mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; soft: THREE.MeshBasicMaterial; blob: THREE.MeshBasicMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D) {
    this.mat = new THREE.MeshBasicMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mat.alphaToCoverage = false;
    this.soft = new THREE.MeshBasicMaterial({ map: blank, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    this.blob = blobMaterial(blank);
    this.mesh = new THREE.Mesh(CARD, this.mat);
    this.mesh.visible = false; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  use(soft: boolean) { this.mesh.material = soft ? this.soft : this.mat; }
  bind() {
    const t = this.r?.tex;
    if (!t) return;
    if (this.r!.key.includes("|blob|")) {
      if (t.generateMipmaps) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; }
      this.blob.map = t; this.mesh.material = this.blob; this.mesh.renderOrder = 0.5;
    }
    else { this.mat.map = t; this.soft.map = t; this.mesh.renderOrder = 2; }
  }
}

// ---------------- placements ----------------
export type Place = {
  key: string; draw: (p: Pen) => void; x: number; y: number; z: number;
  scale?: number; mirror?: boolean; yaw?: number; roll?: number; size?: [number, number, number];
};
export type FxPlace = { key: string; cw: number; ch: number; draw: (p: Pen) => void; x: number; y: number; z: number; w: number; h: number; flat?: boolean; rot?: number; soft?: boolean; yaw?: number };
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; sun?: THREE.Vector3 };
export type Stage = { places: Place[]; fx: FxPlace[] };

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const q = (v: number, n = 120) => Math.round(v * n) / n;
const tier = (d: number): [number, number, number] =>
  d < 2.2 ? [1800, 3000, 3.0] : d < 4.5 ? [1080, 1800, 1.8] : d < 12 ? [480, 800, 0.8] : [240, 400, 0.4];

// ---------------- light ----------------
const SUN = new THREE.Vector3(0.5, 0.75, -0.4).normalize();
let LNAME: LightName = "day";
const light2D = (cam: CamInfo, mirror: boolean) => {
  const sx = SUN.dot(cam.right) * (mirror ? -1 : 1), sy = -SUN.y;
  return Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
};

// ---------------- blinks ----------------
const LEAD = 2 / FPS;
const LID = [0.5, 1, 1, 0.5];
const lidAt = (t: number, i: number) => {
  const f = Math.round(t * FPS);
  let s = Math.round(-60 * hh(i, 9));
  for (let n = 0; s <= f && n < 400; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return LID[k];
    s += Math.round(15 + 54 * hh(i * 31 + n, 13));
  }
  return 0;
};
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));

type Who = { i: number; o: Outfit; okey: string };
type View = { side: boolean; mirror: boolean };
const person = (cam: CamInfo, who: Who, x: number, y: number, z: number, view: View, fo: FrontOpts, so: SideOpts, scale = 1): Place => {
  const d = cam.pos.distanceTo(new THREE.Vector3(x, y + 1.2, z)) / scale;
  const [w, h, k] = tier(d);
  const mirror = view.side && view.mirror, light = light2D(cam, mirror), seed = (who.i * 5 + 3) % 7 + 1;
  const f2: FrontOpts = { ...fo, light, seed }, s2: SideOpts = { ...so, light, seed };
  const key = view.side ? `S|${who.okey}|${fkey(s2)}` : `F|${who.okey}|${fkey(f2)}`;
  return { key, x, y, z, scale, mirror, draw: (p) => (view.side ? bodySide(p, who.o, s2) : bodyFront(p, who.o, f2)), size: [w, h, k] };
};

// contact shadow pools under standing cards; by day a soft tail away from the sun too
const CONTACT: [number, number, number] = [0.22, 0.22, 0.34];
const TAIL: [number, number, number] = [0.42, 0.44, 0.62];
const toSrgb = (v: number) => { const c = clamp01(v); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number], k: number) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");
const blob = (out: Stage, x: number, y: number, z: number, sc = 1, k = 1) => {
  const hl = Math.hypot(SUN.x, SUN.z) || 1, ox = -SUN.x / hl, oz = -SUN.z / hl, rot = Math.atan2(-ox, -oz);
  if (LNAME === "day" || LNAME === "golden") {
    const el = Math.asin(Math.min(0.99, Math.max(0.1, SUN.y)));
    const len = Math.min(2.6, Math.max(0.5, 1.6 / Math.tan(el))) * sc, h = len + 0.55 * sc, c = 0.3 * h;
    const tc = hexOf(TAIL, k);
    out.fx.push({ key: `blob|shadow|${tc}`, cw: 128, ch: 256, draw: (p) => fxShadow(p, tc), x: x + ox * c, y: y + 0.018, z: z + oz * c, w: 0.72 * sc, h, flat: true, rot });
  }
  const cc = hexOf(CONTACT, k);
  out.fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x, y: y + 0.022, z, w: 0.56 * sc, h: 0.44 * sc, flat: true, rot });
};
const exprAt = (t: number, cues: [number, Expr][], first: Expr): Expr => { let e = first; for (const [t0, x] of cues) if (t >= t0 - LEAD) e = x; return e; };
const front: View = { side: false, mirror: false };
const stand = (out: Stage, cam: CamInfo, who: Who, at: V3, t: number, fo: Partial<FrontOpts>, scale = 1, shadow = true) => {
  out.places.push(person(cam, who, at[0], at[1], at[2], front, { mode: "stand", blink: lidAt(t, who.i), ...fo }, {}, scale));
  if (shadow) blob(out, at[0], at[1], at[2], scale);
};
/** a walker: front card in march mode, phase from the distance walked */
const walk = (out: Stage, cam: CamInfo, who: Who, a: V3, b: V3, t0: number, t1: number, t: number, fo: Partial<FrontOpts>, scale = 1) => {
  const u = clamp01((t - t0) / (t1 - t0)), x = a[0] + (b[0] - a[0]) * u, z = a[2] + (b[2] - a[2]) * u;
  const dist = Math.hypot(b[0] - a[0], b[2] - a[2]) * u;
  out.places.push(person(cam, who, x, a[1], z, front, { mode: u > 0 && u < 1 ? "march" : "stand", phase: (dist / 1.6) % 1, blink: lidAt(t, who.i), ...fo }, {}, scale));
  blob(out, x, a[1], z, scale);
};


// ---------------- outfits (New York, 1978) ----------------
const C70J = ["#c8903a", "#7a8a3a", "#d8702a", "#3a7a8a", "#8a4a2a", "#c85a5a", "#5a6aa0", "#e0c07a", "#6a4a7a", "#4a7a5a"];
const C70H = ["#4a3424", "#2a201a", "#c89a5a", "#8a5a3a", "#a8a8a8", "#5a3a2a"];
const SUITS = ["#4a4a55", "#5a4a3a", "#3a4a5a", "#7a6a52", "#2e3040", "#6a5a4a"];
const FOLK = (v: number): Outfit => {
  const o: Outfit = { jacket: C70J[v % 10], pants: ["#3a4a6a", "#5a4a3a", "#2e3040", "#7a6a5a"][v % 4], boots: "#3a2a20", hat: "hair", hair: C70H[v % 6], skin: SKINS[(v * 3 + 1) % 4] };
  if (v % 5 === 1) return { ...o, dress: C70J[(v + 3) % 10] };
  if (v % 6 === 3) return { ...o, hat: "cap", cap: ["#2a3a5a", "#7a2a2a", "#3a4a2a"][v % 3] };
  return o;
};
const OFFICEW = (v: number): Outfit => {
  const o: Outfit = { jacket: SUITS[v % 6], pants: SUITS[(v + 2) % 6], boots: "#2a1e16", hat: "hair", hair: C70H[(v + 1) % 6], tie: ["#c8281e", "#2a4a8a", "#c8903a", "#3a6a3a"][v % 4], collar: "#f2efe6", skin: SKINS[(v * 2 + 1) % 4] };
  if (v % 3 === 1) return { ...o, dress: ["#c85a5a", "#5a6aa0", "#e0c07a", "#7a8a3a"][v % 4], tie: undefined };
  return o;
};
const WELDER = (v: number): Outfit => ({ jacket: ["#6a4a30", "#4a5a6a", "#5a5040"][v % 3], pants: "#3a3a42", boots: "#2a2420", hat: "hardhat", cap: ["#8a8e96", "#e0642a", "#f2c22a"][v % 3], glasses: true, skin: SKINS[(v + 2) % 4], moustache: v % 2 ? "#4a3424" : undefined });
const GUARD: Outfit = { jacket: "#2a3a5a", pants: "#2a3a5a", boots: "#1a1a20", hat: "cap", cap: "#1d2a44", buttons: "#d8c060", skin: SKINS[3], collar: "#c8d0dc" };
const REDX: Outfit = { jacket: "#f2f0ea", pants: "#3a3a42", boots: "#2a2420", hat: "cap", cap: "#f2f0ea", tie: "#c8281e", collar: "#f2f0ea", skin: SKINS[1], moustache: "#6a4a30" };
const OFFICIAL: Outfit = { jacket: "#5a5a62", pants: "#4a4a52", boots: "#1a1a20", hat: "hair", hair: "#8a8a8a", tie: "#2a3a5a", collar: "#f2efe6", glasses: true, build: "stout", skin: SKINS[0] };
const ENGR: Outfit = { jacket: "#6a6a70", pants: "#4a4a52", boots: "#2a1e16", hat: "hair", hair: "#b8b4ac", tie: "#8a2a2a", collar: "#f2efe6", glasses: true, buttons: "#3a3a40", skin: SKINS[1] };
const STUDENT: Outfit = { jacket: "#c8783a", pants: "#3a4a6a", boots: "#5a3a2a", hat: "hair", hair: "#5a3a2a", dress: "#7a5a9a", skin: SKINS[0] };
const PASTOR: Outfit = { jacket: "#1d1b22", pants: "#1d1b22", boots: "#1a1a1a", hat: "hair", hair: "#a8a8a8", collar: "#ffffff", glasses: true, skin: SKINS[2] };
const VENDOR: Outfit = { jacket: "#5a6a4a", pants: "#3a3a40", boots: "#2a2420", hat: "cap", cap: "#3a3a40", moustache: "#2a201a", build: "stout", skin: SKINS[2] };

// ---------------- effect drawings ----------------
const text = (g: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, fill: string, stroke = "#1d1b22", w = 0.16) => {
  g.font = `900 ${size}px "Arial Black", "Segoe UI Black", Arial, sans-serif`;
  g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
  if (w > 0) { g.lineWidth = size * w; g.strokeStyle = stroke; g.strokeText(s, x, y); }
  g.fillStyle = fill; g.fillText(s, x, y);
};
const bubble = (p: Pen, s: string, col = "#ffffff") => {
  const g = p.g;
  g.fillStyle = col; g.strokeStyle = "#1d1b22"; g.lineWidth = 9; g.lineJoin = "round";
  g.beginPath(); g.ellipse(210, 110, 190, 95, 0, 0, 7); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(150, 190); g.lineTo(110, 250); g.lineTo(200, 198); g.fill(); g.stroke();
  g.beginPath(); g.ellipse(210, 110, 186, 91, 0, 0, 7); g.fill();
  let size = s.length > 9 ? 50 : s.length > 6 ? 60 : 76;
  g.font = `900 ${size}px "Arial Black", Arial`; while (g.measureText(s).width > 330) { size -= 2; g.font = `900 ${size}px "Arial Black", Arial`; }
  text(g, s, 210, 112, size, "#1d1b22", "#ffffff", 0);
};
/** a label sign (boxed text), 512 x 200 */
const label = (p: Pen, s: string, bg = "#fff4c8", fg = "#1d1b22") => {
  const g = p.g; g.fillStyle = bg; g.strokeStyle = "#1d1b22"; g.lineWidth = 10; g.beginPath(); g.roundRect(8, 8, 496, 184, 22); g.fill(); g.stroke();
  let size = 92; g.font = `900 ${size}px "Arial Black", Arial`; while (g.measureText(s).width > 450) { size -= 2; g.font = `900 ${size}px "Arial Black", Arial`; }
  text(g, s, 256, 104, size, fg, "#fff", 0);
};
/** rain: slanted streaks, 512 x 512 (transparent) */
const rain = (p: Pen, k: number) => {
  const g = p.g; g.lineCap = "round";
  for (let i = 0; i < 90; i++) {
    const x = (i * 97 + k * 131) % 560 - 24, y = (i * 53 + k * 211) % 560 - 24, l = 30 + (i % 5) * 12;
    g.strokeStyle = `rgba(200,215,235,${0.35 + 0.1 * (i % 4)})`; g.lineWidth = 2 + (i % 3);
    g.beginPath(); g.moveTo(x, y); g.lineTo(x - l * 0.25, y + l); g.stroke();
  }
};
/** welding sparks: a star of hot streaks + glow, 400 x 400 */
const sparks = (p: Pen, k: number) => {
  const g = p.g, c = 200;
  const gr = g.createRadialGradient(c, c, 4, c, c, 120); gr.addColorStop(0, "rgba(255,255,240,1)"); gr.addColorStop(0.25, "rgba(255,220,150,0.8)"); gr.addColorStop(1, "rgba(255,150,60,0)");
  g.fillStyle = gr; g.beginPath(); g.arc(c, c, 120, 0, 7); g.fill();
  g.lineCap = "round";
  for (let i = 0; i < 26; i++) {
    const a = (i * 2.399 + k * 1.7) % (Math.PI * 2), r0 = 20 + ((i * 37 + k * 13) % 40), r1 = r0 + 60 + ((i * 53 + k * 29) % 120);
    g.strokeStyle = i % 3 ? "#ffd060" : "#fff6d0"; g.lineWidth = 3 + (i % 3);
    g.beginPath(); g.moveTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0 + 0); g.lineTo(c + Math.cos(a) * r1, c + Math.sin(a) * r1 + 0.002 * r1 * r1); g.stroke();
  }
};
/** a wall clock showing h:m, 300 x 300 */
const clock = (p: Pen, h: number, m: number) => {
  const g = p.g; g.fillStyle = "#f8f4ea"; g.strokeStyle = "#1d1b22"; g.lineWidth = 12; g.beginPath(); g.arc(150, 150, 135, 0, 7); g.fill(); g.stroke();
  g.lineWidth = 6; for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; g.beginPath(); g.moveTo(150 + Math.sin(a) * 105, 150 - Math.cos(a) * 105); g.lineTo(150 + Math.sin(a) * 122, 150 - Math.cos(a) * 122); g.stroke(); }
  const ha = ((h % 12) + m / 60) / 12 * Math.PI * 2, ma = m / 60 * Math.PI * 2;
  g.lineCap = "round"; g.lineWidth = 12; g.beginPath(); g.moveTo(150, 150); g.lineTo(150 + Math.sin(ha) * 65, 150 - Math.cos(ha) * 65); g.stroke();
  g.lineWidth = 8; g.beginPath(); g.moveTo(150, 150); g.lineTo(150 + Math.sin(ma) * 100, 150 - Math.cos(ma) * 100); g.stroke();
  g.fillStyle = "#1d1b22"; g.beginPath(); g.arc(150, 150, 12, 0, 7); g.fill();
};
/** a fat cartoon wind arrow (pointing +x in canvas), 512 x 200 */
const windArrow = (p: Pen) => {
  const g = p.g; g.fillStyle = "#eaf6ff"; g.strokeStyle = "#1d3a6a"; g.lineWidth = 12; g.lineJoin = "round";
  g.beginPath(); g.moveTo(20, 70); g.quadraticCurveTo(200, 40, 340, 70); g.lineTo(340, 20); g.lineTo(490, 100); g.lineTo(340, 180); g.lineTo(340, 130); g.quadraticCurveTo(200, 160, 20, 130); g.closePath(); g.fill(); g.stroke();
  g.strokeStyle = "#8ac0ea"; g.lineWidth = 8; g.beginPath(); g.moveTo(60, 100); g.lineTo(300, 100); g.stroke();
};
/** a TV weather map: the east coast, a hurricane swirl at track position u (0..1), 640 x 480 */
const weather = (p: Pen, u: number) => {
  const g = p.g;
  g.fillStyle = "#1e4a8a"; g.fillRect(0, 0, 640, 480);
  g.fillStyle = "#5a9a4a"; g.strokeStyle = "#f4f4f0"; g.lineWidth = 5;
  g.beginPath(); g.moveTo(0, 0); g.lineTo(330, 0); g.lineTo(350, 60); g.lineTo(400, 90); g.lineTo(385, 140); g.lineTo(330, 175); g.lineTo(300, 240); g.lineTo(250, 300); g.lineTo(240, 370); g.lineTo(200, 430); g.lineTo(170, 480); g.lineTo(0, 480); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = "#f2c22a"; g.beginPath(); g.arc(352, 118, 11, 0, 7); g.fill(); g.stroke();
  text(g, "NEW YORK", 448, 112, 26, "#ffffff", "#1d1b22", 0.2);
  // track: from the south (bottom) up the coast toward NYC; after u 0.62 it curls out to sea (east)
  const pt = (s: number): [number, number] => s < 0.62 ? [300 + 70 * s, 460 - 520 * s] : [343 + 300 * (s - 0.62) / 0.38, 138 + 40 * Math.sin((s - 0.62) * 4) - 60 * (s - 0.62)];
  g.setLineDash([14, 12]); g.strokeStyle = "rgba(255,255,255,0.8)"; g.lineWidth = 5; g.beginPath();
  for (let s = 0; s <= u; s += 0.02) { const [x, y] = pt(s); if (s) g.lineTo(x, y); else g.moveTo(x, y); }
  g.stroke(); g.setLineDash([]);
  const [x, y] = pt(u);
  g.save(); g.translate(x, y); g.rotate(-u * 25);
  for (let k = 0; k < 3; k++) { g.strokeStyle = k ? "#f4f4f0" : "#e2453c"; g.lineWidth = 14 - k * 3; g.beginPath(); g.arc(0, 0, 26 + k * 16, k * 2, k * 2 + 4.2); g.stroke(); }
  g.fillStyle = "#e2453c"; g.beginPath(); g.arc(0, 0, 14, 0, 7); g.fill();
  g.restore();
  g.fillStyle = "#1d1b22"; g.fillRect(0, 420, 640, 60); text(g, "HURRICANE ELLA", 320, 451, 38, "#ffffff", "#1d1b22", 0);
};
/** the engineer's worked sums, 420 x 300 */
const sums = (p: Pen, k: number) => {
  const g = p.g; g.fillStyle = "#fbf8ee"; g.strokeStyle = "#1d1b22"; g.lineWidth = 8; g.beginPath(); g.roundRect(6, 6, 408, 288, 12); g.fill(); g.stroke();
  g.strokeStyle = "#9ab4d8"; g.lineWidth = 2; for (let y = 50; y < 290; y += 36) { g.beginPath(); g.moveTo(20, y); g.lineTo(400, y); g.stroke(); }
  const L = ["F = 0.5 p V2 A", "WIND 45 DEG:", "+40% LOAD!", "BOLTS?"];
  g.font = '700 34px "Comic Sans MS", "Segoe Print", Arial'; g.fillStyle = "#2a3a6a"; g.textAlign = "left";
  L.slice(0, 2 + k).forEach((s, i) => g.fillText(s, 26, 42 + i * 64));
  if (k >= 2) { g.strokeStyle = "#d42a24"; g.lineWidth = 6; g.beginPath(); g.ellipse(120, 170, 110, 34, 0, 0, 7); g.stroke(); }
};
/** sweat drop, 128 x 160 */
const sweat = (p: Pen) => { const g = p.g; g.fillStyle = "#8ad0f4"; g.strokeStyle = "#1d1b22"; g.lineWidth = 7; g.beginPath(); g.moveTo(64, 10); g.quadraticCurveTo(110, 90, 64, 150); g.quadraticCurveTo(18, 90, 64, 10); g.fill(); g.stroke(); };
/** dollar coin, 256 x 256 */
const dollar = (p: Pen) => { const g = p.g; g.fillStyle = "#f2c22a"; g.strokeStyle = "#1d1b22"; g.lineWidth = 12; g.beginPath(); g.arc(128, 128, 110, 0, 7); g.fill(); g.stroke(); text(g, "$", 128, 134, 150, "#2a6a3a", "#1d1b22", 0.06); };
/** a red marker ring, 256 x 256 */
const ring = (p: Pen) => { const g = p.g; g.strokeStyle = "#e2283c"; g.lineWidth = 16; g.beginPath(); g.ellipse(128, 128, 110, 104, 0, 0, 7); g.stroke(); };
/** phone ring lines, 256 x 256 */
const ringing = (p: Pen, k: number) => { const g = p.g; g.strokeStyle = "#1d1b22"; g.lineWidth = 10; g.lineCap = "round"; for (let i = 0; i < 3; i++) { const r = 50 + i * 34 + k * 10; g.beginPath(); g.arc(128, 128, r, -0.9, -0.2); g.stroke(); g.beginPath(); g.arc(128, 128, r, Math.PI + 0.2, Math.PI + 0.9); g.stroke(); } };
/** a strike placard on a stick, 300 x 420 */
const placard = (p: Pen, a: string, b: string) => {
  const g = p.g; g.fillStyle = "#8a6a4a"; g.fillRect(140, 200, 20, 220);
  g.fillStyle = "#f8f4e6"; g.strokeStyle = "#1d1b22"; g.lineWidth = 9; g.beginPath(); g.roundRect(10, 10, 280, 210, 10); g.fill(); g.stroke();
  text(g, a, 150, 80, 64, "#c8281e", "#fff", 0); text(g, b, 150, 160, 54, "#1d1b22", "#fff", 0);
};
const flash = (p: Pen, k: number) => fxBurst(p, k, "#fff4b0", 14, 30, 240);
void bodySide; void volunteer; void townsfolk;

// ---------------- everyone, per shot ----------------
const U = (t: number, t0: number, d: number) => clamp01((t - t0) / d);
export type Extra = { lamps: Lamp[] };
const [ox, , oz] = OFFICE, [ex, , ez] = ENG;
const SW = 0.16; // sidewalk top

export const stage = (id: number, t: number, cam: CamInfo, sun: THREE.Vector3, extra?: Extra): Stage => {
  const out: Stage = { places: [], fx: [] };
  const S = SHOTS[id - 1], t0 = shotStart(id), t1 = shotEnd(id);
  LNAME = S.light === "indoor" || S.light === "lamp" ? "indoor" as LightName : S.light; SUN.copy(sun);
  const who = (i: number, o: Outfit, okey: string): Who => ({ i, o, okey });
  const pop = (key: string, s: string, at3: V3, tb: number, w = 1.1, col = "#ffffff", t2 = 99) => { const u = U(t, tb, 0.15); if (u > 0 && t < t2) out.fx.push({ key: "bub" + key, cw: 420, ch: 260, draw: (p) => bubble(p, s, col), x: at3[0], y: at3[1] + 0.03 * Math.sin(t * 6), z: at3[2], w: w * (0.6 + 0.4 * u), h: w * 0.62 * (0.6 + 0.4 * u) }); };
  const tag = (key: string, s: string, at3: V3, tb: number, w: number, bg = "#fff4c8", fg = "#1d1b22", t2 = 99) => { const u = U(t, tb, 0.12); if (u > 0 && t < t2) out.fx.push({ key: "lb" + key, cw: 512, ch: 200, draw: (p) => label(p, s, bg, fg), x: at3[0], y: at3[1], z: at3[2], w: w * (0.7 + 0.3 * u), h: w * 0.39 * (0.7 + 0.3 * u) }); };
  const rainNear = (n = 10, spread = 6) => {
    const k = Math.floor(t * 30) % 4, d = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      d.set(hh(i, 40) - 0.5, hh(i, 41) - 0.3, hh(i, 42) - 0.5).normalize();
      const dist = 2.5 + spread * hh(i, 43);
      out.fx.push({ key: `rain${(k + i) % 4}`, cw: 512, ch: 512, soft: true, draw: (p) => rain(p, (k + i) % 4), x: cam.pos.x + d.x * dist, y: cam.pos.y + 1 + d.y * dist * 0.6 + 2, z: cam.pos.z + d.z * dist, w: 3 + 2 * hh(i, 44), h: 3 + 2 * hh(i, 44) });
    }
  };
  const weld = (x: number, y: number, z: number, s = 0.9, on = true) => {
    if (!on) return;
    const k = Math.floor(t * 24) % 6;
    out.fx.push({ key: `sp${k}`, cw: 400, ch: 400, soft: true, draw: (p) => sparks(p, k), x, y, z, w: s, h: s });
    extra?.lamps.push({ p: new THREE.Vector3(x, y, z - 0.6), c: [1.8 + 0.6 * hh(k, 3), 1.4, 0.9], r: 6, kind: "sun" });
  };

  // ---------------- per shot ----------------
  if (id === 1) rainNear(14, 7);
  if (id === 2 || id === 16) {
    // rain sheets over the city in front of the camera
    const k = Math.floor(t * 30) % 4;
    for (let i = 0; i < 12; i++) out.fx.push({ key: `rain${(k + i) % 4}`, cw: 512, ch: 512, soft: true, draw: (p) => rain(p, (k + i) % 4), x: cam.pos.x * 0.82 + (i % 4 - 1.5) * 18, y: 30 + (i >> 2) * 26, z: cam.pos.z * 0.82 + (hh(i, 3) - 0.5) * 20, w: 40, h: 40 });
    if (id === 16) tag("16y", "1 STORM IN 16 YEARS", [-20, 205, 30], E.storm + 0.15, 90, "#fff4c8");
  }
  if (id === 3) {
    // people walking past under the stilts, nobody looks up
    for (let k = 0; k < 9; k++) {
      const dir = k % 2 ? 1 : -1, x = LEX - STREET_W - 1.4 - (k % 3) * 1.2, z = -6 + k * 3.2 + dir * 1.25 * (t - t0) * (0.9 + 0.2 * hh(k, 2));
      walk(out, cam, who(10 + k, k % 3 ? OFFICEW(k) : FOLK(k), `p${k}`), [x, SW, z], [x, SW, z + dir * 4], 0, 3.2, 1.4, { expr: (["smile", "neutral", "smile_closed", "grin"] as Expr[])[k % 4], phase: (t * 1.6 + hh(k, 1)) % 1 });
    }
  }
  if (id === 4) {
    // five o'clock: office workers stream out of the lobby into the plaza
    for (let k = 0; k < 10; k++) {
      const s0 = t0 + 0.25 * k - 0.6, a: V3 = [-9.5 + (k % 3 - 1) * 0.9, 0.2, 7.5], b: V3 = [-4 - (k % 4) * 2.2, 0.2, 22 + (k % 3) * 2];
      walk(out, cam, who(20 + k, OFFICEW(k + 3), `o${k}`), a, b, s0, s0 + 4.2, t, { expr: (["smile", "grin", "neutral", "smile_closed"] as Expr[])[k % 4], prop: k % 3 === 0 ? "box" : null });
    }
    out.fx.push({ key: "clock500", cw: 300, ch: 300, draw: (p) => clock(p, 5, 0), x: -HALF + 3.6 * 2 + 0.05, y: 5.5, z: 3, w: 1.6, h: 1.6, yaw: Math.PI / 2 });
  }
  if (id === 5) {
    // the welders' truck at the kerb; men carry bottles in past the night guard
    for (let k = 0; k < 4; k++) {
      const s0 = E.welders - 0.6 + 0.35 * k;
      walk(out, cam, who(40 + k, WELDER(k), `w${k}`), [-7 + k * 0.9, SW, ST53 - STREET_W + 0.6], [-11 - k * 0.6, 0.2, 18], s0, s0 + 5, t, { expr: "stern", prop: k % 2 ? "box" : null });
    }
    stand(out, cam, who(39, GUARD, "guard"), [-13.5, 0.2, 21], t, { expr: "nervous", facing: 1, look: 1 });
  }
  if (id === 6 || id === 17) {
    // welders at the braces, sparks, the hot glow
    const xs = id === 6 ? [0] : [-10, 0, 10];
    xs.forEach((cx, k) => {
      stand(out, cam, who(40 + k, WELDER(k), `w${k}`), [ox + cx - 0.9, 0, oz + 7.3], t, { expr: "stern", facing: 1, look: 1 });
      const on = Math.sin(t * 7 + k * 2) > -0.3;
      weld(ox + cx - 0.2 + 0.25 * Math.sin(t * 1.3 + k), 1.95 + 0.25 * Math.sin(t * 0.9 + k), oz + 8.15, id === 6 ? 1.1 : 0.9, on);
    });
    if (id === 6) stand(out, cam, who(43, WELDER(1), "w3"), [ox + 2.4, 0, oz + 6.2], t, { expr: "neutral", prop: "box" });
    if (id === 17) tag("200", "200 JOINTS", [ox - 1, 3.0, oz + 5], E.joints - 0.1, 2.4, "#fff4c8");
  }
  if (id === 7) {
    stand(out, cam, who(60, REDX, "redx"), [ex + 6.0, 0, ez + 4.0], t, { expr: "stern", facing: 1, look: 1 });
    stand(out, cam, who(61, OFFICIAL, "offc"), [ex + 8.4, 0, ez + 1.2], t, { expr: "nervous", facing: -1, look: -1 });
    tag("10blk", "10 BLOCKS", [ex + 6.4, 1.25, ez + 2.4], E.ten - 0.1, 1.2, "#ffffff", "#c8281e");
  }
  if (id === 8 || id === 18) {
    const u = Math.round(stormTrack(id, t) * 60) / 60;
    out.fx.push({ key: `wx${u}`, cw: 640, ch: 480, draw: (p) => weather(p, u), x: ex - 7 + Math.sin(Math.PI * 0.32) * 0.37, y: 1.25, z: ez + 3 + Math.cos(Math.PI * 0.32) * 0.37, w: 1.05, h: 0.79, yaw: Math.PI * 0.32 });
    if (id === 18) stand(out, cam, who(1, ENGR, "eng"), [ex - 5.6, 0, ez + 3.6], t, { expr: t > E.sea - 0.3 ? "relief_open" : "nervous", facing: -1, look: -1 });
  }
  if (id === 9) {
    for (let k = 0; k < 6; k++) walk(out, cam, who(70 + k, OFFICEW(k + 5), `u${k}`), [-20 + k * 7, 0.2, 18 - (k % 2) * 30], [-14 + k * 7, 0.2, 14 - (k % 2) * 30], t0, t1, t, { expr: "neutral" });
  }
  if (id === 10) {
    stand(out, cam, who(65, PASTOR, "pastor"), [LEX - STREET_W - 2.4, SW, -14], t, { expr: t > E.church ? "smile" : "neutral", wave: t > E.church - 0.1 ? 0.85 : undefined });
    stand(out, cam, who(66, FOLK(4), "f4"), [LEX - STREET_W - 3.6, SW, -11.8], t, { expr: "smile_closed" });
  }
  if (id === 11) {
    const bx = LEX - 13, bz = ST53 - STREET_W - 2.4;
    stand(out, cam, who(2, STUDENT, "stud"), [bx, SW, bz + 0.05], t, { expr: t > E.called ? "nervous" : "neutral", prop: "phone", facing: 1 });
  }
  if (id === 12) {
    stand(out, cam, who(1, ENGR, "eng"), [ex + 0.1, 0, ez - 0.95], t, { expr: t > E.engineer + 0.4 ? "smile" : "neutral", prop: t > E.engineer + 0.25 ? "phone" : null });
    if (t < E.engineer + 0.35) { const k = Math.round((t * 8) % 3); out.fx.push({ key: `ring${k}`, cw: 256, ch: 256, draw: (p) => ringing(p, k), x: ex + 0.7, y: 1.05, z: ez - 0.05, w: 0.6, h: 0.6 }); }
    if (t > E.question - 0.1) pop("q", "A QUESTION...", [ex + 0.6, 2.25, ez - 0.6], E.question - 0.1, 0.95);
  }
  if (id === 13) {
    // wind arrows: straight on at a face, then diagonally at the corner (the student's question)
    const corner = t > E.corners - 0.5;
    for (let k = 0; k < 6; k++) {
      const ph = ((t - t0) * 0.7 + k / 6) % 1, y = 110 + 25 * k;
      const [ax, az] = corner ? [1, -1] : [1, 0], n = Math.hypot(ax, az), d = 90 - 70 * ph;
      const x = corner ? HALF + (d * ax) / n : HALF + d, z = corner ? -HALF + (d * az) / n : (k - 2.5) * 7;
      out.fx.push({ key: "warr", cw: 512, ch: 200, draw: windArrow, x, y, z, w: 34, h: 13, yaw: Math.atan2(az, -ax) });
    }
    if (corner) tag("45", "45 DEG WIND", [HALF + 28, 200, 0], E.corners - 0.3, 46, "#ffffff", "#1d3a6a");
  }
  if (id === 14) {
    const again = t > E.again - 0.15;
    stand(out, cam, who(1, ENGR, "eng"), [ex + 0.1, 0, ez - 0.95], t, { expr: again ? "shock" : "stern", prop: again ? null : "paper", headTilt: again ? 0 : -0.1 });
    const k = t > E.again ? 2 : t > E.math + 0.6 ? 1 : 0;
    out.fx.push({ key: `sum${k}`, cw: 420, ch: 300, draw: (p) => sums(p, k), x: ex - 0.15, y: 0.81, z: ez + 0.1, w: 0.7, h: 0.5, flat: true });
    if (again) for (let i = 0; i < 2; i++) out.fx.push({ key: "sweat", cw: 128, ch: 160, draw: sweat, x: ex + 0.1 + (i ? 0.32 : -0.3), y: 2.0 - 0.15 * ((t * 2 + i * 0.5) % 1), z: ez - 0.9, w: 0.12, h: 0.15 });
  }
  if (id === 15) {
    // the bolted joint: money saved, bolts circled, "NO WELDS"
    if (t > E.money - 0.1 && t < E.bolts + 0.3) out.fx.push({ key: "dollar", cw: 256, ch: 256, draw: dollar, x: ox + 0.95, y: 2.55 + 0.05 * Math.sin(t * 5), z: oz + 8.0, w: 0.5 * (0.6 + 0.4 * U(t, E.money - 0.1, 0.15)), h: 0.5 * (0.6 + 0.4 * U(t, E.money - 0.1, 0.15)) });
    if (t > E.bolts - 0.05) for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2 === 0) out.fx.push({ key: "ring", cw: 256, ch: 256, draw: ring, x: ox - 0.36 + i * 0.24, y: 1.6 + j * 0.3, z: oz + 8.3, w: 0.2, h: 0.2 });
    tag("now", "BOLTS, NOT WELDS", [ox + 0.1, 2.75, oz + 8.0], E.welds - 0.1, 1.3, "#ffffff", "#c8281e");
  }
  if (id === 19) {
    const nx = LEX + STREET_W + 3.4, nz = 4;
    stand(out, cam, who(80, VENDOR, "vend"), [nx - 2.4, SW, nz - 0.6], t, { expr: "pained", facing: -1 });
    [[nx - 3.6, nz + 3.0], [nx - 2.0, nz + 4.4]].forEach(([x, z], k) => {
      stand(out, cam, who(81 + k, FOLK(k + 11), `pk${k}`), [x, SW, z], t, { expr: "stern" });
      out.fx.push({ key: `plac${k}`, cw: 300, ch: 420, draw: (p) => placard(p, "ON", "STRIKE"), x: x + 0.3, y: SW + 1.75 + 0.06 * Math.sin(t * 4 + k * 2), z: z + 0.2, w: 0.75, h: 1.05, rot: 0.08 * Math.sin(t * 3 + k) });
    });
    stand(out, cam, who(84, OFFICEW(4), "rdr"), [nx - 3.0, SW, nz - 1.8], t, { expr: t > E.strike ? "dazed" : "neutral", facing: 1, look: 1 });
  }
  if (id === 20) {
    stand(out, cam, who(1, ENGR, "eng"), [-30, 0.2, 70], t, { expr: "smile_closed", look: 1 });
  }
  if (S.storm && flashAt(t) > 0.5 && id !== 16) { const k = 0.5; out.fx.push({ key: "flk", cw: 500, ch: 500, draw: (p) => flash(p, k), x: cam.pos.x * 0.2, y: 260, z: cam.pos.z * 0.2 - 60, w: 120, h: 120, soft: true }); }
  void t1; void E; void smooth; void T; void CROWN;
  return out;
};
