// Light presets per time of day. The sun is CAMERA-RELATIVE and frozen per shot (world.ts update()):
// az = degrees from the shot camera's forward axis (0 = sun straight ahead = backlight, +90 = screen right,
// 180 = behind camera), el = elevation. lit/shade/lift are LINEAR RGB multipliers for shade.ts (may exceed 1).
// Field names follow lighting.md 9.1 exactly (the CHAR and POST agents read them); values are tuned on renders.
type C3 = [number, number, number];
export type LightPreset = {
  az: number; el: number;
  lit: C3; shade: C3; lift: C3; lambert: number; sideK: number; term: number;      // world two-tone (shade.ts)
  charTint: C3; charShade: number; charGrad: number; bodyGrad: number; sideTint: C3; // character cards (cast.ts)
  blob: C3; actorShadow: boolean;                                                    // contact blobs / card shadows
  top: string; hor: string; skyCurve: C3; fog: string; fogNear: number; fogFar: number; sunDisc: string; // depth.md 6.5
  sunCol: string; sunI: number; sky: string; ground: string; hemiI: number;         // three lights (unpatched mats only)
  bias: number; normalBias: number;
};
export type LightName = "day" | "golden" | "indoor" | "night" | "lamp" | "dusk";
export const LIGHTS: Record<LightName, LightPreset> = {
  day: {
    az: 75, el: 48,
    lit: [1.58, 1.5, 1.33], shade: [0.3, 0.29, 0.36], lift: [0.05, 0.06, 0.11], lambert: 0.35, sideK: 0.84, term: 0.2,
    charTint: [1.0, 0.94, 0.92], charShade: 0.86, charGrad: 0.07, bodyGrad: 0.2, sideTint: [0.92, 0.90, 0.96],
    blob: [0.62, 0.58, 0.58], actorShadow: false,
    top: "#3e7fd2", hor: "#b8d0ec", skyCurve: [0.0, 0.5, 0.6], fog: "#b8d0ec", fogNear: 70, fogFar: 950, sunDisc: "#000000",
    sunCol: "#fff3e0", sunI: 2.8, sky: "#dcecff", ground: "#b49a78", hemiI: 0.55,
    bias: -0.00025, normalBias: 0.015,
  },
  golden: {
    az: 6, el: 7,
    lit: [1.5, 0.68, 0.24], shade: [0.15, 0.15, 0.3], lift: [0.04, 0.06, 0.17], lambert: 0.35, sideK: 0.82, term: 0.07,
    charTint: [1.0, 0.78, 0.56], charShade: 0.88, charGrad: 0.1, bodyGrad: 0.25, sideTint: [0.85, 0.80, 0.95],
    blob: [0.75, 0.74, 0.9], actorShadow: true,
    top: "#6a4f8c", hor: "#ffd08a", skyCurve: [0.05, 0.6, 1.0], fog: "#efb489", fogNear: 50, fogFar: 380, sunDisc: "#ffcf9e",
    sunCol: "#ffab5e", sunI: 5.5, sky: "#d8b0b8", ground: "#8a6a60", hemiI: 0.5,
    bias: -0.0006, normalBias: 0.03,
  },
  // interiors (store, flat, hall, cabin): a high warm key from the ceiling side, brighter cool shade (fluorescent
  // fill), fog only far away (it is the room's back-wall colour); cards cast no shadow, contact blobs only
  indoor: {
    az: 40, el: 62,
    lit: [1.5, 1.42, 1.26], shade: [0.56, 0.5, 0.54], lift: [0.04, 0.04, 0.07], lambert: 0.3, sideK: 0.86, term: 0.22,
    charTint: [1.0, 0.96, 0.92], charShade: 0.9, charGrad: 0.07, bodyGrad: 0.2, sideTint: [0.92, 0.9, 0.97],
    blob: [0.62, 0.58, 0.6], actorShadow: false,
    top: "#3e7fd2", hor: "#b8d0ec", skyCurve: [0.0, 0.5, 0.6], fog: "#e9dfca", fogNear: 40, fogFar: 160, sunDisc: "#000000",
    sunCol: "#fff3e0", sunI: 2.8, sky: "#dcecff", ground: "#b49a78", hemiI: 0.55,
    bias: -0.0003, normalBias: 0.012,
  },
  // moonlit night: a cool high moon key (readable, blue), deep blue-violet shade, lanterns carry the warm accents
  night: {
    az: 120, el: 38,
    lit: [0.5, 0.6, 0.98], shade: [0.13, 0.15, 0.3], lift: [0.04, 0.06, 0.14], lambert: 0.35, sideK: 0.84, term: 0.18,
    charTint: [0.7, 0.78, 1.0], charShade: 0.86, charGrad: 0.08, bodyGrad: 0.22, sideTint: [0.75, 0.8, 1.0],
    blob: [0.5, 0.52, 0.7], actorShadow: false,
    top: "#0f1a3d", hor: "#3a4e86", skyCurve: [0.0, 0.5, 0.6], fog: "#33467c", fogNear: 60, fogFar: 700, sunDisc: "#000000",
    sunCol: "#b8cbff", sunI: 1.6, sky: "#5a6fae", ground: "#2a2a40", hemiI: 0.5,
    bias: -0.0003, normalBias: 0.015,
  },
  // lamplight interiors (the shed, the kitchen): a warm high key standing in for the hanging lantern, near-black warm
  // shade; the point lamps in shade.ts add the pools; cards warm
  lamp: {
    az: 55, el: 58,
    lit: [1.18, 0.86, 0.52], shade: [0.1, 0.085, 0.1], lift: [0.025, 0.02, 0.03], lambert: 0.45, sideK: 0.8, term: 0.25,
    charTint: [1.0, 0.84, 0.66], charShade: 0.84, charGrad: 0.1, bodyGrad: 0.24, sideTint: [0.85, 0.75, 0.7],
    blob: [0.5, 0.45, 0.42], actorShadow: false,
    top: "#1a1410", hor: "#2a2018", skyCurve: [0.0, 0.5, 0.6], fog: "#1c1612", fogNear: 25, fogFar: 140, sunDisc: "#000000",
    sunCol: "#ffcf8a", sunI: 2.0, sky: "#6a5040", ground: "#2a2018", hemiI: 0.4,
    bias: -0.0004, normalBias: 0.012,
  },
  // Christmas Eve dusk on the snowy street: blue hour, warm windows
  dusk: {
    az: 150, el: 22,
    lit: [0.72, 0.76, 1.08], shade: [0.24, 0.25, 0.42], lift: [0.05, 0.06, 0.13], lambert: 0.35, sideK: 0.84, term: 0.2,
    charTint: [0.82, 0.84, 1.0], charShade: 0.86, charGrad: 0.08, bodyGrad: 0.22, sideTint: [0.8, 0.82, 1.0],
    blob: [0.55, 0.56, 0.72], actorShadow: false,
    top: "#1c2550", hor: "#c58a7a", skyCurve: [0.0, 0.5, 0.6], fog: "#5d6494", fogNear: 40, fogFar: 420, sunDisc: "#000000",
    sunCol: "#c8d4ff", sunI: 1.6, sky: "#6a78b0", ground: "#3a3a52", hemiI: 0.5,
    bias: -0.0003, normalBias: 0.015,
  },
};

