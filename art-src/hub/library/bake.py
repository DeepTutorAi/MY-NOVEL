# blender -b --factory-startup -P bake.py -- <job,job,...> [sample factor]: one picture per layer of the live scene.
# Lights are white here; the shader gives them their colour. Each job writes wip/b-<name>-{moon,candle,glow,alpha}.npy.
import sys, os, json, math, time
JOBS = sys.argv[sys.argv.index("--") + 1].split(","); K = float(sys.argv[sys.argv.index("--") + 2]) if len(sys.argv) > sys.argv.index("--") + 2 else 1.0
VIEW_OF = dict(dome="top", ledge="stage", vol0="stage", vol1="stage", vol2="stage", vol3="stage", table="mid", floor="end", front="end", far1="mid", far2="mid")
KIND = {VIEW_OF.get(j, "none") for j in JOBS}; assert len(KIND) == 1, KIND; V = KIND.pop()
here = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, here); argv = sys.argv; sys.argv = argv[:argv.index("--") + 1] + ["top" if V == "none" else V]
__file__ = os.path.join(here, "scene.py"); src = open(__file__, encoding="utf8").read().split("\nworld((.10")[0]
import lib
_lamp = lib.lamp
def white(kind, loc, watts, colour, group, *a, **k): return _lamp(kind, loc, watts, (1, 1, 1) if group != "glow" else colour, group, *a, **k)
lib.lamp = white; lib.SHINES["medal"] = "glow"
MOONC, CANDC = (.42, .62, 1), (1, .56, .22)
def untint(name, file, k, c):
    s = lib.NG(name); t = s.n("TexImage", _extension="EXTEND"); t.image = lib.img(os.path.join(lib.TEX, file)); s.put(t.inputs[0], s.attr("g").outputs["Vector"]); x = s.n("VectorMath", _operation="DIVIDE"); s.put(x.inputs[0], t.outputs[0]); x.inputs[1].default_value = c
    e = s.n("Emission"); s.put(e.inputs[0], x.outputs[0]); e.inputs[1].default_value = k; s.t.links.new(e.outputs[0], s.out.inputs[0]); return s.m
for n, f, k in (("skydome", "dome.png", .56), ("skymoon", "win-moon.png", 1), ("skystar", "win-star.png", 1)): lib.MAKE[n] = lambda nm, f=f, k=k: untint(nm, f, k, MOONC)
def flame(name):   # seen in mirrors only: the live scene draws its own
    s = lib.NG(name); q = s.n("SeparateXYZ"); s.put(q.inputs[0], s.attr("g").outputs["Vector"]); t = q.outputs[0]; e = s.n("Emission"); e.inputs[0].default_value = (1, .95, .9, 1); s.put(e.inputs[1], s.rng(t, 0, .35, 1.5, 22)); m = s.n("MixShader"); s.put(m.inputs[0], s.n("LightPath").outputs["Is Camera Ray"]); s.t.links.new(e.outputs[0], m.inputs[1]); s.t.links.new(s.n("BsdfTransparent").outputs[0], m.inputs[2]); s.t.links.new(m.outputs[0], s.out.inputs[0]); return s.m
def wax(name):
    s = lib.NG(name); q = s.n("SeparateColor"); s.put(q.inputs[0], s.attr("col").outputs["Color"]); t = s.math("POWER", q.outputs[0], 1.7); s.bsdf((.78, .66, .46), .42, 0, None, emit=(1, .84, .64), est=s.math("MULTIPLY", t, 2.4)); return s.m
lib.MAKE["medal"] = lambda n: lib.m_image(n, "medal9.png", glow="medal9-glow.png", glowk=1.0, rough=.35); lib.MAKE["flame"] = flame; lib.MAKE["wax"] = wax
exec(compile(src, "scene.py", "exec"), globals())
s = bpy.context.scene; s.render.film_transparent = True; s.cycles.film_transparent_glass = True

def pass_out(tag, w, h, spp):
    """like lib.render, with coverage and without the depth"""
    vl = s.view_layers[0]; s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = w, h, 100; s.cycles.samples = max(8, round(spp * K))
    have = {g.name for g in vl.lightgroups}; [vl.lightgroups.add(name=g) for g in GROUPS if g not in have]; vl.cycles.denoising_store_passes = True; s.cycles.use_denoising = False
    t = bpy.data.node_groups.new("c", "CompositorNodeTree"); s.compositing_node_group = t; r = t.nodes.new("CompositorNodeRLayers"); f = t.nodes.new("CompositorNodeOutputFile"); f.directory = WIP; f.file_name = "b-" + tag + "_"; f.format.media_type = "IMAGE"; f.format.file_format = "OPEN_EXR"; f.format.color_depth = "16"; f.format.color_mode = "RGB"
    for g in GROUPS:
        f.file_output_items.new("RGBA", g); d = t.nodes.new("CompositorNodeDenoise"); d.inputs["HDR"].default_value = True
        t.links.new(r.outputs["Combined_" + g], d.inputs["Image"]); t.links.new(r.outputs["Denoising Albedo"], d.inputs["Albedo"]); t.links.new(r.outputs["Denoising Normal"], d.inputs["Normal"]); t.links.new(d.outputs[0], f.inputs[g])
    f.file_output_items.new("RGBA", "alpha"); t.links.new(r.outputs["Alpha"], f.inputs["alpha"]); s.render.filepath = os.path.join(WIP, "b-" + tag + "_full"); t1 = time.time(); bpy.ops.render.render(write_still=False)
    for g in GROUPS + ("alpha",):
        c = sorted((x for x in os.listdir(WIP) if x.startswith("b-" + tag + "_") and x.endswith(".exr") and g in x), key=lambda x: os.path.getmtime(os.path.join(WIP, x))); p = os.path.join(WIP, c[-1]); im = bpy.data.images.load(p); im.colorspace_settings.name = "Non-Color"
        a = np.empty(len(im.pixels), np.float32); im.pixels.foreach_get(a); a = a.reshape(im.size[1], im.size[0], -1)[::-1, :, :3]; bpy.data.images.remove(im); np.save(os.path.join(WIP, f"b-{tag}-{g}.npy"), (a[..., :1] if g == "alpha" else a).astype(np.float16)); os.remove(p)
    print("DONE", tag, w, h, s.cycles.samples, round(time.time() - t1, 1), "s", flush=True)
