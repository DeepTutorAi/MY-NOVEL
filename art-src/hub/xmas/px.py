# Kit for the pixel places: real 3D built by script, rendered at the size of the art itself, one light at a time.
# One sample position per pixel keeps every edge hard; many light samples keep the light soft.
import bpy, math, os, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "../library"))
import lib
from lib import MB, T, Rx, Ry, Rz, S, R, NG, lamp, coll, MAKE, mat
from mathutils import Vector, Matrix
lib.WIP = WIP = os.path.join(HERE, "wip"); lib.TEX = TEX = os.path.join(HERE, "tex"); lib.SHINES = {}
_box = MB.box
def _plainbox(self, *a, **k): k['tint'] = 0; return _box(self, *a, **k)
MB.box = _plainbox
LIGHTS = ["fire1", "fire2", "fire3", "moon", "sky", "fairya", "fairyb"]

def start():
    s = lib.setup(); s.world.lightgroup = "sky"; c = s.cycles; c.pixel_filter_type = "BOX"; c.filter_width = .01; c.sample_clamp_indirect = 6; c.max_bounces = 6; c.diffuse_bounces = 4; c.blur_glossy = 1; s.render.film_transparent = True; return s

# --- materials whose detail is never finer than the art's pixels
def tint(s, k, lo, hi): x = s.n("VectorMath", _operation="SCALE"); s.put(x.inputs[0], s.attr("col").outputs["Color"]); s.put(x.inputs[3], s.rng(k, .32, .68, lo, hi)); return x.outputs[0]
def m_flat(name, var=0, scale=9, rough=.9, metal=0, dust=0):
    s = NG(name); s.bsdf(s.attr('col').outputs['Color'], .9, 0, spec=0); return s.m
def m_flat_old(name, var=.16, scale=9, rough=.9, metal=0, dust=0):
    s = NG(name); g = s.attr("g").outputs["Vector"]; a = s.noise(g, scale, 2, .5); c = tint(s, a, 1 - var, 1 + var); s.bsdf(s.mix(s.dust(dust), c, (.55, .62, .74)) if dust else c, rough, metal, spec=.3); return s.m
def m_brick(name, w, h, joint, c1, c2, mortar, soot=0.0):
    """courses on g.xy in metres"""
    s = NG(name); g = s.attr("g").outputs["Vector"]; b = s.n("TexBrick", _offset=.5); s.put(b.inputs["Vector"], g); b.inputs["Scale"].default_value = 1; b.inputs["Brick Width"].default_value = w; b.inputs["Row Height"].default_value = h; b.inputs["Mortar Size"].default_value = joint; b.inputs["Mortar Smooth"].default_value = 0; b.inputs["Bias"].default_value = 0
    for k, v in (("Color1", c1), ("Color2", c2), ("Mortar", mortar)): b.inputs[k].default_value = (*v, 1)
    a = s.noise(g, 1.3, 3, .6); q = s.n("VectorMath", _operation="SCALE"); s.put(q.inputs[0], b.outputs["Color"]); s.put(q.inputs[3], s.rng(a, .3, .7, .62, 1.3)); col = q.outputs[0]
    if soot: z = s.n("SeparateXYZ"); s.put(z.inputs[0], s.n("NewGeometry").outputs["Position"]); col = s.mix(s.math("MULTIPLY", s.rng(z.outputs[2], 1.9, 3.4, 0, soot), s.rng(a, .3, .6, .5, 1), clamp=True), col, (.022, .018, .02))
    s.bsdf(col, .9, 0, s.math("SUBTRACT", 1, b.outputs["Fac"]), .02, .8, .2); return s.m
def m_snow(name):
    s = NG(name); a = s.noise(s.n("NewGeometry").outputs["Position"], 2.2, 3, .5); s.bsdf(s.mix(s.rng(a, .3, .7, 0, 1), (.62, .70, .84), (.90, .93, .97)), .85, spec=.2); return s.m
def m_picture(name, file, rough=.9):
    s = NG(name); g = s.attr("g").outputs["Vector"]; t = s.n("TexImage", _extension="EXTEND", _interpolation="Closest"); t.image = lib.img(os.path.join(TEX, file)); s.put(t.inputs[0], g); s.bsdf(t.outputs[0], rough, spec=.2); return s.m
def m_decal(name, file, col, rough=.95):
    """a drawing on whatever is behind it: the picture's grey is its coverage"""
    s = NG(name); g = s.attr("g").outputs["Vector"]; t = s.n("TexImage", _extension="CLIP", _interpolation="Closest"); t.image = lib.img(os.path.join(TEX, file), True); s.put(t.inputs[0], g); b = s.bsdf(col, rough, spec=.1); s.put(b.inputs["Alpha"], t.outputs[0]); return s.m
