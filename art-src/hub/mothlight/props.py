# blender -b --factory-startup -P props.py -- <name,...> [picture scale] [sample scale]: gate pier, lantern and post, old trunk, bough, cocoon, rose arch
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gkit import *
from plants import P, ball, tint, LEAF, PETAL, BLADE, K, Q
from mathutils import noise as mn
STONE = (.205, .20, .195); IRON = (.05, .048, .05); BARK = (.115, .10, .085); MOSS = (.10, .15, .03)
HEART = (.10, .85, 1, .86, .55, .22, .02)

def block(g, c, s, r, bev=.022, col=STONE, n=5):
    """a hewn stone: a box with worn, uneven edges"""
    c, s = np.array(c, float), np.array(s, float) / 2; u = np.linspace(-1, 1, n + 3); shade = np.array(col) * r.uniform(.72, 1.2) * np.array([1, r.uniform(.97, 1.03), r.uniform(.92, 1.04)])
    seed = r.random(3) * 50
    for ax in range(3):
        for sg in (-1, 1):
            a, b = np.meshgrid(u, u, indexing="ij"); p = np.zeros(a.shape + (3,)); p[..., ax] = sg; p[..., (ax + 1) % 3] = a * sg; p[..., (ax + 2) % 3] = b; q = p * s; e = np.sort(s - np.abs(q), -1); k = np.clip(1 - e[..., 1] / bev, 0, 1) ** 2; k2 = np.clip(1 - e[..., 2] / bev, 0, 1) ** 2
            q = q - np.sign(q) * bev * .35 * (k + k2)[..., None]; w = np.array([mn.noise(Vector(x * 9 + seed)) for x in (q + c).reshape(-1, 3)]).reshape(a.shape); q = q * (1 + .035 * w[..., None]) + c; i, j = np.meshgrid(np.arange(n + 2), np.arange(n + 2), indexing="ij"); t = i * (n + 3) + j; g.add(q, np.stack([t, t + n + 3, t + n + 4, t + 1], -1).reshape(-1, 4), shade)
def lathe(g, prof, seg, col, at=(0, 0, 0)):
    t = np.linspace(0, 2 * np.pi, seg, endpoint=False); v = np.array([[(rr * math.cos(a), rr * math.sin(a), z) for a in t] for rr, z in prof]) + np.array(at); i, j = np.meshgrid(np.arange(len(prof) - 1), np.arange(seg), indexing="ij"); q = i * seg; n = (j + 1) % seg; g.add(v, np.stack([q + j, q + n, q + seg + n, q + seg + j], -1).reshape(-1, 4), col)
def ivy(g, r, pts, nrm, n, size, col=(.06, .11, .045)):
    i = r.integers(0, len(pts), n); q = pts[i] + r.normal(0, .02, (n, 3)); d = nrm[i]; a = unit(ball(r, n) * [1, .5, 1] + [0, 0, -.7]); g.blades(q + d * .02, a + d * .35, d + ball(r, n) * .35, size * r.uniform(.6, 1.25, n), size * .42, HEART, tint(r, col, n, .22), droop=.35, fold=.15)
def vine(g, path, rad, r, n, size, col, droop=.8):
    path = np.array(path); g.tube(path, rad, 5, (.10, .10, .05)); f = r.random(n) * (len(path) - 1.01); i = f.astype(int); q = path[i] + (path[i + 1] - path[i]) * (f - i)[:, None]; o = unit(ball(r, n) + [0, -.5, .1]); s = np.repeat(size, n) * r.uniform(.6, 1.2, n); g.blades(q, o, [0, 0, 1.], .035, .0012, (1, 1, 1), (.10, .12, .05)); g.blades(q + o * .034, o + [0, 0, -.35], o * .6 + ball(r, n) * .4 + [0, -.4, .7], s, s * .46, HEART, tint(r, col, n), droop=droop, fold=.18)
