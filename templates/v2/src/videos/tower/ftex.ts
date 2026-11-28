// Painted textures for the Ford short: brick, clapboard, dirt road with ruts and puddles, plank sidewalk, blueprints,
// switchboard, wallpaper, kitchen tiles, signs. All Canvas2D, deterministic (seeded).
import * as THREE from "three";
import { ctex, jit } from "./paint";

/** old Detroit brick: running bond, colour spread, dark mortar, soot toward the top, white efflorescence at the base */
export const brickHD = (key = "brickHD", base = "#9a4a34", soot = 0.35) => ctex(key, 1024, 1024, (g, r) => {
  g.fillStyle = "#6e6258"; g.fillRect(0, 0, 1024, 1024);
  const bw = 128, bh = 42;
  for (let row = 0; row * bh < 1024; row++) {
    const off = row % 2 ? bw / 2 : 0;
    for (let x = -bw; x < 1024 + bw; x += bw) {
      const v = r();
      g.fillStyle = v < 0.08 ? jit(r, "#5e2e24", 0.12) : v < 0.18 ? jit(r, "#b0644a", 0.1) : jit(r, base, 0.14, 6, 0.18);
      g.fillRect(x + off + 4, row * bh + 4, bw - 8, bh - 8);
      for (let k = 0; k < 7; k++) { g.fillStyle = r() < 0.5 ? "rgba(40,20,15,0.18)" : "rgba(220,170,140,0.14)"; g.fillRect(x + off + 6 + r() * (bw - 20), row * bh + 6 + r() * (bh - 16), 3 + r() * 9, 2 + r() * 5); }
      if (r() < 0.12) { g.fillStyle = "rgba(30,18,14,0.35)"; g.fillRect(x + off + 6 + r() * 60, row * bh + 6, 10 + r() * 30, 4); }
    }
  }
  const sg = g.createLinearGradient(0, 0, 0, 1024);
  sg.addColorStop(0, `rgba(25,18,16,${soot})`); sg.addColorStop(0.45, "rgba(25,18,16,0.05)"); sg.addColorStop(0.88, "rgba(0,0,0,0)"); sg.addColorStop(1, "rgba(230,225,210,0.22)");
  g.fillStyle = sg; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 14; i++) { g.fillStyle = "rgba(20,14,12,0.10)"; const x = r() * 1024; g.fillRect(x, 0, 6 + r() * 18, 200 + r() * 500); }
});

/** horizontal clapboard siding with a shadow line under each board and weathering */
export const clapTex = (col: string) => ctex("clap" + col, 512, 512, (g, r) => {
  g.fillStyle = col; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 32) {
    g.fillStyle = jit(r, col, 0.05, 3, 0.06); g.fillRect(0, y, 512, 32);
    const gr = g.createLinearGradient(0, y, 0, y + 32); gr.addColorStop(0, "rgba(0,0,0,0.28)"); gr.addColorStop(0.18, "rgba(0,0,0,0.0)"); gr.addColorStop(1, "rgba(255,255,255,0.08)");
    g.fillStyle = gr; g.fillRect(0, y, 512, 32);
    for (let k = 0; k < 20; k++) { g.fillStyle = r() < 0.5 ? "rgba(0,0,0,0.06)" : "rgba(255,255,255,0.06)"; g.fillRect(r() * 512, y + 4 + r() * 24, 20 + r() * 80, 1 + r() * 2); }
    if (r() < 0.5) { g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(Math.floor(r() * 4) * 128 + 60, y, 2, 32); }
  }
  for (let i = 0; i < 10; i++) { g.fillStyle = "rgba(60,50,40,0.08)"; g.fillRect(r() * 512, r() * 512, 2 + r() * 4, 40 + r() * 160); }
});

