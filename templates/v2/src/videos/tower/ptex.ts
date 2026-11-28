// Painted Canvas2D textures for the Pisa world (cached by key via ctex): white Pisan marble with faint grey bands,
// the gallery's shadowed inner wall with doors, the cathedral / baptistery blind-arcade facades, tower-house stone,
// wet mud with puddle sheen, bedrock, lead ingots, straw mattress, plaster walls, modern site fence, lit windows.
import * as THREE from "three";
import { ctex, jit } from "./paint";

const TAU = Math.PI * 2;
const U = (r: () => number, a: number, b: number) => a + (b - a) * r();
const pick = <T,>(r: () => number, a: T[]) => a[Math.floor(r() * a.length) % a.length];
const blotch = (g: CanvasRenderingContext2D, x: number, y: number, rad: number, rgb: string, a: number) => {
  const gr = g.createRadialGradient(x, y, 0, x, y, rad);
  gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
};
const vein = (g: CanvasRenderingContext2D, r: () => number, W: number, H: number, n: number, col: string) => {
  g.strokeStyle = col; g.lineCap = "round";
  for (let i = 0; i < n; i++) {
    let x = U(r, 0, W), y = U(r, 0, H); g.lineWidth = U(r, 0.6, 1.8);
    g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 7; k++) { x += U(r, -40, 40); y += U(r, 5, 30); g.lineTo(x, y); }
    g.stroke();
  }
};

/** marble ashlar: 1024 px = 4 m wide x 4 m tall; courses 0.5 m with a subtle grey band every 4th course */
export const marbleTex = (key: string, base = "#efe8da", band = "#c9c4bc", dirt = 1) => ctex("marble" + key, 1024, 1024, (g, r) => {
  const S = 1024, CH = 128;
  g.fillStyle = "#cfc6b6"; g.fillRect(0, 0, S, S);
  for (let row = 0; row < S / CH; row++) {
    const y = row * CH, bandRow = row % 4 === 3;
    let x = (row % 2) * 90 - U(r, 0, 60);
    while (x < S) {
      const w = U(r, 150, 260), col = jit(r, bandRow ? band : base, 0.04, 4, 0.2);
      g.fillStyle = col; g.fillRect(x + 2, y + 2, w - 4, CH - 4);
      g.fillStyle = "rgba(255,255,250,0.22)"; g.fillRect(x + 3, y + 2, w - 6, 4);
      g.fillStyle = "rgba(90,80,70,0.10)"; g.fillRect(x + 3, y + CH - 6, w - 6, 4);
      x += w;
    }
  }
  vein(g, r, S, S, 26, "rgba(150,145,140,0.22)");
  for (let i = 0; i < 20 * dirt; i++) blotch(g, U(r, 0, S), U(r, 0, S), U(r, 40, 160), r() < 0.7 ? "120,105,80" : "255,250,240", U(r, 0.05, 0.12));
  for (let i = 0; i < 10 * dirt; i++) { // rain streaks
    const x = U(r, 0, S), y = U(r, 0, S * 0.7), h = U(r, 80, 260), gr = g.createLinearGradient(0, y, 0, y + h);
    gr.addColorStop(0, "rgba(110,95,75,0.16)"); gr.addColorStop(1, "rgba(110,95,75,0)"); g.fillStyle = gr; g.fillRect(x, y, U(r, 6, 18), h);
  }
});

/** the gallery's inner wall (in shadow behind the colonnade): darker marble with arched doors */
export const galleryTex = () => ctex("galleryIn", 1024, 512, (g, r) => {
  g.fillStyle = "#a59c8e"; g.fillRect(0, 0, 1024, 512);
  for (let y = 0; y < 512; y += 64) { g.fillStyle = "rgba(60,50,45,0.18)"; g.fillRect(0, y, 1024, 3); }
  for (let i = 0; i < 4; i++) {
    const cx = 128 + i * 256;
    g.fillStyle = "#3b3138"; g.beginPath(); g.moveTo(cx - 40, 512); g.lineTo(cx - 40, 270); g.arc(cx, 270, 40, Math.PI, 0); g.lineTo(cx + 40, 512); g.fill();
    g.strokeStyle = "#e7dfd0"; g.lineWidth = 8; g.beginPath(); g.moveTo(cx - 46, 512); g.lineTo(cx - 46, 270); g.arc(cx, 270, 46, Math.PI, 0); g.lineTo(cx + 46, 512); g.stroke();
  }
  for (let i = 0; i < 14; i++) blotch(g, U(r, 0, 1024), U(r, 0, 512), U(r, 40, 120), "60,50,45", 0.12);
});

