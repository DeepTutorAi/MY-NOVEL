# blender -b --factory-startup -P air.py -- <name> <width px> <samples>: the sea of clouds and its pieces, each under three lights (dome, sun behind, sun from the left)
import bpy, sys, os, math, numpy as np
import openvdb as vdb
from mathutils import Vector
HERE = os.path.dirname(os.path.abspath(__file__)); RAW = os.path.join(HERE, "..", "raw"); os.makedirs(RAW, exist_ok=True); sys.path.insert(0, os.path.join(HERE, "..", "..", "canal"))
import kit
args = sys.argv[sys.argv.index("--") + 1:]; name, px, spp = args[:3]; px = int(px); spp = int(spp); shares = args[3].split("+") if len(args) > 3 else ["sky", "back", "left"]; rng = np.random.default_rng(sum(map(ord, name)) * 7 + 5)

class Field:
    """A box of voxels with band-limited noise from one white field. Sizes in Blender units."""
    def __init__(s, lo, hi, vox):
        vox = np.broadcast_to(np.asarray(vox, np.float64), 3); n = [int((b - a) / v) // 2 * 2 for a, b, v in zip(lo, hi, vox)]
        s.lo, s.vox, s.n = lo, vox, n; s.x, s.y, s.z = [(a + (np.arange(k, dtype=np.float32) + .5) * v).astype(np.float32) for a, k, v in zip(lo, n, vox)]
        s.f = np.fft.rfftn(rng.standard_normal(n, dtype=np.float32)).astype(np.complex64); print("grid", n, flush=True)
        s.k = [np.fft.fftfreq(n[0], vox[0])[:, None, None].astype(np.float32), np.fft.fftfreq(n[1], vox[1])[None, :, None].astype(np.float32), np.fft.rfftfreq(n[2], vox[2])[None, None, :].astype(np.float32)]
    def octave(s, freq, stretch=(1, 1, 1), wide=.45):
        k = np.sqrt(sum((a * b) ** 2 for a, b in zip(s.k, stretch))); m = np.exp(-(np.log2(np.maximum(k, 1e-4) / freq) / wide) ** 2).astype(np.float32); g = np.fft.irfftn(s.f * m, s=s.n).astype(np.float32); return g / (g.std() + 1e-9)
    def save(s, rho, path):
        g = vdb.FloatGrid(); g.copyFromArray(rho.astype(np.float32), tolerance=1e-3); t = vdb.createLinearTransform([[s.vox[0], 0, 0, 0], [0, s.vox[1], 0, 0], [0, 0, s.vox[2], 0], [*s.lo, 1]]); g.transform = t; g.name = "density"; g.gridClass = vdb.GridClass.FOG_VOLUME; vdb.write(path, grids=[g])
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))

def heap(F, W, H, D, seeds):
    """Balls that carry smaller balls: every size appears, large ones few."""
    sdf = np.full(F.n, 9., np.float32)
    def ball(c, r, k):
        i = [slice(max(0, int((c[a] - r * 1.7 - F.lo[a]) / F.vox[a])), min(F.n[a], int((c[a] + r * 1.7 - F.lo[a]) / F.vox[a]) + 1)) for a in range(3)]
        if any(q.stop <= q.start for q in i): return
        d = np.sqrt((F.x[i[0]][:, None, None] - c[0]) ** 2 + (F.y[i[1]][None, :, None] - c[1]) ** 2 + ((F.z[i[2]][None, None, :] - c[2]) * 1.1) ** 2) - r; a = sdf[tuple(i)]; h = np.clip(.5 + .5 * (d - a) / k, 0, 1); sdf[tuple(i)] = (a * h + d * (1 - h) - k * h * (1 - h)).astype(np.float32)
    def grow(c, r, level):
        ball(c, r, .02 + r * .22)
        if level == 0 or r < .035: return
        for _ in range(int(rng.integers(3, 7))):
            t, up = rng.uniform(0, 6.283), rng.uniform(-.15, 1); s = math.sqrt(max(0, 1 - up * up)); q = r * rng.uniform(.28, .62)
            grow((c[0] + math.cos(t) * s * r * .95, c[1] + math.sin(t) * s * r * .8, c[2] + up * r * .95), q, level - 1)
    for c, r in seeds: grow(c, r, 3)
    return sdf