def moss(g, r, o, n, lo, hi, zmin=.05, col=MOSS, lang=(0, 0, 1)):
    """short fur on everything of o that looks up"""
    me = o.data; me.calc_loop_triangles(); t = np.empty(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get("vertices", t); t = t.reshape(-1, 3); V = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get("co", V); V = V.reshape(-1, 3); a, b, c = V[t[:, 0]], V[t[:, 1]], V[t[:, 2]]; N = np.cross(b - a, c - a); ar = np.linalg.norm(N, axis=1); N = N / (ar[:, None] + 1e-12)
    w = ar * np.clip((N[:, 2] - zmin) * 1.6, 0, 1); w *= np.array([.15 + max(0, .55 + 1.3 * mn.noise(Vector(x * 3.1))) for x in a]); i = r.choice(len(t), n, p=w / w.sum()); u = r.random((n, 2)); u = np.where(u.sum(1, keepdims=True) > 1, 1 - u, u); q = a[i] + (b[i] - a[i]) * u[:, :1] + (c[i] - a[i]) * u[:, 1:]; g.blades(q - N[i] * .002, N[i] + ball(r, n) * .55 + np.array(lang) * .4, ball(r, n), r.uniform(lo, hi, n), .0016, (1, .9, .6, .1), tint(r, col, n, .28), droop=.5, tipcol=tint(r, np.array(col) * 1.9, n))

def wing_patch(file, corner, ang, k, deep, radius, box, lo, hi):
    """one of the moth's own wings, laid along the inside of a surface of revolution; dark veins, box: left, top, width, height in the wing's units"""
    n = 40; x0, y1, span, tall = box; q = Geo(); s0, t0 = np.meshgrid(np.linspace(0, 1, n), np.linspace(0, 1, n), indexing="ij"); X = (x0 + s0 * span) * k[0]; Y = (y1 - t0 * tall) * k[1]; ca, sa = math.cos(ang), math.sin(ang); x = corner[0] + X * ca - Y * sa; z = corner[1] + X * sa + Y * ca; R = radius(z) * deep; x = np.clip(x, -R * .985, R * .985); y = -np.sqrt(np.clip(R ** 2 - x ** 2, 0, None)) * .92; i, j = np.meshgrid(np.arange(n - 1), np.arange(n - 1), indexing="ij"); o = i * n + j
    q.add(np.stack([x, y, z], -1), np.stack([o, o + n, o + n + 1, o + 1], -1).reshape(-1, 4), np.stack([s0, 1 - t0, t0 * 0], -1).reshape(-1, 3)); m = bpy.data.materials.new(file); m.use_nodes = True; T = m.node_tree; N, L = T.nodes, T.links; at = N.new("ShaderNodeAttribute"); at.attribute_name = "col"; im = N.new("ShaderNodeTexImage"); im.image = bpy.data.images.load(os.path.join(OUT, file)); im.image.colorspace_settings.name = "Non-Color"; im.extension = "CLIP"; L.new(at.outputs["Vector"], im.inputs[0])
    mr = N.new("ShaderNodeMapRange"); mr.inputs[3].default_value = lo; mr.inputs[4].default_value = hi; L.new(im.outputs[0], mr.inputs[0]); t = N.new("ShaderNodeBsdfTranslucent"); L.new(mr.outputs[0], t.inputs[0]); tr = N.new("ShaderNodeBsdfTransparent"); x2 = N.new("ShaderNodeMixShader"); L.new(im.outputs[1], x2.inputs[0]); L.new(tr.outputs[0], x2.inputs[1]); L.new(t.outputs[0], x2.inputs[2]); L.new(x2.outputs[0], N["Material Output"].inputs[0]); return q.build(file, m)

def pier(name):
    r = RNG(3); g = Geo(); v = Geo(); z = -.05
    for k in range(9): h = .285; b = .60 + (.10 if k == 0 else 0); [block(g, (x, 0, z + h / 2), (wd, b, h - .008), r) for x, wd in (((0, b),) if k == 0 else ((-b * .23, b * .54 - .006), (b * .27, b * .46 - .006)) if k % 2 else ((-b * .30, b * .40 - .006), (b * .20, b * .60 - .006)))]; z += h
    block(g, (0, 0, z + .045), (.74, .74, .09), r); block(g, (0, 0, z + .135), (.86, .86, .10), r); block(g, (0, 0, z + .235), (.62, .62, .10), r); lathe(g, [(.02, z + .28), (.13, z + .285), (.10, z + .33), (.09, z + .36)] + [(.205 * math.sin(a), z + .55 - .205 * math.cos(a)) for a in np.linspace(.35, 3.1, 14)], 28, np.array(STONE) * .95)
    st = g.build("p", rugged("p", 9, (1, 1, 1), .02, moss=(.075, .11, .025), rough=.8, lo=.6, hi=1.35, mossy=(.35, .85)), smooth=False); moss(v, r, st, 26000, .008, .02, .3)
    for j in range(9):   # ivy climbs the outer edge and the face
        x = -.30 + j * .055 + r.normal(0, .03); t = np.linspace(0, 1, 24); H = r.uniform(1.1, 2.75) * (1 - .055 * j); p = np.stack([np.clip(x + .07 * np.sin(t * 5 + j) + .06 * t * r.normal(), -.34, .30), np.full(24, -.315), t * H], -1); v.tube(p, np.linspace(.008, .002, 24), 5, (.10, .085, .06)); ivy(v, r, p, np.tile([0, -1., 0], (24, 1)), int(95 * H), .070)
    v.build("v", leafy("v", .35, .3, .5)); P(name, 1.15, 3.35, .02, 1400, 72)

def gateleaf(name):
    """one wing of the iron gate, standing open; seen from the path it is narrow"""
    r = RNG(4); g = Geo(); W, H, col = 1.25, 1.75, IRON; b = 0
    def bar(p, q, rad=.0085, n=2): g.tube(np.linspace(p, q, max(n, 2)), rad, 8, col)
    top = lambda x: H + .30 * (1 - (x / W)) ** 1.6
    for x in np.linspace(0, W, 11): t = top(x); bar((x, 0, .08), (x, 0, t), .0125 if x in (0, W) else .0075); g.tube([(x, 0, t), (x, 0, t + .02), (x, 0, t + .055), (x, 0, t + .12)], [.008, .021, .013, .001], 8, col)
    for z in (.12, .55, H - .12): bar((0, 0, z), (W, 0, z), .011)
    x = np.linspace(0, W, 20); g.tube(np.stack([x, x * 0, [top(q) - .02 for q in x]], -1), .012, 8, col)
    def curl(c, R, turns, s, start):
        t = np.linspace(0, 1, 34); a = start + s * t * turns * 6.28; q = R * (1 - t * .86); g.tube(np.stack([c[0] + np.cos(a) * q, t * 0, c[1] + np.sin(a) * q], -1), .0062, 7, col)
    for i in range(5): X = .125 + i * .25; curl((X, .345), .10, 1.4, 1 if i % 2 else -1, 1.57); curl((X, .75), .11, 1.5, -1 if i % 2 else 1, -1.57); curl((X, 1.28), .115, 1.5, 1 if i % 2 else -1, 1.57)
    o = g.build("g", plain("iron", .42, .35, .6)); o.rotation_euler = (0, 0, math.radians(58)); o.location = (-.32, 0, 0); v = Geo(); t = np.linspace(0, 1, 40); vine(v, np.stack([t * W * .53, t * W * .85, .1 + 1.5 * t + .07 * np.sin(t * 30)], -1), .003, r, 50, .055, (.075, .13, .05)); q = v.build("v", leafy("v", .4, .4)); q.location = (-.32, -.02, 0); P(name, .80, 2.35, .01, 1000, 72)

def post(name):
    r = RNG(5); g = Geo(); H = 1.62; t = np.linspace(0, 1, 16)[:, None]; g.tube(np.array([[0, 0, -.05], [0, 0, .02], [0, 0, .06], [0, 0, 1.30]]), [.022, .022, .013, .012], 10, IRON); a = np.linspace(math.pi, -.35, 26); R = .155; g.tube(np.stack([.155 + R * np.cos(a), a * 0, 1.30 + (H - 1.30) * np.sin(a)], -1), np.linspace(.012, .007, 26), 9, IRON)
    a = np.linspace(0, 1, 30); an = 1.2 + a * 8.4; q = .085 * (1 - a * .82); g.tube(np.stack([.095 + q * np.cos(an), a * 0, 1.16 + q * np.sin(an)], -1), np.linspace(.008, .005, 30), 8, IRON); lathe(g, [(.001, 1.285), (.022, 1.29), (.026, 1.31), (.022, 1.33), (.012, 1.335)], 14, IRON); hook = np.array([.155 + R * math.cos(-.35), 0, 1.30 + .32 * math.sin(-.35)]); g.build("p", plain("iron", .42, .35, .6)); v = Geo(); n = 90; t = np.linspace(0, 1, n); an = t * 6.28 * 5.2; vine(v, np.stack([.021 * np.cos(an), .021 * np.sin(an), t * 1.30], -1), .0032, r, 62, .062, (.085, .15, .06)); t = np.linspace(0, 1, 30); vine(v, np.stack([.16 * np.sin(t * 2.6) + .04 * t, -.03 - .02 * t, 1.30 + .32 * np.sin(t * 1.9) + .02], -1), .002, r, 12, .045, (.085, .15, .06)); v.build("v", leafy("v", .4, .42)); P(name, .80, 1.72, .02, 1000, 80, extra={"hook": [float(hook[0]) / .80 + .5, float(hook[2]) / 1.72 + .02]})

def bracket(name):
    """an iron arm on the gate pier; the wall is at the right edge of the picture"""
    g = Geo(); W, H = .52, .42; x1 = W / 2 - .02; t = np.linspace(0, 1, 30)
    g.tube(np.array([[x1, 0, z] for z in np.linspace(.03, .36, 5)]), .012, 8, IRON); g.tube(np.stack([x1 - .40 * t, t * 0, .33 + .03 * np.sin(t * 3.14)], -1), np.linspace(.011, .008, 30), 9, IRON); g.tube(np.stack([x1 - .34 * t, t * 0, .06 + .25 * t ** .55 - .02 * np.sin(t * 6.3)], -1), np.linspace(.010, .007, 30), 9, IRON)
    a = 1.2 + t * 8.2; q = .055 * (1 - t * .8); g.tube(np.stack([x1 - .115 + q * np.cos(a), t * 0, .235 + q * np.sin(a)], -1), .0055, 8, IRON); a = 3.14 + t * 7; q = .035 * (1 - t * .8); g.tube(np.stack([x1 - .43 + q * np.cos(a), t * 0, .325 + q * np.sin(a)], -1), .0055, 8, IRON); g.tube([(x1 - .37, 0, .345), (x1 - .37, 0, .315), (x1 - .355, 0, .300), (x1 - .37, 0, .287), (x1 - .383, 0, .296)], .005, 8, IRON); lathe(g, [(.001, 0), (.013, .004), (.015, .014), (.001, .02)], 12, IRON, (x1 - .008, -.012, .33)); g.build("b", plain("iron", .42, .35, .6)); P(name, W, H, 0, 700, 80, extra={"hook": [(x1 - .37) / W + .5, .288 / H]})

def lantern(name):
    """six panes of old glass; what the flame lights is its own share"""
    s = 6; g = Geo(); iron = np.array((.09, .075, .055)); a = np.arange(s) * 2 * math.pi / s; lo, hi, zb, zt = .070, .092, .055, .245
    B = np.stack([np.cos(a), np.sin(a)], -1); [g.tube([(*(b * lo), zb), (*(b * hi), zt)], .0052, 6, iron) for b in B]
    for R, z, w in ((lo, zb, .006), (hi, zt, .0068), ((lo + hi) / 2, (zb + zt) / 2 + .045, .0032)): ring = np.vstack([B, B[:1]]) * R; [g.tube([(*ring[i], z), (*ring[i + 1], z)], w, 6, iron) for i in range(s)]
    lathe(g, [(.001, .022), (.045, .026), (.062, .036), (.078, .046), (.080, .056), (.001, .057)], s * 4, iron); lathe(g, [(.115, .240), (.118, .250), (.100, .262), (.070, .285), (.046, .315), (.036, .322), (.036, .345), (.046, .350), (.040, .362), (.018, .378), (.010, .392), (.001, .394)], s * 4, iron); an = np.linspace(0, 6.283, 22); g.tube(np.stack([.030 * np.cos(an), an * 0, .418 + .030 * np.sin(an)], -1), .0034, 7, iron)
    g.build("l", plain("brass", .34, .75, .6)); w = Geo(); lathe(w, [(.001, .057), (.019, .058), (.0195, .118), (.016, .122), (.002, .120)], 20, (.75, .68, .52)); w.build("w", leafy("wax", .4, .5, 1.1))
    f = Geo(); lathe(f, [(.0005, .120), (.0075, .128), (.0105, .141), (.0085, .158), (.0035, .180), (.0002, .196)], 14, (1, .86, .55)); m, t, b, at = nodes("flame"); b.inputs["Emission Color"].default_value = (1, .80, .42, 1); b.inputs["Emission Strength"].default_value = 16; o = f.build("f", m); o.lightgroup = "front"
    p = Geo()
    for i in range(s): b0, b1 = B[i], B[(i + 1) % s]; n = 9; u, v = np.meshgrid(np.linspace(.04, .96, n), np.linspace(0, 1, n), indexing="ij"); R = (lo + (hi - lo) * v)[..., None]; q = (b0 * (1 - u[..., None]) + b1 * u[..., None]) * R * .985; q = np.dstack([q, zb + (zt - zb) * v]); ii, jj = np.meshgrid(np.arange(n - 1), np.arange(n - 1), indexing="ij"); k = ii * n + jj; p.add(q, np.stack([k, k + n, k + n + 1, k + 1], -1).reshape(-1, 4), (.8, .72, .56))
    m = bpy.data.materials.new("pane"); m.use_nodes = True; T = m.node_tree; N, L = T.nodes, T.links; em = N.new("ShaderNodeEmission"); co = N.new("ShaderNodeTexCoord"); d = N.new("ShaderNodeVectorMath"); d.operation = "DISTANCE"; d.inputs[1].default_value = (0, 0, .15); L.new(co.outputs["Object"], d.inputs[0]); mr = N.new("ShaderNodeMapRange"); mr.inputs[1].default_value = .068; mr.inputs[2].default_value = .135; mr.inputs[3].default_value = .62; mr.inputs[4].default_value = .09; L.new(d.outputs["Value"], mr.inputs[0]); wn = N.new("ShaderNodeTexNoise"); wn.inputs["Scale"].default_value = 30; L.new(co.outputs["Object"], wn.inputs[0]); mu = N.new("ShaderNodeMath"); mu.operation = "MULTIPLY"; L.new(mr.outputs[0], mu.inputs[0]); ad = N.new("ShaderNodeMath"); ad.inputs[1].default_value = .5; L.new(wn.outputs[0], ad.inputs[0]); L.new(ad.outputs[0], mu.inputs[1]); em.inputs[0].default_value = (1, .74, .40, 1); L.new(mu.outputs[0], em.inputs[1]); gl = N.new("ShaderNodeBsdfTransparent"); mx = N.new("ShaderNodeMixShader"); mx.inputs[0].default_value = .42; L.new(gl.outputs[0], mx.inputs[1]); L.new(em.outputs[0], mx.inputs[2]); gs = N.new("ShaderNodeBsdfGlossy"); gs.inputs["Roughness"].default_value = .15; m2 = N.new("ShaderNodeMixShader"); m2.inputs[0].default_value = .06; L.new(mx.outputs[0], m2.inputs[1]); L.new(gs.outputs[0], m2.inputs[2]); L.new(m2.outputs[0], N["Material Output"].inputs[0]); o = p.build("g", m); o.lightgroup = "front"
    d = bpy.data.lights.new("in", "POINT"); d.energy = .55; d.shadow_soft_size = .012; o = bpy.data.objects.new("in", d); bpy.context.collection.objects.link(o); o.location = (0, 0, .19); o.lightgroup = "front"; o.visible_glossy = False; o.visible_camera = False; P(name, .27, .47, .02, 900, 110, own=True)

def knotted(r, pts, rad, sides=20, lump=.10):
    pts = np.asarray(pts, float); g = Geo(); g.tube(pts, rad, sides, BARK, lump, r); return g
def smooth(P, n=60): P = np.array(P, float); t = np.linspace(0, len(P) - 1, n); i = np.minimum(t.astype(int), len(P) - 2); f = (t - i)[:, None]; g = lambda k: P[np.clip(k, 0, len(P) - 1)]; a, b, c, d = g(i - 1), g(i), g(i + 1), g(i + 2); return .5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f ** 2 + (3 * b - a - 3 * c + d) * f ** 3)
def spray(g, b, r, q, d, L, leaf, n=9, col=(.075, .125, .055)):
    """a twig with leaves"""
    pts = [np.array(q, float)]; d = unit(np.array(d, float))
    for i in range(8): d = unit(d + r.normal(0, .14, 3) + [0, 0, -.07]); pts.append(pts[-1] + d * L / 8)
    pts = np.array(pts); b.tube(pts, np.linspace(.0042, .0012, 9), 5, BARK); m = n * 3; f = r.uniform(.15, 1, m) * 7.99; i = f.astype(int); p = pts[i] + (pts[i + 1] - pts[i]) * (f - i)[:, None]; g.blades(p, ball(r, m) * .8 + d * .6 + [0, 0, -.35], ball(r, m) * .5 + [0, 0, 1], leaf * r.uniform(.65, 1.2, m), leaf * .30, (.04, .7, 1, .88, .5, .03), tint(r, col, m, .2), droop=.7)
