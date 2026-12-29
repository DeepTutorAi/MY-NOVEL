# The prow of the sampan from the rower's seat: long upswept planks, ribs, a seat board and a lantern on a bent rod.
# Perspective view from 1.05 m above the water, looking forward and a little down. points[0] is the flame.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
px, samples = int(sys.argv[-2]), int(sys.argv[-1]); reset(samples)
hull = material("hull", .28, .55, noise=(2.6, (7, .45, 7), .10, .42), spec=.5); trim = material("trim", .34, .5, noise=(3, (6, .5, 6), .18, .5), spec=.5); iron = material("iron", .16, .4)
L = 3.7; N = 46
half = lambda t: .52 * (1 - t ** 2.6) ** .75 + .035; sheer = lambda t: .30 + .62 * t ** 2.4; keel = lambda t: -.12 + .80 * t ** 3.0
def strip(fn_a, fn_b, mat, thick=.022, name="s"):
    a = [np.array(fn_a(i / N)) for i in range(N + 1)]; b = [np.array(fn_b(i / N)) for i in range(N + 1)]
    V = [tuple(p) for q in zip(a, b) for p in q]; F = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(N)]
    o = mesh(name, V, F, mat, True); s = o.modifiers.new("s", "SOLIDIFY"); s.thickness = thick; s.offset = 0; return o
P = 5
for sx in (-1, 1):
    for k in range(P):  # lapped side planks
        def edge(u, out):
            def f(t):
                s = math.sin(u * math.pi / 2); return (sx * (half(t) * (.42 + .58 * s) + out), t * L, keel(t) + (sheer(t) - keel(t)) * (1 - math.cos(u * math.pi / 2)))
            return f
        strip(edge(k / P, .012), edge((k + 1) / P + .02, 0), hull)
    strip(lambda t: (sx * (half(t) - .035), t * L, sheer(t) + .012), lambda t: (sx * (half(t) + .045), t * L, sheer(t) + .012), trim, .034)
for k in range(4):  # bottom boards
    f = lambda u: (lambda t: ((-1 + u) * half(t) * .43, t * L, keel(t)))
    strip(f(k * .5 + .015), f(k * .5 + .485), hull)
shell = lambda a: (lambda t: (math.sin(a) * half(t) * 1.0, t * L, keel(t) - .03 + (sheer(t) - keel(t)) * (1 - math.cos(a))))
for a in np.linspace(-1.35, 1.2, 14): strip(shell(a), shell(a + .22), hull, .01)
for t in np.linspace(.08, .84, 8):  # ribs
    pts = [(math.sin(a) * half(t) * .97, t * L, keel(t) + (sheer(t) - keel(t)) * (1 - math.cos(min(abs(a), math.pi / 2))) + .02) for a in np.linspace(-math.pi / 2, math.pi / 2, 22)]
    for p, q in zip(pts, pts[1:]):
        m = (np.array(p) + q) / 2; d = np.array(q) - p; bpy.ops.mesh.primitive_cube_add(size=1, location=m); o = bpy.context.object
        o.scale = (np.linalg.norm(d) * 1.1, .045, .03); o.rotation_euler = (0, -math.atan2(d[2], d[0]), 0); o.data.materials.append(trim)
def slab(c, s, mat, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=c, rotation=rot); o = bpy.context.object; o.scale = s; o.data.materials.append(mat)
    b = o.modifiers.new("b", "BEVEL"); b.width = .006; b.segments = 2; return o
slab((0, .42 * L, sheer(.42) - .07), (half(.42) * 1.9, .24, .028), trim)
slab((0, .80 * L, sheer(.80) - .015), (half(.80) * 1.7, .46, .024), trim)
# A bamboo rod curving up from the bow, with the lantern below its tip.
rod = [np.array((.05 + .10 * u ** 2, .90 * L + .10 * u - .34 * u ** 3, sheer(.90) + 1.02 * u - .16 * u ** 3)) for u in np.linspace(0, 1, 18)]
for p, q in zip(rod, rod[1:]):
    d = Vector(q - p); bpy.ops.mesh.primitive_cylinder_add(radius=.013, depth=d.length * 1.05, vertices=10, location=(p + q) / 2, rotation=d.to_track_quat("Z", "Y").to_euler()); bpy.context.object.data.materials.append(trim)
tip = rod[-1]; F0 = np.array((tip[0], tip[1], tip[2] - .30))
slab((tip[0], tip[1], tip[2] - .07), (.005, .005, .14), iron)
for z, rr in ((.125, .075), (-.115, .072)): bpy.ops.mesh.primitive_cylinder_add(radius=rr, depth=.022, vertices=28, location=F0 + (0, 0, z)); bpy.context.object.data.materials.append(iron)
bpy.ops.mesh.primitive_cone_add(radius1=.095, radius2=.02, depth=.07, vertices=28, location=F0 + (0, 0, .17)); bpy.context.object.data.materials.append(iron)
for k in range(6): a = k * math.pi / 3 + .2; slab(F0 + (math.cos(a) * .068, math.sin(a) * .068, .005), (.007, .007, .23), iron)
# A coil of rope and a paddle laid along the side.
for k in range(3): bpy.ops.mesh.primitive_torus_add(major_radius=.13 - k * .012, minor_radius=.017, location=(-.10, .56 * L, keel(.56) + .06 + k * .03), rotation=(.05 * k, .04, 0)); bpy.context.object.data.materials.append(trim)
slab((.27, .30 * L, .16), (.032, 1.5, .03), trim, (.10, 0, .05)); slab((.31, .30 * L + .86, .245), (.15, .46, .018), trim, (.10, .15, .05))
s = bpy.context.scene; W, H = 1.62, 1.08
cd = bpy.data.cameras.new("c"); cd.angle_x = math.radians(60); c = bpy.data.objects.new("c", cd); bpy.context.collection.objects.link(c); s.camera = c
c.location = (0, -.62, 1.16); c.rotation_euler = (math.radians(80.5), 0, 0)
import kit
def cam(w, h, ground, p): s.render.resolution_x = round(p * w / h); s.render.resolution_y = p; return c
kit.camera = cam; bpy.context.view_layer.update()
s.render.resolution_x = round(px * W / H); s.render.resolution_y = px
from bpy_extras.object_utils import world_to_camera_view as wcv
flame = wcv(s, c, Vector(F0))
def moon(): world(.03); return [sun((.55, -.72, -.62), 3.2), sun((-.3, -.5, -.8), .3, 20)]
def warm(): return [point(tuple(F0), 9, .035)]
def inner(): return [area((0, 2, 3.2), (0, 2, 0), 4, 40)]
kit.plate("bow", W, H, 0, px, (moon, warm, inner), [(flame.x, flame.y, 0)])
