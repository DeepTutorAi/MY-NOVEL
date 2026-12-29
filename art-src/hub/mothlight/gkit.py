# Garden plates: one plant or thing per picture, rendered once under white light and split into shares:
# back (moon from behind: rims and light through leaves), left, right, front (or "own" for things that glow).
# out/<name>-l.png holds sqrt(back, left, right) + coverage, out/<name>-c.png holds hue + sqrt(front or own).
import bpy, json, math, os, sys, time
import numpy as np
from mathutils import Vector
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, "out"); WIP = os.path.join(HERE, "wip"); [os.makedirs(d, exist_ok=True) for d in (OUT, WIP)]
GROUPS = ("back", "left", "right", "front")
RNG = np.random.default_rng

def reset(spp):
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = "CYCLES"
    p = bpy.context.preferences.addons["cycles"].preferences; p.compute_device_type = "OPTIX"; p.refresh_devices()
    for d in p.devices: d.use = d.type == "OPTIX"
    c = s.cycles; c.device = "GPU"; c.samples = spp; c.use_adaptive_sampling = True; c.adaptive_threshold = .02; c.max_bounces = 6
    c.transparent_max_bounces = 12; c.sample_clamp_indirect = 3; c.use_denoising = False; s.render.film_transparent = True
    s.view_settings.view_transform = "Raw"; w = bpy.data.worlds.new("w"); s.world = w; w.use_nodes = True
    b = w.node_tree.nodes["Background"]; b.inputs[0].default_value = (1, 1, 1, 1); b.inputs[1].default_value = .10; w.lightgroup = "back"
    return s

# --- geometry -----------------------------------------------------------------------------------------------------
def unit(v): return v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-9)
def _field(seed, n=512, slope=1.5):
    k = np.hypot(*np.meshgrid(np.fft.fftfreq(n) * n, np.fft.fftfreq(n) * n)); a = np.where((k >= 3) & (k < 150), 1 / np.maximum(k, 1) ** slope, 0); f = np.real(np.fft.ifft2(a * np.exp(2j * np.pi * RNG(seed).random((n, n))))); f = (f - f.mean()) / f.std(); return np.clip(.5 + f * .2, 0, 1)
FIELD = (_field(1), _field(2), _field(3, slope=1.15))
def field(i, u, v):
    """smooth tileable noise 0..1; u and v in tiles"""
    n = 512; x, y = np.asarray(u) % 1 * n, np.asarray(v) % 1 * n; a, b = x.astype(int) % n, y.astype(int) % n; f, g = x - np.floor(x), y - np.floor(y); T = FIELD[i]; c, d = (a + 1) % n, (b + 1) % n; return (T[b, a] * (1 - f) + T[b, c] * f) * (1 - g) + (T[d, a] * (1 - f) + T[d, c] * f) * g