/** blind arcade facade (cathedral / camposanto / baptistery): marble with two tiers of arches and lozenges */
export const arcadeTex = (key: string, tiers: number, bays: number, base = "#efe8da") => ctex("arc" + key, 1024, 1024, (g, r) => {
  const S = 1024;
  g.fillStyle = base; g.fillRect(0, 0, S, S);
  for (let y = 0; y < S; y += 32) { g.fillStyle = (y / 32) % 6 === 5 ? "rgba(120,115,110,0.28)" : "rgba(130,120,105,0.07)"; g.fillRect(0, y, S, (y / 32) % 6 === 5 ? 14 : 2); }
  const th = S / tiers, bw = S / bays;
  for (let t = 0; t < tiers; t++) for (let b = 0; b < bays; b++) {
    const x = b * bw, y0 = t * th, ah = th * 0.78, cx = x + bw / 2, ar = bw * 0.38;
    g.fillStyle = "rgba(160,150,135,0.45)"; // the recessed panel
    g.beginPath(); g.moveTo(cx - ar, y0 + th); g.lineTo(cx - ar, y0 + th - ah + ar); g.arc(cx, y0 + th - ah + ar, ar, Math.PI, 0); g.lineTo(cx + ar, y0 + th); g.fill();
    g.strokeStyle = "rgba(70,60,60,0.55)"; g.lineWidth = 4; g.stroke();
    g.fillStyle = "#f7f2e8"; g.fillRect(x + bw * 0.06, y0 + th * 0.2, bw * 0.06, th * 0.8); // pilaster
    g.fillStyle = "rgba(90,80,75,0.35)"; g.fillRect(x + bw * 0.115, y0 + th * 0.2, 3, th * 0.8);
    if (t === tiers - 1 || b % 2 === 0) { // lozenge or window
      const wy = y0 + th - ah * 0.55;
      if (t === 0 && b % 3 === 1) { g.fillStyle = "#3c3640"; g.fillRect(cx - ar * 0.3, wy - th * 0.1, ar * 0.6, th * 0.3); g.fillStyle = "rgba(150,170,210,0.4)"; g.fillRect(cx - ar * 0.22, wy - th * 0.08, ar * 0.16, th * 0.26); }
      else { g.fillStyle = pick(r, ["#7c8a82", "#b8a07a", "#8a7f90"]); g.beginPath(); g.moveTo(cx, wy - 22); g.lineTo(cx + 22, wy); g.lineTo(cx, wy + 22); g.lineTo(cx - 22, wy); g.fill(); g.strokeStyle = "rgba(60,50,50,0.6)"; g.lineWidth = 2; g.stroke(); }
    }
  }
  for (let i = 0; i < 18; i++) blotch(g, U(r, 0, S), U(r, 0, S), U(r, 60, 200), r() < 0.7 ? "120,105,80" : "255,250,240", U(r, 0.05, 0.1));
});

/** tower-house stone (rough grey-ochre blocks) with small arched windows and putlog holes */
export const towerHouseTex = (key: string, wall: string, wins = 3, floors = 6) => ctex("th" + key, 512, 1024, (g, r) => {
  g.fillStyle = "#7b6f62"; g.fillRect(0, 0, 512, 1024);
  for (let y = 0; y < 1024; y += 40) {
    let x = -U(r, 0, 50);
    while (x < 512) { const w = U(r, 50, 110); g.fillStyle = jit(r, wall, 0.09, 6, 0.25); g.fillRect(x + 2, y + 2, w - 3, 37); x += w; }
  }
  const fh = 1024 / floors, bw = 512 / wins;
  for (let f = 1; f < floors; f++) for (let i = 0; i < wins; i++) {
    if (r() < 0.25) continue;
    const cx = i * bw + bw / 2, y = f * fh + fh * 0.25, w = bw * 0.26, h = fh * 0.45;
    g.fillStyle = "#e9dfcb"; g.beginPath(); g.moveTo(cx - w - 6, y + h + 6); g.lineTo(cx - w - 6, y); g.arc(cx, y, w + 6, Math.PI, 0); g.lineTo(cx + w + 6, y + h + 6); g.fill();
    g.fillStyle = r() < 0.5 ? "#3a2f2c" : "#5a3b2a"; g.beginPath(); g.moveTo(cx - w, y + h); g.lineTo(cx - w, y); g.arc(cx, y, w, Math.PI, 0); g.lineTo(cx + w, y + h); g.fill();
    if (r() < 0.4) { g.fillStyle = "#6a4a2c"; g.fillRect(cx - w - 14, y - 4, 10, h + 6); g.fillRect(cx + w + 4, y - 4, 10, h + 6); }
  }
  for (let i = 0; i < 40; i++) { g.fillStyle = "#2c2522"; g.fillRect(U(r, 0, 512), U(r, 0, 1024), 8, 8); } // putlog holes
  for (let i = 0; i < 14; i++) blotch(g, U(r, 0, 512), U(r, 0, 1024), U(r, 40, 140), "70,55,40", U(r, 0.08, 0.16));
});

