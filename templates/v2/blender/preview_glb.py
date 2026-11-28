"""Asset control views (R-MOD-01 for GLB assets): imports GLBs, renders 4 azimuths with Workbench (material colour +
cavity + shadow + AO vertex colour multiplied), writes <out>/<name>_v{0..3}.png. Tiling is done by tools/asset_qa.py.
run: blender -b --factory-startup --python blender/preview_glb.py -- out_dir name file1.glb [file2.glb ...]
"""
import bpy, sys, math
from mathutils import Vector
argv = sys.argv[sys.argv.index("--") + 1:]
out, name, files = argv[0], argv[1], argv[2:]
bpy.ops.wm.read_factory_settings(use_empty=True)
for f in files:
    bpy.ops.import_scene.gltf(filepath=f)
objs = [o for o in bpy.context.scene.objects if o.type == "MESH"]
mn = Vector((1e9,) * 3); mx = Vector((-1e9,) * 3)
for o in objs:
    for c in o.bound_box:
        w = o.matrix_world @ Vector(c); mn = Vector(map(min, mn, w)); mx = Vector(map(max, mx, w))
ctr = (mn + mx) / 2; size = max((mx - mn).length, 0.2)
sc = bpy.context.scene
sc.render.engine = "BLENDER_WORKBENCH"
sh = sc.display.shading
sh.light = "STUDIO"; sh.color_type = "MATERIAL"; sh.show_cavity = True; sh.cavity_type = "BOTH"
sh.show_shadows = True; sh.background_type = "VIEWPORT"; sh.background_color = (0.5, 0.52, 0.56); sh.show_object_outline = True
sh.show_backface_culling = True   # show what three.js FrontSide shows: the inverted cortex looked fine without culling (2026-11-05)
sc.render.resolution_x = 900; sc.render.resolution_y = 900; sc.render.film_transparent = False
bpy.ops.object.light_add(type="SUN")
cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); sc.collection.objects.link(cam); sc.camera = cam
cam.data.lens = 50
for i, az in enumerate([0, 45, 90, 180]):
    a = math.radians(az)
    d = size * 1.35
    cam.location = ctr + Vector((math.sin(a) * d, -math.cos(a) * d, size * 0.35))
    cam.rotation_euler = (ctr - cam.location).to_track_quat("-Z", "Y").to_euler()
    sc.render.filepath = f"{out}/{name}_v{i}.png"
    bpy.ops.render.render(write_still=True)
# normal orientation report (R-AST-04): closed mesh -> signed volume must be > 0; open surface -> report mean normal
import bmesh, json
rep = {}
for o in objs:
    b = bmesh.new(); b.from_mesh(o.data); b.transform(o.matrix_world)
    closed = not any(e.is_boundary for e in b.edges)
    vol = b.calc_volume(signed=True) if closed else None
    area = sum(f.calc_area() for f in b.faces) or 1
    nz = sum(f.normal.z * f.calc_area() for f in b.faces) / area
    rep[o.name] = {"closed": closed, "vol": vol, "mean_nz": round(nz, 3)}
    b.free()
json.dump(rep, open(f"{out}/{name}_normals.json", "w"), indent=1)
print("PREVIEW", name, [round(x, 3) for x in (mx - mn)])
