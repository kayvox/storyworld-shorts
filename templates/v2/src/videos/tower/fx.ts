// Flat 2D effect cards for the pudding short (drawn with toon.ts' Pen, plum ink, flat fills): the promotion card
// (barcodes -> airline miles, x2 stamp), price tags, the question mark, the idea bulb, the receipt, flying labels,
// a flying cup, sparkles, a plane icon and a dollar coin. Pictograms and symbols only, no words.
import { Pen, INK, pudCup } from "./toon";

type P2 = [number, number];
const rad = (d: number) => (d * Math.PI) / 180;
const rr = (x0: number, y0: number, x1: number, y1: number, r: number): P2[] => {
  const pts: P2[] = [];
  for (const [cx, cy, a] of [[x1 - r, y0 + r, -90], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180]])
    for (let i = 0; i <= 8; i++) pts.push([cx + r * Math.cos(rad(a + (90 * i) / 8)), cy + r * Math.sin(rad(a + (90 * i) / 8))]);
  return pts;
};
const text = (p: Pen, s: string, x: number, y: number, size: number, fill: string, stroke = INK, w = 0.16) => {
  const g = p.g;
  g.font = `900 ${size}px "Arial Black", "Segoe UI Black", Arial, sans-serif`;
  g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
  g.lineWidth = size * w; g.strokeStyle = stroke; g.strokeText(s, x, y);
  g.fillStyle = fill; g.fillText(s, x, y);
};
const barcode = (p: Pen, x: number, y: number, w: number, h: number) => {
  p.poly(rr(x, y, x + w, y + h, 6), "#ffffff", 5);
  for (let i = 0; i < 13; i++) p.poly([[x + 8 + i * (w - 16) / 13, y + 8], [x + 8 + i * (w - 16) / 13 + (i % 3 ? 2.5 : 5), y + 8], [x + 8 + i * (w - 16) / 13 + (i % 3 ? 2.5 : 5), y + h - 8], [x + 8 + i * (w - 16) / 13, y + h - 8]], INK, 0);
};
/** plane silhouette centred at (x, y), wingspan ~s */
export const planeIcon = (p: Pen, x: number, y: number, s: number, col = "#ffffff") => {
  const k = s / 100;
  p.poly([[x - 50 * k, y - 6 * k], [x + 38 * k, y - 8 * k], [x + 52 * k, y], [x + 38 * k, y + 8 * k], [x - 50 * k, y + 6 * k]], col, 4 * k + 2);
  p.poly([[x + 4 * k, y - 6 * k], [x - 14 * k, y - 44 * k], [x - 26 * k, y - 44 * k], [x - 14 * k, y - 6 * k]], col, 4 * k + 2);
  p.poly([[x + 4 * k, y + 6 * k], [x - 14 * k, y + 44 * k], [x - 26 * k, y + 44 * k], [x - 14 * k, y + 6 * k]], col, 4 * k + 2);
  p.poly([[x - 38 * k, y - 5 * k], [x - 50 * k, y - 22 * k], [x - 56 * k, y - 22 * k], [x - 50 * k, y - 5 * k]], col, 3 * k + 2);
};

