"""Props for the exploding-whale short. three.js space: x forward (head / front of vehicles at +x), y up, z across. Metres.
Object names "<group>_<part>": three.js groups parts by the text before the first "_" (wheels spin, the car roof crushes).
run: "D:/Blender Foundation/Blender 5.0/blender.exe" -b --factory-startup --python blender/whale_props.py [-- --no-ao] [-- only=whale,car,truck]
"""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mathutils import Vector
from mb import V, MB, Kit, reset, PAL

PAL.update({
    "whale": "#4a4446", "whaleD": "#2e2a2c", "whaleL": "#7a706c", "mouth": "#e6ddd2", "eye": "#141012",
    "paint": "#3f6a4e", "chrome": "#c8ccd2", "glassC": "#33404c", "tyre": "#1c1b1c", "rubber": "#26252a", "black": "#17161a",
    "redL": "#b0201c", "amber": "#e09a2a", "head": "#f2ecd8", "seat": "#5a3a2a", "orange": "#e0782a", "steel": "#5a5d63",
    "bed": "#c86a24", "grille": "#2a2a2e",
})
OUT = "D:/ProjectZ/whale-short/public/whale"
AO = "--no-ao" not in sys.argv
ONLY = None
for a in sys.argv:
    if a.startswith("only="): ONLY = set(a[5:].split(","))
want = lambda n: ONLY is None or n in ONLY
TAU = 2 * math.pi
sg = lambda v, p: math.copysign(abs(v) ** p, v)

def rbox(mb, c, size, nu=20, nv=10, e=0.25):
    """superellipsoid box (rounded): e -> 0 square, 1 ellipsoid"""
    c = Vector(c); hx, hy, hz = size[0] / 2, size[1] / 2, size[2] / 2
    grid = []
    for j in range(nv + 1):
        th = -math.pi / 2 + math.pi * j / nv
        row = []
        for k in range(nu):
            ph = TAU * k / nu
            x = sg(math.cos(th), e) * sg(math.cos(ph), e); y = sg(math.sin(th), e); z = sg(math.cos(th), e) * sg(math.sin(ph), e)
            row.append(mb.vert(c + V(x * hx, y * hy, z * hz)))
        grid.append(row)
    for j in range(nv):
        for k in range(nu):
            m = (k + 1) % nu
            mb.face([grid[j][k], grid[j][m], grid[j + 1][m], grid[j + 1][k]])

def wheel(parts, c, R, w, hub=0.55):
    """tyre (rounded drum) + hubcap; axis along z"""
    t = parts["tyre"]; n = 28
    prof = [(R * 0.62, -w / 2), (R * 0.9, -w / 2), (R, -w * 0.3), (R, w * 0.3), (R * 0.9, w / 2), (R * 0.62, w / 2)]
    rings = []
    for (r, dz) in prof:
        rings.append([t.vert(c + V(math.cos(TAU * k / n) * r, math.sin(TAU * k / n) * r, dz)) for k in range(n)])
    for i in range(len(rings) - 1):
        for k in range(n):
            m = (k + 1) % n; t.face([rings[i][k], rings[i][m], rings[i + 1][m], rings[i + 1][k]])
    for s in (-1, 1):
        parts["hub"].cyl(c + V(0, 0, s * (w / 2 - 0.02)), c + V(0, 0, s * (w / 2 + 0.015)), R * hub, R * hub * 0.85, seg=24)
        parts["rubber"].cyl(c + V(0, 0, s * (w / 2 - 0.03)), c + V(0, 0, s * (w / 2 - 0.005)), R * 0.64, seg=24)
        for k in range(5):  # lug nuts
            a = TAU * k / 5
            parts["rubber"].cyl(c + V(math.cos(a) * R * 0.22, math.sin(a) * R * 0.22, s * (w / 2 + 0.01)), c + V(math.cos(a) * R * 0.22, math.sin(a) * R * 0.22, s * (w / 2 + 0.03)), 0.018, seg=6)

