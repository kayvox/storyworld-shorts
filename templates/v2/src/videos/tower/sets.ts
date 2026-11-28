// "The Tower That Almost Fell" (Citicorp Center, NYC, 1978): the sets. Midtown blocks on an 80 m street grid around
// the tower block: Lexington Ave + 3rd Ave (along z), 53rd + 54th St (along x), asphalt with lane marks and crosswalks,
// kerbed sidewalks with cobra-head street lamps, hydrants, mailboxes, bins, traffic lights; office / brownstone /
// limestone towers of mixed height (day facades lit, night facades with glowing windows), far skyline. The tower: a
// 48 m square aluminium-and-glass shaft on four 35 m stilts set mid-side + a core, its 45-degree crown, the sunken
// plaza, St. Peter's church tucked under the north-east corner. Props: phone booth, newsstand with empty racks.
// Side sets: the night office floor being welded (ripped drywall, the steel chevron brace + bolted joint + new plate)
// and the engineer's office (desk, phone, calculator, drafting board, the Red Cross map table, a console TV).
import * as THREE from "three";
import { Batch, boxGeo, V, lam, quad, tri, Kit } from "./build";
import { ctex, rep, jit } from "./paint";
import { HALF, STILT, ROOF, CROWN, LEX, ST53, STREET_W, WALK, OFFICE, ENG, CHURCH } from "./places";

const rnd = (i: number, k = 0) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
const box = (b: Batch, m: THREE.Material, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, tile = 0, mat?: THREE.Matrix4) =>
  b.add(boxGeo(V(Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1)), V(Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1)), tile, true), m, mat);
const cyl = (r0: number, r1: number, h: number, seg = 16, open = false) => new THREE.CylinderGeometry(r1, r0, h, seg, 1, open);
const basics = new Map<string, THREE.MeshBasicMaterial>();
export const basic = (key: string, make: () => THREE.MeshBasicMaterialParameters) => { const m = basics.get(key) ?? new THREE.MeshBasicMaterial(make()); basics.set(key, m); return m; };
const M = (x: number, y: number, z: number, ry = 0, rx = 0, rz = 0, s = 1) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, "YXZ")), V(s, s, s));
const rodBetween = (b: Batch, m: THREE.Material, a: THREE.Vector3, c: THREE.Vector3, r: number, seg = 6) => {
  const len = a.distanceTo(c), mid = a.clone().add(c).multiplyScalar(0.5);
  const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), c.clone().sub(a).normalize());
  b.add(new THREE.CylinderGeometry(r, r, len, seg), m, new THREE.Matrix4().compose(mid, q, V(1, 1, 1)));
};

export const textBoard = (key: string, lines: [string, number, string][], bg: string, w = 1024, h = 256, border = "#2a1e16", deco?: (g: CanvasRenderingContext2D) => void) =>
  ctex("tb" + key, w, h, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    if (border) { g.strokeStyle = border; g.lineWidth = h * 0.04; g.strokeRect(h * 0.03, h * 0.03, w - h * 0.06, h - h * 0.06); }
    deco?.(g);
    g.textAlign = "center"; g.textBaseline = "middle";
    for (const [s, y, col] of lines) {
      let size = h * 0.3; g.font = `900 ${size}px "Arial Black", Arial`;
      while (g.measureText(s).width > w * 0.9 && size > 10) { size -= 2; g.font = `900 ${size}px "Arial Black", Arial`; }
      g.fillStyle = col; g.fillText(s, w / 2, y * h);
    }
  });
const textQuad = (grp: THREE.Group, tex: THREE.Texture, w: number, h: number, m: THREE.Matrix4, lit = true) => {
  const mat = lit ? lam("tq" + tex.uuid, () => ({ map: tex, side: THREE.DoubleSide })) : basic("tq" + tex.uuid, () => ({ map: tex, side: THREE.DoubleSide }));
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); mesh.applyMatrix4(m); mesh.castShadow = true; mesh.receiveShadow = true; grp.add(mesh); return mesh;
};

