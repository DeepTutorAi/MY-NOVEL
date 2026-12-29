# blender -b --factory-startup -P live.py -- <name,...> [picture scale] [sample scale]: the plates the live scene adds to plants.py and props.py, and calmer versions of some
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gkit
from gkit import *
from plants import P, ball, tint, LEAF, PETAL, BLADE, K, Q, leafball
from props import block, lathe, ivy, moss, smooth, bark_mat, spray, wing_patch, STONE, IRON, BARK, MOSS
from mathutils import noise as mn

def soft_rig(sky=.26, back=2.7, angle=9):
    """calmer moonlight for masses of leaves, so that they read as crowns and not as sparks"""
    old = gkit.rig
    def rig(own=False): sun((.22, -1, -.62), back, angle, "back"); sun((1, .62, -.12), 3.1, 14, "left"); sun((-1, .62, -.12), 3.1, 14, "right"); (own or sun((.05, 1, -.22), 3.1, 14, "front")); bpy.context.scene.world.node_tree.nodes["Background"].inputs[1].default_value = sky
    gkit.rig = rig; return lambda: setattr(gkit, "rig", old)

def grass(name, seed, heads):
    """a strip of grass, as wide as four tufts"""
    r = RNG(seed); g = Geo(); W, H, n = 2.3, .58, 640; x = r.uniform(-.46, .46, n) * W; clump = .55 + .45 * np.sin(x * 5.1 + seed) * np.sin(x * 11.3 + 2 * seed); y = r.normal(0, .09, n); az = r.random(n) * 6.28; o = np.stack([np.cos(az), np.sin(az) * .6, np.zeros(n)], -1); L = .36 * r.uniform(.45, 1.1, n) * (.62 + .55 * clump) * (1 - .55 * np.clip(np.abs(x) / (W * .46) - .72, 0, 1) / .28); al = o * r.uniform(.08, .5, (n, 1)) + [0, 0, 1]
    g.blades(np.stack([x, y, np.full(n, -.03)], -1), al, -o + [0, 0, .2], L, .0050 * r.uniform(.6, 1.2, n), BLADE, tint(r, (.070, .118, .050), n), droop=r.uniform(.3, 1.6, n), fold=.35, tipcol=tint(r, (.13, .175, .080), n))
    for k in range(heads):
        q = np.array([r.uniform(-.44, .44) * W, r.normal(0, .08), 0]); a = r.random() * 6.28; tip = g.blades([q], [(math.cos(a) * .12, math.sin(a) * .1, 1)], [(0, -1, .1)], r.uniform(.36, .52), .0018, (1, 1, 1, 1, 1, .8), (.12, .13, .06), droop=.3)[0]; m = 26; b = tip + np.stack([r.normal(0, .003, m), r.normal(0, .003, m), -np.linspace(0, .10, m)], -1); g.blades(b, ball(r, m) * [.6, .6, .4] + [0, 0, .8], ball(r, m), .012, .0024, (.4, 1, .1), tint(r, (.24, .22, .14), m))
    g.build("g", leafy("g", .6, .42, .2)); P(name, W, H, .05, 1000, 64)

def bloom(g, at, face, size, o, r):
    """the moonflower of flower.vert.glsl, small; o: 0 shut, 1 open"""
    nu, nv = 25, 10; u, v = np.meshgrid(np.linspace(0, 1, nu), np.linspace(0, 1, nv), indexing="ij"); th = u * 2 * np.pi; lobe = .5 + .5 * np.cos(5 * th); st = lambda a, b, x: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1)); s = np.clip((v - .52) / .48, 0, 1); tip = st(.78, 1, v)
    ro = np.where(v < .52, .04 + .095 * st(0, .52, v), .135 + .865 * s ** 1.45) * (1 + tip * (.24 * lobe ** 7 - .06)); zo = np.where(v < .52, v / .52 * .92, .92 + .30 * np.sin(s * 2.35)); rb = (.04 + .065 * st(0, .42, v)) * (1 - .86 * st(.5, 1, v)); zb = v * 1.7; q = o * o * (.35 + .65 * o); R = (rb * (1 - q) + ro * q) * size; z = (zb * (1 - o) + zo * o) * size; th = th + (1 - o) * 2.6 * st(.28, 1, v) + r.random() * 6
    d = unit(np.array(face, float)); a = unit(np.cross(d, [.13, .05, .99])); b = np.cross(a, d); p = np.array(at) + (np.cos(th) * R)[..., None] * a + (np.sin(th) * R)[..., None] * b + z[..., None] * d; i, j = np.meshgrid(np.arange(nu - 1), np.arange(nv - 1), indexing="ij"); k = i * nv + j
    shut, white = np.array((.17, .25, .12)), np.array((.80, .85, .80)); c = (shut * (1 - o) + white * o)[None, None] * (.55 + .45 * st(.1, .6, v))[..., None]; g.add(p, np.stack([k, k + nv, k + nv + 1, k + 1], -1).reshape(-1, 4), c.reshape(-1, 3))