def emit_all(K, groups, smooth_mats=()):
    for (mb, name, mat) in groups:
        if mb.f: K.emit(mb, name, mat, smooth=mat in smooth_mats)

# ======================================================================= the sperm whale, 13.7 m, head +x, lying on the sand
if want("whale"):
    reset(); K = Kit()
    skin, dark, light, mouth, eye = MB(), MB(), MB(), MB(), MB()
    X0, X1, N, M = -6.4, 6.85, 72, 40
    def prof(x):
        """half-width, height, superellipse exponent, belly sag"""
        if x > 2.0:   # the box head
            u = (x - 2.0) / (X1 - 2.0)
            w, h, e = 1.0 - 0.06 * u, 2.25 + 0.15 * math.sin(u * 2.6), 0.42
            tip = max(0.0, (x - (X1 - 0.55)) / 0.55); f = math.sqrt(max(0.0, 1 - tip * tip))
            return w * (0.25 + 0.75 * f), h * (0.35 + 0.65 * f), e, 0.0
        if x > -3.6:  # the body: stays deep, a gentle taper
            u = (x + 3.6) / 5.6
            return 0.82 + 0.18 * u, 1.45 + 0.75 * math.sin(u * math.pi / 2), 0.7, 0.08
        u = min(1.0, max(0.0, (x + 3.6) / (X0 + 3.6)))  # the tail stock: laterally flattened
        k = u ** 1.4
        return 0.82 * (1 - k) + 0.14 * k, 1.45 * (1 - k) + 0.5 * k, 0.85, 0.0
    secs = []
    for i in range(N + 1):
        x = X0 + (X1 - X0) * i / N
        hw, h, e, sag = prof(x)
        wr = 1 + (0.03 * math.sin(x * 11.0) + 0.015 * math.sin(x * 23.0) if x < 2.0 else 0.012 * math.sin(x * 7.0))  # corrugated skin
        ring = []
        for k in range(M):
            a = TAU * k / M
            cy, cz = sg(math.sin(a), e), sg(math.cos(a), e)
            yy = h / 2 + cy * h / 2 - 0.18
            if cy < 0: yy -= sag * cy
            ring.append(V(x, max(-0.2, yy), cz * hw * wr))
        secs.append(ring)
    skin.loft(secs)
    # the long narrow lower jaw under the head, white mouth line
    jaw = []
    for i in range(13):
        x = 2.2 + 4.0 * i / 12; w = 0.2 * (1 - 0.6 * (i / 12) ** 2)
        jaw.append([V(x, -0.05, -w), V(x, 0.32, -w * 0.8), V(x, 0.32, w * 0.8), V(x, -0.05, w)])
    light.loft(jaw)
    for s in (-1, 1):
        mouth.tube([V(2.3, 0.36, s * 0.22), V(4.2, 0.4, s * 0.24), V(6.1, 0.36, s * 0.12)], 0.035, seg=6)
        for k in range(10): mouth.box(V(2.6 + 0.35 * k, 0.37, s * 0.16), (0.04, 0.07, 0.04))  # teeth
        eye.sphere(V(2.75, 0.95, s * 1.0), 0.075, seg=10, rings=6)
        dark.sphere(V(2.75, 0.97, s * 0.985), 0.16, scale=(1.4, 0.7, 0.4), seg=12, rings=6)   # eye fold
        # pectoral flipper lying on the sand
        dark.loft([[V(1.6, 0.25, s * 0.95), V(1.6, 0.4, s * 0.98), V(1.25, 0.4, s * 0.98), V(1.25, 0.25, s * 0.95)],
                   [V(1.3, 0.1, s * 1.55), V(1.3, 0.18, s * 1.55), V(1.0, 0.18, s * 1.5), V(1.0, 0.1, s * 1.5)]])
    # the flukes: a flat lens-section wing each side, lofted across the span, lying on the sand
    for s in (-1, 1):
        secs = []
        for j in range(9):
            v = j / 8; z = s * (0.05 + 1.85 * v)
            xle = -6.25 - 0.55 * v - 0.6 * v * v; xte = -6.75 - 0.25 * v - 0.65 * v ** 3 + 0.15 * math.sin(v * math.pi)
            if j == 8: xte = xle - 0.18
            th = 0.16 * (1 - 0.75 * v); yc = 0.16 - 0.06 * v
            ring = []
            for k in range(10):
                a = TAU * k / 10; x = (xle + xte) / 2 + math.cos(a) * (xle - xte) / 2
                ring.append(V(x, yc + math.sin(a) * th / 2 * (1 - 0.6 * abs(math.cos(a))), z))
            secs.append(ring)
        dark.loft(secs if s > 0 else secs[::-1])
    # dorsal hump + knuckles along the back, blowhole on the front-left of the head
    for k, x in enumerate([-1.2, -2.0, -2.6, -3.2, -3.7, -4.2]):
        hw, h, e, sag = prof(x)
        dark.sphere(V(x, h - 0.24, 0), 0.22 - 0.025 * k, scale=(1.8, 0.5, 0.7), seg=10, rings=6)
    dark.sphere(V(6.45, 2.0, 0.45), 0.12, scale=(1.4, 0.35, 0.6), seg=10, rings=5)
    # pale scars on the head
    for k in range(9):
        x = 2.6 + 0.45 * k; z = 1.0 * (1 if k % 2 else -1)
        light.box(V(x, 1.4 + 0.3 * math.sin(k * 2.1), z * 0.99), (0.5, 0.025, 0.03))
    emit_all(K, [(skin, "wh_skin", "whale"), (dark, "wh_dark", "whaleD"), (light, "wh_jaw", "whaleL"), (mouth, "wh_mouth", "mouth"), (eye, "wh_eye", "eye")],
             smooth_mats=("whale", "whaleD", "whaleL", "eye"))
    K.finish(f"{OUT}/whale.glb", AO, ao_dist=1.2)

