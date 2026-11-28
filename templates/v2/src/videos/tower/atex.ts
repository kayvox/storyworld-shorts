// Painted Canvas2D textures for "Seward's Folly": snow, rock, wallpaper, the Alaska map, newspapers, canvas, logs,
// the 1867 US flag, a cheque. All cached by key via ctex.
import { ctex } from "./paint";

const U = (r: () => number, a: number, b: number) => a + (b - a) * r();
const blotch = (g: CanvasRenderingContext2D, x: number, y: number, rad: number, rgb: string, a: number) => {
  const gr = g.createRadialGradient(x, y, 0, x, y, rad);
  gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
};

/** wind-packed snow: cool white with blue drifts, sastrugi streaks and sparkle */
export const snowTex = () => ctex("snow", 1024, 1024, (g, r) => {
  g.fillStyle = "#e6edf5"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 70; i++) blotch(g, U(r, 0, 1024), U(r, 0, 1024), U(r, 60, 220), r() < 0.55 ? "150,175,215" : "255,255,255", U(r, 0.08, 0.22));
  g.strokeStyle = "rgba(140,165,205,0.22)"; g.lineCap = "round";
  for (let i = 0; i < 160; i++) { const x = U(r, 0, 1024), y = U(r, 0, 1024), l = U(r, 30, 140); g.lineWidth = U(r, 1, 4); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y + U(r, -12, 12), x + l, y + U(r, -6, 6)); g.stroke(); }
  g.fillStyle = "rgba(255,255,255,0.9)"; for (let i = 0; i < 500; i++) g.fillRect(U(r, 0, 1024), U(r, 0, 1024), 2, 2);
});
/** mountain rock with snow streaks (for the lower slopes) */
export const rockTex = () => ctex("mtRock", 512, 512, (g, r) => {
  g.fillStyle = "#6d7387"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 40; i++) blotch(g, U(r, 0, 512), U(r, 0, 512), U(r, 30, 110), r() < 0.5 ? "60,62,80" : "150,155,175", U(r, 0.2, 0.4));
  g.strokeStyle = "rgba(235,240,248,0.85)"; g.lineCap = "round";
  for (let i = 0; i < 60; i++) { const x = U(r, 0, 512), y = U(r, 0, 512); g.lineWidth = U(r, 3, 12); g.beginPath(); g.moveTo(x, y); g.lineTo(x + U(r, -20, 20), y + U(r, 40, 120)); g.stroke(); }
});
export const iceTex = () => ctex("ice", 512, 512, (g, r) => {
  g.fillStyle = "#b9d3e6"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 40; i++) blotch(g, U(r, 0, 512), U(r, 0, 512), U(r, 30, 120), r() < 0.5 ? "120,160,200" : "235,245,255", U(r, 0.15, 0.35));
  g.strokeStyle = "rgba(255,255,255,0.7)"; g.lineWidth = 2;
  for (let i = 0; i < 25; i++) { let x = U(r, 0, 512), y = U(r, 0, 512); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += U(r, -50, 50); y += U(r, -50, 50); g.lineTo(x, y); } g.stroke(); }
});
/** 1860s office wallpaper: deep green damask stripes */
export const wallpaperTex = () => ctex("wallpaper", 512, 512, (g, r) => {
  g.fillStyle = "#3f5a46"; g.fillRect(0, 0, 512, 512);
  g.fillStyle = "#4a6852"; for (let x = 0; x < 512; x += 64) g.fillRect(x, 0, 28, 512);
  g.fillStyle = "rgba(220,200,140,0.35)";
  for (let y = 32; y < 512; y += 96) for (let x = 46; x < 512; x += 64) { g.beginPath(); g.ellipse(x, y, 9, 16, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(x, y + 48, 5, 9, 0, 0, 7); g.fill(); }
  for (let i = 0; i < 12; i++) blotch(g, U(r, 0, 512), U(r, 0, 512), U(r, 40, 120), "20,25,20", 0.12);
});
/** framed map of Russian America / Alaska */
export const mapTex = () => ctex("akMap", 1024, 700, (g) => {
  g.fillStyle = "#5a3a22"; g.fillRect(0, 0, 1024, 700);
  g.fillStyle = "#efe2c2"; g.fillRect(34, 34, 956, 632);
  g.fillStyle = "#cfe0e6"; g.fillRect(34, 34, 956, 632);
  // the land mass (a stylised Alaska)
  g.fillStyle = "#efe2c2"; g.strokeStyle = "#5a4630"; g.lineWidth = 5;
  g.beginPath();
  const pts = [[250, 120], [420, 90], [620, 100], [760, 110], [760, 380], [820, 430], [900, 520], [870, 545], [780, 470], [700, 430], [610, 440], [520, 470], [430, 520], [330, 600], [230, 640], [160, 650], [250, 590], [330, 520], [300, 470], [220, 450], [160, 400], [190, 330], [140, 270], [200, 200]];
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); g.stroke();
  g.strokeStyle = "rgba(90,70,48,0.5)"; g.lineWidth = 3; g.setLineDash([12, 10]); g.beginPath(); g.moveTo(760, 110); g.lineTo(760, 380); g.stroke(); g.setLineDash([]);
  g.fillStyle = "#7a2a24"; g.font = "bold 92px Georgia, serif"; g.textAlign = "center"; g.fillText("ALASKA", 470, 330);
  g.fillStyle = "#5a4630"; g.font = "italic 34px Georgia, serif"; g.fillText("Russian America  1867", 470, 385);
  g.strokeStyle = "#c9a24a"; g.lineWidth = 10; g.strokeRect(22, 22, 980, 656);
});
/** a newspaper front page with a big headline (also used as fx cards) */
export const paperTex = (head: string, sub = "") => ctex("paper" + head, 512, 640, (g, r) => {
  g.fillStyle = "#f1e9d4"; g.fillRect(0, 0, 512, 640);
  g.fillStyle = "#1d1b22"; g.font = "bold 44px Georgia, serif"; g.textAlign = "center"; g.fillText("THE DAILY HERALD", 256, 62);
  g.fillRect(24, 76, 464, 4); g.fillRect(24, 84, 464, 1);
  g.font = "bold 22px Georgia, serif"; g.fillText("NEW YORK  ·  APRIL 1867  ·  PRICE 2 CENTS", 256, 108);
  const words = head.split(" "); let y = 186;
  g.font = "900 76px Georgia, serif";
  for (let i = 0; i < words.length; i += 2) { g.fillText(words.slice(i, i + 2).join(" "), 256, y); y += 80; }
  if (sub) { g.font = "italic bold 30px Georgia, serif"; g.fillText(sub, 256, y); y += 30; }
  g.fillStyle = "rgba(30,27,34,0.55)";
  for (let c = 0; c < 3; c++) for (let yy = y + 16; yy < 620; yy += 13) g.fillRect(28 + c * 156, yy, 140 * (0.7 + 0.3 * r()), 5);
});
/** weathered tent canvas */
export const canvasTex = () => ctex("canvas", 256, 256, (g, r) => {
  g.fillStyle = "#e7dcc2"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 20; i++) blotch(g, U(r, 0, 256), U(r, 0, 256), U(r, 20, 70), "130,110,80", U(r, 0.08, 0.2));
  g.strokeStyle = "rgba(120,100,70,0.35)"; g.lineWidth = 2; for (let x = 0; x < 256; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); }
});
/** log-cabin wall: stacked round logs */
export const logTex = () => ctex("logs", 512, 512, (g, r) => {
  for (let y = 0; y < 512; y += 64) {
    const gr = g.createLinearGradient(0, y, 0, y + 64);
    gr.addColorStop(0, "#5a3a24"); gr.addColorStop(0.3, "#a06a40"); gr.addColorStop(0.7, "#8a5a36"); gr.addColorStop(1, "#3e2818");
    g.fillStyle = gr; g.fillRect(0, y, 512, 64);
    g.strokeStyle = "rgba(40,25,15,0.4)"; g.lineWidth = 2; for (let i = 0; i < 6; i++) { const x = U(r, 0, 512); g.beginPath(); g.moveTo(x, y + 20); g.lineTo(x + U(r, 40, 120), y + 26); g.stroke(); }
  }
});
/** the 1867 Stars and Stripes (37 stars) */
export const flagUSTex = () => ctex("flagUS", 380, 200, (g) => {
  for (let i = 0; i < 13; i++) { g.fillStyle = i % 2 ? "#f4f1ea" : "#b8323a"; g.fillRect(0, (i * 200) / 13, 380, 200 / 13 + 1); }
  g.fillStyle = "#2c3a6e"; g.fillRect(0, 0, 160, 108);
  g.fillStyle = "#f4f1ea"; for (let j = 0; j < 6; j++) for (let i = 0; i < 7; i++) if (j * 7 + i < 37) { g.beginPath(); g.arc(14 + i * 22, 12 + j * 17, 3.4, 0, 7); g.fill(); }
});
/** Alaska Permanent Fund cheque */
export const chequeTex = () => ctex("cheque", 600, 260, (g) => {
  g.fillStyle = "#dfeee3"; g.fillRect(0, 0, 600, 260);
  g.strokeStyle = "#2f6a43"; g.lineWidth = 8; g.strokeRect(6, 6, 588, 248);
  g.fillStyle = "#1d3a2a"; g.font = "bold 30px Arial"; g.textAlign = "left"; g.fillText("STATE OF ALASKA", 30, 56);
  g.font = "bold 22px Arial"; g.fillText("PERMANENT FUND DIVIDEND", 30, 90);
  g.font = "900 64px Arial Black, Arial"; g.textAlign = "right"; g.fillText("$1,000", 570, 175);
  g.font = "18px Arial"; g.textAlign = "left"; g.fillText("PAY TO THE ORDER OF: EVERY RESIDENT", 30, 225);
});