def branch(g, r, q, d, L, R, lv, tips, up=.03, k=[0]):
    """a limb that wanders, thins out and forks"""
    n = 14; d = unit(np.array(d, float)); p = [np.array(q, float)]
    for i in range(n): d = unit(d + r.normal(0, .15, 3) * [1, .7, 1] + [0, 0, up]); p.append(p[-1] + d * L / n)
    p = np.array(p); k[0] += 1; g.limb(p, np.linspace(R, R * .30, n + 1), BARK, k[0], sides=None if R > .02 else 7)
    if lv == 0: tips.append(p[5:]); return
    for j in range(4 if lv > 1 else 3): i = int(n * (.32 + .22 * j)) if lv > 1 else int(n * (.35 + .3 * j)); i = min(i, n - 1); e = unit(p[i + 1] - p[i]); s2 = unit(np.cross(e, ball(r, 1)[0])); branch(g, r, p[i], e * .7 + s2 * .75 + [0, 0, .12], L * r.uniform(.45, .62), R * (1 - .7 * i / n) * .58, lv - 1, tips, up * .4)

def bark_mat(n="bark", s=16): return rugged(n, s, (1, 1, .35), .010, moss=(.075, .115, .022), lo=.7, hi=1.3, mossy=(.30, .80))
def roots(g, r, at, n, R, reach):
    for k in range(n): a = k * 6.283 / n + r.normal(0, .15); u = np.linspace(0, 1, 16)[:, None]; L = r.uniform(.6, 1.1) * reach; q = np.array([math.cos(a), math.sin(a) * .8, 0]); g.limb(np.array(at) + q * (R * .45 + u * L) + np.array([0, 0, R * 1.9]) * (1 - u) ** 2.5 + np.array([-q[1], q[0], 0]) * .16 * np.sin(u * 4 + k) - [0, 0, .02 + .10 * u[-1, 0]] * u, np.linspace(R * .42, .015, 16), BARK, k + 20)