/** packed dirt road: two wheel ruts, hoof-churned centre, horse droppings, dark puddles in the ruts */
export const dirtRoad = (wet = false) => ctex("dirtRoad" + (wet ? "W" : ""), 1024, 1024, (g, r) => {
  g.fillStyle = "#8a7258"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 2600; i++) { const v = r(); g.fillStyle = v < 0.4 ? "rgba(60,45,32,0.18)" : v < 0.8 ? "rgba(170,145,115,0.18)" : "rgba(110,100,95,0.3)"; const s = 2 + r() * 7; g.fillRect(r() * 1024, r() * 1024, s, s * (0.5 + r())); }
  for (let i = 0; i < 40; i++) { g.fillStyle = "rgba(70,55,40,0.12)"; g.beginPath(); g.ellipse(r() * 1024, r() * 1024, 40 + r() * 120, 20 + r() * 50, 0, 0, 7); g.fill(); }
  // ruts run along u (x): two bands
  for (const y0 of [290, 734]) {
    for (let k = 0; k < 3; k++) { g.fillStyle = `rgba(50,38,28,${0.16 + k * 0.05})`; g.fillRect(0, y0 - 40 + k * 14, 1024, 52 - k * 14); }
    g.strokeStyle = "rgba(40,30,22,0.35)"; g.lineWidth = 3; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(0, y0 - 18 + k * 12); for (let x = 0; x <= 1024; x += 64) g.lineTo(x, y0 - 18 + k * 12 + (r() - 0.5) * 6); g.stroke(); }
    if (wet) for (let i = 0; i < 3; i++) { const x = r() * 1024; g.fillStyle = "rgba(40,50,70,0.75)"; g.beginPath(); g.ellipse(x, y0 + (r() - 0.5) * 10, 60 + r() * 110, 18 + r() * 10, 0, 0, 7); g.fill(); g.fillStyle = "rgba(150,170,210,0.25)"; g.beginPath(); g.ellipse(x - 10, y0 - 4, 30 + r() * 40, 5, 0, 0, 7); g.fill(); }
  }
  for (let i = 0; i < 90; i++) { g.fillStyle = "rgba(50,38,28,0.3)"; g.beginPath(); g.ellipse(r() * 1024, 420 + r() * 200, 8, 6, r() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 6; i++) { g.fillStyle = "rgba(70,55,30,0.75)"; const x = r() * 1024, y = 440 + r() * 150; for (let k = 0; k < 4; k++) { g.beginPath(); g.ellipse(x + (r() - 0.5) * 20, y + (r() - 0.5) * 14, 7, 6, 0, 0, 7); g.fill(); } }
});

/** a pinned drawing: the quadricycle side elevation in pencil on yellowed paper */
export const blueprint = (key: string, seed = 1) => ctex("bp" + key, 512, 384, (g, r) => {
  void seed;
  g.fillStyle = "#e9dfc2"; g.fillRect(0, 0, 512, 384);
  for (let i = 0; i < 300; i++) { g.fillStyle = "rgba(120,100,60,0.06)"; g.fillRect(r() * 512, r() * 384, 3, 3); }
  g.strokeStyle = "rgba(60,60,90,0.18)"; g.lineWidth = 1; for (let x = 0; x < 512; x += 24) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 384); g.stroke(); } for (let y = 0; y < 384; y += 24) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
  g.strokeStyle = "#2a2a40"; g.lineWidth = 3;
  for (const cx of [140, 380]) { g.beginPath(); g.arc(cx, 260, 70, 0, 7); g.stroke(); g.beginPath(); g.arc(cx, 260, 8, 0, 7); g.stroke(); for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; g.beginPath(); g.moveTo(cx, 260); g.lineTo(cx + Math.cos(a) * 66, 260 + Math.sin(a) * 66); g.lineWidth = 1; g.stroke(); } g.lineWidth = 3; }
  g.strokeRect(120, 150, 260, 70); g.beginPath(); g.moveTo(160, 150); g.lineTo(160, 95); g.lineTo(260, 95); g.lineTo(270, 150); g.stroke();
  g.beginPath(); g.moveTo(380, 150); g.lineTo(440, 110); g.stroke();
  g.fillStyle = "#2a2a40"; g.font = "italic 22px Georgia, serif"; g.fillText("Quadricycle  -  H.F.  1895", 20, 36); g.font = "16px Georgia"; g.fillText("wheel 28 in.   base 49 in.", 20, 62);
  g.strokeStyle = "rgba(160,40,40,0.6)"; g.lineWidth = 2; g.beginPath(); g.moveTo(120, 340); g.lineTo(380, 340); g.stroke();
});