/** world-only look per light (sky stops by elevation in degrees, river colours, cloud palette). All colours are
 *  ON-SCREEN targets under the current PBR-Neutral tone map; world.ts pre-inverts the tone map (shade.ts untone). */
export type WorldLook = {
  sky: { c: string[]; e: number[] };                         // 5 stops: c[i] at elevation e[i] (deg), smoothstep between
  water: { near: string; mid: string; far: string; crest: string; trough: string; glint: string; shade: C3 };
  bounce: C3;                                                 // shade.ts uBounce: albedo x bounce on shaded faces turned to the lens
  sat: number;                                                // shade.ts uSat: world albedo saturation (1 = as painted)
  cloud: { lit: string; mid: string; shade: string };
};
export const LOOK: Record<LightName, WorldLook> = {
  day: {
    // depth.md 2.2: horizon #9fb6e6 just above the skyline, upper sky #5e93d9 at ~20 deg (grade: frame top #5997e2)
    sky: { c: ["#b8d0ec", "#9cbfea", "#6a9fe0", "#4f8cdb", "#3373cc"], e: [0, 3, 8, 16, 40] },
    water: { near: "#22a7b6", mid: "#167fb2", far: "#1a5596", crest: "#7ddfe8", trough: "#0e4a80", glint: "#ffffff", shade: [0.5, 0.56, 0.72] },
    cloud: { lit: "#fbf8f1", mid: "#e1e5f3", shade: "#c3cbe9" },
    bounce: [0, 0, 0],
    sat: 1.08,
  },
  golden: {
    // sunset, not dusk: #ffd08a horizon, peach/orange through ~10 deg, warm rose at 20, muted warm mauve only near the top
    // (the golden grade adds ~+11/255 blue to shadows/mids, so these lean warm)
    sky: { c: ["#ffc47c", "#f7ae78", "#e8967c", "#c4848e", "#8a6f8a"], e: [0, 4, 10, 20, 40] },
    water: { near: "#1e3a6e", mid: "#355f96", far: "#d4a48e", crest: "#d9a088", trough: "#16294f", glint: "#ffe2b0", shade: [0.42, 0.46, 0.72] },
    cloud: { lit: "#ffd2a8", mid: "#f2a08f", shade: "#a98fc4" },
    bounce: [0.04, 0.02, 0.0],
    sat: 1.1,
  },
  indoor: {
    sky: { c: ["#b8d0ec", "#9cbfea", "#6a9fe0", "#4f8cdb", "#3373cc"], e: [0, 3, 8, 16, 40] },
    water: { near: "#22a7b6", mid: "#167fb2", far: "#1a5596", crest: "#7ddfe8", trough: "#0e4a80", glint: "#ffffff", shade: [0.5, 0.56, 0.72] },
    cloud: { lit: "#fbf8f1", mid: "#e1e5f3", shade: "#c3cbe9" },
    bounce: [0.03, 0.02, 0.0],
    sat: 1.1,
  },
  night: {
    sky: { c: ["#41558e", "#33467c", "#22336a", "#17255a", "#0d1840"], e: [0, 4, 12, 24, 50] },
    water: { near: "#1e3a6e", mid: "#183060", far: "#2a3f70", crest: "#8aa0d0", trough: "#0e1a3a", glint: "#ffe2b0", shade: [0.42, 0.46, 0.72] },
    cloud: { lit: "#6e7cab", mid: "#4a5888", shade: "#2e3a66" },
    bounce: [0.0, 0.0, 0.02],
    sat: 0.62,
  },
  lamp: {
    sky: { c: ["#1c1612", "#1c1612", "#1c1612", "#1c1612", "#1c1612"], e: [0, 4, 12, 24, 50] },
    water: { near: "#1e3a6e", mid: "#183060", far: "#2a3f70", crest: "#8aa0d0", trough: "#0e1a3a", glint: "#ffe2b0", shade: [0.42, 0.46, 0.72] },
    cloud: { lit: "#6e7cab", mid: "#4a5888", shade: "#2e3a66" },
    bounce: [0.03, 0.015, 0.0],
    sat: 1.0,
  },
  dusk: {
    sky: { c: ["#d0917a", "#9a7c9c", "#5a6198", "#323f78", "#1a2452"], e: [0, 4, 12, 24, 50] },
    water: { near: "#1e3a6e", mid: "#183060", far: "#2a3f70", crest: "#8aa0d0", trough: "#0e1a3a", glint: "#ffe2b0", shade: [0.42, 0.46, 0.72] },
    cloud: { lit: "#9a8aab", mid: "#6a6a98", shade: "#3e4676" },
    bounce: [0.0, 0.0, 0.02],
    sat: 0.8,
  },
};
/** the globe shot's sky: deep blue space, not a daytime sky */
export const SPACE_SKY = { c: ["#24407a", "#1d3468", "#162a58", "#0f1f45", "#0a1533"], e: [0, 8, 20, 40, 70] };