def climb(v, r, tp, n, leaf, H0, H1, R0, flare, top, dens):
    m = len(tp)
    for j in range(n): a = -1.57 + r.normal(0, .75); u = np.linspace(0, 1, 40); H = r.uniform(H0, H1); i = np.clip(np.searchsorted(tp[:, 2], u * H), 0, m - 1); R = R0 + flare * np.exp(-u * H * 2.2); a2 = a + .5 * np.sin(u * 4 + j); p = tp[i] + np.stack([np.cos(a2) * R, np.sin(a2) * R, u * 0], -1); p[:, 2] = u * H; v.tube(p, np.linspace(.011, .003, 40), 5, (.10, .085, .06)); ivy(v, r, p, np.stack([np.cos(a2), np.sin(a2), u * 0], -1), int(dens * H), leaf)
def leaves_on(v, b, r, tips, n, leaf, lo=-.45, hi=.45):
    T = np.concatenate(tips)
    for k in range(n): q = T[r.integers(0, len(T))]; spray(v, b, r, q, (r.normal(0, 1), r.normal(0, .55), r.uniform(lo, hi)), r.uniform(.22, .48), leaf)

def trunk(name, seed=6, lean=.10, w=3.4, h=4.8):
    r = RNG(seed); tp = smooth([(0, 0, -.2), (0, 0, .5), (lean * 1.2, .05, 1.6), (lean * 1.6, 0, 2.7), (lean * 3.4, 0, 3.8), (lean * 4, 0, 5.6)], 90); t = np.linspace(0, 1, 90); g = Geo(); g.limb(tp, .27 + .20 * np.exp(-t * 15) - .07 * t, BARK, seed); tips = []
    for i, d, L, R in ((48, (1.3, .2, .8), 1.7, .11), (60, (-1.3, -.2, .9), 1.7, .12), (70, (.9, -.4, 1.1), 1.4, .08), (56, (-.8, -.6, .2), .9, .04)): branch(g, r, tp[i], d, L, R, 2 if R > .05 else 1, tips)
    roots(g, r, (0, 0, 0), 9, .30, .95); o = g.build("t", bark_mat()); v, b = Geo(), Geo(); moss(v, r, o, 60000, .010, .026, -.10); climb(v, r, tp, 8, .075, 1.4, 3.9, .285, .20, None, 70); leaves_on(v, b, r, tips, 120, .085); v.build("v", leafy("v", .4, .36, .5)); b.build("b", plain("twig", .8)); P(name, w, h, .04, 1500, 64)