/** a marble switchboard panel with dials and knife switches */
export const switchboard = () => ctex("switchboard", 512, 768, (g, r) => {
  g.fillStyle = "#e6e1d6"; g.fillRect(0, 0, 512, 768);
  for (let i = 0; i < 18; i++) { g.strokeStyle = `rgba(120,115,110,${0.1 + r() * 0.15})`; g.lineWidth = 1 + r() * 2; g.beginPath(); let x = r() * 512, y = r() * 768; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 120; y += (r() - 0.3) * 90; g.lineTo(x, y); } g.stroke(); }
  g.strokeStyle = "#3a2a20"; g.lineWidth = 10; g.strokeRect(5, 5, 502, 758); g.lineWidth = 4; g.beginPath(); g.moveTo(0, 384); g.lineTo(512, 384); g.stroke();
  for (let i = 0; i < 3; i++) {
    const cx = 100 + i * 156, cy = 130;
    g.fillStyle = "#1d1b20"; g.beginPath(); g.arc(cx, cy, 62, 0, 7); g.fill(); g.fillStyle = "#c9973e"; g.beginPath(); g.arc(cx, cy, 58, 0, 7); g.fill();
    g.fillStyle = "#f6f1e2"; g.beginPath(); g.arc(cx, cy, 50, 0, 7); g.fill();
    g.strokeStyle = "#1d1b20"; g.lineWidth = 2; for (let k = 0; k <= 10; k++) { const a = Math.PI * (1.15 + 0.7 * k / 10); g.beginPath(); g.moveTo(cx + Math.cos(a) * 40, cy + Math.sin(a) * 40); g.lineTo(cx + Math.cos(a) * 48, cy + Math.sin(a) * 48); g.stroke(); }
    const a = Math.PI * (1.3 + r() * 0.5); g.lineWidth = 3; g.strokeStyle = "#b8282e"; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * 44, cy + Math.sin(a) * 44); g.stroke();
  }
  for (let i = 0; i < 4; i++) {
    const x = 70 + i * 120, y = 520;
    g.fillStyle = "#2a2628"; g.fillRect(x - 30, y - 70, 60, 140); g.fillStyle = "#c9973e"; g.fillRect(x - 20, y - 60, 12, 120); g.fillRect(x + 8, y - 60, 12, 120);
    g.fillStyle = "#1d1b20"; g.fillRect(x - 26, y - 90 - (i % 2) * 30, 52, 16);
  }
  g.fillStyle = "#1d1b20"; g.font = "bold 26px Georgia, serif"; g.textAlign = "center"; g.fillText("STATION A", 256, 330);
});

export const tiles = () => ctex("kitchenTiles", 512, 512, (g, r) => {
  g.fillStyle = "#cfc6b4"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.fillStyle = (i + j) % 2 ? jit(r, "#e8e0cc", 0.04) : jit(r, "#3a4a5a", 0.06); g.fillRect(i * 64 + 2, j * 64 + 2, 60, 60); }
});