// ---------------- painted textures ----------------
const FLOOR = 3.66;
/** the Citicorp skin: per floor a silver aluminium spandrel band + a dark glass ribbon; 8 floors x 16 bays per tile */
const towerSkin = (night: boolean) => ctex("citiSkin" + (night ? "N" : "D"), 1024, 1024, (g, r) => {
  const fh = 1024 / 8, bw = 1024 / 16;
  for (let f = 0; f < 8; f++) {
    const y = f * fh;
    g.fillStyle = night ? "#3a3e48" : "#d6dade"; g.fillRect(0, y, 1024, fh * 0.44);           // spandrel
    if (!night) { g.fillStyle = "rgba(255,255,255,0.35)"; g.fillRect(0, y + 2, 1024, 3); g.fillStyle = "rgba(60,60,70,0.25)"; g.fillRect(0, y + fh * 0.44 - 4, 1024, 4); }
    for (let b = 0; b < 16; b++) {
      const x = b * bw, lit = night && r() < 0.32;
      g.fillStyle = night ? (lit ? jit(r, "#ffd98a", 0.12) : "#141a26") : jit(r, "#4c6478", 0.08, 4);
      g.fillRect(x + 2, y + fh * 0.44, bw - 4, fh * 0.56);
      if (!night) { const gr = g.createLinearGradient(x, y + fh * 0.44, x + bw, y + fh); gr.addColorStop(0, "rgba(220,235,255,0.28)"); gr.addColorStop(0.5, "rgba(220,235,255,0)"); g.fillStyle = gr; g.fillRect(x + 2, y + fh * 0.44, bw - 4, fh * 0.56); }
      g.fillStyle = night ? "#2a2e36" : "#a8aeb4"; g.fillRect(x, y + fh * 0.44, 3, fh * 0.56);  // mullions
    }
  }
});
/** a generic midtown facade: wall colour + punched windows (day) or dark wall + lit windows (night) */
const facade = (k: number, night: boolean) => {
  const walls = ["#b8a48c", "#a86e52", "#cfc6b4", "#8a8f96", "#c49a74", "#9a7a62", "#d8d2c4", "#7a8088"];
  const wall = walls[k % walls.length], glassy = k % 4 === 3;
  return ctex(`fac${k}${night ? "N" : "D"}`, 512, 512, (g, r) => {
    g.fillStyle = night ? "#1c1e26" : wall; g.fillRect(0, 0, 512, 512);
    if (!night) for (let i = 0; i < 1600; i++) { g.fillStyle = r() < 0.5 ? "rgba(0,0,0,0.05)" : "rgba(255,255,255,0.06)"; g.fillRect(r() * 512, r() * 512, 3, 3); }
    const rows = 8, cols = glassy ? 10 : 6;
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const ww = glassy ? 512 / cols - 6 : 40, hh2 = glassy ? 512 / rows - 18 : 38;
      const px = glassy ? x * 512 / cols + 3 : 18 + x * 82, py = y * 64 + (glassy ? 6 : 14);
      const lit = night && r() < 0.38;
      g.fillStyle = night ? (lit ? jit(r, "#ffd58a", 0.15, 8) : "#0e1118") : jit(r, glassy ? "#4a6276" : "#3a4654", 0.12);
      g.fillRect(px, py, ww, hh2);
      if (!night && !glassy) { g.fillStyle = "rgba(255,255,255,0.5)"; g.fillRect(px - 3, py + hh2, ww + 6, 4); g.fillStyle = "rgba(200,220,240,0.25)"; g.fillRect(px + 3, py + 3, ww * 0.4, hh2 - 6); }
    }
  });
};
const asphalt = () => ctex("asphaltNY", 512, 512, (g, r) => {
  g.fillStyle = "#47474d"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 6000; i++) { g.fillStyle = r() < 0.5 ? "#3b3b41" : "#56565c"; g.fillRect(r() * 512, r() * 512, 2, 2); }
  for (let i = 0; i < 14; i++) { g.strokeStyle = "rgba(20,20,24,0.5)"; g.lineWidth = 2 + r() * 3; g.beginPath(); let x = r() * 512, y = r() * 512; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 80; y += (r() - 0.5) * 80; g.lineTo(x, y); } g.stroke(); }
  for (let i = 0; i < 10; i++) { g.fillStyle = "rgba(30,30,34,0.25)"; g.beginPath(); g.ellipse(r() * 512, r() * 512, 20 + r() * 60, 12 + r() * 30, r() * 3, 0, 7); g.fill(); }
});
const pavement = () => ctex("pavement", 512, 512, (g, r) => {
  g.fillStyle = "#b4b0a8"; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 128) for (let x = 0; x < 512; x += 128) { g.fillStyle = jit(r, "#b8b4ac", 0.06); g.fillRect(x + 2, y + 2, 124, 124); }
  g.strokeStyle = "#8a8680"; g.lineWidth = 3; for (let k = 0; k <= 512; k += 128) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 512); g.moveTo(0, k); g.lineTo(512, k); g.stroke(); }
  for (let i = 0; i < 3000; i++) { g.fillStyle = r() < 0.5 ? "rgba(0,0,0,0.06)" : "rgba(255,255,255,0.08)"; g.fillRect(r() * 512, r() * 512, 2, 2); }
  for (let i = 0; i < 12; i++) { g.fillStyle = "rgba(40,40,40,0.18)"; g.beginPath(); g.arc(r() * 512, r() * 512, 3 + r() * 6, 0, 7); g.fill(); } // gum
});
const granite = () => ctex("granite", 512, 512, (g, r) => {
  g.fillStyle = "#8c8682"; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 64) for (let x = (y / 64) % 2 ? -64 : 0; x < 512; x += 128) { g.fillStyle = jit(r, "#8e8884", 0.07); g.fillRect(x + 2, y + 2, 124, 60); }
  for (let i = 0; i < 5000; i++) { g.fillStyle = r() < 0.5 ? "rgba(30,30,30,0.12)" : "rgba(255,255,255,0.1)"; g.fillRect(r() * 512, r() * 512, 2, 2); }
});
const drywall = () => ctex("drywall", 512, 512, (g, r) => {
  g.fillStyle = "#e4ddcf"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2000; i++) { g.fillStyle = r() < 0.5 ? "rgba(0,0,0,0.03)" : "rgba(255,255,255,0.05)"; g.fillRect(r() * 512, r() * 512, 3, 3); }
});
const carpet = () => ctex("carpet", 512, 512, (g, r) => {
  g.fillStyle = "#7a5a3a"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 9000; i++) { g.fillStyle = r() < 0.5 ? "#6a4a2e" : "#8a6a48"; g.fillRect(r() * 512, r() * 512, 2, 2); }
});
const skylineTex = (night: boolean) => ctex("skyline" + (night ? "N" : "D"), 2048, 512, (g, r) => {
  g.clearRect(0, 0, 2048, 512);
  for (let layer = 0; layer < 2; layer++) {
    let x = 0;
    while (x < 2048) {
      const w = 40 + r() * 110, h = (layer ? 120 : 200) + r() * (layer ? 220 : 300);
      g.fillStyle = night ? (layer ? "#1a1e2a" : "#252a38") : (layer ? "#8a96aa" : "#a8b2c2");
      g.fillRect(x, 512 - h, w, h);
      if (r() < 0.15) g.fillRect(x + w * 0.4, 512 - h - 30, w * 0.2, 30);
      for (let y = 512 - h + 8; y < 500; y += 12) for (let k = x + 4; k < x + w - 6; k += 10) {
        if (night) { if (r() < 0.3) { g.fillStyle = jit(r, "#ffd58a", 0.2, 10); g.fillRect(k, y, 5, 6); } }
        else if (r() < 0.6) { g.fillStyle = "rgba(60,70,90,0.35)"; g.fillRect(k, y, 5, 6); }
      }
      x += w + r() * 12;
    }
  }
});
const nightCity = () => skylineTex(true);
const mapTex = () => ctex("redCrossMap", 1024, 768, (g) => {
  g.fillStyle = "#efe6cc"; g.fillRect(0, 0, 1024, 768);
  g.strokeStyle = "#9a8e74"; g.lineWidth = 3;
  for (let x = 40; x < 1024; x += 96) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 768); g.stroke(); }
  for (let y = 30; y < 768; y += 52) { g.beginPath(); g.moveTo(0, y); g.lineTo(1024, y); g.stroke(); }
  g.fillStyle = "#c8bea4"; for (let x = 40; x < 1024; x += 96) for (let y = 30; y < 768; y += 52) g.fillRect(x + 8, y + 6, 80, 40);
  g.fillStyle = "#3a4a6a"; g.fillRect(520, 394, 64, 30);
  g.strokeStyle = "#d42a24"; g.lineWidth = 12; g.beginPath(); g.ellipse(552, 409, 330, 250, 0, 0, 7); g.stroke();
  g.fillStyle = "#d42a24"; g.fillRect(60, 60, 90, 30); g.fillRect(90, 30, 30, 90);
  g.font = '900 34px "Arial Black", Arial'; g.fillStyle = "#1d1b22"; g.fillText("EVACUATION ZONE", 640, 80);
  g.font = '900 24px "Arial Black", Arial'; g.fillText("LEXINGTON AVE", 560, 740); g.fillText("E 53 ST", 860, 430);
});