class Geo:
    def __init__(s): s.v, s.c, s.f, s.n = [], [], [], 0
    def add(s, v, f, c):
        v = np.asarray(v, np.float32).reshape(-1, 3); c = np.broadcast_to(np.asarray(c, np.float32), v.shape); s.v.append(v); s.c.append(c); s.f.append(np.asarray(f, np.int32) + s.n); s.n += len(v)
    def tube(s, pts, rad, sides, col, lump=0, r=None):
        pts = np.asarray(pts, float); rad = np.broadcast_to(np.asarray(rad, float), (len(pts),)); d = unit(np.gradient(pts, axis=0)); a = unit(np.cross(d, [.31, .9, .2])); b = np.cross(d, a)
        t = np.linspace(0, 2 * np.pi, sides, endpoint=False); k = rad[:, None] * (1 + (0 if not lump else lump * r.normal(0, 1, (1, sides)) + lump * .6 * r.normal(0, 1, (len(pts), sides))))
        v = pts[:, None] + k[..., None] * (np.cos(t)[None, :, None] * a[:, None] + np.sin(t)[None, :, None] * b[:, None]); i, j = np.meshgrid(np.arange(len(pts) - 1), np.arange(sides), indexing="ij"); q = i * sides; n = (j + 1) % sides
        s.add(v, np.stack([q + j, q + n, q + sides + n, q + sides + j], -1).reshape(-1, 4), col)
    def limb(s, pts, rad, col, seed=0, rough=.075, sides=None):
        """old wood: a tube with furrows that run along it and split round knots"""
        pts = np.asarray(pts, float); rad = np.broadcast_to(np.asarray(rad, float), (len(pts),)); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1))]); R = rad.max(); n = int(np.clip(L[-1] / max(.012, R * .06), 12, 420)); q = np.linspace(0, L[-1], n); P = np.stack([np.interp(q, L, pts[:, i]) for i in range(3)], -1); rr = np.interp(q, L, rad); m = sides or int(np.clip(R * 2 * math.pi / .014, 10, 150))
        d = unit(np.gradient(P, axis=0)); a = np.zeros_like(P); a[0] = unit(np.cross(d[0], [.31, .9, .2]))
        for i in range(1, n): a[i] = unit(a[i - 1] - d[i] * (a[i - 1] @ d[i]))
        b = np.cross(d, a); t = np.linspace(0, 2 * np.pi, m, endpoint=False); u = np.round(max(1, R * 2 * math.pi / .55)) * t / (2 * np.pi) + seed * .37; v = q / 2.6 + seed * .61; U, V = np.meshgrid(u, v); w = (field(0, U * .5, V * 1.7) - .5) * .30; f = field(2, U * 1.0 + w, V * .42); ridge = 1 - np.abs(2 * f - 1) ** .75; big = field(1, U * .33, V * .8) - .5
        h = (ridge - .55) * rough * np.minimum(1, rr / .05)[:, None] + big * .34 * np.minimum(1, rr / .05)[:, None]; k = rr[:, None] * (1 + h); vv = P[:, None] + k[..., None] * (np.cos(t)[None, :, None] * a[:, None] + np.sin(t)[None, :, None] * b[:, None]); i, j = np.meshgrid(np.arange(n - 1), np.arange(m), indexing="ij"); o = i * m; e = (j + 1) % m
        c = np.asarray(col)[None, None] * (.42 + 1.0 * ridge ** 1.6)[..., None] * (.8 + .5 * field(1, U * 1.3, V * 2.1))[..., None]; s.add(vv, np.stack([o + j, o + e, o + m + e, o + m + j], -1).reshape(-1, 4), c.reshape(-1, 3)); return P, rr
    def blades(s, base, along, up, length, width, prof, col, droop=0., fold=.25, curl=0., tipcol=None):
        """N leaves at once: a strip with a midrib. prof: half widths from foot to tip; along, up: directions; droop pulls down, curl bends toward up."""
        base = np.asarray(base, float); n = len(base); L = np.broadcast_to(np.asarray(length, float), (n,)); W = np.broadcast_to(np.asarray(width, float), (n,)); D = np.broadcast_to(np.asarray(droop, float), (n,)); C = np.broadcast_to(np.asarray(curl, float), (n,))
        along = unit(np.broadcast_to(np.asarray(along, float), (n, 3))); up = np.broadcast_to(np.asarray(up, float), (n, 3)); side = unit(np.cross(along, up)); up = unit(np.cross(side, along)); k = len(prof) - 1; p = base.copy(); d = along.copy(); rows = []
        for i, w in enumerate(prof):
            nn = np.cross(side, d); h = (W * w)[:, None]; rows.append(np.stack([p - side * h + nn * h * fold, p, p + side * h + nn * h * fold], 1))
            d = unit(d + (np.array([0, 0, -1.]) * D[:, None] + nn * C[:, None]) / k); p = p + d * (L / k)[:, None]
        v = np.stack(rows, 1); m = 3; idx = np.arange(n)[:, None, None] * (k + 1) * m + np.arange(k)[None, :, None] * m + np.arange(2)[None, None, :]
        col = np.broadcast_to(np.asarray(col, np.float32), (n, 3)); tip = col if tipcol is None else np.broadcast_to(np.asarray(tipcol, np.float32), (n, 3)); g = np.linspace(0, 1, k + 1)[None, :, None, None]
        s.add(v, np.stack([idx, idx + 1, idx + 1 + m, idx + m], -1).reshape(-1, 4), np.broadcast_to(col[:, None, None] * (1 - g) + tip[:, None, None] * g, v.shape).reshape(-1, 3))
        return v[:, -1, 1]
    def build(s, name, mat, smooth=True, at=(0, 0, 0)):
        V, C, F = np.concatenate(s.v), np.concatenate(s.c), np.concatenate(s.f); me = bpy.data.meshes.new(name); me.vertices.add(len(V)); me.vertices.foreach_set("co", V.ravel()); n = len(F)
        me.loops.add(n * 4); me.loops.foreach_set("vertex_index", F.ravel()); me.polygons.add(n); me.polygons.foreach_set("loop_start", np.arange(0, n * 4, 4, dtype=np.int32)); me.update(); me.validate()
        a = me.color_attributes.new("col", "FLOAT_COLOR", "POINT"); a.data.foreach_set("color", np.hstack([C, np.ones((len(C), 1), np.float32)]).ravel())
        if smooth: me.shade_smooth()
        o = bpy.data.objects.new(name, me); me.materials.append(mat); bpy.context.collection.objects.link(o); o.location = at; return o