def bough(name):
    """the trunk stands at the left edge, its bough runs over the path; x in metres from the picture's middle"""
    r = RNG(12); W, H = 5.6, 3.7; X0 = -2.42; tp = smooth([(X0 - .05, .1, -.25), (X0, .1, .5), (X0 + .06, .08, 1.4), (X0 + .02, .1, 2.3), (X0 - .10, .1, 3.2), (X0 - .2, .1, 4.2)], 90); u = np.linspace(0, 1, 90); g = Geo(); g.limb(tp, .30 + .20 * np.exp(-u * 13) - .05 * u, BARK, 3)
    bp = smooth([(X0 - .02, .05, 1.80), (X0 + .42, -.05, 2.12), (-1.40, -.12, 2.30), (-.80, -.10, 2.22), (-.20, -.02, 2.06), (.40, .05, 2.10), (.95, .02, 2.27), (1.55, -.05, 2.30), (2.10, .0, 2.17), (2.75, .02, 2.28)], 150); u = np.linspace(0, 1, 150); g.limb(bp, .150 * (1 - u) ** .8 + .030 + .13 * np.exp(-u * 16), BARK, 7); tips = []
    for i, d, L, R in ((20, (.5, .3, 1.1), 1.35, .070), (41, (-.6, -.3, 1.), 1.1, .045), (58, (.6, .3, .9), 1.25, .055), (80, (-.3, -.2, 1.), 1.1, .040), (96, (.7, .3, .8), 1.2, .045), (114, (.3, -.3, 1.), .95, .034), (130, (.8, .2, .5), .8, .028), (48, (.5, -.7, -.05), .55, .020), (72, (-.5, -.7, -.10), .5, .018), (104, (.6, -.6, -.15), .55, .018), (122, (.7, -.4, -.3), .55, .018), (140, (.9, -.2, -.05), .5, .018)): branch(g, r, bp[i], d, L, R, 2 if R > .03 else 1, tips)
    roots(g, r, (X0, .1, 0), 9, .32, .95); o = g.build("t", bark_mat()); v, b = Geo(), Geo(); moss(v, r, o, 170000, .010, .030, .05)
    m = 700; i = (r.random(m) ** 1.1 * 146).astype(int); q = bp[i] + np.stack([r.normal(0, .02, m), r.normal(0, .06, m), -(.150 * (1 - i / 150) ** .8 + .03) * .85], -1); clump = np.array([max(0, mn.noise(Vector((x * 2.6, 0, 7))) + .22) * 1.5 for x in q[:, 0]]); v.blades(q, ball(r, m) * .12 + [0, 0, -1], ball(r, m), r.uniform(.05, .34, m) * clump + .015, .0020, (1, 1, .9, .8, .6, .2), tint(r, (.17, .19, .12), m), droop=.3)   # hanging moss
    leaves_on(v, b, r, tips, 270, .080)
    for c, n, L in ((bp[17], 8, .36), (bp[50] + [0, 0, .02], 7, .30), (bp[88] + [0, 0, .02], 6, .22), (tp[34] + [.27, -.2, 0], 7, .32)):   # ferns that live on the old wood
        for k in range(n):
            a = -.4 + k * .95; o2 = np.array([math.cos(a), math.sin(a) * .7 - .2, 0]); f = np.linspace(0, 1, 19)[:, None]; th = .35 + 1.7 * f; mid = c + np.array([0, 0, .06]) + np.cumsum((o2 * np.sin(th) + np.array([0, 0, 1.]) * np.cos(th)) * L / 19, 0); v.tube(mid, .0016, 3, (.10, .09, .04)); sd = np.array([-math.sin(a), math.cos(a), 0]); ll = L * .22 * np.sin(np.pi * np.minimum(1, f[:, 0] * .8 + .2)) ** .8
            for z in (-1, 1): v.blades(mid, sd * z + unit(np.gradient(mid, axis=0)) * .4, [0, 0, 1.], ll, ll * .15 + .001, (.7, 1, .8, .5, .1), (.12, .21, .055), droop=.4)
    climb(v, r, tp, 7, .075, 1.2, 3.2, .315, .20, None, 60); v.build("v", leafy("v", .4, .40, .5)); b.build("b", plain("twig", .8)); P(name, W, H, .03, 2200, 64, extra={"bough": [[round(float(p[0]) / W + .5, 4), round(float(p[2]) / H + .03, 4)] for p in bp[::7]]})