path = os.path.join(RAW, name + ".vdb"); ready = os.path.exists(path)   # the field is made once; the shares of light may be rendered one at a time
BOX = {"plain": None, "tall-a": (-1.17, 1.17, -.12, 1.53), "tall-b": (-.97, .97, -.12, 1.83), "roll-a": (-2.2, 2.2, -.12, .62), "roll-b": (-2.2, 2.2, -.12, .62), "veil": (-2.2, 2.2, 0, .46)}[name]
if ready: dens, grain = {"plain": (3.2, (1.6, .5)), "veil": (5, None), "roll-a": (20, None), "roll-b": (20, None)}.get(name, (34, None))
elif name == "plain":          # unit 100 m; the reader's eye is 2 above the mean top and looks along +y
    F = Field((-62, 5, -1.2), (62, 108, 3.2), (.17, .22, .11)); base = F.z[None, None, :]
    def flat(freq, wide=.45): return F.octave(freq, (1, 1, 0), wide)[:, :, :1]
    top = .38 * flat(.035) + .42 * (np.abs(flat(.09)) - .8) + .26 * (np.abs(flat(.2)) - .8) + .15 * (np.abs(flat(.45)) - .8)
    # One wide quiet stretch in the middle distance, where the picture rests.
    calm = np.exp(-(((F.x[:, None] + 2) / 13) ** 2 + ((F.y[None, :] - 24) / 13) ** 2))[:, :, None]; top = top * (1 - .72 * calm)
    puff = .22 * (np.abs(F.octave(.55)) - .8) + .12 * (np.abs(F.octave(1.2)) - .8)
    rho = np.clip((top + puff * (1 - .5 * calm) - base) / (.28 + .5 * np.clip(F.octave(.16) * .5 + .2, 0, 1)), 0, 1); dens = 3.2; grain = (1.6, .5)
elif name.startswith("tall"):
    W, H, D = (2.1, 1.45, .95) if name == "tall-a" else (1.7, 1.75, .95); F = Field((-W / 2 - .12, -D / 2, -.12), (W / 2 + .12, D / 2, H + .08), 1 / 205)
    if name == "tall-a": S = [((-.42, .05, .22), .36), ((.22, 0, .30), .44), ((.34, .05, .78), .30), ((.66, .05, .14), .26), ((-.78, 0, .08), .20), ((.12, .04, 1.05), .19)]
    else: S = [((0, .02, .26), .42), ((-.12, 0, .78), .34), ((.08, .05, 1.22), .25), ((-.5, .03, .16), .27), ((.52, 0, .20), .25), ((.24, 0, .86), .20)]
    sdf = heap(F, W, H, D, S)
    warp = .030 * F.octave(2.4) + .020 * F.octave(5); near = np.clip((.10 - sdf) / .06, 0, 1); sdf += warp
    sdf -= .034 * (np.abs(F.octave(9)) - .8) + .017 * (np.abs(F.octave(19)) - .8) + .009 * (np.abs(F.octave(40)) - .8) + .005 * F.octave(75)
    low = smooth(-.10, .30, F.z)[None, None, :]; edge = .010 + .035 * np.clip(F.octave(3.3) * .6 + .15, 0, 1) + .12 * (1 - low)
    rho = np.clip(-sdf / edge, 0, 1) * (.05 + .95 * low ** 1.5)
    rho += .05 * np.exp(-np.maximum(sdf, 0) / .05) * np.clip(F.octave(7, (.5, 1, 1.4)) * .6 + .1, 0, 1) * near  # torn wisps outside the body
    side = np.clip((W / 2 + .06 - np.abs(F.x)) / .2, 0, 1)[:, None, None]; rho *= side; dens = 34; grain = None
