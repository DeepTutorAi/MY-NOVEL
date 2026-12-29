# Library kit: mesh builder with solid-texture attributes, materials, and the render with separate light channels.
import bpy, math, os, random
import numpy as np
from mathutils import Matrix, Vector, Euler
HERE = os.path.dirname(os.path.abspath(__file__)); WIP = os.path.join(HERE, "wip"); TEX = os.path.join(HERE, "tex"); os.makedirs(WIP, exist_ok=True)
R = random.Random(7)
def T(x=0, y=0, z=0): return Matrix.Translation((x, y, z))
def Rx(a): return Matrix.Rotation(math.radians(a), 4, "X")
def Ry(a): return Matrix.Rotation(math.radians(a), 4, "Y")
def Rz(a): return Matrix.Rotation(math.radians(a), 4, "Z")
def S(x, y=None, z=None): return Matrix.Diagonal((x, x if y is None else y, x if z is None else z, 1))

# --- chamfered box topology, once
def _box():
    c = [(sx, sy, sz) for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)]; ix = {k: i for i, k in enumerate(c)}
    f, main = [], []
    for a in range(3):
        o = [k for k in range(3) if k != a]
        for s in (-1, 1):
            q = []
            for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                k = [0, 0, 0]; k[a] = s; k[o[0]] = u; k[o[1]] = v; q.append(ix[tuple(k)] * 3 + a)
            f.append(q); main.append(1)
    for a in range(3):
        b, d = [k for k in range(3) if k != a]
        for sb in (-1, 1):
            for sd in (-1, 1):
                k1 = [0, 0, 0]; k1[a] = -1; k1[b] = sb; k1[d] = sd; k2 = list(k1); k2[a] = 1; i, j = ix[tuple(k1)] * 3, ix[tuple(k2)] * 3
                f.append([i + b, j + b, j + d, i + d]); main.append(0)
    for i in range(8): f.append([i * 3, i * 3 + 1, i * 3 + 2]); main.append(0)
    C = np.array([c[i // 3] for i in range(24)], float); full = np.array([[1 if a == i % 3 else 0 for a in range(3)] for i in range(24)], float)
    P = C * (0.8 + .2 * full); out = []
    for q in f:
        n = np.cross(P[q[1]] - P[q[0]], P[q[2]] - P[q[0]]); out.append(q if n @ P[q].mean(0) > 0 else q[::-1])
    return C, full, out, main
BC, BF, BFACES, BMAIN = _box()

class MB:
    """Mesh builder: verts carry g (solid texture space, metres, x along the grain) and col; faces carry material and wear."""
    def __init__(s): s.v, s.g, s.c, s.f, s.m, s.w, s.n = [], [], [], [], [], [], 0
    def add(s, v, f, mat, col=(.16, .085, .045), M=None, g=None, wear=0.0):
        v = np.asarray(v, float); k = len(v); g = v.copy() if g is None else np.asarray(g, float)
        if M is not None: A = np.array(M); v = v @ A[:3, :3].T + A[:3, 3]
        s.v.append(v); s.g.append(g); col = np.asarray(col, float); s.c.append(np.broadcast_to(col, (k, 3)) if col.ndim == 1 else col)
        n = s.n; flip = -1 if M is not None and M.to_3x3().determinant() < 0 else 1; s.f += [[i + n for i in q[::flip]] for q in f]
        s.m += [mat] * len(f) if isinstance(mat, str) else list(mat); s.w += [wear] * len(f) if np.isscalar(wear) else list(wear); s.n += k
    def box(s, sx, sy, sz, M=None, mat="oak", col=None, bev=.004, grain=0, tint=.18, wear=1.0):
        """size sx,sy,sz; origin at bottom centre"""
        h = np.array([sx, sy, sz]) / 2; b = min(bev, h.min() * .8); v = BC * (h - b + BF * b); g = np.roll(v, -grain, axis=1) + [R.uniform(0, 60) for _ in range(3)]
        v = v + [0, 0, h[2]]; col = np.array(col if col is not None else (.16, .085, .045)) * R.uniform(1 - tint, 1 + tint)
        s.add(v, BFACES, mat, col, M, g, [0.0 if m else wear for m in BMAIN])
    def lathe(s, prof, M=None, mat="brass", col=(.72, .47, .2), seg=24, wear=None):
        """prof: [(r, z)] from bottom to top"""
        a = np.linspace(0, 2 * math.pi, seg, endpoint=False); v = np.array([[r * math.cos(t), r * math.sin(t), z] for r, z in prof for t in a]); n = len(prof)
        f = [[i * seg + j, i * seg + (j + 1) % seg, (i + 1) * seg + (j + 1) % seg, (i + 1) * seg + j] for i in range(n - 1) for j in range(seg)]
        if prof[0][0] > 1e-4: f.append([j for j in range(seg)][::-1])
        if prof[-1][0] > 1e-4: f.append([(n - 1) * seg + j for j in range(seg)])
        s.add(v, f, mat, col, M, v[:, [2, 0, 1]] + R.uniform(0, 60), 0.0)
    def tube(s, pts, rad, M=None, mat="brass", col=(.72, .47, .2), seg=8, closed=False, flat=None):
        """swept circle (or an oval when flat=(a, b)) with parallel transport"""
        P = np.array(pts, float); n = len(P); rad = np.broadcast_to(rad, (n,)) if np.ndim(rad) < 2 else rad
        t = np.roll(P, -1, 0) - np.roll(P, 1, 0)
        if not closed: t[0] = P[1] - P[0]; t[-1] = P[-1] - P[-2]
        t /= np.maximum(np.linalg.norm(t, axis=1)[:, None], 1e-9); u = np.cross(t[0], [0, 0, 1]); u = np.cross(t[0], [1, 0, 0]) if np.linalg.norm(u) < .1 else u; u /= np.linalg.norm(u)
        a = np.linspace(0, 2 * math.pi, seg, endpoint=False); v = []; L = 0; g = []
        for i in range(n):
            u = u - t[i] * (u @ t[i]); u /= np.linalg.norm(u); w = np.cross(t[i], u); L += np.linalg.norm(P[i] - P[i - 1]) if i else 0
            for q in a: v.append(P[i] + rad[i] * (u * math.cos(q) * (flat[0] if flat else 1) + w * math.sin(q) * (flat[1] if flat else 1))); g.append((L, rad[i] * math.cos(q), rad[i] * math.sin(q)))
        f = [[i * seg + j, i * seg + (j + 1) % seg, ((i + 1) % n) * seg + (j + 1) % seg, ((i + 1) % n) * seg + j] for i in range(n if closed else n - 1) for j in range(seg)]
        if not closed: f += [list(range(seg))[::-1], [(n - 1) * seg + j for j in range(seg)]]
        s.add(v, f, mat, col, M, np.array(g) + R.uniform(0, 60))
    def ring(s, rad, wide, thick, M=None, mat="brass", col=(.72, .47, .2), seg=96, a0=0, a1=360):
        """flat band around Z with a rectangular, slightly crowned section"""
        full = a1 - a0 >= 360; a = np.radians(np.linspace(a0, a1, seg, endpoint=not full)); t, w = thick / 2, wide / 2; b = min(t, w) * .35
        sec = [(t, -w + b), (t, w - b), (t - b, w), (-t + b, w), (-t, w - b), (-t, -w + b), (-t + b, -w), (t - b, -w)]; k = len(sec); m = len(a)
        v = [((rad + dr) * math.cos(q), (rad + dr) * math.sin(q), dz) for q in a for dr, dz in sec]; g = [(rad * q, dr, dz) for q in a for dr, dz in sec]
        f = [[i * k + j, ((i + 1) % m) * k + j, ((i + 1) % m) * k + (j + 1) % k, i * k + (j + 1) % k] for i in range(m if full else m - 1) for j in range(k)]
        if not full: f += [list(range(k)), [(m - 1) * k + j for j in range(k)][::-1]]
        s.add(v, f, mat, col, M, np.array(g) + R.uniform(0, 60), [1.0 if j % 2 else 0.0 for _ in range(m if full else m - 1) for j in range(k)] + ([] if full else [0, 0]))
    def mould(s, prof, length, M=None, mat="oak", col=None, tint=.12):
        """prof: closed (y, z) polygon, counter-clockwise seen from +X; swept along X, centred"""
        k = len(prof); h = length / 2; v = [(x, y, z) for x in (-h, h) for y, z in prof]; col = np.array(col if col is not None else (.16, .085, .045)) * R.uniform(1 - tint, 1 + tint)
        f = [[j, (j + 1) % k, k + (j + 1) % k, k + j] for j in range(k)] + [list(range(k))[::-1], [k + j for j in range(k)]]
        ar = sum(prof[i][0] * prof[(i + 1) % k][1] - prof[(i + 1) % k][0] * prof[i][1] for i in range(k))
        if ar > 0: f = [q[::-1] for q in f]
        s.add(v, f, mat, col, M, np.array(v) + R.uniform(0, 60))
    def surf(s, fn, nu, nv, M=None, mat="paper", col=(.75, .66, .48), uv=False, both=True):
        """grid surface fn(u, v) -> xyz, u and v in 0..1; g carries (u, v, id) when uv is set"""
        P = [fn(i / nu, j / nv) for j in range(nv + 1) for i in range(nu + 1)]; k = nu + 1; o = R.uniform(0, 60)
        g = [(i / nu, j / nv, o) for j in range(nv + 1) for i in range(nu + 1)] if uv else None
        s.add(P, [[j * k + i, j * k + i + 1, (j + 1) * k + i + 1, (j + 1) * k + i] for j in range(nv) for i in range(nu)], mat, col, M, g)
    def obj(s, name, coll=None, sharp=38):
        """one object per light channel: what shines belongs to the channel of its light"""
        if not s.v: return []
        V, G, C = np.concatenate(s.v), np.concatenate(s.g), np.concatenate(s.c); parts = {}
        for i, m in enumerate(s.m): parts.setdefault(SHINES.get(m, ""), []).append(i)
        out = []
        for grp, ids in parts.items():
            fs = [s.f[i] for i in ids]; ms = [s.m[i] for i in ids]; flat = np.fromiter((v for q in fs for v in q), np.int64); uq, inv = np.unique(flat, return_inverse=True); it = iter(inv.tolist()); fs = [[next(it) for _ in q] for q in fs]
            me = bpy.data.meshes.new(name + grp); me.from_pydata(V[uq].tolist(), [], fs)
            for an, ty, dom, dat in (("g", "FLOAT_VECTOR", "POINT", G[uq]), ("w", "FLOAT", "FACE", np.array([s.w[i] for i in ids], float))):
                me.attributes.new(an, ty, dom).data.foreach_set("vector" if ty == "FLOAT_VECTOR" else "value", dat.astype(np.float32).ravel())
            me.attributes.new("col", "FLOAT_COLOR", "POINT").data.foreach_set("color", np.concatenate([C[uq], np.ones((len(uq), 1))], 1).astype(np.float32).ravel())
            used = sorted(set(ms)); idx = {k: i for i, k in enumerate(used)}
            for k in used: me.materials.append(mat(k))
            me.polygons.foreach_set("material_index", np.array([idx[k] for k in ms], np.int32)); me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(sharp)); me.update()
            ob = bpy.data.objects.new(name + grp, me); (coll or bpy.context.scene.collection).objects.link(ob); out.append(ob)
            if grp: ob.lightgroup = grp
        s.__init__(); return out
SHINES = {"flame": "candle", "wax": "candle", "pgpage-l.png": "glow", "pgpage-r.png": "glow", "vthread": "glow", "ithread": "glow", "blank": "glow", "medal": "moon", "skydome": "moon", "skymoon": "moon", "skystar": "moon"}

def coll(name):
    c = bpy.data.collections.get(name)
    if not c: c = bpy.data.collections.new(name); bpy.context.scene.collection.children.link(c)
    return c
def inst(ob, M, c):
    o = bpy.data.objects.new(ob.name, ob.data); o.matrix_world = M; c.objects.link(o); return o

# --- materials
class NG:
    def __init__(s, name):
        s.m = bpy.data.materials.new(name); s.m.use_nodes = True; s.t = s.m.node_tree; s.t.nodes.clear(); s.out = s.t.nodes.new("ShaderNodeOutputMaterial")
    def n(s, ty, **kw):
        x = s.t.nodes.new("ShaderNode" + ty)
        for k, v in kw.items():
            if k.startswith("_"): setattr(x, k[1:], v)
        return x
    def put(s, sock, v):
        if isinstance(v, bpy.types.NodeSocket): s.t.links.new(v, sock)
        elif v is not None: sock.default_value = v
    def attr(s, name): return s.n("Attribute", _attribute_name=name)
    def math(s, op, a, b=None, c=None, clamp=False):
        x = s.n("Math", _operation=op, _use_clamp=clamp)
        for i, v in enumerate((a, b, c)): s.put(x.inputs[i], v) if v is not None else None
        return x.outputs[0]
    def vm(s, op, a, b): x = s.n("VectorMath", _operation=op); s.put(x.inputs[0], a); s.put(x.inputs[1], b); return x.outputs[0]
    def noise(s, vec, scale=1, detail=3, rough=.55, dist=0):
        x = s.n("TexNoise"); s.put(x.inputs["Vector"], vec); x.inputs["Scale"].default_value = scale; x.inputs["Detail"].default_value = detail; x.inputs["Roughness"].default_value = rough; x.inputs["Distortion"].default_value = dist; return x.outputs[0]
    def rng(s, v, a, b, c, d):
        x = s.n("MapRange"); s.put(x.inputs[0], v)
        for i, q in enumerate((a, b, c, d)): x.inputs[i + 1].default_value = q
        return x.outputs[0]
    def mix(s, f, a, b, mode="MIX"):
        x = s.n("Mix", _data_type="RGBA", _blend_type=mode); s.put(x.inputs[0], f); s.put(x.inputs[6], a if not isinstance(a, tuple) else (*a[:3], 1)); s.put(x.inputs[7], b if not isinstance(b, tuple) else (*b[:3], 1)); return x.outputs[2]
    def bsdf(s, col, rough=.5, metal=0, bump=None, dist=.001, strength=.6, spec=.5, emit=None, est=1.0):
        b = s.n("BsdfPrincipled"); s.put(b.inputs["Base Color"], (*col, 1) if isinstance(col, tuple) else col); s.put(b.inputs["Roughness"], rough); s.put(b.inputs["Metallic"], metal); b.inputs["Specular IOR Level"].default_value = spec
        if bump is not None: q = s.n("Bump"); q.inputs["Strength"].default_value = strength; q.inputs["Distance"].default_value = dist; s.put(q.inputs["Height"], bump); s.t.links.new(q.outputs[0], b.inputs["Normal"])
        if emit is not None: s.put(b.inputs["Emission Color"], (*emit, 1) if isinstance(emit, tuple) else emit); s.put(b.inputs["Emission Strength"], est)
        s.t.links.new(b.outputs[0], s.out.inputs[0]); return b
    def dust(s, amt=.5):
        """soft grey settling on what faces up"""
        z = s.n("SeparateXYZ"); s.put(z.inputs[0], s.n("NewGeometry").outputs["Normal"]); return s.math("MULTIPLY", s.rng(z.outputs[2], .75, 1, 0, 1), amt)

def m_wood(name, k=1.0, gloss=0.0, dust=.35):
    s = NG(name); g = s.attr("g").outputs["Vector"]; c = s.attr("col").outputs["Color"]; w = s.attr("w").outputs["Fac"]
    ring = s.noise(s.vm("MULTIPLY", g, (1.1, 17, 17)), 1, 4, .6, 1.1); fib = s.noise(s.vm("MULTIPLY", g, (9, 330, 330)), 1, 2, .6); blot = s.noise(g, 2.3, 2)
    f = s.math("ADD", s.rng(ring, .34, .66, .42, 1.45), s.rng(fib, .3, .7, -.24, .24)); f = s.math("MULTIPLY", f, s.rng(blot, .3, .7, .72 * k, 1.2 * k))
    f = s.math("MULTIPLY", f, s.math("ADD", 1, s.math("MULTIPLY", w, .75)))
    x = s.n("VectorMath", _operation="SCALE"); s.put(x.inputs[0], c); s.put(x.inputs[3], f); col = s.mix(s.dust(dust), x.outputs[0], (.17, .15, .13))
    s.bsdf(col, s.rng(ring, .3, .7, .56 - gloss, .38 - gloss), 0, s.math("ADD", fib, s.math("MULTIPLY", ring, .6)), .0012, .5); return s.m
def m_leather(name):
    s = NG(name); g = s.attr("g").outputs["Vector"]; c = s.attr("col").outputs["Color"]; w = s.attr("w").outputs["Fac"]
    a = s.noise(g, 26, 5, .62); fine = s.noise(g, 520, 2); x = s.n("VectorMath", _operation="SCALE"); s.put(x.inputs[0], c); s.put(x.inputs[3], s.rng(a, .3, .72, .55, 1.35))
    wear = s.math("MULTIPLY", s.math("ADD", w, .12), s.rng(a, .42, .66, 0, .9), clamp=True); col = s.mix(wear, x.outputs[0], (.34, .21, .12)); col = s.mix(s.dust(.4), col, (.17, .15, .13))
    s.bsdf(col, s.rng(a, .3, .7, .62, .4), 0, s.math("ADD", fine, a), .0009, .5); return s.m
def m_gilt(name):
    s = NG(name); g = s.attr("g").outputs["Vector"]; c = s.attr("col").outputs["Color"]; k = s.rng(s.noise(g, 70, 4, .7), .40, .56, .25, 1)
    s.bsdf(s.mix(k, c, (.86, .58, .22)), s.rng(k, 0, 1, .6, .3), s.math("MULTIPLY", k, .85)); return s.m
def m_brass(name, pat=1.0):
    s = NG(name); g = s.attr("g").outputs["Vector"]; c = s.attr("col").outputs["Color"]; w = s.attr("w").outputs["Fac"]; a = s.noise(g, 17, 6, .66); fine = s.noise(g, 190, 3, .6)
    k = s.math("SUBTRACT", s.rng(s.math("ADD", a, s.math("MULTIPLY", s.math("SUBTRACT", fine, .5), .3)), .36, .60, 0, 1), s.math("MULTIPLY", w, .5), clamp=True); k = s.math("MULTIPLY", k, .72 * pat)
    s.bsdf(s.mix(k, c, (.15, .095, .05)), s.rng(k, 0, 1, .24, .56), 1, fine, .0004, .35); return s.m
def m_paper(name):
    s = NG(name); g = s.attr("g").outputs["Vector"]; c = s.attr("col").outputs["Color"]; ed = s.noise(s.vm("MULTIPLY", g, (3, 3, 900)), 1, 2); fox = s.noise(g, 30, 5, .65)
    x = s.n("VectorMath", _operation="SCALE"); s.put(x.inputs[0], c); s.put(x.inputs[3], s.rng(ed, .3, .7, .62, 1.12)); s.bsdf(s.mix(s.rng(fox, .52, .75, 0, .6), x.outputs[0], (.36, .22, .1)), .85, 0, ed, .0006, .5, .2); return s.m
def m_plain(name, rough=.8, metal=0, var=.35, bump=.002, scale=9, spec=.4, dust=0):
    s = NG(name); g = s.attr("g").outputs["Vector"]; c = s.attr("col").outputs["Color"]; a = s.noise(g, scale, 6, .62); x = s.n("VectorMath", _operation="SCALE"); s.put(x.inputs[0], c); s.put(x.inputs[3], s.rng(a, .3, .7, 1 - var, 1 + var))
    s.bsdf(s.mix(s.dust(dust), x.outputs[0], (.2, .19, .18)) if dust else x.outputs[0], rough, metal, a, bump, .6, spec); return s.m
def m_wax(name):
    # col.r holds how close the wax is to the flame (0..1): the top of a burning candle glows from inside
    s = NG(name); q = s.n("SeparateColor"); s.put(q.inputs[0], s.attr("col").outputs["Color"]); t = s.math("POWER", q.outputs[0], 1.7)
    s.bsdf((.78, .66, .46), .42, 0, None, emit=(1, .47, .14), est=s.math("MULTIPLY", t, 2.4)); return s.m
def m_emit(name, col, k):
    s = NG(name); e = s.n("Emission"); e.inputs[0].default_value = (*col, 1); e.inputs[1].default_value = k; s.t.links.new(e.outputs[0], s.out.inputs[0]); return s.m
def m_flame(name):
    s = NG(name); q = s.n("SeparateXYZ"); s.put(q.inputs[0], s.attr("g").outputs["Vector"]); t = q.outputs[0]; c = s.mix(s.rng(t, .0, .22, 0, 1), (.12, .22, 1), s.mix(s.rng(t, .3, 1, 0, 1), (1, .72, .3), (1, .42, .08)))
    e = s.n("Emission"); s.put(e.inputs[0], c); s.put(e.inputs[1], s.rng(t, 0, .35, 1.5, 26)); s.t.links.new(e.outputs[0], s.out.inputs[0]); return s.m
def img(path, non=False):
    im = bpy.data.images.load(path, check_existing=True); im.colorspace_settings.name = "Non-Color" if non else "sRGB"; return im
def m_image(name, file, emit=0.0, base=1.0, glow=None, glowk=6.0, alpha=False, rough=.85):
    """a picture on g.xy: base colour, optional emission from the same picture or from a second one"""
    s = NG(name); g = s.attr("g").outputs["Vector"]; t = s.n("TexImage", _extension="EXTEND"); t.image = img(os.path.join(TEX, file)); s.put(t.inputs[0], g)
    if emit: e = s.n("Emission"); s.put(e.inputs[0], t.outputs[0]); e.inputs[1].default_value = emit; s.t.links.new(e.outputs[0], s.out.inputs[0]); return s.m
    x = s.n("VectorMath", _operation="SCALE"); s.put(x.inputs[0], t.outputs[0]); x.inputs[3].default_value = base; b = s.bsdf(x.outputs[0], rough, 0, s.noise(g, 60, 4), .0006, .4, .2)
    if glow: q = s.n("TexImage", _extension="EXTEND"); q.image = img(os.path.join(TEX, glow)); s.put(q.inputs[0], g); s.put(b.inputs["Emission Color"], q.outputs[0]); b.inputs["Emission Strength"].default_value = glowk
    return s.m
def m_floor(name):
    """polished floor; the inlay picture holds R brass, G pale stone, B joints on g.xy"""
    s = NG(name); g = s.attr("g").outputs["Vector"]; o = s.n("NewGeometry").outputs["Position"]; t = s.n("TexImage", _extension="CLIP"); t.image = img(os.path.join(TEX, "compass.png"), True); s.put(t.inputs[0], g); q = s.n("SeparateColor"); s.put(q.inputs[0], t.outputs[0])
    br, st, jo = q.outputs[0], q.outputs[1], q.outputs[2]; v = s.noise(o, 3.2, 7, .68, 2.2); vein = s.math("POWER", s.math("SUBTRACT", 1, s.math("MULTIPLY", s.math("ABSOLUTE", s.math("SUBTRACT", v, .5)), 5), clamp=True), 5); smud = s.noise(o, 6, 5, .7)
    dark = s.mix(s.math("MULTIPLY", vein, .55), s.mix(s.rng(v, .3, .7, 0, 1), (.010, .011, .017), (.030, .028, .034)), (.13, .125, .14)); pale = s.mix(s.rng(v, .3, .7, 0, 1), (.17, .15, .13), (.36, .32, .27))
    c = s.mix(st, dark, pale); c = s.mix(jo, c, (.004, .004, .004)); pat = s.rng(s.noise(o, 21, 6, .66), .4, .62, 0, .55); c = s.mix(br, c, s.mix(pat, (.95, .60, .22), (.34, .20, .09)))
    rough = s.math("ADD", s.rng(smud, .3, .7, .10, .30), s.math("MULTIPLY", br, .10)); s.bsdf(c, rough, s.math("MULTIPLY", br, .55), s.math("SUBTRACT", s.math("MULTIPLY", br, .5), jo), .0012, .7, .6); return s.m
def m_glass(name):
    s = NG(name); fr = s.n("LayerWeight"); fr.inputs[0].default_value = .35; t = s.n("BsdfTransparent"); t.inputs[0].default_value = (.93, .96, 1, 1); gl = s.n("BsdfAnisotropic"); gl.inputs["Roughness"].default_value = .05; m = s.n("MixShader"); s.put(m.inputs[0], s.math("MULTIPLY", fr.outputs[0], .7)); s.t.links.new(t.outputs[0], m.inputs[1]); s.t.links.new(gl.outputs[0], m.inputs[2]); s.t.links.new(m.outputs[0], s.out.inputs[0]); return s.m
def m_glowing(name, k, emit, rough=.8):
    s = NG(name); c = s.attr("col").outputs["Color"]; s.bsdf(c, rough, 0, None, emit=emit, est=k); return s.m
def m_thread(name): return m_plain(name, .7, 0, .1)
MAKE = {"oak": lambda n: m_wood(n), "polish": lambda n: m_wood(n, 1.0, .2, .08), "oakdark": lambda n: m_wood(n, .5), "leather": m_leather, "gilt": m_gilt, "brass": m_brass, "bright": lambda n: m_brass(n, .45), "paper": m_paper,
        "stone": lambda n: m_plain(n, .86, 0, .45, .006, 7, .3, .3), "iron": lambda n: m_plain(n, .5, .8, .4, .001, 20), "plaster": lambda n: m_plain(n, .9, 0, .25, .003, 5, .2), "wax": m_wax, "flame": m_flame, "wick": lambda n: m_plain(n, .9),
        "thread": m_thread, "cloth": lambda n: m_plain(n, .8, 0, .16, .0006, 300, .2), "ink": lambda n: m_plain(n, .15, 0, .1), "glaze": lambda n: m_plain(n, .12, 0, .3, .0005, 6, .8, .3), "glass": m_glass, "sand": lambda n: m_plain(n, .9), "feather": lambda n: m_plain(n, .8, 0, .15), "silver": lambda n: m_plain(n, .38, .35, .2, .0002, 90),
        "vthread": lambda n: m_glowing(n, .8, (.42, .18, 1)), "ithread": lambda n: m_glowing(n, .7, (.30, .72, 1)), "blank": lambda n: m_glowing(n, .75, (.30, .70, 1)), "medal": lambda n: m_image(n, "medal.png", glow="medal-glow.png", glowk=.8, rough=.35),
        "skydome": lambda n: m_image(n, "dome.png", emit=.56), "skymoon": lambda n: m_image(n, "win-moon.png", emit=1), "skystar": lambda n: m_image(n, "win-star.png", emit=1), "floor": m_floor, "leaf": lambda n: m_plain(n, .45, 0, .4, .001, 20)}
CACHE = {}
def mat(k):
    if k not in CACHE: CACHE[k] = MAKE[k](k)
    return CACHE[k]

# --- lights: every lamp belongs to a channel
def lamp(kind, loc, watts, colour, group, size=.03, target=None, only=None, shine=False, **kw):
    d = bpy.data.lights.new(group, kind); d.energy = watts; d.color = colour
    if kind == "AREA": d.shape = "RECTANGLE"; d.size = size if np.isscalar(size) else size[0]; d.size_y = size if np.isscalar(size) else size[1]
    elif kind == "SUN": d.angle = size
    else: d.shadow_soft_size = size
    for a, b in kw.items(): setattr(d, a, b)
    o = bpy.data.objects.new(group, d); coll("lights").objects.link(o); o.location = loc; o.lightgroup = group
    if target is not None: o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    o.visible_camera = False; o.visible_glossy = kind != "AREA" or shine
    if only: o.light_linking.receiver_collection = only
    return o

GROUPS = ("moon", "candle", "glow")
def setup():
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = "CYCLES"; p = bpy.context.preferences.addons["cycles"].preferences; p.compute_device_type = "OPTIX"; p.refresh_devices()
    for d in p.devices: d.use = d.type == "OPTIX"
    c = s.cycles; c.device = "GPU"; c.use_adaptive_sampling = True; c.adaptive_threshold = .02; c.max_bounces = 5; c.diffuse_bounces = 3; c.glossy_bounces = 3; c.transmission_bounces = 2; c.transparent_max_bounces = 12; c.sample_clamp_indirect = 3; c.sample_clamp_direct = 0; c.blur_glossy = .6; c.caustics_reflective = c.caustics_refractive = False; c.use_light_tree = True
    s.render.use_persistent_data = False; s.view_settings.view_transform = "Raw"; s.world = bpy.data.worlds.new("w"); s.world.use_nodes = True; s.world.lightgroup = "moon"; return s
def world(col, k): b = bpy.context.scene.world.node_tree.nodes["Background"]; b.inputs[0].default_value = (*col, 1); b.inputs[1].default_value = k

def render(tag, w, h, samples, mist=(5, 10)):
    """writes wip/<tag>-{moon,candle,glow,mist}.npy, each denoised on its own"""
    s = bpy.context.scene; vl = s.view_layers[0]; s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = w, h, 100; s.cycles.samples = samples
    s.world.mist_settings.start, s.world.mist_settings.depth, s.world.mist_settings.falloff = mist[0], mist[1], "LINEAR"
    for g in GROUPS: vl.lightgroups.add(name=g)
    vl.use_pass_mist = True; vl.cycles.denoising_store_passes = True; s.cycles.use_denoising = False
    t = bpy.data.node_groups.new("c", "CompositorNodeTree"); s.compositing_node_group = t; r = t.nodes.new("CompositorNodeRLayers"); f = t.nodes.new("CompositorNodeOutputFile")
    f.directory = WIP; f.file_name = tag + "_"; f.format.media_type = "IMAGE"; f.format.file_format = "OPEN_EXR"; f.format.color_depth = "16"; f.format.color_mode = "RGB"
    for g in GROUPS + ("mist",):
        f.file_output_items.new("RGBA", g); d = t.nodes.new("CompositorNodeDenoise"); d.inputs["HDR"].default_value = g != "mist"
        t.links.new(r.outputs["Mist" if g == "mist" else "Combined_" + g], d.inputs["Image"]); t.links.new(r.outputs["Denoising Albedo"], d.inputs["Albedo"]); t.links.new(r.outputs["Denoising Normal"], d.inputs["Normal"]); t.links.new(d.outputs[0], f.inputs[g])
    s.render.filepath = os.path.join(WIP, tag + "_full"); bpy.ops.render.render(write_still=False)
    for g in GROUPS + ("mist",):
        c = sorted((x for x in os.listdir(WIP) if x.startswith(tag + "_") and x.endswith(".exr") and g in x), key=lambda x: os.path.getmtime(os.path.join(WIP, x))); p = os.path.join(WIP, c[-1]); im = bpy.data.images.load(p); im.colorspace_settings.name = "Non-Color"
        a = np.empty(len(im.pixels), np.float32); im.pixels.foreach_get(a); a = a.reshape(im.size[1], im.size[0], -1)[::-1, :, :3]; bpy.data.images.remove(im); np.save(os.path.join(WIP, f"{tag}-{g}.npy"), (a[..., :1] if g == "mist" else a).astype(np.float16)); os.remove(p)
    print("DONE", tag, w, h, samples)