def cocoon(name):
    """silk around a sleeper: threads outside, light and the shadow of a folded wing inside"""
    r = RNG(14); W, H = .36, .86; zc = .30; a, b = .098, .235   # half axes
    def surf(u, v, k=1.): ph = v * math.pi; R = np.sin(ph) ** .82 * a * (1 + .10 * np.cos(ph)); return np.stack([np.cos(u) * R * k, np.sin(u) * R * k * .92, zc - np.cos(ph) * b * (1 + .02 * (k - 1))], -1)
    def silk(nm, col, through, dens, lo, group=None):
        m = bpy.data.materials.new(nm); m.use_nodes = True; T = m.node_tree; N, L = T.nodes, T.links; d = N.new("ShaderNodeBsdfDiffuse"); d.inputs[0].default_value = (*col, 1); t = N.new("ShaderNodeBsdfTranslucent"); t.inputs[0].default_value = (*col, 1); x = N.new("ShaderNodeMixShader"); x.inputs[0].default_value = through; L.new(d.outputs[0], x.inputs[1]); L.new(t.outputs[0], x.inputs[2]); tr = N.new("ShaderNodeBsdfTransparent"); y = N.new("ShaderNodeMixShader"); co = N.new("ShaderNodeTexCoord"); mp = N.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (1, 1, 3.2); L.new(co.outputs["Object"], mp.inputs[0]); q = N.new("ShaderNodeTexNoise"); q.inputs["Scale"].default_value = 26; q.inputs["Detail"].default_value = 6; L.new(mp.outputs[0], q.inputs[0]); mr = N.new("ShaderNodeMapRange"); mr.inputs[1].default_value = .3; mr.inputs[2].default_value = .7; mr.inputs[3].default_value = lo; mr.inputs[4].default_value = dens; L.new(q.outputs[0], mr.inputs[0]); L.new(mr.outputs[0], y.inputs[0]); L.new(tr.outputs[0], y.inputs[1]); L.new(x.outputs[0], y.inputs[2]); L.new(y.outputs[0], N["Material Output"].inputs[0]); return m
    s = Geo(); u, v = np.meshgrid(np.linspace(0, 2 * np.pi, 65), np.linspace(.004, .996, 49), indexing="ij"); p = surf(u, v); i, j = np.meshgrid(np.arange(64), np.arange(48), indexing="ij"); k = i * 49 + j; s.add(p, np.stack([k, k + 49, k + 50, k + 1], -1).reshape(-1, 4), (.8, .8, .8)); s.build("shell", silk("shell", (.46, .46, .45), .60, .96, .66)); f = Geo()
    for n in range(620):   # threads wind around it, each a little loose
        m = 46; t = np.linspace(0, 1, m); u0 = r.random() * 6.28; tw = r.choice([-1, 1]) * r.uniform(1.5, 6.5); v0, v1 = np.sort(r.uniform(-.02, 1.02, 2)); v1 = min(.995, max(v1, v0 + .25)); vv = np.clip(v0 + (v1 - v0) * t + .02 * np.sin(t * 9 + n), .004, .996); q = surf(u0 + tw * t, vv, 1.012 + r.uniform(0, .05)); f.tube(q, r.uniform(.00022, .00062), 3, np.array([.62, .62, .60]) * r.uniform(.8, 1.05))
    for n in range(38): x = r.normal(0, .006); q0 = surf(np.array(r.random() * 6.28), np.array(r.uniform(.86, .98))); t = np.linspace(0, 1, 20)[:, None]; top = np.array([x * 2.2, r.normal(0, .02), .845]); f.tube(q0 * (1 - t) + top * t + np.array([.012 * r.normal(), .01 * r.normal(), 0]) * np.sin(t * 3.14) - q0 * [1, 1, 0] * (np.sin(t * 3.14) * .55), r.uniform(.0003, .0009), 3, (.85, .85, .80))   # the silk stalk
    f.build("threads", leafy("thread", .4, .5, 1.0))
    def wing(file, corner, ang, k, deep, x0, y1, span, tall):   # the moth's own wings, folded down along the silk; their veins hold the light back
        n = 30; q = Geo(); s0, t0 = np.meshgrid(np.linspace(0, 1, n), np.linspace(0, 1, n), indexing="ij"); X = (x0 + s0 * span) * k; Y = (y1 - t0 * tall) * k; ca, sa = math.cos(ang), math.sin(ang); x = corner[0] + X * ca - Y * sa; z = corner[1] + X * sa + Y * ca
        ph = np.arccos(np.clip((zc - z) / b, -1, 1)); R = np.maximum(np.sin(ph), .02) ** .82 * a * (1 + .10 * np.cos(ph)) * deep; x = np.clip(x, -R * .98, R * .98); y = -np.sqrt(np.clip(R ** 2 - x ** 2, 0, None)) * .92; i, j = np.meshgrid(np.arange(n - 1), np.arange(n - 1), indexing="ij"); o = i * n + j
        q.add(np.stack([x, y, z], -1), np.stack([o, o + n, o + n + 1, o + 1], -1).reshape(-1, 4), np.stack([s0, 1 - t0, t0 * 0], -1).reshape(-1, 3)); m = bpy.data.materials.new(file); m.use_nodes = True; T = m.node_tree; N, L = T.nodes, T.links; at = N.new("ShaderNodeAttribute"); at.attribute_name = "col"; im = N.new("ShaderNodeTexImage"); im.image = bpy.data.images.load(os.path.join(OUT, file)); im.image.colorspace_settings.name = "Non-Color"; im.extension = "CLIP"; L.new(at.outputs["Vector"], im.inputs[0])
        mr = N.new("ShaderNodeMapRange"); mr.inputs[3].default_value = .02; mr.inputs[4].default_value = .36; L.new(im.outputs[0], mr.inputs[0]); t = N.new("ShaderNodeBsdfTranslucent"); L.new(mr.outputs[0], t.inputs[0]); tr = N.new("ShaderNodeBsdfTransparent"); x2 = N.new("ShaderNodeMixShader"); L.new(im.outputs[1], x2.inputs[0]); L.new(tr.outputs[0], x2.inputs[1]); L.new(t.outputs[0], x2.inputs[2]); L.new(x2.outputs[0], N["Material Output"].inputs[0]); q.build(file, m)
    wing("shade-hind.png", (-.044, .462), .13, .0465, .92, -.12, .42, 3.863, 8.6); wing("shade-fore.png", (-.036, .500), -1.34, .0560, .975, -.12, 2.42, 5.70, 3.34)
    bd = Geo(); bd.tube(np.stack([np.full(14, -.022), np.full(14, -.02), np.linspace(.50, .22, 14)], -1), .020 * np.sin(np.linspace(.35, 2.9, 14)) ** .6, 14, (.06, .06, .06)); bd.build("body", plain("body", .9)); lf = Geo()
    for n, (x, y, z, dx, L) in enumerate(((.02, .03, .80, .9, .15), (-.03, .02, .78, -1., .13), (.0, .04, .70, .5, .17))): lf.blades([(x * .3, y, z)], [(dx, -.2, -.55)], [(0, -.6, .8)], L, L * .30, (.05, .65, 1, .95, .7, .35, .02), (.10, .13, .055), droop=1.0, fold=.3)
    lf.build("leaves", leafy("lf", .45, .4)); mm = bpy.data.materials.new("glow"); mm.use_nodes = True
    for loc, e, rad in (((.0, .045, .33), .9, .016), ((.01, .045, .21), .5, .015), ((0, .045, .44), .45, .015)): d = bpy.data.lights.new("in", "POINT"); d.energy = e; d.shadow_soft_size = rad; o = bpy.data.objects.new("in", d); bpy.context.collection.objects.link(o); o.location = loc; o.lightgroup = "front"; o.visible_camera = False
    P(name, W, H, 0, 1100, 110, own=True)