# --- materials: colour comes from the mesh -------------------------------------------------------------------------
def nodes(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; b = t.nodes["Principled BSDF"]; a = t.nodes.new("ShaderNodeAttribute"); a.attribute_name = "col"; t.links.new(a.outputs["Color"], b.inputs["Base Color"]); return m, t, b, a
def leafy(name, rough=.45, through=.4, spec=.4, boost=1.5):
    """boost: how much brighter than its face a leaf is when the light comes through it"""
    m, t, b, a = nodes(name); b.inputs["Roughness"].default_value = rough; b.inputs["Specular IOR Level"].default_value = spec
    k = t.nodes.new("ShaderNodeVectorMath"); k.operation = "MULTIPLY"; k.inputs[1].default_value = (boost, boost * 1.05, boost * .8); t.links.new(a.outputs["Color"], k.inputs[0])
    tr = t.nodes.new("ShaderNodeBsdfTranslucent"); t.links.new(k.outputs[0], tr.inputs[0]); mx = t.nodes.new("ShaderNodeMixShader"); mx.inputs[0].default_value = through; t.links.new(b.outputs[0], mx.inputs[1]); t.links.new(tr.outputs[0], mx.inputs[2]); t.links.new(mx.outputs[0], t.nodes["Material Output"].inputs[0]); return m
def rugged(name, scale=6, stretch=(1, 1, .22), depth=.03, moss=None, rough=.85, lo=.45, hi=1.5, spec=.25, mossy=(.25, .75)):
    """bark and stone: noise in the colour and the relief, moss where the surface looks up"""
    m, t, b, a = nodes(name); N, K = t.nodes, t.links; b.inputs["Roughness"].default_value = rough; b.inputs["Specular IOR Level"].default_value = spec
    co = N.new("ShaderNodeTexCoord"); mp = N.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = stretch; K.new(co.outputs["Object"], mp.inputs[0]); q = N.new("ShaderNodeTexNoise"); q.inputs["Scale"].default_value = scale; q.inputs["Detail"].default_value = 9; q.inputs["Roughness"].default_value = .62; K.new(mp.outputs[0], q.inputs[0])
    r = N.new("ShaderNodeMapRange"); r.inputs[1].default_value = .32; r.inputs[2].default_value = .68; r.inputs[3].default_value = lo; r.inputs[4].default_value = hi; K.new(q.outputs[0], r.inputs[0]); x = N.new("ShaderNodeVectorMath"); x.operation = "SCALE"; K.new(a.outputs["Color"], x.inputs[0]); K.new(r.outputs[0], x.inputs["Scale"]); col = x.outputs[0]
    bump = N.new("ShaderNodeBump"); bump.inputs["Strength"].default_value = .8; bump.inputs["Distance"].default_value = depth; K.new(q.outputs[0], bump.inputs["Height"]); K.new(bump.outputs[0], b.inputs["Normal"])
    if moss:
        g = N.new("ShaderNodeNewGeometry"); z = N.new("ShaderNodeSeparateXYZ"); K.new(g.outputs["Normal"], z.inputs[0]); w = N.new("ShaderNodeTexNoise"); w.inputs["Scale"].default_value = 3.1; w.inputs["Detail"].default_value = 5; K.new(co.outputs["Object"], w.inputs[0])
        ad = N.new("ShaderNodeMath"); ad.operation = "MULTIPLY_ADD"; ad.inputs[1].default_value = .55; K.new(z.outputs[2], ad.inputs[0]); K.new(w.outputs[0], ad.inputs[2]); mr = N.new("ShaderNodeMapRange"); mr.inputs[1].default_value = mossy[0] + .25; mr.inputs[2].default_value = mossy[1] + .15; K.new(ad.outputs[0], mr.inputs[0])
        fine = N.new("ShaderNodeTexNoise"); fine.inputs["Scale"].default_value = 60; K.new(co.outputs["Object"], fine.inputs[0]); fr = N.new("ShaderNodeMapRange"); fr.inputs[3].default_value = .4; fr.inputs[4].default_value = 1.6; K.new(fine.outputs[0], fr.inputs[0]); mc = N.new("ShaderNodeVectorMath"); mc.operation = "SCALE"; mc.inputs[0].default_value = moss; K.new(fr.outputs[0], mc.inputs["Scale"])
        mx = N.new("ShaderNodeMix"); mx.data_type = "VECTOR"; K.new(mr.outputs[0], mx.inputs[0]); K.new(col, mx.inputs[4]); K.new(mc.outputs[0], mx.inputs[5]); col = mx.outputs[1]
    K.new(col, b.inputs["Base Color"]); return m
def plain(name, rough=.5, metal=0., spec=.4):
    m, t, b, a = nodes(name); b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = metal; b.inputs["Specular IOR Level"].default_value = spec; return m

# --- light and pictures --------------------------------------------------------------------------------------------
def sun(direction, strength, angle, group):
    d = bpy.data.lights.new("sun", "SUN"); d.energy = strength; d.angle = math.radians(angle); o = bpy.data.objects.new("sun", d); bpy.context.collection.objects.link(o); o.rotation_euler = Vector(direction).to_track_quat("-Z", "Y").to_euler(); o.lightgroup = group; return o
def rig(own=False):
    """the eye looks along +y; the moon stands behind the thing and a little to the left"""
    sun((.22, -1, -.62), 4.2, 2, "back"); sun((1, .62, -.12), 3.1, 7, "left"); sun((-1, .62, -.12), 3.1, 7, "right")
    if not own: sun((.05, 1, -.22), 3.1, 7, "front")
def render(tag, w, h, spp):
    s = bpy.context.scene; vl = s.view_layers[0]; s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = w, h, 100; s.cycles.samples = spp; have = {g.name for g in vl.lightgroups}
    for g in GROUPS:
        if g not in have: vl.lightgroups.add(name=g)
    vl.cycles.denoising_store_passes = True; t = bpy.data.node_groups.new("c", "CompositorNodeTree"); s.compositing_node_group = t; r = t.nodes.new("CompositorNodeRLayers"); f = t.nodes.new("CompositorNodeOutputFile")
    f.directory = WIP; f.file_name = tag + "_"; f.format.media_type = "IMAGE"; f.format.file_format = "OPEN_EXR"; f.format.color_depth = "16"; f.format.color_mode = "RGB"; out = {}
    for g in GROUPS:
        f.file_output_items.new("RGBA", g); d = t.nodes.new("CompositorNodeDenoise"); d.inputs["HDR"].default_value = True; t.links.new(r.outputs["Combined_" + g], d.inputs["Image"]); t.links.new(r.outputs["Denoising Albedo"], d.inputs["Albedo"]); t.links.new(r.outputs["Denoising Normal"], d.inputs["Normal"]); t.links.new(d.outputs[0], f.inputs[g])
    for g, src in (("alpha", "Alpha"), ("albedo", "Denoising Albedo")): f.file_output_items.new("RGBA", g); t.links.new(r.outputs[src], f.inputs[g])
    s.render.filepath = os.path.join(WIP, tag + "_full"); bpy.ops.render.render(write_still=False)
    for g in GROUPS + ("alpha", "albedo"):
        c = sorted((x for x in os.listdir(WIP) if x.startswith(tag + "_") and x.endswith(".exr") and g in x[len(tag):]), key=lambda x: os.path.getmtime(os.path.join(WIP, x))); p = os.path.join(WIP, c[-1]); im = bpy.data.images.load(p); im.colorspace_settings.name = "Non-Color"
        a = np.empty(len(im.pixels), np.float32); im.pixels.foreach_get(a); out[g] = a.reshape(im.size[1], im.size[0], -1)[..., :3]; bpy.data.images.remove(im); os.remove(p)
    return out
def dilate(rgb, a, steps=16):
    rgb = rgb.copy(); known = a > .04
    for _ in range(steps):
        s = np.zeros_like(rgb); n = np.zeros(a.shape, np.float32)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)): k = np.roll(known, (dy, dx), (0, 1)); s += np.roll(rgb, (dy, dx), (0, 1)) * k[..., None]; n += k
        new = (~known) & (n > 0); rgb[new] = s[new] / n[new][:, None]; known |= new
    rgb[~known] = rgb[known].mean(0) if known.any() else 0; return rgb