// ---------------- props ----------------
export type Lamp = { p: THREE.Vector3; c: [number, number, number]; r: number; kind: "sun" };
export type SetRefs = {
  city: THREE.Group; day: THREE.Group; night: THREE.Group; tower: THREE.Group; towerDay: THREE.Group; towerNight: THREE.Group;
  office: THREE.Group; eng: THREE.Group; plates: THREE.Mesh[]; lamps: { city: Lamp[]; office: Lamp[]; eng: Lamp[] };
  rainy: THREE.Group;
};
const streetLamp = (b: Batch, x: number, z: number, dir: number, lamps: Lamp[]) => {
  const pole = lam("lampPole", () => ({ color: "#5a6068" }));
  b.add(cyl(0.12, 0.09, 8.2, 8).translate(x, 4.1, z), pole);
  rodBetween(b, pole, V(x, 8.0, z), V(x + dir * 2.2, 8.6, z), 0.07);
  b.add(new THREE.SphereGeometry(0.4, 10, 6), lam("lampHead", () => ({ color: "#6a7078" })), new THREE.Matrix4().compose(V(x + dir * 2.4, 8.55, z), new THREE.Quaternion(), V(1.4, 0.4, 0.8)));
  b.add(new THREE.SphereGeometry(0.3, 8, 4, 0, 6.29, Math.PI / 2, Math.PI / 2), basic("lampGlow", () => ({ color: "#ffd9a0" })), M(x + dir * 2.4, 8.45, z));
  lamps.push({ p: V(x + dir * 2.4, 8.2, z), c: [1.0, 0.72, 0.42], r: 14, kind: "sun" });
};
const hydrant = (b: Batch, x: number, z: number) => {
  const m = lam("hydrant", () => ({ color: "#c83a2a" }));
  b.add(cyl(0.16, 0.14, 0.6, 10).translate(x, 0.45, z), m); b.add(new THREE.SphereGeometry(0.15, 8, 5).translate(x, 0.78, z), m);
  b.add(cyl(0.06, 0.06, 0.42, 6), m, M(x, 0.55, z, 0, 0, Math.PI / 2));
};
const mailbox = (b: Batch, x: number, z: number) => {
  box(b, lam("usmail", () => ({ color: "#2a4a8a" })), x - 0.3, x + 0.3, 0.55, 1.2, z - 0.25, z + 0.25);
  b.add(cyl(0.25, 0.25, 0.6, 12, false), lam("usmail", () => ({ color: "#2a4a8a" })), M(x, 1.2, z, 0, 0, Math.PI / 2));
  for (const s of [-1, 1]) box(b, lam("mailLeg", () => ({ color: "#1d2a4a" })), x + s * 0.26 - 0.04, x + s * 0.26 + 0.04, 0.15, 0.55, z - 0.2, z + 0.2);
};
const bin = (b: Batch, x: number, z: number) => b.add(cyl(0.28, 0.32, 0.9, 12, true).translate(x, 0.6, z), lam("binWire", () => ({ color: "#4a5a4a" })));
const trafficLight = (b: Batch, x: number, z: number, ry: number) => {
  const m = lam("tlPole", () => ({ color: "#3a4a3a" }));
  b.add(cyl(0.1, 0.1, 4.4, 8).translate(x, 2.35, z), m);
  box(b, lam("tlBox", () => ({ color: "#d8b02a" })), -0.22, 0.22, 3.6, 4.6, -0.2, 0.2, 0, M(x, 0, z, ry));
  [[4.4, "#e2453c"], [4.1, "#f0b42a"], [3.8, "#3ab86a"]].forEach(([y, c]) => b.add(new THREE.CircleGeometry(0.1, 10), basic("tl" + c, () => ({ color: c as string })), M(x + Math.sin(ry) * 0.21, y as number, z + Math.cos(ry) * 0.21, ry)));
};

