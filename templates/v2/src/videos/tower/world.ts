// "The Tower That Almost Fell" world: one three.js scene holding Midtown around Citicorp Center, the night office floor
// and the engineer's office (sets.ts), the Blender cars (taxis, the welders' truck), sky + clouds, the camera-relative
// sun (frozen per shot) and the cast. update(id, f, camera) poses everything for shot `id` at frame f (a pure function
// of id + f): place + day/night groups, the tower's lean, the steel plates, moving taxis, lightning.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { staticFile } from "remotion";
import { Kit, lam } from "./build";
import { cloudHD } from "./paint";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, untone, twoTone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage, Extra } from "./cast";
import { buildSets, SetRefs, Lamp, textBoard } from "./sets";
import { SHOTS, camAt, ShotDef, V3, E, tiltAt, flashAt } from "./story";
import { HALF, LEX, ST53, STREET_W } from "./places";

// ---------------- assets ----------------
const FILES = ["car", "truck"];
let kitP: Promise<Kit> | null = null;
export const loadKit = () => {
  if (!kitP) {
    const loader = new GLTFLoader();
    kitP = Promise.all(FILES.map((n) => loader.loadAsync(staticFile(`tower/${n}.glb`)).then((g) => [n, g.scene] as const).catch(() => [n, null] as const)))
      .then((list) => Object.fromEntries(list.filter((e) => e[1]).map(([n, s]) => [n, s!])) as Kit);
  }
  return kitP;
};
/** Blender material names -> film colours */
const COL: Record<string, string> = {
  whale: "#5a5456", whaleD: "#3e393b", whaleL: "#8a807a", mouth: "#eee6da", eye: "#141012",
  paint: "#4f8a5e", chrome: "#dfe3ea", glassC: "#4a6276", tyre: "#222023", rubber: "#2e2d32", black: "#1f1d22",
  redL: "#d0302a", amber: "#f0a83a", head: "#fff6dc", seat: "#6a4a36", orange: "#f08a2c", steel: "#6a6d73", bed: "#d8782c", grille: "#2e2e34",
};
const SHINY = new Set(["chrome", "glassC", "paint", "orange", "whale"]);
const GROUP_PREFIX = /^(w[fr][lr]|roof)$/;
type Spin = { g: THREE.Group; axis: "x" | "y" | "z"; c: THREE.Vector3; size: THREE.Vector3 };
export type Model = { root: THREE.Group; spin: Map<string, Spin> };
const model = (scene: THREE.Object3D, key: string, over: Record<string, string> = {}): Model => {
  const root = new THREE.Group(), spin = new Map<string, Spin>();
  scene.updateMatrixWorld(true);
  const meshes: THREE.Mesh[] = [];
  scene.traverse((o) => { if ((o as THREE.Mesh).isMesh) meshes.push(o as THREE.Mesh); });
  const groups = new Map<string, THREE.Mesh[]>();
  for (const src of meshes) {
    const geo = src.geometry.clone();
    geo.applyMatrix4(src.matrixWorld);
    const c = geo.attributes.color as THREE.BufferAttribute | undefined;
    if (c) for (let i = 0; i < c.count; i++) for (let k = 0; k < 3; k++) c.setComponent(i, k, 0.45 + 0.55 * c.getComponent(i, k));
    const mname = (Array.isArray(src.material) ? src.material[0] : src.material).name.replace(/\.\d+$/, "");
    const col = over[mname] ?? COL[mname] ?? "#888888", vc = !!c;
    const m = SHINY.has(mname)
      ? twoTone(new THREE.MeshPhongMaterial({ color: col, specular: mname === "glassC" ? "#b0c8e0" : mname === "whale" ? "#5a5a60" : "#c8c0b0", shininess: mname === "chrome" ? 90 : mname === "whale" ? 30 : 60, vertexColors: vc }), 0.3)
      : lam(`${key}_${mname}_${col}_${vc ? "ao" : "flat"}`, () => ({ color: col, side: THREE.DoubleSide, vertexColors: vc }));
    const mesh = new THREE.Mesh(geo, m);
    mesh.castShadow = true; mesh.receiveShadow = true; mesh.layers.set(NOINK);
    const nm = src.name || src.parent?.name || "", pre = nm.split("_")[0];
    if (GROUP_PREFIX.test(pre)) { const l = groups.get(pre); if (l) l.push(mesh); else groups.set(pre, [mesh]); }
    else root.add(mesh);
  }
  for (const [pre, ms] of groups) {
    const bb = new THREE.Box3();
    for (const m of ms) { m.geometry.computeBoundingBox(); bb.union(m.geometry.boundingBox!); }
    const c = bb.getCenter(new THREE.Vector3()), s = bb.getSize(new THREE.Vector3());
    const axis = s.x <= s.y && s.x <= s.z ? "x" : s.y <= s.z ? "y" : "z";
    const g = new THREE.Group(); g.position.copy(c);
    for (const m of ms) { m.geometry.translate(-c.x, -c.y, -c.z); g.add(m); }
    root.add(g); spin.set(pre, { g, axis, c, size: s });
  }
  return { root, spin };
};
const spinAll = (m: Model | null, prefixes: RegExp, a: number) => { if (m) for (const [k, s] of m.spin) if (prefixes.test(k)) s.g.rotation[s.axis] = a; };
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const SUN_SHOT: Record<number, { az?: number; el?: number }> = {};
const hh = (n: number, k = 0) => { const v = Math.sin(n * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
const TAXI = "#f2c22a";
/** parked cars along the kerbs: x, z, yaw, colour */
const PARKED: [number, number, number, string][] = [
  [LEX - STREET_W + 1.3, -30, 0, TAXI], [LEX - STREET_W + 1.3, -18, 0, "#3a5a8a"], [LEX - STREET_W + 1.3, 12, 0, TAXI], [LEX - STREET_W + 1.3, 20, 0, "#8a5a3a"],
  [LEX + STREET_W - 1.3, -8, Math.PI, TAXI], [LEX + STREET_W - 1.3, 16, Math.PI, "#c8402e"], [LEX + STREET_W - 1.3, 26, Math.PI, TAXI],
  [-26, ST53 - STREET_W + 1.3, Math.PI / 2, TAXI], [12, ST53 - STREET_W + 1.3, Math.PI / 2, "#6a8a3a"], [22, ST53 - STREET_W + 1.3, Math.PI / 2, TAXI],
  [-20, -ST53 + STREET_W - 1.3, -Math.PI / 2, TAXI], [8, -ST53 + STREET_W - 1.3, -Math.PI / 2, "#e8e2d0"],
];
/** moving taxis on Lexington (southbound lanes at x LEX-3, northbound at LEX+3): x, z0, speed (m/s) */
const MOVING: [number, number, number][] = [[LEX - 3, -60, 9], [LEX - 3, 10, 8], [LEX + 3, 70, -10], [LEX + 3, -10, -8.5], [LEX - 3.2, -120, 9.5]];

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#bccbec", 25, 420);
  private sunCache = new Map<number, THREE.Vector3>();
  private clouds: THREE.Mesh[] = [];
  private cloudMats: Record<string, THREE.Texture[]> = {};
  private R: SetRefs;
  private frustum = new THREE.Frustum();
  private lampSet: Lamp[] = [];
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();
  private truck: Model | null = null; private parked: Model[] = []; private moving: Model[] = [];

  constructor(kit: Kit) {
    const R = this.root;
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
          c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el));
          c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(2000, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(4096, 4096);
    R.add(this.hemi, this.sun, this.sun.target);
    for (const k of ["day", "golden", "night", "dusk"] as const) this.cloudMats[k] = [0, 1, 2, 3].map((i) => cloudHD(i, LOOK[k].cloud));
    for (let i = 0; i < 13; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMats.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      m.layers.set(NOINK); m.userData.i = i;
      this.clouds.push(m); R.add(m);
    }
    this.R = buildSets(R, kit);
    // ---- models ----
    if (kit.truck) {
      this.truck = model(kit.truck, "truck", { orange: "#3a5a8a", bed: "#4a5a6a" }); this.R.night.add(this.truck.root);
      this.truck.root.position.set(-8, 0, ST53 - STREET_W + 2.2); this.truck.root.rotation.y = Math.PI;
      const door = textBoard("weld", [["STEEL", 0.36, "#1d1b22"], ["WELDING CO.", 0.7, "#1d1b22"]], "#f4ecd8", 512, 256, "#1d1b22");
      for (const s2 of [-1, 1]) {
        const d = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.48), lam("weldDoor", () => ({ map: door, side: THREE.DoubleSide })));
        d.position.set(1.35, 1.45, s2 * 1.065); d.rotation.y = s2 > 0 ? 0 : Math.PI; d.layers.set(NOINK); this.truck.root.add(d);
      }
    }
    if (kit.car) {
      PARKED.forEach(([x, z, yaw, c], i) => { const m = model(kit.car!, "pk" + i + c, { paint: c }); m.root.position.set(x, 0, z); m.root.rotation.y = yaw + 0.03 * (hh(i, 1) - 0.5); this.R.city.add(m.root); this.parked.push(m); });
      MOVING.forEach((_, i) => { const m = model(kit.car!, "mv" + i, { paint: TAXI }); this.R.city.add(m.root); this.moving.push(m); });
    }
  }

  private shotSun(id: number, s: ShotDef, L: LightPreset) {
    let v = this.sunCache.get(id);
    if (v) return v;
    let fx = 0, fz = 0;
    for (let f = s.a; f < s.b; f += 3) {
      const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1;
      fx += x / n; fz += z / n;
    }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const az = THREE.MathUtils.degToRad(SUN_SHOT[id]?.az ?? L.az), el = THREE.MathUtils.degToRad(SUN_SHOT[id]?.el ?? L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(id, v);
    return v;
  }
  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  private dress(id: number, s: ShotDef, t: number) {
    const R = this.R, city = s.place === "city", night = s.light === "night";
    R.city.visible = city; R.office.visible = s.place === "office"; R.eng.visible = s.place === "eng";
    R.day.visible = city && !night; R.night.visible = city && night;
    R.towerDay.visible = !night; R.towerNight.visible = night; R.rainy.visible = city && s.storm;
    // the lean: rotate about z through the west stilt foot (-HALF, 0, 0)
    const a = tiltAt(id, t), px = -HALF;
    for (const g of [R.towerDay, R.towerNight]) { g.rotation.set(0, 0, a); g.position.set(px - px * Math.cos(a), -px * Math.sin(a), 0); }
    // steel plates over the joints: none before (15), the middle one going on (6), all three by the end of 17
    R.plates.forEach((pl, i) => {
      pl.visible = id === 6 ? i === 1 && t > E.ripped + 0.4 : id === 17 ? t > E.welded + 0.2 + 0.55 * [1, 0, 2][i] : false;
      const seam = pl.getObjectByName("seam"); if (seam) seam.visible = pl.visible;
    });
    if (this.truck) this.truck.root.visible = id === 5;
    // moving taxis (day/dusk only)
    this.moving.forEach((m, i) => {
      const [x, z0, v] = MOVING[i];
      let z = z0 + v * t; z = ((z + 160) % 320 + 320) % 320 - 160;
      m.root.visible = city && !night && !s.storm;
      m.root.position.set(x, 0.02 * Math.sin(t * 18 + i), z); m.root.rotation.y = v > 0 ? 0 : Math.PI;
      spinAll(m, /^w/, z / 0.34);
    });
  }

  private lampsFor(cam: THREE.PerspectiveCamera, extra: Lamp[]) {
    const out = [...this.lampSet, ...extra].sort((p, q) => p.p.distanceToSquared(cam.position) - q.p.distanceToSquared(cam.position));
    const n = Math.min(12, out.length);
    TONE.uLampN.value = n;
    for (let i = 0; i < n; i++) {
      TONE.uLampP.value[i].copy(out[i].p).applyMatrix4(cam.matrixWorldInverse);
      TONE.uLampC.value[i].set(...out[i].c);
      TONE.uLampR.value[i] = out[i].r;
    }
  }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / 30, s = SHOTS[id - 1], L = LIGHTS[s.light];
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.05; cam.far = 3000; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    const K = LOOK[s.light], sunDir = this.shotSun(id, s, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    const Rr = THREE.MathUtils.clamp(dist * 1.15 + 9, 12, 140);
    this.sun.position.copy(focus).addScaledVector(sunDir, 260); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 560; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    const su = this.skyMat.uniforms, sky = K.sky;
    sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear * 1.6; this.fog.far = L.fogFar * 1.3;
    scene.fog = this.fog; scene.background = null;
    const pal = s.light === "golden" || s.light === "night" || s.light === "dusk" ? s.light : "day";
    const cx = cam.position.x, cz = cam.position.z;
    for (const m of this.clouds) {
      const i = m.userData.i as number, a = (i / 13) * Math.PI * 2 + 0.3 + t * 0.0025 * (1 + (i % 3) * 0.3), d = 620 + (i % 3) * 80;
      const w = 150 + (i % 4) * 36;
      m.position.set(cx + Math.cos(a) * d, 90 + (i % 4) * 34, cz + Math.sin(a) * d); m.scale.set(w, w / 2, 1);
      const mm = m.material as THREE.MeshBasicMaterial;
      mm.map = this.cloudMats[pal][i % 4]; mm.opacity = 1;
      m.visible = s.place === "city"; m.lookAt(cam.position.x, m.position.y, cam.position.z);
    }
    this.dress(id, s, t);
    const P = this.R.lamps;
    this.lampSet = s.place === "office" ? P.office : s.place === "eng" ? P.eng : s.light === "night" || s.light === "dusk" ? P.city : [];
    // lightning
    const fl = s.storm ? flashAt(t) : 0;
    if (fl > 0) { this.hemi.intensity = L.hemiI * (1 + 2.6 * fl); this.sun.intensity = L.sunI * (1 + 1.5 * fl); TONE.uShadeLift.value.set(L.lift[0] + 0.25 * fl, L.lift[1] + 0.27 * fl, L.lift[2] + 0.34 * fl); }
    const indoor = s.place !== "city";
    if (indoor) { this.fog.near = 400; this.fog.far = 3000; } else { this.fog.near = L.fogNear * 3; this.fog.far = L.fogFar * 3.2; }
    this.sky.visible = !indoor;
    // ---- cast + effects ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const extra: Extra = { lamps: [] };
    const st = stage(id, t, { pos: cam.position, right }, sunDir, extra);
    this.lampsFor(cam, extra.lamps);
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    let ai = 0;
    const used: Actor[] = [];
    for (const p of st.places) {
      const sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 2.5))) continue;
      const a = this.actor(ai++);
      const [w, h, k] = p.size ?? [300, 500, 0.5];
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.visible = true;
      a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
      a.mesh.scale.set(p.mirror ? -sc2 : sc2, sc2, sc2);
      a.mesh.castShadow = L.actorShadow;
      used.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    let fi = 0;
    const fused: Fx[] = [];
    for (const p of st.fx) {
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y, p.z), Math.max(Math.abs(p.w), p.h)))) continue;
      const e2 = this.fx(fi++);
      e2.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      e2.use(!!p.soft);
      e2.mesh.visible = true;
      e2.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) e2.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else if (p.yaw !== undefined) e2.mesh.rotation.set(0, p.yaw, p.rot ?? 0);
      else { e2.mesh.quaternion.copy(cam.quaternion); e2.mesh.rotateZ(p.rot ?? 0); }
      e2.mesh.scale.set(p.w, p.h, 1);
      fused.push(e2);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of used) a.bind();
    for (const e3 of fused) e3.bind();
    return focus;
  }
}
export type { V3 };