elif name.startswith("roll"):                # a long bank with a soft rolling back
    W, H, D = 4.4, .52, 1.0; F = Field((-W / 2, -D / 2, -.12), (W / 2, D / 2, H + .1), (1 / 150, 1 / 110, 1 / 190)); x = F.x[:, None, None]; y = F.y[None, :, None]; z = F.z[None, None, :]
    line = np.zeros_like(F.x)
    for a, c, w in zip(rng.uniform(.45, 1, 7), np.sort(rng.uniform(-1.9, 1.9, 7)), rng.uniform(.25, .75, 7)): line = np.maximum(line, a * np.exp(-((F.x - c) / w) ** 2))
    top = H * .74 * line[:, None, None] * np.sqrt(np.clip(1 - (y / (D * .5)) ** 2, 0, 1)); sdf = (z - top) * .8 + .02 * F.octave(1.6)
    sdf -= .045 * (np.abs(F.octave(4)) - .8) + .024 * (np.abs(F.octave(9)) - .8) + .011 * (np.abs(F.octave(20)) - .8) + .005 * F.octave(42)
    low = smooth(-.10, .16, F.z)[None, None, :]; rho = np.clip(-sdf / (.02 + .07 * np.clip(F.octave(2.4) * .6 + .25, 0, 1) + .08 * (1 - low)), 0, 1) * (.06 + .94 * low); rho *= smooth(W / 2, W / 2 - .7, np.abs(F.x))[:, None, None]; dens = 20; grain = None
else:                                       # veil: combed sheets, nearly nothing
    W, H, D = 4.4, .46, .5; F = Field((-W / 2, -D / 2, 0), (W / 2, D / 2, H), (1 / 170, 1 / 60, 1 / 260)); z = F.z[None, None, :]
    a = F.octave(1.9, (3.4, 1, .7)) * .6 + F.octave(4.5, (3, 1, .7)) * .32 + F.octave(12, (2.4, 1, .8)) * .18; bandz = np.exp(-((z - H * .45 - .06 * F.octave(.5, (1, 1, 0))) / (H * .20)) ** 2)
    rho = np.clip(a * .55 + .12, 0, 1) * bandz * smooth(W / 2, W / 2 - .9, np.abs(F.x))[:, None, None]; dens = 5; grain = None
if not ready: F.save(rho, path); del rho, F

s = kit.reset(spp); c = s.cycles; c.volume_bounces = 9; c.max_bounces = 10; c.adaptive_threshold = .02; c.sample_clamp_indirect = 8
bpy.ops.object.volume_import(filepath=path); ob = bpy.context.object; ob.location = (0, 0, 0)
m = bpy.data.materials.new("cloud"); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); N = lambda k: nt.nodes.new(k)
v = N("ShaderNodeVolumePrincipled"); v.inputs["Color"].default_value = (.985, .985, .985, 1); v.inputs["Density"].default_value = dens; v.inputs["Anisotropy"].default_value = .55; nt.links.new(v.outputs[0], N("ShaderNodeOutputMaterial").inputs["Volume"])
if grain:                                   # finer than the voxels: eats into the thin parts only
    v.inputs["Density Attribute"].default_value = ""; at = N("ShaderNodeAttribute"); at.attribute_name = "density"; tc = N("ShaderNodeTexCoord"); no = N("ShaderNodeTexNoise"); no.inputs["Scale"].default_value = grain[0]; no.inputs["Detail"].default_value = 5; mr = N("ShaderNodeMath"); mr.operation = "MULTIPLY_ADD"; mr.inputs[1].default_value = -grain[1] * 2; mr.inputs[2].default_value = grain[1] * .62; ad = N("ShaderNodeMath"); ad.operation = "ADD"; mu = N("ShaderNodeMath"); mu.operation = "MULTIPLY"; mu.use_clamp = False; mu.inputs[1].default_value = dens; mx = N("ShaderNodeClamp"); on = N("ShaderNodeMath"); on.operation = "GREATER_THAN"; on.inputs[1].default_value = .001; pr = N("ShaderNodeMath"); pr.operation = "MULTIPLY"
    for a, b in ((tc.outputs["Object"], no.inputs["Vector"]), (no.outputs[0], mr.inputs[0]), (at.outputs["Fac"], ad.inputs[0]), (mr.outputs[0], ad.inputs[1]), (ad.outputs[0], mx.inputs[0]), (mx.outputs[0], pr.inputs[0]), (at.outputs["Fac"], on.inputs[0]), (on.outputs[0], pr.inputs[1]), (pr.outputs[0], mu.inputs[0]), (mu.outputs[0], v.inputs["Density"])): nt.links.new(a, b)