/** the promotion card on a 900 x 600 canvas: n barcodes (0..10) in two rows, then = plane (u 0..1), x2 stamp (s 0..1) */
export const fxOffer = (p: Pen, n: number, plane: number, stamp: number) => {
  p.poly(rr(16, 16, 884, 584, 46), "#fff4d6", 0);
  p.poly(rr(16, 16, 884, 584, 46), null, 16);
  p.poly(rr(40, 40, 860, 110, 28), "#d0443c", 8);
  for (let i = 0; i < 5; i++) p.ell(130 + i * 160, 75, 16, 16, "#fff4d6", 0); // decoration dots on the banner
  for (let i = 0; i < Math.min(10, n); i++) barcode(p, 70 + (i % 5) * 92, 160 + Math.floor(i / 5) * 120, 78, 96);
  if (plane > 0) {
    const a = Math.min(1, plane * 2);
    p.g.globalAlpha = a;
    p.stroke([[555, 280], [610, 280]], 18); p.poly([[605, 252], [645, 280], [605, 308]], INK, 0);
    p.ell(752, 280, 92 * (0.6 + 0.4 * a), 92 * (0.6 + 0.4 * a), "#3f7fc8", 9);
    planeIcon(p, 752, 280, 140 * (0.6 + 0.4 * a));
    p.g.globalAlpha = 1;
  }
  if (stamp > 0) {
    const s = stamp < 0.4 ? 1.6 - 1.5 * (stamp / 0.4) : 1;
    p.g.save(); p.g.translate(700, 470); p.g.rotate(rad(-12)); p.g.scale(s, s);
    const q = new Pen(p.g);
    q.ell(0, 0, 118, 92, "#f2c341", 12);
    text(q, "x2", 0, 6, 120, "#d0443c", INK, 0.12);
    p.g.restore();
  }
};
/** red price tag with $$$ on a 420 x 300 canvas */
export const fxPrice = (p: Pen) => {
  p.poly([[60, 40], [380, 40], [380, 260], [60, 260], [14, 150]], "#d0443c", 12);
  p.ell(62, 150, 16, 16, "#fff4d6", 6);
  text(p, "$$$", 228, 156, 128, "#fff4d6");
};
/** yellow tag with a cent sign on a 300 x 300 canvas */
export const fxCent = (p: Pen) => {
  p.ell(150, 150, 128, 128, "#f2c341", 12);
  p.ell(150, 150, 100, 100, null, 5);
  text(p, "¢", 150, 160, 170, "#7a4426");
};
export const fxQuestion = (p: Pen) => text(p, "?", 150, 210, 340, "#f2c341", INK, 0.1);
/** idea bulb with rays (t 0..1 pop) on a 400 x 500 canvas */
export const fxBulb = (p: Pen, t: number) => {
  for (let i = 0; i < 9; i++) {
    const a = rad(-180 + i * 22.5), r0 = 150, r1 = 150 + 50 * Math.min(1, t * 2);
    p.stroke([[200 + r0 * Math.cos(a), 200 + r0 * Math.sin(a)], [200 + r1 * Math.cos(a), 200 + r1 * Math.sin(a)]], 16);
  }
  p.ell(200, 200, 110, 115, "#fff3a0", 12);
  p.poly(rr(150, 300, 250, 380, 14), "#b9c0cb", 10);
  p.stroke([[160, 330], [240, 330]], 8); p.stroke([[160, 355], [240, 355]], 8);
  p.stroke([[170, 240], [200, 180], [230, 240]], 9, "#e9893a");
};
/** a long till receipt hanging down (len 0..1 of its length) on a 220 x 1200 canvas */
export const fxReceipt = (p: Pen, len: number) => {
  const L = 60 + 1100 * len, pts: P2[] = [[20, 20], [200, 20], [200, L]];
  for (let i = 0; i <= 9; i++) pts.push([200 - i * 20, L + (i % 2 ? 14 : 0)]);
  pts.push([20, 20]);
  p.poly(pts, "#fbf7ec", 9);
  p.g.save(); p.path(pts, true); p.g.clip();
  for (let y = 60; y < L; y += 26) p.stroke([[44, y], [44 + 60 + ((y * 37) % 70), y]], 6, "#9a95a6");
  p.g.restore();
};
/** a peeled label curl on a 160 x 110 canvas */
export const fxLabel = (p: Pen) => {
  p.poly([[14, 30], [140, 14], [148, 84], [22, 98]], "#fbf7ec", 7);
  for (let i = 0; i < 9; i++) p.stroke([[40 + i * 9, 34 - i * 1.2], [42 + i * 9, 80 - i * 1.2]], i % 3 ? 3 : 5);
};
/** a pudding cup tumbling through the air on a 200 x 220 canvas */
export const fxCup = (p: Pen) => pudCup(p, 100, 190, 5.4);
/** four-point sparkle cluster (t 0..1 twinkle) on a 300 x 300 canvas */
export const fxSparkle = (p: Pen, t: number) => {
  const star = (x: number, y: number, r: number) => {
    const pts: P2[] = [];
    for (let k = 0; k < 8; k++) { const a = rad(k * 45 - 90), q = k % 2 ? r * 0.28 : r; pts.push([x + q * Math.cos(a), y + q * Math.sin(a)]); }
    p.poly(pts, "#fff6c2", 6);
  };
  const s = 0.6 + 0.4 * Math.sin(t * Math.PI * 2);
  star(150, 150, 110 * s); star(62, 70, 46 * (1.4 - s)); star(240, 230, 38 * (1.4 - s));
};
export const fxPlane = (p: Pen) => { p.ell(150, 100, 92, 92, "#3f7fc8", 9); planeIcon(p, 150, 100, 130); };
export const fxDollar = (p: Pen) => { p.ell(150, 150, 128, 128, "#8fc47a", 12); p.ell(150, 150, 98, 98, null, 5); text(p, "$", 150, 160, 180, "#fbf7ec"); };
/** ringing lines either side of a phone on a 360 x 240 canvas */
export const fxRing = (p: Pen, t: number) => {
  const j = 6 * Math.sin(t * 50);
  for (const s of [-1, 1]) for (const r of [60, 100]) p.arc(180 + j * s, 120, r, r * 0.9, s < 0 ? 150 : -30, s < 0 ? 210 : 30, 12);
};
