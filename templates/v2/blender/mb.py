"""Shared Blender helpers for the Vasa props (same conventions as vasa_ship.py):
three.js coordinates in (x along, y up, z across), B() converts to Blender Z-up; the glTF exporter converts back.
Material names are the contract with three.js (ship.ts / world.ts map them to the film's toon materials)."""
import bpy, bmesh, math, os, json, time
from mathutils import Vector, Matrix

def B(p): return Vector((p[0], -p[2], p[1]))
def V(x, y, z): return Vector((x, y, z))

PAL = {"toyBlue": "#3f7fb5", "toyRed": "#c0533c", "toyWhite": "#f3ecdc", "toyDeck": "#d6a86c", "crate": "#d3a36a",
       "iron": "#33363f", "wood": "#7a4e30", "sail": "#f6eedb", "rope": "#3a2c24", "gold": "#e0ac3e",
       "rust": "#b4553a", "boot": "#22201f", "steelDeck": "#8b9097", "white": "#eeeae0", "dark": "#1a1010", "glass": "#9fc4dc",
       "yellow": "#e8b33a"}

class Kit:
    def __init__(s): s.objs = []; s.mats = {}
    def mat(s, name):
        if name in s.mats: return s.mats[name]
        m = bpy.data.materials.new(name); m.use_nodes = True
        bs = m.node_tree.nodes.get("Principled BSDF"); h = PAL[name]
        c = [(int(h[i:i + 2], 16) / 255) ** 2.2 for i in (1, 3, 5)]
        bs.inputs["Base Color"].default_value = (*c, 1); bs.inputs["Roughness"].default_value = 0.7
        m.diffuse_color = (*c, 1); s.mats[name] = m; return m
    def emit(s, mb, name, material, bevel=0.0, smooth=True, merge=0.0):
        me = bpy.data.meshes.new(name)
        me.from_pydata([tuple(v) for v in mb.v], [], mb.f); me.validate()
        o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
        o.data.materials.append(s.mat(material))
        if merge > 0:
            bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=merge); bm.to_mesh(me); bm.free()
        for p in me.polygons: p.use_smooth = smooth
        if bevel > 0:
            m = o.modifiers.new("bevel", "BEVEL"); m.width = bevel; m.segments = 2; m.limit_method = "ANGLE"; m.angle_limit = math.radians(40)
        s.objs.append(o); return o
    def finish(s, path, ao=True, ao_dist=0.5, keep_open=()):
        for o in s.objs:
            for o2 in s.objs: o2.select_set(o2 is o)
            bpy.context.view_layer.objects.active = o
            for m in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)
            if not o.name.startswith(keep_open):
                bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT")
                bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode="OBJECT")
        if ao:
            sc = bpy.context.scene; sc.render.engine = "CYCLES"; sc.cycles.device = "CPU"; sc.cycles.samples = 24
            sc.world = sc.world or bpy.data.worlds.new("w"); sc.world.light_settings.distance = ao_dist
            for o in s.objs:
                if "rope" in o.name: continue
                for o2 in s.objs: o2.select_set(o2 is o)
                bpy.context.view_layer.objects.active = o
                ca = o.data.color_attributes.get("ao") or o.data.color_attributes.new("ao", "BYTE_COLOR", "CORNER")
                o.data.color_attributes.active_color = ca
                bpy.ops.object.bake(type="AO", target="VERTEX_COLORS")
        os.makedirs(os.path.dirname(path), exist_ok=True)
        for o in s.objs: o.select_set(True)
        bpy.ops.export_scene.gltf(filepath=path, use_selection=True, export_format="GLB", export_yup=True, export_apply=True,
                                  export_vertex_color="ACTIVE", export_all_vertex_colors=False, export_materials="EXPORT",
                                  export_image_format="NONE", export_animations=False)
        dg = bpy.context.evaluated_depsgraph_get(); tris = 0
        for o in s.objs:
            me = o.evaluated_get(dg).to_mesh(); me.calc_loop_triangles(); tris += len(me.loop_triangles)
        json.dump({"file": path, "tris": tris, "objects": [o.name for o in s.objs], "time": time.time(), "bytes": os.path.getsize(path)},
                  open(path[:-4] + ".json", "w"), indent=1)
        print("EXPORTED", os.path.basename(path), tris, "tris")

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)