ob.data.materials.clear(); ob.data.materials.append(m)
cam = bpy.data.objects.new("c", bpy.data.cameras.new("c")); bpy.context.collection.objects.link(cam); s.camera = cam; cam.data.clip_end = 1000; cam.data.sensor_width = 36
if name == "plain":                          # picture plane from -0.84 to 0.84 across, and from 0.045 above the horizon to 0.30 below it
    WT, HT, UP = 1.68, .345, .045; cam.location = (0, 0, 2.); cam.rotation_euler = (math.pi / 2, 0, 0); cam.data.lens = 36 / WT; cam.data.shift_y = (UP - HT / 2) / WT; asp = WT / HT
else:
    wide = BOX[1] - BOX[0]; high = BOX[3] - BOX[2]; asp = wide / high; dist = 9.; cam.data.lens = 36 * dist / wide; up = .5; mid = (BOX[3] + BOX[2]) / 2; cam.location = (0, -dist, mid + up); cam.rotation_euler = (math.pi / 2, 0, 0); cam.data.shift_y = -up / wide
s.render.resolution_x = px; s.render.resolution_y = round(px / asp); s.render.image_settings.file_format = "OPEN_EXR"; s.render.image_settings.color_mode = "RGBA"; s.render.image_settings.color_depth = "16"
sun = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN")); bpy.context.collection.objects.link(sun); sun.data.angle = math.radians(2)
def aim(az, el): a, e = math.radians(az), math.radians(el); sun.rotation_euler = Vector((math.sin(a) * math.cos(e), math.cos(a) * math.cos(e), math.sin(e))).to_track_quat("Z", "Y").to_euler()
wn = s.world.node_tree; tc, sep, mr = [wn.nodes.new(k) for k in ("ShaderNodeTexCoord", "ShaderNodeSeparateXYZ", "ShaderNodeMapRange")]
for i, q in ((1, -.35), (2, .9), (3, .12), (4, 1.)): mr.inputs[i].default_value = q
wn.links.new(tc.outputs["Generated"], sep.inputs[0]); wn.links.new(sep.outputs["Z"], mr.inputs["Value"]); wn.links.new(mr.outputs[0], wn.nodes["Background"].inputs["Color"])
for share in shares:
    kit.world(1. if share == "sky" else 0.); sun.data.energy = 0 if share == "sky" else 3.
    if share == "back": aim(6, 7)
    if share == "left": aim(-72, 12)
    s.render.filepath = p = os.path.join(RAW, f"{name}-{share}.exr"); bpy.ops.render.render(write_still=True)
    im = bpy.data.images.load(p); a = np.empty(len(im.pixels), np.float32); im.pixels.foreach_get(a); np.save(p[:-4] + ".npy", a.reshape(im.size[1], im.size[0], -1)[::-1].astype(np.float16)); bpy.data.images.remove(im); os.remove(p); print("done", share, flush=True)