def drift(name, o):
    """a tongue of the meadow: low plants under many flowers; the same plants shut and open"""
    r = RNG(71); g, f = Geo(), Geo(); W, H = 3.5, .92
    for k in range(40):
        x = r.uniform(-.44, .44) * W; y = r.uniform(-.35, .35); h = r.uniform(.42, .72) * (1 - .5 * (abs(x) / (W * .46)) ** 4); m = 17; q = np.array([x, y, 0]); t = r.random((m, 1)) ** .7; b = q + np.array([0, 0, h]) * t + ball(r, m) * [.13, .10, .03]; g.blades(b, ball(r, m) * [1, .8, .3] + [0, 0, .25], ball(r, m) * .4 + [0, 0, 1], r.uniform(.09, .15, m), r.uniform(.026, .040, m), (.05, .62, 1, .93, .66, .34, .02), tint(r, (.080, .130, .075), m), droop=r.uniform(.4, 1.6, m), fold=.3)
        for j in range(7): at = q + np.array([r.normal(0, .13), r.normal(0, .08), h * r.uniform(.74, 1.14)]); bloom(f, at, (r.normal(0, .35), -r.uniform(.45, 1), r.uniform(.45, 1)), r.uniform(.028, .050), o, r)
    n = 420; x = r.uniform(-.48, .48, n) * W; g.blades(np.stack([x, r.normal(-.1, .2, n), np.full(n, -.03)], -1), ball(r, n) * [.4, .3, 0] + [0, 0, 1], ball(r, n), r.uniform(.18, .46, n), .0052, BLADE, tint(r, (.065, .11, .05), n), droop=.9, fold=.3)
    g.build("g", leafy("g", .6, .40, .2)); off = soft_rig(.16, 3.4, 5)
    if o < .5: f.build("f", leafy("f", .5, .45)); P(name, W, H, .05, 1000, 80); off(); return
    m = leafy("f", .55, .55, .2, 1.1); T = m.node_tree; b = T.nodes["Principled BSDF"]; at = [n for n in T.nodes if n.type == "ATTRIBUTE"][0]; b.inputs["Emission Strength"].default_value = .35; T.links.new(at.outputs["Color"], b.inputs["Emission Color"]); e = f.build("f", m); e.lightgroup = "front"; P(name, W, H, .05, 1000, 80, own=True); off()

def farwood(name):
    """a far line of trees that ends by itself on both sides"""
    r = RNG(83); g, b = Geo(), Geo(); W, H = 36, 9.6
    for k in range(34):
        x = np.clip(r.normal(0, .19), -.37, .37) * W; f = 1 - .72 * (abs(x) / (W * .40)) ** 2; y = r.uniform(-3, 3); h = r.uniform(2.6, 6.6) * f; b.tube(np.linspace([x, y, -.3], [x + r.normal(0, .3), y, h * .7], 6), np.linspace(.20, .07, 6), 7, (.09, .08, .07))
        [leafball(r, g, np.array([x + r.normal(0, 1.05), y + r.normal(0, .5), h * r.uniform(.30, .92)]), r.uniform(.4, 1.0) * (.4 + .6 * f), 330, .19, (.070, .11, .055), (1.2, 1, .8), out=.7, wide=.45) for j in range(13)]
    for k in range(40): x = np.clip(r.normal(0, .22), -.43, .43) * W; c = np.array([x, r.uniform(-3, 1), r.uniform(.1, .6)]); leafball(r, g, c, r.uniform(.5, 1.0) * (1.1 - .8 * (abs(x) / (W * .46)) ** 2), 330, .18, (.06, .10, .05), (1.6, 1, .7), out=.7, wide=.45)
    g.build("g", leafy("g", .8, .42, .08)); b.build("b", plain("b", .9)); off = soft_rig(.32, 2.6, 12); P(name, W, H, .03, 1000, 48); off()

