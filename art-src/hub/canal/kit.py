# Light-channel plates: one object, three separately lit renders, packed as sqrt(R moon, G warm, B inner) + coverage.
import bpy, json, math, os, sys
import numpy as np
from mathutils import Vector

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "out"); os.makedirs(OUT, exist_ok=True)

def reset(samples=96):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    p = bpy.context.preferences.addons["cycles"].preferences
    p.compute_device_type = "OPTIX"; p.refresh_devices()
    for d in p.devices: d.use = d.type == "OPTIX"
    c = s.cycles
    c.device = "GPU"; c.samples = samples; c.use_adaptive_sampling = True; c.adaptive_threshold = 0.03
    c.use_denoising = True; c.denoiser = "OPENIMAGEDENOISE"
    c.max_bounces = 6; c.transparent_max_bounces = 16; c.sample_clamp_indirect = 4
    s.render.film_transparent = True
    s.view_settings.view_transform = "Raw"
    s.world = bpy.data.worlds.new("w"); s.world.use_nodes = True
    s.world.node_tree.nodes["Background"].inputs[1].default_value = 0
    return s

def world(strength):
    bpy.context.scene.world.node_tree.nodes["Background"].inputs[1].default_value = strength

def material(name, albedo, rough=0.7, translucency=0.0, noise=None, spec=0.3):
    m = bpy.data.materials.new(name); m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    b = n["Principled BSDF"]
    b.inputs["Base Color"].default_value = (albedo,) * 3 + (1,)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Specular IOR Level"].default_value = spec
    if noise:
        scale, stretch, lo, hi = noise
        co = n.new("ShaderNodeTexCoord"); mp = n.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = stretch
        t = n.new("ShaderNodeTexNoise"); t.inputs["Scale"].default_value = scale; t.inputs["Detail"].default_value = 8
        r = n.new("ShaderNodeMapRange"); r.inputs["To Min"].default_value = lo; r.inputs["To Max"].default_value = hi
        r.inputs["From Min"].default_value = .3; r.inputs["From Max"].default_value = .7
        l.new(co.outputs["Object"], mp.inputs[0]); l.new(mp.outputs[0], t.inputs[0]); l.new(t.outputs[0], r.inputs[0]); l.new(r.outputs[0], b.inputs["Base Color"])
        bump = n.new("ShaderNodeBump"); bump.inputs["Strength"].default_value = .5; bump.inputs["Distance"].default_value = .02
        l.new(t.outputs[0], bump.inputs["Height"]); l.new(bump.outputs[0], b.inputs["Normal"])
    if translucency:
        t = n.new("ShaderNodeBsdfTranslucent"); t.inputs[0].default_value = (albedo * 1.3,) * 3 + (1,)
        mix = n.new("ShaderNodeMixShader"); mix.inputs[0].default_value = translucency
        l.new(b.outputs[0], mix.inputs[1]); l.new(t.outputs[0], mix.inputs[2]); l.new(mix.outputs[0], n["Material Output"].inputs[0])
    return m

def mesh(name, verts, faces, mat, smooth=False):
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.update()
    if smooth: me.shade_smooth()
    ob = bpy.data.objects.new(name, me); ob.data.materials.append(mat); bpy.context.collection.objects.link(ob)
    return ob

def camera(w, h, ground, px, y=-60):
    s = bpy.context.scene
    cd = bpy.data.cameras.new("c"); cd.type = "ORTHO"; cd.ortho_scale = max(w, h); cd.clip_end = 200
    c = bpy.data.objects.new("c", cd); bpy.context.collection.objects.link(c); s.camera = c
    c.location = (0, y, h * (0.5 - ground)); c.rotation_euler = (math.pi / 2, 0, 0)
    s.render.resolution_y = px; s.render.resolution_x = round(px * w / h); s.render.resolution_percentage = 100
    return c

def sun(direction, strength, angle=1.5):
    d = bpy.data.lights.new("sun", "SUN"); d.energy = strength; d.angle = math.radians(angle)
    o = bpy.data.objects.new("sun", d); bpy.context.collection.objects.link(o)
    o.rotation_euler = Vector(direction).to_track_quat("-Z", "Y").to_euler(); return o