def save(path, arr):
    h, w = arr.shape[:2]; im = bpy.data.images.new("o", w, h, alpha=True, float_buffer=False); im.colorspace_settings.name = "Non-Color"; im.alpha_mode = "STRAIGHT"; im.pixels.foreach_set(np.clip(arr, 0, 1).astype(np.float32).ravel()); im.filepath_raw = path; im.file_format = "PNG"; im.save(); bpy.data.images.remove(im)
def camera(w, h, ground, pitch=0):
    cd = bpy.data.cameras.new("c"); cd.type = "ORTHO"; cd.ortho_scale = max(w, h); cd.clip_end = 300; c = bpy.data.objects.new("c", cd); bpy.context.collection.objects.link(c); bpy.context.scene.camera = c; mid = Vector((0, 0, h * (.5 - ground)))
    c.rotation_euler = (math.pi / 2 - pitch, 0, 0); c.location = mid + c.rotation_euler.to_matrix() @ Vector((0, 0, 60)); return c
def plate(name, w, h, ground, px, spp, points=(), own=False, pitch=0, fade=None, extra=None):
    """w, h: size in metres, ground: share of the height below the soil, px: pixels of the longer side"""
    t0 = time.time(); camera(w, h, ground, pitch); rig(own); k = px / max(w, h); r = render(name, round(w * k), round(h * k), spp); cov = np.clip(r["alpha"][..., 0], 0, 1); lum = np.array([.30, .59, .11], np.float32); q = np.maximum(cov, .02)[..., None]
    sh = np.stack([(r[g] / q) @ lum for g in GROUPS], -1); hue = r["albedo"] / q
    if own: hue = np.where((r["front"] @ lum)[..., None] > .02, .5 * hue + .5 * r["front"] / np.maximum(r["front"].max(-1, keepdims=True), 1e-4), hue)
    hue = hue / np.maximum(hue @ lum, 1e-3)[..., None]; solid = cov > .5; top = float(np.percentile(sh[solid][:, :3 if own else 4], 99.6)); glow = float(np.percentile(sh[solid][:, 3], 97.5)) if own else top
    hue = dilate(np.clip(hue, 0, 3), cov); sh = dilate(np.clip(sh / np.array([top, top, top, glow]), 0, 1), cov)
    if fade is not None: cov = cov * fade(cov.shape)
    save(os.path.join(OUT, name + "-l.png"), np.dstack([np.sqrt(sh[..., :3]), cov])); save(os.path.join(OUT, name + "-c.png"), np.dstack([hue / 3, np.sqrt(sh[..., 3])]))
    json.dump({"w": round(float(w), 3), "h": round(float(h), 3), "ground": ground, "top": round(top, 4), "glow": round(glow, 4), "own": own, "points": [[round(float(x), 4) for x in p] for p in points], **(extra or {})}, open(os.path.join(OUT, name + ".json"), "w"))
    print("PLATE", name, cov.shape, "coverage", round(float(cov.mean()), 3), "top", round(top, 3), "shares", [round(float(np.percentile(sh[solid][:, i], 90)), 2) for i in range(4)] if solid.any() else "", round(time.time() - t0, 1), "s", flush=True)
    s = bpy.context.scene
    for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
    for me in list(bpy.data.meshes): bpy.data.meshes.remove(me)