def hollow(name):
    """a mossy boulder among ferns, small pale mushrooms at its foot"""
    r = RNG(91); g, v = Geo(), Geo(); W, H = 2.7, 1.45
    for c, s, sd in (((-.18, .12, .30), (1.05, .8, .82), 1), ((.62, -.02, .14), (.62, .5, .46), 2)):
        n = 40; u, w = np.meshgrid(np.linspace(0, 2 * np.pi, 2 * n), np.linspace(.02, np.pi - .02, n), indexing="ij"); d = np.stack([np.sin(w) * np.cos(u), np.sin(w) * np.sin(u), np.cos(w)], -1); k = 1 + .22 * (field(0, d[..., 0] * .19 + sd * .3, d[..., 2] * .19 + d[..., 1] * .11) - .5) * 2 + .10 * (field(1, d[..., 0] * .23 + d[..., 1] * .17, d[..., 2] * .21 + sd * .4) - .5) * 2; p = d * k[..., None] * np.array(s) * .5 + c; i, j = np.meshgrid(np.arange(2 * n - 1), np.arange(n - 1), indexing="ij"); q = i * n + j; g.add(p, np.stack([q, q + n, q + n + 1, q + 1], -1).reshape(-1, 4), np.array(STONE) * .8)
    o = g.build("r", rugged("r", 7, (1, 1, 1), .02, moss=(.075, .115, .025), rough=.85, lo=.6, hi=1.35, mossy=(.12, .6))); moss(v, r, o, 60000, .010, .028, -.05)
    for (x, y, z, n, L) in ((-.85, -.15, 0, 9, .85), (.98, .05, 0, 8, .72), (.22, -.32, 0, 7, .50), (-.18, .02, .66, 6, .46), (-.42, .3, 0, 8, .95)):
        for k in range(n):
            a = k * 2.4 + r.normal(0, .3); o2 = np.array([math.cos(a), math.sin(a) * .8, 0]); l = L * r.uniform(.75, 1.05); m = 30; f = np.linspace(0, 1, m)[:, None]; th = r.uniform(.15, .5) + 1.35 * f ** 1.5; mid = np.array([x, y, z]) + np.cumsum((o2 * np.sin(th) + np.array([0, 0, 1.]) * np.cos(th)) * l / m, 0); v.tube(mid, np.linspace(.004, .0012, m), 4, (.10, .085, .04)); sd = np.array([-math.sin(a), math.cos(a), 0]); t = unit(np.gradient(mid, axis=0)); ll = l * .20 * np.sin(np.pi * np.minimum(1, f[:, 0] * .8 + .2)) ** .7; c = tint(r, (.115, .20, .055), m, .1)
            for s in (-1, 1): v.blades(mid, sd * s + t * .34, unit(np.cross(sd, t)) * -1, ll, l * .0135, (.75, 1, .92, .78, .55, .28, .04), c, droop=.55, fold=.3, tipcol=c * 1.35)
    s = Geo()
    for k in range(17): x, y, h = r.normal(.18, .34), -.42 + r.normal(0, .07), r.uniform(.05, .13); R = h * r.uniform(.30, .42); lathe(s, [(.006, 0), (.005, h * .6), (.006, h * .85), (R, h * .84), (R * .92, h * .98), (R * .55, h * 1.12), (.001, h * 1.18)], 14, np.array((.62, .60, .52)) * r.uniform(.8, 1.1), (x, y, 0))
    s.build("s", leafy("s", .5, .5)); v.build("v", leafy("v", .48, .42, .3)); P(name, W, H, .04, 1100, 72)