class MB:
    def __init__(s): s.v = []; s.f = []
    def vert(s, p): s.v.append(B(p)); return len(s.v) - 1
    def face(s, idx): s.f.append(idx)
    def box(s, c, size, basis=None):
        bx, by, bz = basis or (V(1, 0, 0), V(0, 1, 0), V(0, 0, 1))
        hx, hy, hz = size[0] / 2, size[1] / 2, size[2] / 2
        P = [c + bx * (hx * i) + by * (hy * j) + bz * (hz * k) for i in (-1, 1) for j in (-1, 1) for k in (-1, 1)]
        ids = [s.vert(p) for p in P]
        q = lambda a, b, c_, d: s.face([ids[a], ids[b], ids[c_], ids[d]])
        q(0, 1, 3, 2); q(4, 6, 7, 5); q(0, 4, 5, 1); q(2, 3, 7, 6); q(0, 2, 6, 4); q(1, 5, 7, 3)
    def cyl(s, a, b, r0, r1=None, seg=10, cap=True):
        r1 = r0 if r1 is None else r1
        a, b = Vector(a), Vector(b); d = (b - a).normalized()
        t = d.orthogonal().normalized(); u = d.cross(t)
        ring = lambda c, r: [s.vert(c + (t * math.cos(2 * math.pi * k / seg) + u * math.sin(2 * math.pi * k / seg)) * r) for k in range(seg)]
        A, Bb = ring(a, r0), ring(b, r1)
        for k in range(seg):
            n = (k + 1) % seg; s.face([A[k], A[n], Bb[n], Bb[k]])
        if cap: s.face(A[::-1]); s.face(Bb)
    def tube(s, pts, r, seg=6, cap=True):
        pts = [Vector(p) for p in pts]; rings = []
        t = (pts[1] - pts[0]).normalized().orthogonal().normalized()
        for i, p in enumerate(pts):
            d = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
            t = (t - d * t.dot(d)).normalized(); u = d.cross(t)
            rr = r(i / (len(pts) - 1)) if callable(r) else r
            rings.append([s.vert(p + (t * math.cos(2 * math.pi * k / seg) + u * math.sin(2 * math.pi * k / seg)) * rr) for k in range(seg)])
        for i in range(len(rings) - 1):
            A, Bb = rings[i], rings[i + 1]
            for k in range(seg):
                n = (k + 1) % seg; s.face([A[k], A[n], Bb[n], Bb[k]])
        if cap: s.face(rings[0][::-1]); s.face(rings[-1])
    def sphere(s, c, r, scale=(1, 1, 1), seg=12, rings=8):
        c = Vector(c); grid = []
        for j in range(rings + 1):
            th = math.pi * j / rings
            grid.append([s.vert(c + Vector((math.sin(th) * math.cos(2 * math.pi * k / seg) * scale[0], math.cos(th) * scale[1], math.sin(th) * math.sin(2 * math.pi * k / seg) * scale[2])) * r) for k in range(seg)])
        for j in range(rings):
            for k in range(seg):
                n = (k + 1) % seg; s.face([grid[j][k], grid[j][n], grid[j + 1][n], grid[j + 1][k]])
    def loft(s, secs, close_ends=True):
        """secs: list of closed rings (same point count) -> skin; ends capped"""
        ids = [[s.vert(p) for p in ring] for ring in secs]; n = len(secs[0])
        for i in range(len(ids) - 1):
            for k in range(n):
                m = (k + 1) % n; s.face([ids[i][k], ids[i][m], ids[i + 1][m], ids[i + 1][k]])
        if close_ends: s.face(ids[0][::-1]); s.face(ids[-1])