/** wet mud: brown with darker ruts, boot prints and pale sky-reflecting puddles */
export const mudTex = () => ctex("mud", 1024, 1024, (g, r) => {
  g.fillStyle = "#6e5236"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 60; i++) blotch(g, U(r, 0, 1024), U(r, 0, 1024), U(r, 40, 180), r() < 0.5 ? "80,58,36" : "140,108,70", U(r, 0.3, 0.6));
  for (let i = 0; i < 14; i++) { // puddles
    const x = U(r, 80, 944), y = U(r, 80, 944), w = U(r, 40, 110), h = w * U(r, 0.4, 0.7);
    g.fillStyle = "#4a3a2c"; g.beginPath(); g.ellipse(x, y, w + 8, h + 8, 0, 0, TAU); g.fill();
    const gr = g.createLinearGradient(x, y - h, x, y + h); gr.addColorStop(0, "#a9c4d8"); gr.addColorStop(1, "#6f8aa0");
    g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, w, h, 0, 0, TAU); g.fill();
    g.fillStyle = "rgba(255,255,255,0.5)"; g.beginPath(); g.ellipse(x - w * 0.3, y - h * 0.3, w * 0.25, h * 0.12, -0.2, 0, TAU); g.fill();
  }
  for (let i = 0; i < 90; i++) { // boot prints
    const x = U(r, 0, 1024), y = U(r, 0, 1024), a = U(r, 0, TAU);
    g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = "rgba(50,35,22,0.55)"; g.beginPath(); g.ellipse(0, 0, 9, 18, 0, 0, TAU); g.fill(); g.restore();
  }
  for (let i = 0; i < 400; i++) { g.fillStyle = r() < 0.5 ? "rgba(40,28,18,0.4)" : "rgba(190,160,120,0.35)"; g.fillRect(U(r, 0, 1024), U(r, 0, 1024), 3, 3); }
});