# ======================================================================= a 1970 two-door sedan, front +x, 5.2 m
if want("car"):
    reset(); K = Kit()
    WB, TR, R = 1.45, 0.8, 0.34
    G = []
    for nm, (x, s) in {"wfl": (WB, 1), "wfr": (WB, -1), "wrl": (-WB, 1), "wrr": (-WB, -1)}.items():
        p = {k: MB() for k in ("tyre", "hub", "rubber")}
        wheel(p, V(x, R, s * TR), R, 0.24)
        G += [(p["tyre"], f"{nm}_tyre", "tyre"), (p["hub"], f"{nm}_hub", "chrome"), (p["rubber"], f"{nm}_r", "rubber")]
    body, chrome, dark, glass, lamp, red, amber, seat = (MB() for _ in range(8))
    rglass, rbody, rchrome = MB(), MB(), MB()
    # lower body: long, flat, slab sides; wheel arches as dark recesses
    rbox(body, V(0, 0.62, 0), (5.2, 0.64, 1.96), nu=28, nv=10, e=0.12)
    rbox(body, V(1.55, 0.98, 0), (2.0, 0.12, 1.9), e=0.18)   # hood
    rbox(body, V(-1.85, 0.98, 0), (1.45, 0.12, 1.9), e=0.18)  # trunk deck
    for x in (WB, -WB):
        for s in (-1, 1): dark.cyl(V(x, R + 0.02, s * 0.9), V(x, R + 0.02, s * 1.0), 0.45, seg=24)
    # bumpers, grille, quad headlights, tail lights, beltline chrome
    for x, d in ((2.62, 1), (-2.62, -1)):
        rbox(chrome, V(x, 0.5, 0), (0.14, 0.16, 2.0), e=0.3)
    dark.box(V(2.6, 0.72, 0), (0.04, 0.24, 1.2))
    for k in range(6): chrome.box(V(2.615, 0.62 + 0.04 * k, 0), (0.01, 0.012, 1.18))
    for s in (-1, 1):
        for zz in (0.62, 0.8):
            chrome.cyl(V(2.58, 0.73, s * zz), V(2.62, 0.73, s * zz), 0.085, seg=16)
            lamp.cyl(V(2.62, 0.73, s * zz), V(2.63, 0.73, s * zz), 0.07, seg=16)
        red.box(V(-2.61, 0.74, s * 0.72), (0.04, 0.14, 0.42))
        amber.box(V(2.6, 0.5, s * 0.55), (0.03, 0.06, 0.16))
        chrome.box(V(0, 0.93, s * 0.985), (4.9, 0.02, 0.01))
        chrome.box(V(0, 0.55, s * 0.985), (4.0, 0.03, 0.01))
        dark.box(V(0.25, 0.68, s * 0.982), (0.01, 0.5, 0.012))   # door seam
        chrome.box(V(0.05, 0.86, s * 0.99), (0.16, 0.03, 0.02))  # door handle
        chrome.box(V(0.7, 1.0, s * 0.98), (0.12, 0.06, 0.06))    # side mirror
    # the cabin (prefix "roof": world.ts can crush it): glass greenhouse, roof panel, pillars, seats inside
    def cab(y0, y1, xf0, xf1, xr0, xr1, w0, w1):
        return [[V(xr0, y0, -w0), V(xf0, y0, -w0), V(xf0, y0, w0), V(xr0, y0, w0)],
                [V(xr1, y1, -w1), V(xf1, y1, -w1), V(xf1, y1, w1), V(xr1, y1, w1)]]
    rglass.loft(cab(1.02, 1.42, 0.95, 0.05, -1.25, -0.95, 0.9, 0.78))
    rbody.loft(cab(1.42, 1.47, 0.08, 0.0, -0.97, -0.92, 0.8, 0.77))
    for s in (-1, 1):
        rbody.tube([V(0.95, 1.03, s * 0.9), V(0.05, 1.43, s * 0.79)], 0.035, seg=5)
        rbody.tube([V(-1.25, 1.03, s * 0.9), V(-0.95, 1.43, s * 0.79)], 0.06, seg=5)
        rbody.tube([V(-0.45, 1.03, s * 0.9), V(-0.45, 1.43, s * 0.79)], 0.03, seg=5)
        rchrome.tube([V(0.9, 1.05, s * 0.905), V(0.0, 1.44, s * 0.795), V(-0.95, 1.44, s * 0.795), V(-1.2, 1.05, s * 0.905)], 0.012, seg=5)
    seat.box(V(-0.25, 1.0, 0), (0.5, 0.45, 1.6)); seat.box(V(-0.95, 1.0, 0), (0.5, 0.45, 1.6))
    dark.box(V(0.6, 1.05, 0), (0.3, 0.12, 1.6)); dark.cyl(V(0.45, 1.15, 0.42), V(0.35, 1.2, 0.42), 0.18, seg=16)
    emit_all(K, G + [(body, "car_body", "paint"), (chrome, "car_chrome", "chrome"), (dark, "car_dark", "black"), (lamp, "car_lamp", "head"),
                     (red, "car_tail", "redL"), (amber, "car_amber", "amber"), (seat, "car_seat", "seat"),
                     (rglass, "roof_glass", "glassC"), (rbody, "roof_body", "paint"), (rchrome, "roof_chrome", "chrome")],
             smooth_mats=("paint", "chrome", "tyre"))
    K.finish(f"{OUT}/car.glb", AO, ao_dist=0.35, keep_open=())