export const buildSets = (root: THREE.Object3D, kit: Kit): SetRefs => {
  void kit;
  const city = new THREE.Group(), day = new THREE.Group(), night = new THREE.Group(), rainy = new THREE.Group();
  const tower = new THREE.Group(), towerDay = new THREE.Group(), towerNight = new THREE.Group();
  const office = new THREE.Group(), eng = new THREE.Group();
  root.add(city, office, eng); city.add(day, night, tower, rainy);
  const lamps = { city: [] as Lamp[], office: [] as Lamp[], eng: [] as Lamp[] };

  // ======================= streets =======================
  const S = new Batch();
  const asp = lam("asphalt", () => ({ map: rep(asphalt(), 1, 1) })), walk = lam("pavement", () => ({ map: pavement() }));
  const kerb = lam("kerb", () => ({ color: "#9a968e" })), paint = lam("roadPaint", () => ({ color: "#efe8d2" })), yel = lam("roadYellow", () => ({ color: "#e8b830" }));
  const EXT = 420, avesX = [LEX, LEX - 160, LEX + 160, LEX - 320], streetsZ = [ST53, -ST53, ST53 + 80, -ST53 - 80, ST53 + 160, -ST53 - 160];
  box(S, asp, -EXT, EXT, -0.05, 0, -EXT, EXT, 8);
  // blocks of sidewalk (raised) between the roads
  const xs = [...avesX].sort((a, b) => a - b), zs = [...streetsZ].sort((a, b) => a - b);
  const xb = [-EXT, ...xs.flatMap((x) => [x - STREET_W, x + STREET_W]), EXT], zb = [-EXT, ...zs.flatMap((z) => [z - STREET_W, z + STREET_W]), EXT];
  const blocks: [number, number, number, number][] = [];
  for (let i = 0; i + 1 < xb.length; i += 2) for (let j = 0; j + 1 < zb.length; j += 2) {
    const x0 = xb[i], x1 = xb[i + 1], z0 = zb[j], z1 = zb[j + 1];
    box(S, walk, x0, x1, 0, 0.16, z0, z1, 2);
    box(S, kerb, x0 - 0.02, x1 + 0.02, 0, 0.17, z0 - 0.02, z0 + 0.25); box(S, kerb, x0 - 0.02, x1 + 0.02, 0, 0.17, z1 - 0.25, z1 + 0.02);
    blocks.push([x0 + WALK, x1 - WALK, z0 + WALK, z1 - WALK]);
  }
  // lane marks + crosswalks
  for (const x of avesX) {
    for (let z = -EXT; z < EXT; z += 9) { if (zs.some((zz) => Math.abs(z - zz) < STREET_W + 4)) continue; for (const o of [-3, 3]) box(S, paint, x + o - 0.08, x + o + 0.08, 0, 0.012, z, z + 4.5); }
    for (const zz of zs) for (const s of [-1, 1]) for (let k = -7; k <= 7; k++) box(S, paint, x + k * 1.1 - 0.35, x + k * 1.1 + 0.35, 0, 0.012, zz + s * (STREET_W + 1.2) - 1.3, zz + s * (STREET_W + 1.2) + 1.3);
  }
  for (const z of zs) {
    for (let x = -EXT; x < EXT; x += 9) { if (xs.some((xx) => Math.abs(x - xx) < STREET_W + 4)) continue; box(S, yel, x, x + 4.5, 0, 0.012, z - 0.1, z + 0.1); }
    for (const xx of xs) for (const s of [-1, 1]) for (let k = -7; k <= 7; k++) box(S, paint, xx + s * (STREET_W + 1.2) - 1.3, xx + s * (STREET_W + 1.2) + 1.3, 0, 0.012, z + k * 1.1 - 0.35, z + k * 1.1 + 0.35);
  }
  // street furniture near the tower block
  for (const z of [-70, -46, -22, 2, 26, 50, 74]) { streetLamp(S, LEX - STREET_W - 0.8, z, 1, lamps.city); streetLamp(S, LEX + STREET_W + 0.8, z + 12, -1, lamps.city); }
  for (const x of [-60, -36, -12, 12]) { streetLamp(S, x, ST53 - STREET_W - 0.8, 0, lamps.city); streetLamp(S, x + 12, -ST53 + STREET_W + 0.8, 0, lamps.city); }
  hydrant(S, LEX - STREET_W - 1.2, 18); hydrant(S, LEX + STREET_W + 1.2, -12); hydrant(S, -20, ST53 - STREET_W - 1.2);
  mailbox(S, LEX - STREET_W - 1.6, 26.6); mailbox(S, LEX + STREET_W + 1.5, 20);
  bin(S, LEX - STREET_W - 1.3, 12); bin(S, LEX - STREET_W - 1.3, -16); bin(S, -6, ST53 - STREET_W - 1.3); bin(S, LEX + STREET_W + 1.3, 30);
  for (const [x, z, r] of [[LEX - STREET_W - 0.6, ST53 - STREET_W - 0.6, 0], [LEX + STREET_W + 0.6, ST53 - STREET_W - 0.6, Math.PI / 2], [LEX - STREET_W - 0.6, -ST53 + STREET_W + 0.6, Math.PI], [LEX + STREET_W + 0.6, -ST53 + STREET_W + 0.6, -Math.PI / 2]] as const) trafficLight(S, x, z, r);
  // street trees in grates along 53rd
  for (const x of [-52, -28, -4]) { S.add(cyl(0.14, 0.18, 3, 7).translate(x, 1.6, ST53 - STREET_W - 2.2), lam("trunkNY", () => ({ color: "#4a3a2e" }))); S.add(new THREE.IcosahedronGeometry(1.8, 1).translate(x, 4.3, ST53 - STREET_W - 2.2), lam("treeNY", () => ({ color: "#4f7a3e" }))); }
  S.build(city, true);

  // ======================= the surrounding blocks =======================
  const DB = new Batch(), NB = new Batch();
  const towerBlock = (b: [number, number, number, number]) => b[0] < 0 && b[1] > 0 && b[2] < 0 && b[3] > 0;
  const lexEast = (b: [number, number, number, number]) => b[0] > LEX && b[0] < LEX + 30 && b[2] < 10 && b[3] > -10;
  let k = 0;
  for (const bl of blocks) {
    if (towerBlock(bl)) continue;
    const [x0, x1, z0, z1] = bl, n = Math.max(2, Math.round((x1 - x0) / 22));
    for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) {
      const ax = x0 + (x1 - x0) * i / n, bx = x0 + (x1 - x0) * (i + 1) / n - 0.6, az = j ? (z0 + z1) / 2 + 0.3 : z0, bz = j ? z1 : (z0 + z1) / 2;
      const d = Math.hypot((ax + bx) / 2, (az + bz) / 2);
      let h = 22 + 140 * rnd(k, 5) ** 1.6 + (d > 200 ? 60 * rnd(k, 6) : 0);
      if (lexEast(bl) && j === 1) h = Math.min(h, 16);
      if (ax < -15 && az > 15) h = Math.min(h, 18 + 34 * rnd(k, 7));        // low brownstone district south-west: keeps the wide views open                    // a low building behind the newsstand
      const fk = k % 8, uw = 22, uh = 30;
      const dm = lam(`fd${fk}`, () => ({ map: facade(fk, false) })), nm = basic(`fn${fk}`, () => ({ map: facade(fk, true) }));
      box(DB, dm, ax, bx, 0, h, az, bz, 0); box(NB, nm, ax, bx, 0, h, az, bz, 0);
      void uw; void uh;
      // setback tops on tall ones
      if (h > 90) { box(DB, dm, ax + 3, bx - 3, h, h + 18, az + 3, bz - 3); box(NB, nm, ax + 3, bx - 3, h, h + 18, az + 3, bz - 3); }
      box(DB, lam("roofTar", () => ({ color: "#5a5652" })), ax, bx, h, h + 0.6, az, bz); box(NB, basic("roofTarN", () => ({ color: "#14161c" })), ax, bx, h, h + 0.6, az, bz);
      // ground-floor shopfronts / awnings toward the streets
      if (d < 160) {
        const aw = jit(() => rnd(k, 9), ["#c83a2a", "#2a6a4a", "#2a4a8a", "#d8a030"][k % 4], 0.1);
        box(DB, lam("awn" + aw, () => ({ color: aw })), ax + 1, bx - 1, 3.2, 3.5, bz - 0.1, bz + 1.4);
        box(DB, lam("shopGlass", () => ({ color: "#2e3a46" })), ax + 1, bx - 1, 0.3, 3.0, bz - 0.06, bz);
        box(NB, basic("shopGlassN", () => ({ color: "#ffcf80" })), ax + 1, bx - 1, 0.3, 3.0, bz - 0.06, bz);
      }
      k++;
    }
  }
  DB.build(day, true); NB.build(night, false);
  // the far skyline ring
  for (const [grp, nt] of [[day, false], [night, true]] as const) {
    const tex = skylineTex(nt);
    for (let a = 0; a < 8; a++) {
      const ang = a / 8 * Math.PI * 2, r = 700;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(560, 140), basic("sky" + nt + a, () => ({ map: rep(tex, 1, 1), transparent: true, depthWrite: false, fog: true, color: nt ? "#ffffff" : "#d8dde8" })));
      m.position.set(Math.sin(ang) * r, 70, Math.cos(ang) * r); m.lookAt(0, 70, 0); grp.add(m);
    }
  }

  // ======================= the tower =======================
  tower.add(towerDay, towerNight);
  for (const [grp, nt] of [[towerDay, false], [towerNight, true]] as const) {
    const T = new Batch();
    const skin = nt ? basic("citiN", () => ({ map: towerSkin(true) })) : lam("citiD", () => ({ map: towerSkin(false) }));
    const metal = nt ? basic("citiMetN", () => ({ color: "#40444e" })) : lam("citiMet", () => ({ color: "#d4d8dc" }));
    const floorsPerTile = 8, tileH = FLOOR * floorsPerTile, tileW = (HALF * 2) / 2;
    // the shaft: four faces with UVs in tiles (2 tiles across, height / tileH up)
    const hs = ROOF - STILT, faces: [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3][] = [
      [V(-HALF, STILT, HALF), V(HALF, STILT, HALF), V(HALF, ROOF, HALF), V(-HALF, ROOF, HALF)],
      [V(HALF, STILT, -HALF), V(-HALF, STILT, -HALF), V(-HALF, ROOF, -HALF), V(HALF, ROOF, -HALF)],
      [V(-HALF, STILT, -HALF), V(-HALF, STILT, HALF), V(-HALF, ROOF, HALF), V(-HALF, ROOF, -HALF)],
      [V(HALF, STILT, HALF), V(HALF, STILT, -HALF), V(HALF, ROOF, -HALF), V(HALF, ROOF, HALF)]];
    for (const [a, b, c, d] of faces) T.add(quad(a, b, c, d, 2, hs / tileH), skin);
    void tileW;
    // the soffit under the shaft (seen from the street), ribbed
    T.add(quad(V(-HALF, STILT, -HALF), V(HALF, STILT, -HALF), V(HALF, STILT, HALF), V(-HALF, STILT, HALF), 1, 1), nt ? basic("soffitN", () => ({ color: "#2a2c34" })) : lam("soffit", () => ({ color: "#b8bcc2" })));
    for (let i = -HALF + 4; i < HALF; i += 4) box(T, metal, i - 0.2, i + 0.2, STILT - 0.8, STILT, -HALF, HALF);
    // a slim mechanical band every 15 floors
    for (let y = STILT + FLOOR * 15; y < ROOF; y += FLOOR * 15) box(T, metal, -HALF - 0.15, HALF + 0.15, y - 0.5, y + 0.5, -HALF - 0.15, HALF + 0.15);
    // the crown: sloping 45 deg down to the south (+z); vertical side triangles
    const cr = nt ? basic("crownN", () => ({ color: "#5a6070" })) : lam("crown", () => ({ color: "#e0e4e8" }));
    T.add(quad(V(-HALF, ROOF, HALF), V(HALF, ROOF, HALF), V(HALF, CROWN, -HALF), V(-HALF, CROWN, -HALF), 1, 1), cr);
    T.add(quad(V(HALF, ROOF, -HALF), V(-HALF, ROOF, -HALF), V(-HALF, CROWN, -HALF), V(HALF, CROWN, -HALF), 1, 1), cr);
    T.add(tri(V(-HALF, ROOF, -HALF), V(-HALF, ROOF, HALF), V(-HALF, CROWN, -HALF)), cr);
    T.add(tri(V(HALF, ROOF, HALF), V(HALF, ROOF, -HALF), V(HALF, CROWN, -HALF)), cr);
    for (let k2 = 1; k2 < 8; k2++) { const zz = HALF - k2 * (2 * HALF) / 8, yy = ROOF + (CROWN - ROOF) * k2 / 8; box(T, metal, -HALF, HALF, yy - 0.25, yy + 0.25, zz - 0.25, zz + 0.25); }
    // the stilts (mid-side) + the core
    const st = nt ? basic("stiltN", () => ({ color: "#3a3e48" })) : lam("stilt", () => ({ color: "#c8ccd0" }));
    const sw = 3.6;
    for (const [x, z] of [[-HALF + sw, 0], [HALF - sw, 0], [0, -HALF + sw], [0, HALF - sw]] as const) box(T, st, x - sw, x + sw, 0, STILT, z - sw, z + sw);
    box(T, st, -6.5, 6.5, 0, STILT, -6.5, 6.5);
    T.build(grp, true);
  }
  // the plaza (south-west, under the cantilever): steps, planters, benches
  {
    const P = new Batch(), gr = lam("plazaGranite", () => ({ map: rep(granite(), 1, 1) }));
    box(P, gr, -HALF + 1, -3, 0.16, 0.2, 3, HALF + 4, 3);
    for (let k2 = 0; k2 < 3; k2++) box(P, gr, -HALF + 1, -3, 0.2 + k2 * 0.15, 0.35 + k2 * 0.15, HALF + 3.2 - k2 * 0.6, HALF + 4 - k2 * 0.6);
    for (const [x, z] of [[-18, 10], [-10, 10], [-18, 18]] as const) { box(P, gr, x - 1.4, x + 1.4, 0.2, 0.8, z - 1.4, z + 1.4); P.add(new THREE.IcosahedronGeometry(1.1, 1).translate(x, 1.5, z), lam("plazaTree", () => ({ color: "#5a8a46" }))); }
    for (const [x, z] of [[-14, 14], [-7, 20]] as const) { box(P, lam("bench", () => ({ color: "#8a6a4a" })), x - 1.2, x + 1.2, 0.6, 0.7, z - 0.3, z + 0.3); box(P, gr, x - 1, x + 1, 0.2, 0.6, z - 0.25, z + 0.25); }
    // the entrance doors into the stilt lobby
    box(P, lam("lobbyGlass", () => ({ color: "#3a4e60" })), -12, -6.5, 0.2, 3.4, 6.4, 6.6);
    textQuad(day, textBoard("citicorp", [["CITICORP CENTER", 0.55, "#2a2e36"]], "#e4e6ea", 1024, 160, ""), 6, 0.94, M(-9.25, 4.3, 6.75, 0), true);
    P.build(tower, true);
  }
  // St. Peter's church under the north-east corner
  {
    const C = new Batch(), g = lam("church", () => ({ map: rep(granite(), 1, 1) })), { x0, x1, z0, z1, h } = CHURCH;
    box(C, g, x0, x1, 0, 11, z0, z1, 4);
    // the folded roof: a tall prism rising to the north-east tip
    const a = V(x0, 11, z1), b = V(x1, 11, z1), c = V(x1, 11, z0), d = V(x0, 11, z0), top = V(x1 - 2, h, z0 + 2);
    const rf = lam("churchRoof", () => ({ color: "#7a7672" }));
    C.add(tri(a, b, top), rf); C.add(tri(b, c, top), rf); C.add(tri(c, d, top), rf); C.add(tri(d, a, top), rf);
    box(C, lam("churchGlass", () => ({ color: "#3a4a5e" })), x0 + 2, x1 - 2, 1, 2.8, z1 - 0.05, z1 + 0.05);
    box(C, lam("churchSlit", () => ({ color: "#d8b060" })), x1 - 0.05, x1 + 0.05, 3, 10, (z0 + z1) / 2 - 0.4, (z0 + z1) / 2 + 0.4);
    box(C, lam("cross", () => ({ color: "#d8d4c8" })), x1 - 2.1, x1 - 1.9, h, h + 2.6, z0 + 1.9, z0 + 2.1);
    box(C, lam("cross", () => ({ color: "#d8d4c8" })), x1 - 2.8, x1 - 1.2, h + 1.6, h + 1.8, z0 + 1.9, z0 + 2.1);
    C.build(tower, true);
    textQuad(tower, textBoard("stpeters", [["SAINT PETER'S CHURCH", 0.5, "#2a2620"]], "#d8d0bc", 1024, 128, ""), 5, 0.62, M(x1 + 0.06, 1.8, (z0 + z1) / 2 + 3, Math.PI / 2));
  }
  // phone booth on the corner of Lex + 53rd (south sidewalk of the tower block)
  {
    const P = new Batch(), fr = lam("boothFrame", () => ({ color: "#8a9098" }));
    const bx = LEX - 13, bz = ST53 - STREET_W - 2.4;
    for (const [dx, dz] of [[-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45]] as const) box(P, fr, bx + dx - 0.04, bx + dx + 0.04, 0.16, 2.3, bz + dz - 0.04, bz + dz + 0.04);
    box(P, fr, bx - 0.5, bx + 0.5, 2.3, 2.5, bz - 0.5, bz + 0.5);
    box(P, lam("boothGlass", () => ({ color: "#9ab4c4" })), bx - 0.45, bx + 0.45, 0.6, 2.2, bz - 0.46, bz - 0.44);
    box(P, lam("phone", () => ({ color: "#2a2a30" })), bx - 0.15, bx + 0.15, 1.2, 1.65, bz - 0.42, bz - 0.3);
    P.build(city, true);
    textQuad(city, textBoard("bell", [["TELEPHONE", 0.55, "#ffffff"]], "#2a5a9a", 512, 96, ""), 0.9, 0.17, M(bx, 2.4, bz + 0.51));
  }
  // the newsstand on the east sidewalk of Lexington: shutters half up, racks EMPTY, strike notices
  {
    const N = new Batch(), gk = lam("kiosk", () => ({ color: "#2e5a3e" })), nx = LEX + STREET_W + 3.4, nz = 4;
    box(N, gk, nx - 1.6, nx + 1.6, 0.16, 2.6, nz - 1.0, nz + 1.0); box(N, gk, nx - 1.9, nx + 1.9, 2.6, 2.8, nz - 1.3, nz + 1.3);
    box(N, lam("kioskIn", () => ({ color: "#3a2e24" })), nx - 1.55, nx - 1.5, 0.9, 2.3, nz - 0.9, nz + 0.9);
    for (let r = 0; r < 3; r++) box(N, lam("rack", () => ({ color: "#8a8478" })), nx - 1.75, nx - 1.6, 0.9 + r * 0.45, 0.95 + r * 0.45, nz - 0.95, nz + 0.95);
    N.build(day, true);
    textQuad(day, textBoard("news", [["NEWS", 0.55, "#fff4d8"]], "#c8281e", 512, 128, ""), 2.4, 0.6, M(nx - 1.62, 2.4, nz, -Math.PI / 2));
    textQuad(day, textBoard("nopapers", [["NO PAPERS", 0.33, "#1d1b22"], ["NEWSPAPER STRIKE", 0.72, "#c8281e"]], "#f4eed8", 512, 256, "#1d1b22"), 1.3, 0.65, M(nx - 1.63, 1.5, nz - 0.3, -Math.PI / 2));
  }
  // rain sheets for the storm shots (big streaked planes) live in the cast; the rainy group holds wet sheen puddles
  {
    const R = new Batch(); for (let i = 0; i < 30; i++) { const x = -60 + 120 * rnd(i, 30), z = -10 + 80 * rnd(i, 31); R.add(new THREE.CircleGeometry(1 + 2 * rnd(i, 32), 14), basic("puddle", () => ({ color: "#6a7890", transparent: true, opacity: 0.5 })), M(x, 0.03, z, 0, -Math.PI / 2)); }
    R.build(rainy, false);
  }

  // ======================= the night office floor (OFFICE) =======================
  const plates: THREE.Mesh[] = [];
  {
    const [ox, , oz] = OFFICE, O = new Batch();
    const wall = lam("drywall", () => ({ map: rep(drywall(), 1, 1) })), cpt = lam("carpet", () => ({ map: rep(carpet(), 4, 4) }));
    box(O, cpt, ox - 14, ox + 14, -0.1, 0, oz - 8, oz + 10, 3);
    box(O, lam("ceiling", () => ({ color: "#e8e4da" })), ox - 14, ox + 14, 3.3, 3.4, oz - 8, oz + 10);
    for (let x = -12; x <= 12; x += 3) for (let z = -6; z <= 8; z += 3) O.add(new THREE.PlaneGeometry(1.2, 0.6), basic("fluor", () => ({ color: "#f4f8ff" })), M(ox + x, 3.29, oz + z, 0, Math.PI / 2));
    // south wall (z = +8): drywall with the ripped hole, the steel brace behind
    for (const [x0, x1] of [[-14, -11.5], [-8.5, -3], [3, 8.5], [11.5, 14]] as const) box(O, wall, ox + x0, ox + x1, 0, 3.3, oz + 8, oz + 8.3, 2);
    for (const [x0, x1] of [[-11.5, -8.5], [-3, 3], [8.5, 11.5]] as const) { box(O, wall, ox + x0, ox + x1, 2.9, 3.3, oz + 8, oz + 8.3, 2); box(O, wall, ox + x0, ox + x1, 0, 0.35, oz + 8, oz + 8.3, 2); }
    // torn drywall edges (jagged shards)
    for (let i = 0; i < 26; i++) { const x = [-3, 3, -11.5, -8.5, 8.5, 11.5][i % 6] + (rnd(i, 50) - 0.5) * 0.3, y = 0.5 + 2.3 * rnd(i, 51); O.add(new THREE.BoxGeometry(0.25 + 0.2 * rnd(i, 52), 0.2 + 0.3 * rnd(i, 53), 0.04), wall, M(ox + x, y, oz + 8.05, rnd(i, 54), 0, rnd(i, 55) * 2)); }
    const steel = lam("steel", () => ({ color: "#5a5e66" })), rust = lam("primer", () => ({ color: "#9a4a32" }));
    box(O, lam("cavity", () => ({ color: "#2a2620" })), ox - 14, ox + 14, 0, 3.3, oz + 8.9, oz + 9.0);
    for (const cx of [-10, 0, 10]) {
      // a wide-flange diagonal (red primer) crossing the opening, a horizontal girder, the joint gusset with bolts
      const a = V(ox + cx - 3.2, 0.2, oz + 8.6), c = V(ox + cx + 3.2, 3.3, oz + 8.6);
      const len = a.distanceTo(c), mid = a.clone().add(c).multiplyScalar(0.5), ang = Math.atan2(c.y - a.y, c.x - a.x);
      O.add(new THREE.BoxGeometry(len, 0.34, 0.3), rust, new THREE.Matrix4().compose(mid, new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, ang)), V(1, 1, 1)));
      box(O, rust, ox + cx - 3.5, ox + cx + 3.5, 1.78, 2.1, oz + 8.45, oz + 8.75);
      box(O, steel, ox + cx - 0.55, ox + cx + 0.55, 1.4, 2.5, oz + 8.4, oz + 8.44);                                  // gusset
      for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) O.add(cyl(0.045, 0.045, 0.08, 8), lam("bolt", () => ({ color: "#3a3c42" })), M(ox + cx - 0.36 + i * 0.24, 1.6 + j * 0.3, oz + 8.38, 0, Math.PI / 2));
    }
    // desks pushed back under dust sheets, chairs, filing cabinets, a coffee cart
    const sheet = lam("dustSheet", () => ({ color: "#ece8de" }));
    for (let i = 0; i < 8; i++) { const x = -12 + 3.2 * i + (rnd(i, 60) - 0.5), z = -3.5 + (i % 2) * 1.2; box(O, sheet, ox + x - 0.8, ox + x + 0.8, 0, 0.78, oz + z - 0.5, oz + z + 0.5); O.add(new THREE.ConeGeometry(0.9, 0.5, 4, 1, true), sheet, M(ox + x, 0.95, oz + z, Math.PI / 4)); }
    for (let i = 0; i < 4; i++) box(O, lam("cabinet", () => ({ color: "#8a8a80" })), ox - 13 + i * 0.6, ox - 12.5 + i * 0.6, 0, 1.4, oz + 5.5, oz + 6.2);
    // welding gear on the floor: gas bottles, hoses, a toolbox
    for (const cx of [-10, 0, 10]) {
      O.add(cyl(0.16, 0.16, 1.2, 12).translate(ox + cx + 2.2, 0.6, oz + 6.6), lam("bottleO", () => ({ color: "#2a6a3a" })));
      O.add(cyl(0.16, 0.16, 1.2, 12).translate(ox + cx + 2.6, 0.6, oz + 6.8), lam("bottleA", () => ({ color: "#8a2a2a" })));
      box(O, lam("toolbox", () => ({ color: "#c83a2a" })), ox + cx - 2.6, ox + cx - 2.0, 0, 0.3, oz + 6.6, oz + 6.9);
      O.add(new THREE.TorusGeometry(0.4, 0.03, 4, 16), lam("hose", () => ({ color: "#1d1b22" })), M(ox + cx + 1.6, 0.03, oz + 6.2, 0, Math.PI / 2));
    }
    // north windows (z = -8): mullions + the night city outside
    for (let x = -14; x <= 14; x += 1.5) box(O, lam("mullion", () => ({ color: "#9a9ea6" })), ox + x - 0.05, ox + x + 0.05, 0, 3.3, oz - 8.1, oz - 7.9);
    box(O, lam("sill", () => ({ color: "#8a8e96" })), ox - 14, ox + 14, 0, 0.8, oz - 8.2, oz - 7.9);
    for (const s of [-1, 1]) box(O, wall, ox + s * 14, ox + s * 14.3, 0, 3.4, oz - 8, oz + 10, 2);
    O.build(office, true);
    const nc = new THREE.Mesh(new THREE.PlaneGeometry(120, 30), basic("officeCity", () => ({ map: rep(nightCity(), 1, 1), color: "#ffffff" })));
    nc.position.set(ox, 2, oz - 40); office.add(nc);
    const bg = new THREE.Mesh(new THREE.PlaneGeometry(140, 60), basic("officeSky", () => ({ color: "#0e1424" }))); bg.position.set(ox, 10, oz - 41); office.add(bg);
    // the new 2-inch steel plates welded over the joints (scaled in by world.ts)
    for (const cx of [-10, 0, 10]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.25, 0.06), lam("newPlate", () => ({ color: "#b8bcc4" })));
      p.position.set(ox + cx, 1.95, oz + 8.33); p.castShadow = true; p.receiveShadow = true; office.add(p); plates.push(p);
      const seam = new THREE.Mesh(new THREE.BoxGeometry(1.34, 1.29, 0.02), basic("hotSeam", () => ({ color: "#ff9a3a", wireframe: true })));
      seam.position.set(ox + cx, 1.95, oz + 8.30); seam.name = "seam"; p.add(seam); seam.position.set(0, 0, -0.03);
      lamps.office.push({ p: V(ox + cx, 1.9, oz + 7.4), c: [1.6, 1.25, 0.9], r: 7, kind: "sun" });
    }
    for (let x = -10; x <= 10; x += 10) lamps.office.push({ p: V(ox + x, 3.1, oz + 1), c: [0.55, 0.6, 0.66], r: 10, kind: "sun" });
  }

  // ======================= the engineer's office (ENG) =======================
  {
    const [ex, , ez] = ENG, G = new Batch();
    const wall = lam("engWall", () => ({ color: "#d8ccb4" })), wood = lam("desk", () => ({ color: "#7a5236" })), woodD = lam("deskD", () => ({ color: "#5a3a26" }));
    box(G, lam("engCarpet", () => ({ map: rep(carpet(), 3, 3) })), ex - 10, ex + 10, -0.1, 0, ez - 5, ez + 9, 3);
    box(G, lam("engCeil", () => ({ color: "#ece6d8" })), ex - 10, ex + 10, 3.0, 3.1, ez - 5, ez + 9);
    for (const s of [-1, 1]) box(G, wall, ex + s * 10, ex + s * 10.2, 0, 3.1, ez - 5, ez + 9);
    box(G, wall, ex - 10, ex + 10, 0, 3.1, ez + 9, ez + 9.2);
    // window wall (z = -5) with the day skyline outside
    for (let x = -10; x <= 10; x += 1.6) box(G, lam("engMull", () => ({ color: "#6a5a4a" })), ex + x - 0.05, ex + x + 0.05, 0, 3.1, ez - 5.1, ez - 4.9);
    box(G, wall, ex - 10, ex + 10, 0, 0.8, ez - 5.2, ez - 4.9); box(G, wall, ex - 10, ex + 10, 2.7, 3.1, ez - 5.2, ez - 4.9);
    // the desk: top, pedestals, phone, calculator, papers, lamp, cup, slide rule
    box(G, wood, ex - 1.1, ex + 1.1, 0.72, 0.78, ez - 0.4, ez + 0.6); box(G, woodD, ex - 1.05, ex - 0.55, 0, 0.72, ez - 0.35, ez + 0.55); box(G, woodD, ex + 0.55, ex + 1.05, 0, 0.72, ez - 0.35, ez + 0.55);
    box(G, lam("phoneBlk", () => ({ color: "#2a2a30" })), ex + 0.55, ex + 0.85, 0.78, 0.86, ez - 0.2, ez + 0.05);
    G.add(cyl(0.035, 0.035, 0.26, 8), lam("phoneBlk", () => ({ color: "#2a2a30" })), M(ex + 0.7, 0.9, ez - 0.08, 0, 0, Math.PI / 2));
    box(G, lam("calc", () => ({ color: "#3a3a40" })), ex - 0.15, ex + 0.12, 0.78, 0.81, ez + 0.1, ez + 0.4);
    for (let i = 0; i < 9; i++) box(G, lam("paper", () => ({ color: "#f4f1e6" })), ex - 0.8 + 0.12 * (i % 3), ex - 0.4 + 0.12 * (i % 3), 0.78 + i * 0.004, 0.783 + i * 0.004, ez - 0.2 + 0.08 * (i % 4), ez + 0.25 + 0.08 * (i % 4));
    box(G, lam("slideRule", () => ({ color: "#efe6c8" })), ex - 0.4, ex + 0.25, 0.79, 0.8, ez + 0.45, ez + 0.5);
    G.add(cyl(0.12, 0.14, 0.04, 12).translate(ex - 0.85, 0.8, ez - 0.25), lam("lampBase", () => ({ color: "#2a4a3a" })));
    rodBetween(G, lam("lampBase", () => ({ color: "#2a4a3a" })), V(ex - 0.85, 0.8, ez - 0.25), V(ex - 0.75, 1.25, ez - 0.15), 0.015);
    G.add(new THREE.ConeGeometry(0.14, 0.18, 12, 1, true), lam("lampShade", () => ({ color: "#2a6a4a", side: THREE.DoubleSide })), M(ex - 0.72, 1.22, ez - 0.1, 0, 0.4));
    G.add(cyl(0.04, 0.04, 0.09, 10).translate(ex + 0.35, 0.83, ez + 0.35), lam("cup", () => ({ color: "#f4f0e6" })));
    box(G, lam("chair", () => ({ color: "#4a3a30" })), ex - 0.3, ex + 0.3, 0.45, 0.52, ez - 1.1, ez - 0.6); box(G, lam("chair", () => ({ color: "#4a3a30" })), ex - 0.3, ex + 0.3, 0.5, 1.15, ez - 1.18, ez - 1.1);
    // the drafting board behind, bookshelves, a framed tower drawing
    box(G, lam("draft", () => ({ color: "#e8e2d0" })), ex - 4.2, ex - 2.4, 0.9, 0.94, ez + 6.4, ez + 7.6, 0, M(0, 0, 0));
    for (let i = 0; i < 4; i++) box(G, woodD, ex + 3 + i * 0.01, ex + 5.4, 0.4 + i * 0.5, 0.45 + i * 0.5, ez + 8.5, ez + 8.95);
    for (let i = 0; i < 26; i++) box(G, lam("book" + (i % 5), () => ({ color: ["#8a2a2a", "#2a4a6a", "#3a6a3a", "#a88a3a", "#5a3a5a"][i % 5] })), ex + 3.05 + (i % 13) * 0.18, ex + 3.2 + (i % 13) * 0.18, 0.45 + Math.floor(i / 13) * 0.5, 0.75 + Math.floor(i / 13) * 0.5, ez + 8.55, ez + 8.9);
    // the Red Cross map table (+x side): table + the map on top
    box(G, lam("mapTable", () => ({ color: "#6a6a62" })), ex + 5.2, ex + 7.6, 0.86, 0.9, ez + 1.7, ez + 3.5);
    for (const [dx, dz] of [[5.3, 1.8], [7.5, 1.8], [5.3, 3.4], [7.5, 3.4]] as const) box(G, lam("mapTable", () => ({ color: "#6a6a62" })), ex + dx - 0.04, ex + dx + 0.04, 0, 0.86, ez + dz - 0.04, ez + dz + 0.04);
    // the console TV (-x side), turned toward the room
    const tv = M(ex - 7, 0, ez + 3, Math.PI * 0.32);
    box(G, lam("tvWood", () => ({ color: "#6a4228" })), -0.7, 0.7, 0.3, 1.9, -0.35, 0.35, 0, tv);
    for (const s of [-1, 1]) box(G, lam("tvLeg", () => ({ color: "#3a2618" })), s * 0.55 - 0.04, s * 0.55 + 0.04, 0, 0.3, -0.04, 0.04, 0, tv);
    box(G, lam("tvGrille", () => ({ color: "#a8946a" })), -0.6, 0.6, 0.4, 0.62, 0.35, 0.37, 0, tv);
    G.build(eng, true);
    const sk = new THREE.Mesh(new THREE.PlaneGeometry(90, 26), basic("engCity", () => ({ map: rep(skylineTex(false), 1, 1) }))); sk.position.set(ex, 3, ez - 30); eng.add(sk);
    const sb = new THREE.Mesh(new THREE.PlaneGeometry(120, 60), basic("engSky", () => ({ color: "#bcd2ec" }))); sb.position.set(ex, 10, ez - 31); eng.add(sb);
    textQuad(eng, mapTex(), 2.3, 1.72, M(ex + 6.4, 0.905, ez + 2.6, 0, -Math.PI / 2));
    textQuad(eng, textBoard("tdraw", [["CITICORP CENTER", 0.1, "#1d2a4a"]], "#e8eef4", 512, 768, "#1d2a4a", (g) => { g.strokeStyle = "#1d2a4a"; g.lineWidth = 6; g.strokeRect(186, 160, 140, 480); g.beginPath(); g.moveTo(186, 160); g.lineTo(326, 110); g.lineTo(326, 160); g.stroke(); g.strokeRect(236, 640, 40, 90); for (let y = 180; y < 640; y += 40) { g.beginPath(); g.moveTo(186, y); g.lineTo(326, y + 40); g.moveTo(326, y); g.lineTo(186, y + 40); g.stroke(); } }), 1.0, 1.5, M(ex + 2.0, 1.75, ez + 8.95, Math.PI));
    lamps.eng.push({ p: V(ex - 0.72, 1.15, ez - 0.1), c: [1.0, 0.85, 0.6], r: 3, kind: "sun" });
  }
  return { city, day, night, tower, towerDay, towerNight, office, eng, plates, lamps, rainy };
};