def aim(x0, x1, y0, y1, eye, scale):
    """the draft's eye, framing these page pixels"""
    wm = (x1 - x0) / PX; cam.location = (0, -D, Z(eye)); cam.rotation_euler = (math.pi / 2, 0, 0); cd.type = "PERSP"; cd.sensor_fit = "HORIZONTAL"; cd.sensor_width = 36; cd.lens = 36 * D / wm; cd.shift_x = ((x0 + x1) / 2 - 768) / (x1 - x0); cd.shift_y = (Z((y0 + y1) / 2) - Z(eye)) / wm; return round((x1 - x0) * scale), round((y1 - y0) * scale)
def show(*names):
    """only these collections reach the eye; the rest still casts light, shadow and reflections"""
    for c in bpy.data.collections:
        for o in c.objects:
            if o.type == "MESH": o.visible_camera = c.name in names or o.name in names
def candles(tag, extra=()):
    json.dump([[*page(x, y, z), p] for x, y, z, p in props.CANDLES], open(os.path.join(WIP, f"b-{tag}.json"), "w"))
def page(x, y, z): k = D / (D + y); e = cam.location.z; return x * k * PX + 768, FLOOR - (e + (z - e) * k) * PX, k
def lights_on():
    for x, y, z, p in props.CANDLES: lamp("POINT", (x, y - .012, z), 3.2 * p, (1, 1, 1), "candle", .012)
world((1, 1, 1), .028)

# --- the layers that stand in the page column, seen by the draft's own eye
if V != "none":
    if V in ("top", "stage"): lo, hi = Z(1000), Z(-40) * 1.6; SCROLL = 0
    if JOBS[0].startswith("far"): lo, hi = -1, 3 * STOREY + .5
    gutters(); far()
    if V in ("top", "stage"): topwall(); dome(); stage()
    if V == "mid" and not JOBS[0].startswith("far"): mid()
    if V == "end": floor()
    lights_on()
SKY = [o.name for o in bpy.data.objects if o.name.startswith("dome-sky")]
for j in JOBS:
    if j == "dome":
        show("dome", "far", "far-candles", "dome-band"); [setattr(bpy.data.objects[n], "hide_render", True) for n in SKY]
        for o in bpy.data.collections["armillary"].objects: o.visible_camera = o.name.startswith("dome-band")
        w, h = aim(768 - 546, 768 + 546, 0, 930, 460, 1.25); pass_out(j, w, h, 110); candles(j)
    if j == "ledge" or j.startswith("vol"):
        w, h = aim(768 - 556, 768 + 556, 400, 656, 460, 1.5); show("strip-stage") if j == "ledge" else show(f"volume{j[3]}"); pass_out(j, w, h, 150 if j == "ledge" else 110); candles(j)
    if j == "table": w, h = aim(768 - 556, 768 + 556, 1770, 2090, EYE, 1.5); show("strip-mid"); pass_out(j, w, h, 170); candles(j)
    if j == "floor": w, h = aim(768 - 546, 768 + 546, 2596, 3038, EYE, 1.5); show("floor", "strip-ground", "far", "far-candles"); pass_out(j, w, h, 110); candles(j)
    if j == "front": w, h = aim(768 - 1300, 768 + 1300, 2916, 3038, EYE, 1.0); show("floor"); pass_out(j, w, h, 110)
    if j in ("far1", "far2"):   # one storey of the far wall, repeated down the page; a longer lens keeps its floors level
        k = int(j[-1]); kpx = PX * D / (D + 5.54); z0, z1 = k * STOREY - .05, (k + 1) * STOREY - .05; dist = 20.0; show("far", "far-candles")
        cam.location = (0, -dist, (z0 + z1) / 2); cd.sensor_fit = "HORIZONTAL"; cd.sensor_width = 36; wm = 1092 / kpx; cd.lens = 36 * (dist + 5.54) / wm; cd.shift_x = cd.shift_y = 0; cd.dof.use_dof = False; w, h = 1092, round((z1 - z0) * kpx); pass_out(j, w, h, 150)
        json.dump([[.5 + x * (dist + 5.54) / (dist + y) / wm, .5 - (z - cam.location.z) * (dist + 5.54) / (dist + y) / (wm * h / w), p] for x, y, z, p in props.CANDLES], open(os.path.join(WIP, f"b-{j}.json"), "w"))
print("ALL", round(time.time() - t0, 1), "s")