def pier(name):
    """turned a little, so that its side towards the path is seen; worn edges, a heavy cap"""
    r = RNG(3); g = Geo(); v = Geo(); z = -.05; S2 = (.26, .255, .245)
    for k in range(9):
        h = .285; b = .64 + (.12 if k == 0 else 0); cut = ((0, b),) if k == 0 else ((-b * .23, b * .54 - .008), (b * .27, b * .46 - .008)) if k % 2 else ((-b * .30, b * .40 - .008), (b * .20, b * .60 - .008)); [block(g, (x + r.normal(0, .004), r.normal(0, .005), z + h / 2), (wd, b + r.normal(0, .010), h - .012), r, bev=.040, col=np.array(S2) * r.uniform(.70, 1.18), n=7) for x, wd in cut]; z += h
    block(g, (0, 0, z + .045), (.78, .78, .09), r, .03, S2, 7); block(g, (0, 0, z + .145), (.96, .96, .12), r, .045, S2, 7); block(g, (0, 0, z + .255), (.70, .70, .10), r, .03, S2, 7); lathe(g, [(.02, z + .30), (.15, z + .305), (.115, z + .35), (.10, z + .385)] + [(.225 * math.sin(a), z + .59 - .225 * math.cos(a)) for a in np.linspace(.35, 3.1, 18)], 36, np.array(S2) * .95)
    turn = math.radians(-27); st = g.build("p", rugged("p", 8, (1, 1, 1), .030, moss=(.075, .11, .025), rough=.88, lo=.42, hi=1.55, mossy=(.42, .95)), smooth=False); st.rotation_euler = (0, 0, turn); moss(v, r, st, 24000, .008, .022, .35); mo = v.build("m", leafy("m", .6, .3, .2)); mo.rotation_euler = (0, 0, turn); v = Geo()
    for j in range(6):   # ivy climbs the outer edge only; the stone stays visible
        x = -.40 + j * .045 + r.normal(0, .02); t = np.linspace(0, 1, 24); H = r.uniform(1.2, 2.6) * (1 - .09 * j); p = np.stack([np.clip(x + .05 * np.sin(t * 5 + j), -.46, -.12), np.full(24, -.30) + .30 * np.clip(-.22 - x, 0, 1), t * H], -1); v.tube(p, np.linspace(.009, .002, 24), 5, (.10, .085, .06)); ivy(v, r, p, np.tile([-.35, -1, 0], (24, 1)), int(85 * H), .078)
    v.build("v", leafy("v", .45, .34, .3)); P(name, 1.35, 3.45, .02, 1400, 80)

def wisteria(name):
    """three heavy masses of long racemes"""
    r = RNG(10); g, b = Geo(), Geo(); W, H = 2.3, 1.55; top = H * .97
    for k in range(4): t = np.linspace(-.62, .62, 20); b.limb(np.stack([t * W, r.uniform(-.12, .12) + .05 * np.sin(t * 9 + k), top - .05 - .05 * k - .06 * np.cos(t * 5 + k * 1.7)], -1), r.uniform(.016, .032), (.13, .105, .085), k)
    for (cx, n, reach) in ((-.66, 8, 1.0), (.08, 9, 1.18), (.74, 6, .82)):
        for k in range(n):
            x = cx + r.normal(0, .15); L = reach * r.uniform(.62, 1.0) * (1.05 - abs(x - cx)); y = r.uniform(-.2, .2); z0 = top - r.uniform(.05, .26); m0 = 18; t = np.linspace(0, 1, m0); pts = np.stack([x + .03 * np.sin(t * 4 + k), y + .02 * np.cos(t * 5 + k), z0 - t * L], -1); g.tube(pts, np.linspace(.003, .001, m0), 4, (.14, .16, .09)); m = int(400 * L); f = r.random(m) ** .85; q = np.stack([np.interp(f, t, pts[:, i]) for i in range(3)], -1); a = r.random(m) * 6.28; R = .074 * (1 - f) ** .55 + .010; o = np.stack([np.cos(a), np.sin(a), np.full(m, .12)], -1); c = q + o * R[:, None]; hue = np.array([[.48, .38, .72]]) * (1 - f[:, None]) + np.array([[.25, .16, .50]]) * f[:, None]; hue = hue * np.exp(r.normal(0, .12, (m, 1)))
            s = .0215 * (1 - f * .45); al = o + [0, 0, .5]; g.blades(c, al, -o + [0, 0, .3], s * 1.15, s * .74, (.3, .9, 1, .75, .15), hue * 1.25, curl=-.5, fold=.12); sd = np.stack([-np.sin(a), np.cos(a), np.zeros(m)], -1); [g.blades(c, o * .8 + sd * z * .5 - [0, 0, .5], sd * z, s * .95, s * .38, (.4, 1, .9, .2), hue * .8, curl=.4) for z in (-1, 1)]
    for k in range(64): x = r.uniform(-.5, .5) * W; q = np.array([x, r.uniform(-.25, .2), top - r.uniform(0, .2)]); a = r.random() * 6.28; d = unit(np.array([math.cos(a), math.sin(a) * .8, r.uniform(-.7, .3)])); L = r.uniform(.20, .32); m = 9; t = np.linspace(.15, 1, m)[:, None]; mid = q + d * t * L - np.array([0, 0, .35]) * t ** 2 * L; sd = unit(np.cross(d, [0, 0, 1.])); g.tube(mid, .0012, 3, (.12, .12, .06)); [g.blades(mid, sd * z + d * .5 - [0, 0, .25], [0, 0, 1.], .072, .016, LEAF, tint(r, (.10, .155, .055), m), droop=.7) for z in (-1, 1)]
    g.build("w", leafy("w", .55, .5, .2)); b.build("b", bark_mat()); P(name, W, H, 0, 1300, 72)