def area(loc, target, size, watts):
    d = bpy.data.lights.new("area", "AREA"); d.energy = watts; d.size = size
    o = bpy.data.objects.new("area", d); bpy.context.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler(); o.visible_camera = False; return o

def point(loc, watts, radius=.05):
    d = bpy.data.lights.new("pt", "POINT"); d.energy = watts; d.shadow_soft_size = radius
    o = bpy.data.objects.new("pt", d); bpy.context.collection.objects.link(o); o.location = loc; o.visible_camera = False; return o

def render(path):
    s = bpy.context.scene
    s.render.image_settings.file_format = "OPEN_EXR"; s.render.image_settings.color_mode = "RGBA"; s.render.image_settings.color_depth = "16"
    s.render.filepath = path; bpy.ops.render.render(write_still=True)
    im = bpy.data.images.load(path + (".exr" if not path.endswith(".exr") else "")); im.colorspace_settings.name = "Non-Color"
    a = np.empty(len(im.pixels), np.float32); im.pixels.foreach_get(a); w, h = im.size
    a = a.reshape(h, w, 4); bpy.data.images.remove(im); return a

def dilate(rgb, a, steps=24):
    rgb = rgb.copy(); known = a > .02
    for _ in range(steps):
        if known.all(): break
        s = np.zeros_like(rgb); n = np.zeros(a.shape, np.float32)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
            k = np.roll(known, (dy, dx), (0, 1)); s += np.roll(rgb, (dy, dx), (0, 1)) * k[..., None]; n += k
        new = (~known) & (n > 0); rgb[new] = s[new] / n[new][:, None]; known |= new
    return rgb

def save_png(path, arr):
    h, w = arr.shape[:2]
    im = bpy.data.images.new("o", w, h, alpha=True, float_buffer=False); im.colorspace_settings.name = "Non-Color"; im.alpha_mode = "STRAIGHT"
    im.pixels.foreach_set(np.clip(arr, 0, 1).astype(np.float32).ravel()); im.filepath_raw = path; im.file_format = "PNG"; im.save(); bpy.data.images.remove(im)

def plate(name, w, h, ground, px, rigs, points=(), gain=(None, None, None), fade=0):
    """rigs: three functions, each adds its lights and returns them."""
    camera(w, h, ground, px); ch = []; cov = None
    for i, rig in enumerate(rigs):
        world(0); lights = rig() or []
        a = render(os.path.join(OUT, f"{name}-{i}")); cov = a[..., 3] if cov is None else cov
        lum = a[..., :3].mean(-1) / np.maximum(a[..., 3], 1e-3)
        for o in lights: bpy.data.objects.remove(o, do_unlink=True)
        inside = lum[a[..., 3] > .5]
        top = gain[i] or (np.percentile(inside, 99.2) if inside.size else 1); ch.append(np.clip(lum / max(top, 1e-6), 0, 1))
    if fade: e = np.linspace(0, 1, cov.shape[1]); e = np.clip(np.minimum(e, 1 - e) / fade, 0, 1); cov = cov * (e * e * (3 - 2 * e))[None, :]
    rgb = dilate(np.stack(ch, -1), cov); out = np.dstack([np.sqrt(rgb), cov]); save_png(os.path.join(OUT, name + ".png"), out)
    # Night preview, only for judging the plate by eye.
    c = rgb[..., :1] * np.array([.20, .30, .42]) * .55 + rgb[..., 1:2] * np.array([1, .58, .26]) * .30 + rgb[..., 2:3] * np.array([.70, .95, .32]) * .55
    sky = np.linspace(1, 0, c.shape[0])[:, None, None] * np.array([.030, .060, .075]) + np.array([.010, .020, .040])
    c = c * cov[..., None] + sky[::1] * (1 - cov[..., None]); c = 1 - np.exp(-c * 1.9)
    save_png(os.path.join(OUT, name + "-preview.png"), np.dstack([np.power(np.clip(c, 0, 1), 1 / 2.2), np.ones(cov.shape)]))
    json.dump({"file": name + ".avif", "w": w, "h": h, "ground": ground, "points": [[round(float(v), 3) for v in p] for p in points]}, open(os.path.join(OUT, name + ".json"), "w"))
    print("PLATE", name, out.shape, "coverage", round(float(cov.mean()), 3))