def m_glow(name, k):
    s = NG(name); e = s.n("Emission"); s.put(e.inputs[0], s.attr("col").outputs["Color"]); e.inputs[1].default_value = k; s.t.links.new(e.outputs[0], s.out.inputs[0]); return s.m
def m_ice(name): s = NG(name); s.bsdf((.40, .52, .66), .18, spec=.8); return s.m
def m_puddle(name): s = NG(name); s.bsdf((.012, .014, .02), .06, spec=.7); return s.m
MAKE.update({"flat": m_flat, "rough": lambda n: m_flat(n, .34, 5), "fur": lambda n: m_flat(n, .22, 16), "wood": lambda n: m_flat(n, .3, 7), "steel": lambda n: m_flat(n, .3, 6, .45, .55), "rust": lambda n: m_flat(n, .5, 7, .8, .25), "snow": m_snow, "ice": m_ice, "puddle": m_puddle})

def blob(name, parts, voxel=.014, smooth=6, col=(.5, .4, .3), material="fur", c=None, paint=None):
    """soft body out of balls and capsules, melted together: parts are (from, to, r0, r1)"""
    mb = MB()
    for a, b, r0, r1 in parts:
        a, b = np.array(a, float), np.array(b, float); d = np.linalg.norm(b - a); n = max(2, int(d / (min(r0, r1) * .35)) + 1) if d > 1e-6 else 1
        for i in range(n): t = i / max(1, n - 1); r = r0 + (r1 - r0) * t; mb.lathe([(r * math.sin(q), -r * math.cos(q)) for q in np.linspace(0, math.pi, 11)], T(*(a + (b - a) * t)), "flat", (1, 1, 1), 16)
    ob = mb.obj(name, c)[0]; bpy.context.view_layer.objects.active = ob; ob.select_set(True)
    m = ob.modifiers.new("r", "REMESH"); m.mode = "VOXEL"; m.voxel_size = voxel; m2 = ob.modifiers.new("s", "SMOOTH"); m2.iterations = smooth; m2.factor = .5
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg)); old = ob.data; ob.modifiers.clear(); ob.data = me; bpy.data.meshes.remove(old)
    v = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get("co", v); v = v.reshape(-1, 3)
    for an in ("g", "col", "w"):
        if an in me.attributes: me.attributes.remove(me.attributes[an])
    me.attributes.new("g", "FLOAT_VECTOR", "POINT").data.foreach_set("vector", v.ravel()); cc = np.ones((len(v), 4), np.float32); cc[:, :3] = col
    if paint: cc[:, :3] = paint(v, cc[:, :3])
    me.attributes.new("col", "FLOAT_COLOR", "POINT").data.foreach_set("color", cc.ravel()); me.materials.clear(); me.materials.append(mat(material)); me.shade_smooth(); ob.select_set(False); return ob

def cloth(name, origin, sx, sy, nx, ny, colliders, material, frames=70, c=None, thick=.018, stiff=12, pins=None):
    """a cloth let fall over what is there; g holds its own 0..1 coordinates"""
    mb = MB(); mb.surf(lambda u, v: (origin[0] + (u - .5) * sx, origin[1] + (v - .5) * sy, origin[2]), nx, ny, None, material, (1, 1, 1), uv=True); ob = mb.obj(name, c)[0]; ob.data.materials.clear(); ob.data.materials.append(material if not isinstance(material, str) else mat(material))
    for k in colliders:
        if "Collision" not in k.modifiers: k.modifiers.new("Collision", "COLLISION"); k.collision.thickness_outer = .012; k.collision.cloth_friction = 12
    m = ob.modifiers.new("c", "CLOTH"); q = m.settings; q.quality = 8; q.mass = .35; q.tension_stiffness = stiff; q.compression_stiffness = stiff; q.shear_stiffness = 4; q.bending_stiffness = .6; q.air_damping = 2; m.collision_settings.distance_min = .012; m.collision_settings.use_self_collision = True; m.collision_settings.self_distance_min = .012; m.point_cache.frame_start = 1; m.point_cache.frame_end = frames
    s = bpy.context.scene; s.frame_start, s.frame_end = 1, frames
    for f in range(1, frames + 1): s.frame_set(f)
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg); ob.modifiers.clear(); ob.data = me
    a = ob.modifiers.new("t", "SOLIDIFY"); a.thickness = thick; a.offset = 1; me.shade_smooth(); return ob