def cocoon(name):
    """closed silk, lit from inside; two folded wings lie under it as a shadow with veins"""
    r = RNG(14); W, H = .36, .86; zc = .30; a, b = .098, .235
    def surf(u, v, k=1.): ph = v * math.pi; R = np.sin(ph) ** .80 * a * (1 + .12 * np.cos(ph)); return np.stack([np.cos(u) * R * k, np.sin(u) * R * k * .92, zc - np.cos(ph) * b * (1 + .02 * (k - 1))], -1)
    m = bpy.data.materials.new("shell"); m.use_nodes = True; T = m.node_tree; N, L = T.nodes, T.links; d = N.new("ShaderNodeBsdfDiffuse"); t = N.new("ShaderNodeBsdfTranslucent"); x = N.new("ShaderNodeMixShader"); x.inputs[0].default_value = .60; L.new(d.outputs[0], x.inputs[1]); L.new(t.outputs[0], x.inputs[2]); co = N.new("ShaderNodeTexCoord"); mp = N.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (1, 1, 2.6); L.new(co.outputs["Object"], mp.inputs[0]); q = N.new("ShaderNodeTexNoise"); q.inputs["Scale"].default_value = 24; q.inputs["Detail"].default_value = 7; L.new(mp.outputs[0], q.inputs[0]); mr = N.new("ShaderNodeMapRange"); mr.inputs[1].default_value = .28; mr.inputs[2].default_value = .72; mr.inputs[3].default_value = .30; mr.inputs[4].default_value = .52; L.new(q.outputs[0], mr.inputs[0]); L.new(mr.outputs[0], d.inputs[0]); L.new(mr.outputs[0], t.inputs[0]); L.new(x.outputs[0], N["Material Output"].inputs[0])
    s = Geo(); u, v = np.meshgrid(np.linspace(0, 2 * np.pi, 97), np.linspace(.004, .996, 65), indexing="ij"); p = surf(u, v); p = p * (1 + .035 * (field(0, u / 6.283 * 2, v * 1.3) - .5)[..., None]); i, j = np.meshgrid(np.arange(96), np.arange(64), indexing="ij"); k = i * 65 + j; s.add(p, np.stack([k, k + 65, k + 66, k + 1], -1).reshape(-1, 4), (.8, .8, .8)); s.build("shell", m); f = Geo()
    for n in range(760): n2 = 46; t = np.linspace(0, 1, n2); u0 = r.random() * 6.28; tw = r.choice([-1, 1]) * r.uniform(1.5, 6.5); v0, v1 = np.sort(r.uniform(-.02, 1.02, 2)); v1 = min(.995, max(v1, v0 + .25)); vv = np.clip(v0 + (v1 - v0) * t + .02 * np.sin(t * 9 + n), .004, .996); f.tube(surf(u0 + tw * t, vv, 1.010 + r.uniform(0, .035)), r.uniform(.00018, .00048), 3, np.array([.62, .62, .60]) * r.uniform(.8, 1.05))
    for n in range(34): x0 = r.normal(0, .005); q0 = surf(np.array(r.random() * 6.28), np.array(r.uniform(.88, .985))); t = np.linspace(0, 1, 20)[:, None]; tp = np.array([x0 * 2.2, r.normal(0, .012), .845]); f.tube(q0 * (1 - t) + tp * t - q0 * [1, 1, 0] * (np.sin(t * 3.14) * .6), r.uniform(.0003, .0009), 3, (.62, .62, .58))
    f.build("threads", leafy("thread", .4, .5, .8)); surfR = lambda z: np.maximum(np.sin(np.arccos(np.clip((zc - z) / b, -1, 1))), .02) ** .80 * a * (1 + .12 * (zc - z) / b)
    for sg in (-1, 1): wing_patch("shade-hind.png", (sg * .004, .462), 0, (.0235 * sg, .0455), .90, surfR, (-.12, .42, 3.863, 8.6), .10, .52); wing_patch("shade-fore.png", (sg * .002, .497), -1.44 * sg, (.0760 * sg, .0330), .955, surfR, (-.12, 2.42, 5.70, 3.34), .07, .40)
    bd = Geo(); bd.tube(np.stack([np.zeros(16), np.full(16, -.035), np.linspace(.51, .26, 16)], -1), .015 * np.sin(np.linspace(.35, 2.9, 16)) ** .6, 14, (.10, .10, .10)); bd.build("body", plain("body", .9)); lf = Geo()
    for (x0, y, z, dx, LL) in ((.02, .03, .80, .9, .15), (-.03, .02, .78, -1., .13), (.0, .04, .70, .5, .17)): lf.blades([(x0 * .3, y, z)], [(dx, -.2, -.55)], [(0, -.6, .8)], LL, LL * .30, (.05, .35, .65, .88, 1, .97, .85, .68, .48, .26, .02), (.10, .13, .055), droop=1.0, fold=.3)
    lf.build("leaves", leafy("lf", .45, .4)); e = Geo(); lathe(e, [(.001, .20), (.016, .22), (.024, .28), (.028, .35), (.024, .42), (.014, .47), (.001, .48)], 20, (1, 1, 1), (0, .040, 0)); em = bpy.data.materials.new("core"); em.use_nodes = True; T = em.node_tree; n = T.nodes.new("ShaderNodeEmission"); n.inputs[1].default_value = 6; T.links.new(n.outputs[0], T.nodes["Material Output"].inputs[0]); o = e.build("core", em); o.lightgroup = "front"; o.visible_camera = False; P(name, W, H, 0, 1100, 130, own=True)