def rosearch(name):
    r = RNG(15); W, H = 3.2, 3.0; fr, v = Geo(), Geo(); path = []
    for y in (-.32, .32):
        a = np.linspace(math.pi, 0, 34); arc = np.vstack([[(-1.12, y, z) for z in np.linspace(-.05, 1.6, 16)], np.stack([1.12 * np.cos(a), a * 0 + y, 1.6 + 1.02 * np.sin(a)], -1), [(1.12, y, z) for z in np.linspace(1.6, -.05, 16)]]); fr.tube(arc, .018, 8, IRON); path.append(arc)
    for i in range(0, 66, 4): fr.tube(np.linspace(path[0][i], path[1][i], 3), .009, 6, IRON)
    fr.build("f", plain("iron", .5, .3, .5)); M = np.array(path)
    for k in range(16): s = r.integers(0, 2); i0 = 0 if k % 2 else 65; n = 60; f = np.linspace(0, r.uniform(.55, 1), n) * 65 * (.62 if k > 11 else 1); i = np.abs(i0 - f); j = np.minimum(i.astype(int), 64); w = M[s][j] + (M[s][j + 1] - M[s][j]) * (i - j)[:, None]; q = w + np.stack([.09 * np.sin(f * .5 + k), .13 * np.sin(f * .33 + k * 2), .06 * np.cos(f * .41 + k)], -1); v.tube(q, np.linspace(.012, .004, n), 6, (.10, .095, .055))
    m = 9500; i = r.integers(0, 65, m); y = r.uniform(-.42, .42, (m, 1)); q = M[0][i] * [1, 0, 1] + y * [0, 1, 0]; o = unit(ball(r, m)); fat = np.where(q[:, 2] < 1.2, .10 + .07 * np.sin(q[:, 2] * 5 + np.sign(q[:, 0])), .17)[:, None]; q = q + o * fat * r.random((m, 1)) ** .5; v.blades(q, o + ball(r, m) * .6 + [0, 0, -.2], o * .5 + ball(r, m) * .5 + [0, 0, .6], .058 * r.uniform(.6, 1.2, m), .020, LEAF, tint(r, (.07, .125, .05), m, .22), droop=.6, fold=.25)
    for k in range(125):
        i = r.integers(4, 62); c = M[0][i] * [1, 0, 1] + [0, r.uniform(-.45, .3), 0]; d = unit(ball(r, 1)[0] + [0, -.75, .1]); c = c + d * r.uniform(.05, .15); R = r.uniform(.030, .052); a1 = unit(np.cross(d, [.2, .1, .95])); b1 = np.cross(d, a1); cc = np.array([(.74, .58, .60), (.78, .70, .66), (.68, .46, .52)][r.integers(0, 3)])
        for ring, (np_, tilt, s) in enumerate(((5, .95, 1.), (5, .62, .85), (4, .32, .66), (3, .1, .46))): t = np.arange(np_) * 6.283 / np_ + ring * .5 + r.random(); o = a1 * np.cos(t)[:, None] + b1 * np.sin(t)[:, None]; v.blades(np.repeat((c - d * R * .4)[None], np_, 0), o * tilt + d * (1.05 - tilt * .7), -o + d * .4, R * 1.35 * s, R * .75 * s, (.35, .8, 1, .95, .55), cc * (1 - .10 * ring), curl=.9 - ring * .1, fold=.25)
    v.build("v", leafy("v", .42, .42, .4)); P(name, W, H, .02, 1400, 64)

JOBS = {"pier": pier, "gateleaf": gateleaf, "post": post, "bracket": bracket, "lantern": lantern, "trunk-a": trunk, "trunk-b": lambda n: trunk(n, 17, -.12), "bough": bough, "cocoon": cocoon, "rosearch": rosearch}
if __name__ == "__main__":
    for n in sys.argv[sys.argv.index("--") + 1].split(","): reset(64); JOBS[n](n)