def camera(px_per_tan, w, h, horizon, loc, yaw=0):
    d = bpy.data.cameras.new("cam"); d.sensor_fit = "HORIZONTAL"; d.sensor_width = 36; d.lens = 36 * px_per_tan / w; d.shift_y = (horizon - h / 2) / w; d.clip_end = 400; o = bpy.data.objects.new("cam", d); bpy.context.scene.collection.objects.link(o); o.location = loc; o.rotation_euler = (math.pi / 2, 0, math.radians(yaw)); bpy.context.scene.camera = o; return o

def render(tag, w, h, samples, show, lights=LIGHTS):
    """light of the whole place on the collections named in `show`; the others still cast shadow and glow. -> wip/<tag>.npz"""
    s = bpy.context.scene; vl = s.view_layers[0]; s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = w, h, 100; s.cycles.samples = samples; s.cycles.adaptive_threshold = .008
    for c in bpy.data.collections:
        if c.name == "lights": continue
        for o in c.objects: o.visible_camera = c.name in show
    have = {g.name for g in vl.lightgroups}
    for g in lights:
        if g not in have: vl.lightgroups.add(name=g)
    vl.use_pass_z = vl.use_pass_normal = vl.use_pass_object_index = vl.use_pass_diffuse_color = True; vl.cycles.denoising_store_passes = True; s.cycles.use_denoising = False
    t = bpy.data.node_groups.new("c", "CompositorNodeTree"); s.compositing_node_group = t; r = t.nodes.new("CompositorNodeRLayers"); f = t.nodes.new("CompositorNodeOutputFile")
    f.directory = WIP; f.file_name = tag + "_"; f.format.media_type = "IMAGE"; f.format.file_format = "OPEN_EXR"; f.format.color_depth = "32"; f.format.color_mode = "RGBA"; out = {}
    for g in lights: out[g] = r.outputs["Combined_" + g]
    out.update(zz=r.outputs["Depth"], nn=r.outputs["Normal"], ii=r.outputs["Object Index"], aa=r.outputs["Diffuse Color"], cov=r.outputs["Alpha"])
    for k, sock in out.items():
        f.file_output_items.new("RGBA", k)
        if k in lights: d = t.nodes.new("CompositorNodeDenoise"); d.inputs["HDR"].default_value = True; t.links.new(sock, d.inputs["Image"]); t.links.new(r.outputs["Denoising Albedo"], d.inputs["Albedo"]); t.links.new(r.outputs["Denoising Normal"], d.inputs["Normal"]); sock = d.outputs[0]
        t.links.new(sock, f.inputs[k])
    bpy.ops.render.render(write_still=False); res = {}
    for k in out:
        c = sorted((x for x in os.listdir(WIP) if x.startswith(tag + "_" + k) and x.endswith(".exr")), key=lambda x: os.path.getmtime(os.path.join(WIP, x)))
        if not c: print("MISSING", k, [x for x in os.listdir(WIP) if x.startswith(tag)][:12]); continue
        p = os.path.join(WIP, c[-1]); im = bpy.data.images.load(p); im.colorspace_settings.name = "Non-Color"; a = np.empty(len(im.pixels), np.float32); im.pixels.foreach_get(a); a = a.reshape(im.size[1], im.size[0], -1)[::-1]; bpy.data.images.remove(im); os.remove(p); res[k] = a[..., :1] if k in ("zz", "ii", "cov") else a[..., :3]
    np.savez(os.path.join(WIP, tag + ".npz"), **res); print("DONE", tag, w, h, samples, flush=True)

def m_course(name, w, h, joint, col, off=.5):
    """a wall whose bricks are told apart: AOV 'brick' holds a number per brick, 'joint' the gaps"""
    s = NG(name); g = s.attr("g").outputs["Vector"]; b = s.n("TexBrick", _offset=off); s.put(b.inputs["Vector"], g); b.inputs["Scale"].default_value = 1; b.inputs["Brick Width"].default_value = w; b.inputs["Row Height"].default_value = h; b.inputs["Mortar Size"].default_value = joint; b.inputs["Mortar Smooth"].default_value = 0; b.inputs["Bias"].default_value = 0
    b.inputs["Color1"].default_value = (0, 0, 0, 1); b.inputs["Color2"].default_value = (1, 1, 1, 1); b.inputs["Mortar"].default_value = (0, 0, 0, 1); s.bsdf(col, .9, spec=0)
    for n, k in (("brick", "Color"), ("joint", "Fac")): o = s.n("OutputAOV", _aov_name=n); q = s.n("SeparateColor") if k == "Color" else None; (s.put(q.inputs[0], b.outputs[k]), s.put(o.inputs["Value"], q.outputs[0])) if q else s.put(o.inputs["Value"], b.outputs[k])
    return s.m