/** soil cross-section layers: mud (soft, wavy) and bedrock (grey, cracked) */
export const mudLayerTex = () => ctex("mudLayer", 1024, 512, (g, r) => {
  g.fillStyle = "#4e3a2a"; g.fillRect(0, 0, 1024, 512);
  for (let y = 0; y < 512; y += 18) { g.strokeStyle = r() < 0.5 ? "rgba(60,42,26,0.45)" : "rgba(150,118,80,0.35)"; g.lineWidth = U(r, 2, 6); g.beginPath(); for (let x = 0; x <= 1024; x += 32) g.lineTo(x, y + Math.sin(x * 0.02 + y) * 6); g.stroke(); }
  for (let i = 0; i < 120; i++) { g.fillStyle = "rgba(60,80,95,0.35)"; g.beginPath(); g.ellipse(U(r, 0, 1024), U(r, 0, 512), U(r, 3, 12), U(r, 2, 5), 0, 0, TAU); g.fill(); } // water pockets
});
export const rockTex = () => ctex("rock", 1024, 512, (g, r) => {
  g.fillStyle = "#77767c"; g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 80; i++) blotch(g, U(r, 0, 1024), U(r, 0, 512), U(r, 30, 120), r() < 0.5 ? "60,60,66" : "150,150,156", 0.4);
  g.strokeStyle = "rgba(40,40,46,0.7)"; g.lineWidth = 3;
  for (let i = 0; i < 30; i++) { let x = U(r, 0, 1024), y = U(r, 0, 512); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += U(r, -40, 40); y += U(r, -30, 30); g.lineTo(x, y); } g.stroke(); }
});
export const leadTex = () => ctex("lead", 256, 256, (g, r) => {
  g.fillStyle = "#5d6068"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 20; i++) blotch(g, U(r, 0, 256), U(r, 0, 256), U(r, 20, 60), r() < 0.5 ? "40,42,48" : "140,145,152", 0.35);
  g.strokeStyle = "rgba(25,25,30,0.7)"; g.lineWidth = 3; g.strokeRect(4, 4, 248, 248);
});
export const strawTex = () => ctex("straw", 512, 512, (g, r) => {
  g.fillStyle = "#e1c27a"; g.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 64) { g.fillStyle = "rgba(160,70,50,0.35)"; g.fillRect(x, 0, 18, 512); } // ticking stripes
  g.lineWidth = 2;
  for (let i = 0; i < 900; i++) { const x = U(r, 0, 512), y = U(r, 0, 512), a = U(r, -0.4, 0.4); g.strokeStyle = pick(r, ["rgba(170,130,60,0.5)", "rgba(250,225,150,0.6)"]); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 20, y + Math.sin(a) * 20); g.stroke(); }
  for (let i = 0; i < 6; i++) { g.fillStyle = "rgba(120,90,50,0.6)"; g.beginPath(); g.arc(U(r, 30, 480), U(r, 30, 480), 6, 0, TAU); g.fill(); } // tufting
});
export const plasterTex = (key: string, col: string) => ctex("pl" + key, 512, 512, (g, r) => {
  g.fillStyle = col; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 30; i++) blotch(g, U(r, 0, 512), U(r, 0, 512), U(r, 30, 120), r() < 0.6 ? "120,95,70" : "255,248,235", U(r, 0.06, 0.14));
  for (let i = 0; i < 6; i++) { g.fillStyle = "#a08a74"; const x = U(r, 0, 480), y = U(r, 0, 480); g.fillRect(x, y, U(r, 20, 50), U(r, 12, 26)); } // exposed stones
});
export const fenceTex = () => ctex("siteFence", 512, 128, (g) => {
  g.fillStyle = "#f4f1ea"; g.fillRect(0, 0, 512, 128);
  g.fillStyle = "#d0383a"; for (let x = -128; x < 640; x += 64) { g.beginPath(); g.moveTo(x, 128); g.lineTo(x + 32, 128); g.lineTo(x + 96, 0); g.lineTo(x + 64, 0); g.fill(); }
});
export const windowsLitTex = (key: string, wins: number, floors: number, seed: number) => ctex("lit" + key, 256, 512, (g, r) => {
  g.clearRect(0, 0, 256, 512);
  const bw = 256 / wins, fh = 512 / floors;
  for (let f = 0; f < floors; f++) for (let i = 0; i < wins; i++) {
    if (r() < 0.55 + 0 * seed) continue;
    const cx = i * bw + bw / 2, y = f * fh + fh * 0.3;
    const gr = g.createRadialGradient(cx, y + fh * 0.2, 2, cx, y + fh * 0.2, bw * 0.5);
    gr.addColorStop(0, "rgba(255,214,140,1)"); gr.addColorStop(1, "rgba(255,170,80,0)");
    g.fillStyle = gr; g.fillRect(cx - bw * 0.5, y - fh * 0.1, bw, fh * 0.6);
    g.fillStyle = "#ffd590"; g.fillRect(cx - bw * 0.12, y, bw * 0.24, fh * 0.38);
  }
});
export const bannerCloth = (key: string, field: string, cross: string) => ctex("ban" + key, 256, 384, (g) => {
  g.fillStyle = field; g.fillRect(0, 0, 256, 384);
  g.fillStyle = cross; g.fillRect(108, 30, 40, 300); g.fillRect(40, 120, 176, 40); // Pisan white cross on red
  g.fillStyle = "rgba(0,0,0,0.12)"; for (let x = 0; x < 256; x += 42) g.fillRect(x, 0, 14, 384);
});
export const signTex = (key: string, text: string, bg = "#f2c341", fg = "#1d1b22") => ctex("sign" + key, 512, 192, (g) => {
  g.fillStyle = bg; g.fillRect(0, 0, 512, 192); g.strokeStyle = fg; g.lineWidth = 10; g.strokeRect(8, 8, 496, 176);
  g.fillStyle = fg; g.font = "bold 64px Arial Black, Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, 256, 100);
});
export const tex3 = THREE;