def pavilion(name):
    """an old glasshouse, eight-sided; the moon stands in its panes"""
    r = RNG(101); g = Geo(); W, H = 3.5, 4.3; R, wall, base = 1.52, 2.35, .55; s = 8; a = np.arange(s) * 2 * math.pi / s + math.pi / 8; B = np.stack([np.cos(a), np.sin(a)], -1); ir = np.array((.16, .17, .17)); st = Geo()
    for i in range(s):
        p, q = B[i] * R, B[(i + 1) % s] * R; m = (p + q) / 2; L = np.linalg.norm(q - p); g.tube([(*p, 0), (*p, wall)], .034, 8, ir); [g.tube([(*p, z), (*q, z)], w, 6, ir) for z, w in ((base, .026), (wall * .62, .014), (wall, .036))]; [g.tube([(*(p + (q - p) * f), base), (*(p + (q - p) * f), wall)], .011, 5, ir) for f in (1 / 3, 2 / 3)]
        for k in range(3): c = p + (q - p) * (k + .5) / 3; h = base / 2; bl = Geo(); block(bl, (0, 0, h), (L / 3 - .012, .16, base - .01), r, .02, np.array(STONE) * 1.1, 5); V = np.concatenate(bl.v); an = math.atan2((q - p)[1], (q - p)[0]); V = np.stack([V[:, 0] * math.cos(an) - V[:, 1] * math.sin(an) + c[0], V[:, 0] * math.sin(an) + V[:, 1] * math.cos(an) + c[1], V[:, 2]], -1); st.add(V, np.concatenate([x for x in bl.f]), np.concatenate(bl.c))
        t = np.linspace(0, 1, 16); dome = np.stack([p[0] * np.cos(t * 1.5) ** .9, p[1] * np.cos(t * 1.5) ** .9, wall + 1.15 * np.sin(t * 1.5) ** .85], -1); g.tube(dome, .024, 7, ir); d2 = np.stack([m[0] * np.cos(t * 1.45) ** .9, m[1] * np.cos(t * 1.45) ** .9, wall + 1.13 * np.sin(t * 1.5) ** .85], -1); g.tube(d2, .009, 5, ir); [g.tube([dome[k], np.stack([q[0] * np.cos(t[k] * 1.5) ** .9, q[1] * np.cos(t[k] * 1.5) ** .9, dome[k][2]])], .009, 5, ir) for k in (5, 10)]
    lathe(g, [(.12, wall + 1.13), (.15, wall + 1.18), (.05, wall + 1.24), (.07, wall + 1.31), (.02, wall + 1.38), (.001, wall + 1.62)], 16, ir); g.build("g", plain("iron", .45, .4, .6)); st.build("s", rugged("s", 8, (1, 1, 1), .02, moss=(.075, .11, .025), lo=.5, hi=1.4, mossy=(.4, .9)), smooth=False)
    pl = Geo(); [leafball(r, pl, (x, y, z), R2, n, .20, (.075, .125, .055), (1, 1, 1.2), out=1, wide=.20, droop=1.1) for x, y, z, R2, n in ((-.5, .2, 1.25, .62, 420), (.55, .1, 1.0, .5, 300), (.1, .5, 1.7, .55, 340))]; [pl.tube([(x, y, .1), (x, y, z)], .022, 6, (.1, .09, .07)) for x, y, z in ((-.5, .2, 1.2), (.55, .1, .95), (.1, .5, 1.6))]; pl.build("pl", leafy("pl", .5, .4))
    m = bpy.data.materials.new("glass"); m.use_nodes = True; T = m.node_tree; N, L = T.nodes, T.links; tr = N.new("ShaderNodeBsdfTransparent"); df = N.new("ShaderNodeBsdfDiffuse"); df.inputs[0].default_value = (.30, .33, .35, 1); mx = N.new("ShaderNodeMixShader"); mx.inputs[0].default_value = .22; L.new(tr.outputs[0], mx.inputs[1]); L.new(df.outputs[0], mx.inputs[2]); at = N.new("ShaderNodeAttribute"); at.attribute_name = "col"; sp = N.new("ShaderNodeSeparateColor"); L.new(at.outputs["Color"], sp.inputs[0]); em = N.new("ShaderNodeEmission"); L.new(sp.outputs[0], em.inputs[1]); ad = N.new("ShaderNodeAddShader"); L.new(mx.outputs[0], ad.inputs[0]); L.new(em.outputs[0], ad.inputs[1]); L.new(ad.outputs[0], N["Material Output"].inputs[0]); G = Geo()
    for i in range(s):   # each pane holds its own slightly shifted piece of the moon
        if B[i][1] + B[(i + 1) % s][1] > .2: continue
        p, q = B[i] * R, B[(i + 1) % s] * R
        for k in range(3):
            for lo, hi in ((base, wall * .62), (wall * .62, wall)): n = 14; u, w = np.meshgrid(np.linspace(k / 3, (k + 1) / 3, n), np.linspace(lo, hi, n), indexing="ij"); xy = p + (q - p) * u[..., None]; ox, oz = r.normal(0, .045, 2); d = np.hypot(xy[..., 0] - .42 - ox, w - 1.78 - oz); moon = np.clip((.33 - d) / .05, 0, 1) * .42 + np.exp(-np.maximum(d - .30, 0) * 3.2) * .10 + .02; c = np.stack([moon, moon, moon], -1); ii, jj = np.meshgrid(np.arange(n - 1), np.arange(n - 1), indexing="ij"); kk = ii * n + jj; G.add(np.dstack([xy, w]), np.stack([kk, kk + n, kk + n + 1, kk + 1], -1).reshape(-1, 4), c.reshape(-1, 3))
    o = G.build("glass", m); o.lightgroup = "front"; v = Geo(); [ivy(v, r, np.stack([np.full(20, x) + .05 * np.sin(np.linspace(0, 7, 20)), np.full(20, y), np.linspace(0, h, 20)], -1), np.tile([0, -1., 0], (20, 1)), int(70 * h), .075) for x, y, h in ((-1.42, -.62, 2.6), (-1.30, -.72, 1.7), (1.44, -.60, 1.5))]; v.build("v", leafy("v", .45, .35, .3)); P(name, W, H, .02, 1200, 90, own=True)

JOBS = {"grass-a": lambda n: grass(n, 1, 0), "grass-b": lambda n: grass(n, 2, 15), "drift-shut": lambda n: drift(n, .04), "drift-open": lambda n: drift(n, 1.0), "farwood": farwood, "hollow": hollow, "pier": pier, "wisteria": wisteria, "cocoon": cocoon, "pavilion": pavilion}
if __name__ == "__main__":
    for n in sys.argv[sys.argv.index("--") + 1].split(","): reset(64); JOBS[n](n)