/** wallpaper with small sprigs, for the kitchen */
export const paperFlower = () => ctex("paperFlower", 512, 512, (g, r) => {
  g.fillStyle = "#d9c89c"; g.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 64) { g.fillStyle = "rgba(140,110,60,0.18)"; g.fillRect(x, 0, 24, 512); }
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const x = i * 64 + 32 + (j % 2) * 16, y = j * 64 + 32; g.fillStyle = "#8c3b3a"; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); g.strokeStyle = "#4a6a3a"; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y + 4); g.quadraticCurveTo(x - 8, y + 14, x - 2, y + 22); g.stroke(); }
  for (let i = 0; i < 200; i++) { g.fillStyle = "rgba(80,60,30,0.05)"; g.fillRect(r() * 512, r() * 512, 4, 4); }
});

/** the night window: deep blue, falling snow streaks, a far lit window, snow on the sill */
export const nightWindow = (snow: boolean) => ctex("nightWin" + snow, 256, 384, (g, r) => {
  const gr = g.createLinearGradient(0, 0, 0, 384); gr.addColorStop(0, "#1a2246"); gr.addColorStop(1, "#3a4a7a"); g.fillStyle = gr; g.fillRect(0, 0, 256, 384);
  g.fillStyle = "#121830"; g.fillRect(0, 230, 256, 154); g.fillStyle = "#ffcf7a"; g.fillRect(60, 260, 22, 30); g.fillRect(170, 250, 18, 26);
  if (snow) { g.fillStyle = "rgba(255,255,255,0.8)"; for (let i = 0; i < 120; i++) { const x = r() * 256, y = r() * 384; g.beginPath(); g.arc(x, y, 1 + r() * 2, 0, 7); g.fill(); } g.fillStyle = "#e8eef8"; g.fillRect(0, 366, 256, 18); }
  g.fillStyle = "#3a2a20"; g.fillRect(124, 0, 8, 384); g.fillRect(0, 186, 256, 8);
});

export const signBoard = (key: string, text: string, bg: string, fg: string, w = 1024, h = 160) => ctex("sb" + key, w, h, (g) => {
  g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = fg; g.lineWidth = 8; g.strokeRect(10, 10, w - 20, h - 20);
  g.fillStyle = fg; g.font = `bold ${Math.round(h * 0.5)}px Georgia, serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, w / 2, h / 2 + 4);
});

/** peg board with tool silhouettes */
export const toolBoard = () => ctex("toolBoard", 512, 256, (g, r) => {
  g.fillStyle = "#6a4a30"; g.fillRect(0, 0, 512, 256);
  for (let y = 0; y < 256; y += 32) { g.fillStyle = "rgba(0,0,0,0.18)"; g.fillRect(0, y, 512, 2); }
  g.fillStyle = "#2a2a2e"; g.strokeStyle = "#2a2a2e";
  const tool = (x: number, kind: number) => {
    g.save(); g.translate(x, 30);
    if (kind === 0) { g.fillRect(-4, 0, 8, 150); g.fillRect(-22, 0, 44, 22); }               // hammer
    else if (kind === 1) { g.fillRect(-5, 20, 10, 140); g.beginPath(); g.arc(0, 18, 18, 0, 7); g.fill(); g.fillStyle = "#6a4a30"; g.fillRect(-6, 0, 12, 18); g.fillStyle = "#2a2a2e"; } // wrench
    else if (kind === 2) { g.fillRect(-3, 0, 6, 120); g.fillRect(-10, 120, 20, 50); }        // screwdriver
    else if (kind === 3) { g.lineWidth = 7; g.beginPath(); g.moveTo(-14, 0); g.lineTo(6, 170); g.moveTo(14, 0); g.lineTo(-6, 170); g.stroke(); } // pliers
    else { g.fillRect(-30, 0, 60, 10); for (let k = 0; k < 12; k++) g.fillRect(-28 + k * 5, 10, 2, 8 + (k % 2) * 4); g.fillRect(-8, 10, 16, 120); } // saw-ish
    g.restore();
  };
  for (let i = 0; i < 9; i++) tool(40 + i * 54, Math.floor(r() * 5));
});

export const tex3 = THREE;