def _read(tag, k, one):
    c = sorted((x for x in os.listdir(WIP) if x.startswith(tag + "_" + k) and x.endswith(".exr")), key=lambda x: os.path.getmtime(os.path.join(WIP, x))); p = os.path.join(WIP, c[-1]); im = bpy.data.images.load(p); im.colorspace_settings.name = "Non-Color"; a = np.empty(len(im.pixels), np.float32); im.pixels.foreach_get(a); a = a.reshape(im.size[1], im.size[0], -1)[::-1]; bpy.data.images.remove(im); os.remove(p); return a[..., 0] if one else a[..., :3]
def _files(tag, r, socks, denoise=()):
    s = bpy.context.scene; t = s.compositing_node_group = bpy.data.node_groups.new("c", "CompositorNodeTree"); r = t.nodes.new("CompositorNodeRLayers"); f = t.nodes.new("CompositorNodeOutputFile"); f.directory = WIP; f.file_name = tag + "_"; f.format.media_type = "IMAGE"; f.format.file_format = "OPEN_EXR"; f.format.color_depth = "32"; f.format.color_mode = "RGBA"
    for k, n in socks.items():
        f.file_output_items.new("RGBA", k); q = r.outputs[n]
        if k in denoise: d = t.nodes.new("CompositorNodeDenoise"); d.inputs["HDR"].default_value = True; t.links.new(q, d.inputs["Image"]); t.links.new(r.outputs["Denoising Albedo"], d.inputs["Albedo"]); t.links.new(r.outputs["Denoising Normal"], d.inputs["Normal"]); q = d.outputs[0]
        t.links.new(q, f.inputs[k])
CLAY = None
def survey(tag, w, h, samples, show, lights, box=None):
    """what a painter needs to know of a place: which part each pixel is, and how strongly each light falls on it. -> wip/<tag>.npz"""
    global CLAY; s = bpy.context.scene; vl = s.view_layers[0]; q = s.render; q.resolution_x, q.resolution_y, q.resolution_percentage = w, h, 100; q.use_border = bool(box)
    if box: q.border_min_x, q.border_max_x, q.border_min_y, q.border_max_y = box[0] / w, box[2] / w, 1 - box[3] / h, 1 - box[1] / h
    for c in bpy.data.collections:
        if c.name == "lights": continue
        for o in c.objects: o.visible_camera = c.name in show
    if CLAY is None: c = NG("clay"); c.bsdf((.5, .5, .5), .9, spec=0); CLAY = c.m
    for i, m in enumerate(bpy.data.materials): m.pass_index = i + 1
    for a in ("brick", "joint"):
        if a not in [v.name for v in vl.aovs]: n = vl.aovs.add(); n.name = a; n.type = "VALUE"
    for g in lights:
        if g not in {x.name for x in vl.lightgroups}: vl.lightgroups.add(name=g)
    vl.use_pass_z = vl.use_pass_normal = vl.use_pass_object_index = vl.use_pass_material_index = vl.use_pass_diffuse_color = vl.use_pass_emit = True; vl.cycles.denoising_store_passes = True; s.cycles.use_denoising = False; res = {}
    vl.material_override = None; s.cycles.samples = 1; s.cycles.use_adaptive_sampling = False; A = {"alb": "Diffuse Color", "emi": "Emission", "mat": "Material Index", "cov": "Alpha", "brk": "brick", "jnt": "joint", "dep": "Depth", "nor": "Normal"}; _files(tag, None, A); bpy.ops.render.render(write_still=False)
    for k in A: res[k] = _read(tag, k, k in ("mat", "cov", "brk", "jnt", "dep"))
    vl.material_override = CLAY; s.cycles.samples = samples; s.cycles.use_adaptive_sampling = True; s.cycles.adaptive_threshold = .01; B = {"L" + g: "Combined_" + g for g in lights}; _files(tag, None, B, B); bpy.ops.render.render(write_still=False); vl.material_override = None
    for k in B: res[k] = _read(tag, k, False).mean(-1)
    res["names"] = np.array([m.name for m in bpy.data.materials]); np.savez(os.path.join(WIP, tag + ".npz"), **res); print("DONE", tag, flush=True)