# ======================================================================= the highway division dump truck, front +x, 7.2 m
if want("truck"):
    reset(); K = Kit()
    G = []
    for nm, (x, s, dual) in {"wfl": (2.25, 1, 0), "wfr": (2.25, -1, 0), "wrl": (-1.6, 1, 1), "wrr": (-1.6, -1, 1)}.items():
        p = {k: MB() for k in ("tyre", "hub", "rubber")}
        wheel(p, V(x, 0.52, s * (0.98 if not dual else 0.86)), 0.52, 0.3 if not dual else 0.55, hub=0.5)
        G += [(p["tyre"], f"{nm}_tyre", "tyre"), (p["hub"], f"{nm}_hub", "steel"), (p["rubber"], f"{nm}_r", "rubber")]
    cabM, bed, steel, dark, glass, chrome, lamp, amber = (MB() for _ in range(8))
    steel.box(V(0, 0.75, 0.45), (6.6, 0.22, 0.12)); steel.box(V(0, 0.75, -0.45), (6.6, 0.22, 0.12))   # frame rails
    rbox(cabM, V(2.75, 1.25, 0), (1.5, 0.9, 1.9), e=0.2)      # hood
    rbox(cabM, V(1.4, 1.75, 0), (1.35, 1.75, 2.1), e=0.12)    # cab
    glass.box(V(2.08, 2.15, 0), (0.04, 0.6, 1.8))             # windshield
    for s in (-1, 1):
        glass.box(V(1.35, 2.12, s * 1.06), (0.9, 0.55, 0.02))  # side windows
        rbox(cabM, V(2.6, 0.95, s * 1.0), (1.4, 0.5, 0.35), e=0.3)  # front fenders
        chrome.cyl(V(3.46, 1.32, s * 0.72), V(3.52, 1.32, s * 0.72), 0.13, seg=18); lamp.cyl(V(3.52, 1.32, s * 0.72), V(3.53, 1.32, s * 0.72), 0.11, seg=18)
        amber.box(V(1.4, 2.66, s * 0.85), (0.1, 0.08, 0.12))
        chrome.cyl(V(1.9, 1.9, s * 1.2), V(1.9, 2.4, s * 1.2), 0.02, seg=6); chrome.box(V(1.9, 2.3, s * 1.25), (0.05, 0.3, 0.18))  # mirror
        steel.box(V(0.9, 0.95, s * 1.07), (0.5, 0.06, 0.25))  # step
    dark.box(V(3.48, 1.2, 0), (0.06, 0.6, 1.1))
    for k in range(7): chrome.box(V(3.52, 0.95 + 0.085 * k, 0), (0.02, 0.025, 1.1))
    chrome.box(V(3.6, 0.72, 0), (0.15, 0.18, 2.1))            # bumper
    chrome.cyl(V(0.6, 2.2, 0.9), V(0.6, 3.0, 0.9), 0.06, seg=10)  # exhaust stack
    # the dump bed: open box with ribs
    bed.box(V(-1.55, 1.05, 0), (3.6, 0.12, 2.2))
    for s in (-1, 1):
        bed.box(V(-1.55, 1.6, s * 1.08), (3.6, 1.0, 0.07))
        for k in range(5): bed.box(V(-3.2 + 0.8 * k, 1.6, s * 1.13), (0.08, 1.0, 0.05))
    bed.box(V(-3.33, 1.6, 0), (0.07, 1.0, 2.2)); bed.box(V(0.25, 1.75, 0), (0.07, 1.3, 2.2))
    bed.box(V(0.45, 2.42, 0), (0.45, 0.06, 2.2))  # cab guard
    emit_all(K, G + [(cabM, "tk_cab", "orange"), (bed, "tk_bed", "bed"), (steel, "tk_steel", "steel"), (dark, "tk_dark", "grille"),
                     (glass, "tk_glass", "glassC"), (chrome, "tk_chrome", "chrome"), (lamp, "tk_lamp", "head"), (amber, "tk_amber", "amber")],
             smooth_mats=("orange", "chrome", "tyre"))
    K.finish(f"{OUT}/truck.glb", AO, ao_dist=0.4)
