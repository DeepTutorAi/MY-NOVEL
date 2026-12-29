# The people and animals of the town as posed puppets, in metres. figure(who, pose, phase, at, turn, coll) puts one into a Blender scene;
# build(who, pose, phase, px) gives the same as plain numbers (used by the small sprites and by tests).
#   phase 0..1 runs through the pose; turn 0 looks to +x, -90 at a camera that looks along +y, 90 away from it; None = the pose's own view.
#   px = metres per art pixel: bobbing then goes in whole pixels and the head never changes its shape between frames.
import math, os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from body import *

tau = 2 * math.pi
cos = lambda t: math.cos(tau * t)
sin = lambda t: math.sin(tau * t)
beat = lambda t: (-1, 1, .1)[int(t * 3 + .01) % 3]   # three pictures, all different
SEAT = .42

WHO = {
    "grandpa": dict(h=1.66, top="teal", hem=.24, legs="plum", feet="boot", head="grandpa", girth=1.10, slump=9, hand="skin"),
    "driver": dict(h=1.74, top="indigo", hem=.47, legs="night", feet="boot", head="driver", scarf="mauve", hand="skin", buttons="amber"),
    "baker": dict(h=1.62, top="red", hem=.02, skirt="plum", skirthem=.50, legs="plum", feet="boot", head="baker", girth=1.12, hand="skin", apron=1),
    "writer": dict(h=1.70, top="teal", hem=.07, legs="slate", feet="boot", head="writer", hand="skin", slump=8, coat=0),
    "girl": dict(h=1.60, top="pink", hem=.32, legs="deep", feet="night", head="girl", scarf="amber", ends=.52, hand="skin", girth=.94, slim=.82),
    "kid": dict(h=1.15, top="red", hem=.10, legs="indigo", feet="boot", head="kid", hand="amber", girth=1.12, big=1.36),
    "sweeper": dict(h=1.70, top="amber", arms="slate", hem=.10, legs="slate", feet="boot", head="sweeper", hand="skin"),
    "fisher": dict(h=1.72, top="amber", hem=.34, legs="deep", feet="deep", head="fisher", hand="skin", girth=1.10, slump=7),
    "lamplighter": dict(h=1.76, top="plum", hem=.48, legs="night", feet="boot", head="lamplighter", scarf="coral", hand="skin", girth=.94),
    "singer1": dict(h=1.62, top="red", cape=.66, legs="night", feet="boot", head="singer1", hand="skin", off=0),
    "singer2": dict(h=1.72, top="teal", cape=.60, legs="plum", feet="boot", head="singer2", hand="skin", off=.36),
    "singer3": dict(h=1.52, top="cream", cape=.62, legs="mauve", feet="boot", head="singer3", hand="skin", off=.7),
    "skater1": dict(h=1.64, top="red", hem=.08, legs="night", feet="plum", head="skater1", hand="white", coat=0, blades=1),
    "skater2": dict(h=1.70, top="peri", hem=.08, legs="plum", feet="boot", head="skater2", scarf="red", ends=.34, hand="skin", coat=0, blades=1),
    "p1": dict(h=1.68, top="mauve", hem=.40, legs="night", feet="boot", head="p1", hand="skin"),
    "p2": dict(h=1.70, top="teal", hem=.36, legs="indigo", feet="boot", head="p2", hand="skin"),
    "p3": dict(h=1.74, top="slate", hem=.40, legs="night", feet="boot", head="p3", hand="skin", scarf="red"),
    "p4": dict(h=1.66, top="amber", hem=.44, legs="plum", feet="boot", head="p4", hand="skin"),
    "tot": dict(h=.98, top="aqua", hem=.12, legs="indigo", feet="boot", head="tot", hand="red", girth=1.12, big=1.3),
}


class Rig(Body):
    def __init__(s, who, px=None, body=None):
        super().__init__(body); s.who, s.d, s.px, s.k = who, WHO[who], px, WHO[who]["h"] / 1.7; s.missed = []; d = s.d; k = s.k
        s.small = px is not None and px > .07; s.big = d.get("big", 1) * (1.08 if s.small else 1); s.fat = 1.12 if s.small else 1; s.g = d.get("girth", 1); s.view = -20; s.q = px or .03
        s.l1, s.l2, s.a1, s.a2 = .38 * k, .37 * k, .27 * k, .25 * k; s.sole = .07 * k; s.sag = 0; s.stand = .80 * k - .012; s.legpts = [None, None]
    def snap(s, p, up=.5):
        """whole pixels on the screen, so that a head or a chest keeps its drawing while it moves"""
        if not s.px: return p
        a = math.radians(s.view); r = V(math.cos(a), -math.sin(a), 0); x, z = p @ r, p[2]; return p + r * (round(x / s.px) * s.px - x) + V(0, 0, math.floor(z / s.px + up) * s.px - z)
    def spine(s, h):
        """a point h metres up the back from the hips, and the lean there"""
        n = 8; p = s.hip.copy(); a = s.lean
        for i in range(n): a = s.lean + s.slump * (i + .5) / n * min(1, h / (.5 * s.k)); r = math.radians(a); p = p + V(math.sin(r), 0, math.cos(r)) * h / n
        return p - V(0, 0, s.sag * min(1, max(0, h) / (.47 * s.k))), a
    def pose(s, hip, lean=0, slump=None, head=0, yaw=-12, twist=0, headat=None):
        k = s.k; s.hip = s.snap(V(hip[0], 0, hip[1]), .3); s.lean = lean; s.slump = s.d.get("slump", 4) if slump is None else slump; s.twist = twist
        s.chest, s.up = s.spine(.47 * k); a = math.radians(twist); w = .185 * k * s.g * s.d.get("slim", 1)
        s.sh = [s.chest + rot("y", s.up)[:3, :3] @ V(-g * -w * math.sin(a), g * w * math.cos(a), 0) for g in (-1, 1)]
        n = s.spine(.545 * k)[0]; s.nod = head; s.yaw = yaw; c = n + rot("y", s.up * .6 - head)[:3, :3] @ V(.025 * k, 0, .165 * k * (1 + (s.big - 1) * .8))
        s.hc = s.snap(c if headat is None else V(*headat)); s.neck = n; s.HM = move(*s.hc) @ rot("z", yaw) @ pitch(head) @ grow(k * s.big)
    # --- limbs
    def leg(s, i, x, z=0, tip=0, y=None, knee=(1, 0, .15), part=None):
        """foot i (0 near, 1 far) with its sole's middle at x, z; tip lifts the toe"""
        k, d = s.k, s.d; g = (-1, 1)[i]; y = g * .085 * k if y is None else y; j = s.hip + V(0, g * .085 * k, 0); ank = V(x, y, z + s.sole + .010 + .07 * k * math.sin(math.radians(max(0, tip)))); K, A, m = reach(j, ank, s.l1, s.l2, knee); s.miss(f"foot{i}", m)
        L = (LEG, FLEG)[i]; q = part or d["legs"]; f = s.fat; s.tube([j, lerp(j, K, .5), K, lerp(K, A, .5), A], np.array([.095, .088, .07, .062, .055]) * k * f, q, L); s.legpts[i] = (j, K, A)
        r = math.radians(tip); u = V(math.cos(r), 0, math.sin(r)); w = V(-math.sin(r), 0, math.cos(r)); b = d["feet"]; s.tube([A - u * .035 * k - w * .012 * k, A + u * .05 * k - w * .016 * k, A + u * .125 * k - w * .022 * k], np.array([.058, .055, .046]) * k * f, b, L); s.tube([A, lerp(A, K, .42)], np.array([.066, .072]) * k * f, b, L, caps=(1, .2))
        if d.get("blades"): s.line(A - u * .10 * k - w * .075 * k, A + u * .20 * k - w * .075 * k, "mist", part="metal", limb=L)
    def arm(s, i, to, elbow=(-.6, 0, -.8), hand=None, r=1):
        """hand i (0 near, 1 far) to a point; with an angle instead of a point the arm hangs and swings"""
        k, d = s.k, s.d; g = (-1, 1)[i]; S = s.sh[i]
        if np.isscalar(to): a = math.radians(to); to = S + V(math.sin(a) * .47, g * .05, -math.cos(a) * .47) * k
        to = V(*to); u = unit(to - S); w = to - u * .03 * k; e = (elbow[0], elbow[1] + g * .35, elbow[2]); E, H, m = reach(S, w, s.a1, s.a2, e); s.miss(f"hand{i}", m); L = (ARM, FARM)[i]; q = d.get("arms", d["top"]); f = s.fat * r * d.get("slim", 1) ** .5
        s.tube([S + V(0, -g * .03, 0) * k, S, lerp(S, E, .6), E, lerp(E, H, .55), H], np.array([.075, .078, .07, .066, .06, .058]) * k * f, q, L, caps=(1, .3)); s.ball(H + unit(H - E) * .03 * k, (.05 if d["hand"] == "skin" else .066) * k * f, hand or d["hand"], L); return H
    def miss(s, what, m):
        if m > .02: s.missed.append((what, round(float(m), 3)))
    # --- trunk and clothes
    def trunk(s):
        k, d, g = s.k, s.d, s.g; top = d["top"]; H = np.array([-.05, .06, .20, .34, .44, .51, .55]) * k; C = [s.spine(max(0, h))[0] + (V(0, 0, h) if h < 0 else 0) for h in H]; sl = d.get("slim", 1); RX = np.array([.135, .138, .135, .138, .125, .09, .06]) * k * g; RY = np.array([.165, .165, .165, .185, .175, .115, .07]) * k * g * sl; tw = math.radians(s.twist)
        s.tube(C, np.stack([RX, RY], 1), top, TORSO, caps=(.4, 0), n=16, ref=(-math.sin(tw), math.cos(tw), 0))
        if d.get("cape"): s.cape(d["cape"])
        elif d.get("skirt"): s.skirts(d["skirthem"] * k, d["skirt"], 1.22); s.skirts(d["hem"] * k, top, 1.05)
        else: s.skirts(d["hem"] * k, top, 1.0 if d.get("coat", 1) else .94)
        if d.get("apron"): s.apron()
        if d.get("buttons"): [s.dot(s.front(h * k, -.03 * k), d["buttons"], on=(top,)) for h in ((.36, .20, .04) if not s.small else (.34, .08))]
        if d.get("scarf"): s.scarf()
        if s.who == "grandpa": E = s.front(.02 * k, -.10 * k); s.ball(E, (.05 * k, .075 * k, .065 * k), "amber", TORSO)
    def front(s, h, y=0, out=.004):
        c, a = s.spine(max(h, 0)); r = .138 * s.k * s.g; return c + rot("y", a)[:3, :3] @ V(r * math.sqrt(max(.05, 1 - (y / (.18 * s.k * s.g)) ** 2)) + out, y, min(h, 0))
    def along(s, i, t):
        j, K, A = s.legpts[i]; n = np.linalg.norm(K - j); return lerp(j, K, t / n) if t <= n else lerp(K, A, min(1, (t - n) / np.linalg.norm(A - K)))
    def skirts(s, hem, part, wide=1.0):
        """a coat below the waist: a fan of cloth between the two legs, long as hem"""
        k = s.k; sl = s.d.get("slim", 1); N = 5
        for i in range(N):
            t = i / (N - 1); P = [lerp(s.along(0, u), s.along(1, u), t) for u in np.linspace(0, max(hem, .02), 5)]; w = np.linspace(.128, .150 if hem > .2 else .128, 5) * k * s.g * wide * sl ** .5; P[0] = P[0] + V(0, 0, .03 * k); s.tube(P, w, part, SKIRT if hem > .3 else TORSO, flat=(.95, .92), caps=(1, 0), n=12)
    def cape(s, hem):
        k = s.k; c = [s.spine(h * k)[0] for h in (.56, .50, .40, .2, 0)]; b = c[-1]; P = c + [b - V(0, 0, (hem - .47) * .5 * k), b - V(0, 0, (hem - .47) * k)]; s.tube(P, np.stack([np.array([.07, .13, .185, .20, .215, .225, .235]), np.array([.08, .17, .235, .25, .265, .275, .285])], 1) * k, s.d["top"], TORSO, caps=(0, 0), n=20)
    def apron(s):
        k = s.k; b = s.g
        for i in range(5):
            t = i / 4 * .8 + .1; P = [lerp(s.along(0, u), s.along(1, u), t) + V(.035, 0, .0) * k for u in np.linspace(0, .40 * k, 5)]; s.tube(P, np.linspace(.135, .158, 5) * k * b, "white", OTHER, flat=(1, .62), caps=(1, 0))
        s.tube([s.spine(h * k)[0] + V(.035, 0, 0) * k for h in (.0, .15, .30, .38)], np.stack([np.array([.14, .135, .13, .12]), np.array([.12, .12, .10, .09])], 1) * k * b, "white", OTHER, caps=(0, 0))
    def scarf(s):
        k, d = s.k, s.d; c = s.spine(.525 * k)[0] + V(.012 * k, 0, .012 * k); q = np.linspace(0, tau, 15); p = d["scarf"]; s.tube([c + V(.095 * math.cos(a), .10 * math.sin(a), .012 * math.cos(a)) * k * (1 + (s.big - 1) * .5) for a in q], .056 * k * s.fat, p, SCARF, caps=(0, 0), n=10)
        L = d.get("ends", .2) * k; f = getattr(s, "flow", 0)   # flow: how far the ends stream back
        if s.d.get("ends"):
            a = c + V(-.09, -.05, .0) * k if f else c + V(.105, -.04, -.02) * k; w = getattr(s, "wave", 0); h = .06 * k * s.fat
            P = [a + (V(-math.sin(math.radians(f)), 0, -math.cos(math.radians(f))) * L * t + V(0, -.02, .05 * math.sin(tau * (t * .8 - w))) * k * (t if f else 0) + (V(.05, 0, 0) * k * (1 - (1 - t) ** 2) if not f else 0)) for t in np.linspace(0, 1, 7)]; s.tube(P, h, p, SCARF, flat=(.62, 1), caps=(1, 0))
    # --- the head; drawn around its own middle, for a person of 1.7 m
    def face(s, hair=None, hairline=None, skin="skin"):
        s.ball((0, 0, 0), (.150, .140, .168), skin, HEAD); s.ball((.152, 0, -.022), (.030, .028, .030), "skin", HEAD)
        if hair: s.ball((-.012, 0, .012), (.172, .165, .182), hair, HAT, keep=hairline or (lambda x, y, z: x < .12 or z > .62))
        s.eyes()
    def eyes(s, paint="ink", z=.012):
        for y in (-.062, .062): s.dot((.138, y, z), paint, on=("skin", "white", "blush"), slack=.05)
    def brim(s, r, z, part, thick=.02, back=0): s.lathe([(.01, z + thick), (r * .8, z + thick), (r, z + thick * .3), (r, z - thick), (r * .7, z - thick), (.01, z - thick)], rot("y", back), part, HAT, 20)
    def headgear(s):
        M, s.M = s.M, s.M @ s.HM; w = s.d["head"]; getattr(s, "h_" + w)(); s.M = M
    def h_grandpa(s):
        s.face("white", lambda x, y, z: x < .05 and z < .3); s.ball((.150, 0, -.024), (.036, .032, .032), "blush", HEAD)
        s.tube([(.07, 0, -.075), (.10, 0, -.16), (.105, 0, -.25), (.085, 0, -.31)], [.118, .118, .088, .04], "white", BEARD, flat=(.9, 1.12)); s.tube([(.135, -.075, -.075), (.155, 0, -.058), (.135, .075, -.075)], [.026, .036, .026], "white", BEARD, ref=(0, 0, 1))
        s.lathe([(.150, .070), (.178, .078), (.184, .10), (.178, .125), (.150, .133)], rot("y", -6), "white", HAT, 20); s.tube([(-.01, 0, .11), (-.03, 0, .20), (-.09, 0, .27), (-.17, 0, .285)], [.160, .128, .085, .05], "red", HAT, caps=(0, 1)); s.ball((-.225, 0, .205), .058, "white", HAT)
    def h_driver(s):
        s.face("night", lambda x, y, z: x < .1 and z > -.45); s.tube([(.125, -.08, -.080), (.160, 0, -.062), (.125, .08, -.080)], [.020, .032, .020], "plum", BEARD, ref=(0, 0, 1)); s.dot((.150, -.035, -.072), "plum", on=("skin", "blush", "plum"), slack=.09)
        s.lathe([(.150, .085), (.168, .09), (.168, .15), (.195, .185), (.19, .22), (.14, .24), (.01, .245)], rot("y", -4), "night", HAT, 20); s.tube([(.10, 0, .10), (.175, 0, .085), (.215, 0, .068)], [.10, .085, .05], "ink", HAT, flat=(.14, 1.25)); s.dot((.182, 0, .155), "amber", on=("night",), slack=.06)
    def h_baker(s):
        s.face("plum", lambda x, y, z: x < .12 and z > -.5); s.ball((-.165, 0, -.02), .065, "plum", HAT); s.lathe([(.152, .075), (.165, .08), (.165, .17), (.15, .18)], rot("y", -5), "white", HAT, 20)
        s.ball((-.02, 0, .235), (.195, .185, .095), "white", HAT); s.line((-.10, -.165, .20), (.05, -.165, .20), "haze", part="white", limb=HAT, slack=.09, r=.006)
    def h_writer(s):
        s.face("ink", lambda x, y, z: (x < .25 and z > -.45) or z > .62)
        for a, y, z, r in ((-.09, -.05, .12, .085), (.02, .0, .135, .085), (.10, -.04, .13, .05), (-.16, .06, .05, .07), (-.13, -.07, -.06, .06), (-.02, -.12, .10, .06), (-.05, .12, .09, .065)): s.ball((a, y, z), r, "ink", HAT)
        for y in (-.065, .065): s.dot((.150, y, .008), "glass", on=("skin", "blush"), slack=.06)
    def h_girl(s):
        s.face(); o = -.05 if s.small else .30; s.ball((-.02, 0, .02), (.182, .180, .190), "night", HAT, keep=lambda x, y, z: x < o or z > .55)
        s.tube([(-.03, 0, .02), (-.035, 0, -.10), (-.03, 0, -.165)], [.175, .182, .165], "night", HAT, flat=(.86, 1.04), caps=(1, .25)); s.ball((.09, 0, -.03), (.082, .125, .125) if not s.small else (.10, .165, .13), "skin", HEAD)
    def h_kid(s):
        s.face("night", lambda x, y, z: x < .05 and z > -.3); s.lathe([(.158, .055), (.176, .06), (.180, .09), (.172, .115), (.150, .12)], rot("y", -6), "white", HAT, 20); s.tube([(-.005, 0, .10), (-.01, 0, .17), (-.02, 0, .205)], [.166, .160, .13], "aqua", HAT, caps=(0, 1)); s.ball((-.03, 0, .315), .088, "white", HAT)
    def h_sweeper(s):
        s.face("plum", lambda x, y, z: x < .0 and z > -.4); s.lathe([(.156, .05), (.172, .055), (.176, .085), (.170, .11)], rot("y", -8), "slate", HAT, 20); s.tube([(-.005, 0, .10), (-.015, 0, .15), (-.03, 0, .19)], [.163, .150, .11], "peri", HAT, caps=(0, 1))
    def h_fisher(s):
        s.face("white", lambda x, y, z: x < .05 and z < .4); s.tube([(.055, 0, -.07), (.075, 0, -.14), (.07, 0, -.17)], [.118, .105, .06], "white", BEARD, flat=(.95, 1.1)); s.tube([(.135, -.06, -.072), (.152, 0, -.06), (.135, .06, -.072)], [.018, .026, .018], "white", BEARD, ref=(0, 0, 1))
        s.brim(.225, .085, "amber", .022, -14); s.tube([(-.005, 0, .09), (-.01, 0, .16), (-.02, 0, .185)], [.165, .145, .11], "amber", HAT, caps=(0, 1))
    def h_lamplighter(s):
        s.face("mauve", lambda x, y, z: x < .05 and z > -.5); s.brim(.215, .095, "ink", .018, -4); s.lathe([(.140, .10), (.138, .20), (.150, .37), (.145, .38), (.01, .382)], rot("y", -4), "ink", HAT, 20); s.lathe([(.146, .115), (.146, .155)], rot("y", -4), "coral", HAT, 20)
    def h_singer1(s): s.face("plum", lambda x, y, z: x < .30 and z > -.8); s.tube([(-.02, 0, .13), (-.03, 0, .18)], [.165, .12], "red", HAT, caps=(.4, .8)); s.ball((-.02, 0, .30), .045, "white", HAT); s.sing()
    def h_singer2(s): s.face("night", lambda x, y, z: x < .1 and z > -.35); s.brim(.215, .10, "ink", .018, -3); s.lathe([(.145, .10), (.140, .20), (.150, .30), (.01, .302)], rot("y", -3), "ink", HAT, 20); s.lathe([(.149, .115), (.149, .15)], rot("y", -3), "red", HAT, 20); s.sing()
    def h_singer3(s): s.face("mauve", lambda x, y, z: x < .35 and z > -.95); s.lathe([(.150, .06), (.178, .065), (.182, .10), (.172, .125)], rot("y", -8), "white", HAT, 20); s.tube([(-.01, 0, .10), (-.02, 0, .17)], [.165, .13], "teal", HAT, caps=(0, 1)); s.sing()
    def sing(s):
        if getattr(s, "mouth", 0): s.dot((.146, 0, -.085), "plum", on=("skin", "blush"), slack=.06)
    def h_skater1(s): s.face("plum", lambda x, y, z: x < .2 and z > -.75); s.ball((-.17, 0, -.05), (.06, .06, .09), "plum", HAT); s.lathe([(.156, .05), (.174, .055), (.178, .09), (.168, .115)], rot("y", -8), "white", HAT, 20); s.tube([(-.005, 0, .10), (-.02, 0, .17), (-.03, 0, .20)], [.163, .145, .10], "white", HAT, caps=(0, 1)); s.ball((-.05, 0, .325), .045, "coral", HAT)
    def h_skater2(s): s.face("night", lambda x, y, z: (x < .25 and z > -.35) or z > .55); s.ball((.03, 0, .15), (.13, .13, .06), "night", HAT)
    def h_p1(s): s.face("plum", lambda x, y, z: x < .1 and z > -.5); s.brim(.225, .085, "mauve", .02, -8); s.tube([(-.005, 0, .09), (-.01, 0, .17), (-.015, 0, .20)], [.155, .145, .12], "mauve", HAT, caps=(0, .5)); s.lathe([(.160, .10), (.160, .135)], rot("y", -6), "night", HAT, 20)
    def h_p2(s): s.face("mauve", lambda x, y, z: (x < .25 and z > -.7) or z > .6); s.ball((-.12, 0, .13), .075, "mauve", HAT)
    def h_p3(s): s.face("night", lambda x, y, z: x < .1 and z > -.4); s.lathe([(.156, .05), (.172, .055), (.176, .085), (.168, .11)], rot("y", -8), "night", HAT, 20); s.tube([(-.005, 0, .10), (-.015, 0, .16), (-.03, 0, .19)], [.163, .148, .11], "indigo", HAT, caps=(0, 1))
    def h_p4(s): s.face("night", lambda x, y, z: x < .2 and z > -.95); s.tube([(-.05, 0, -.03), (-.07, 0, -.17)], [.155, .13], "night", HAT, flat=(.8, 1.1)); s.lathe([(.150, .06), (.174, .065), (.178, .10), (.168, .12)], rot("y", -10), "mauve", HAT, 20); s.tube([(-.01, 0, .10), (-.03, 0, .17)], [.163, .13], "mauve", HAT, caps=(0, 1))
    def h_tot(s): s.face("night", lambda x, y, z: x < .0 and z > -.3); s.lathe([(.156, .05), (.176, .055), (.180, .09), (.170, .115)], rot("y", -8), "white", HAT, 20); s.tube([(-.005, 0, .10), (-.015, 0, .16), (-.03, 0, .20)], [.163, .145, .09], "red", HAT, caps=(0, 1)); s.ball((-.03, 0, .31), .085, "white", HAT)
    def done(s): s.trunk(); s.headgear(); return s


# ---------------------------------------------------------------- poses of people; each gets the rig and the phase
POSE = {}   # name -> (frames, fps, view, function)
def pose(name, n, fps, view=-20):
    def f(fn): POSE[name] = (n, fps, view, fn); return fn
    return f

def step(u, S, lift, duty=.60, heel=32):
    """where a walking foot is: x from the middle, height, tip of the toe"""
    u %= 1
    if u < duty:
        s = u / duty; t = heel * max(0, (s - .66) / .34); return S - 2 * S * s, .13 * math.sin(math.radians(t)), (18 * max(0, 1 - s / .18)) - t
    s = (u - duty) / (1 - duty); e = s * s * (3 - 2 * s); return -S + 2 * S * e, .13 * math.sin(math.radians(heel)) * (1 - s) + lift * math.sin(math.pi * s), lerp(-heel - 8, 18, e)
def gait(r, t, S=.25, lift=.045, duty=.60, low=.745, bob=1):
    k = r.k; f = [step(t + .5 * i, S * k, lift * k, duty) for i in (0, 1)]; up = r.q * bob if (round(t * 6) % 3) == 2 else 0; return low * k + up, f
def walk(r, t, lean=3, S=.25, arms=26, head=0, low=.745, slump=None):
    """the relaxed winter walk; arms None = the caller holds something"""
    h, f = gait(r, t, S, low=low); r.flow = 34 if r.d.get("ends") else 0; r.wave = t; r.pose((0, h), lean, slump, head, twist=-7 * cos(t))
    for i in (1, 0): r.leg(i, *f[i])
    if arms and not r.d.get("cape"): [r.arm(i, 4 + g * arms * cos(t)) for i, g in ((1, 1), (0, -1))]
def breath(r, t, x=0, **k): r.sag = r.q * (t >= .5); r.pose((x, r.stand), **k)
def feet(r, a=(.02, -.03)): r.leg(1, a[1] * r.k); r.leg(0, a[0] * r.k)

@pose("stand", 2, 1.1)
def _(r, t): breath(r, t, lean=1); feet(r); hang(r)
def hang(r):
    if not r.d.get("cape"): r.arm(1, 5); r.arm(0, 5)   # a cape hides them
@pose("walk", 6, 7)
def _(r, t): walk(r, t)
def seat(r, t=0, lean=-3, slump=10, head=0, out=.36, h=SEAT, breathe=1, yaw=-12, x=0, y=None):
    """on a bench; the feet on the ground if they get there, otherwise dangling"""
    k = r.k; hip = h + .095 * k; r.sag = r.q * (breathe and t >= .5); r.pose((x, hip), lean, slump, head, yaw); foot = max(0, hip - (r.l1 * .25 + r.l2 + r.sole) - .02)
    for i, g in ((1, .02), (0, -.02)): r.leg(i, x + min(out, .40) * k + g, foot, y=None)
@pose("sit", 2, .9)
def _(r, t): seat(r, t); lap(r)
def lap(r, x=.24):
    for i, g in ((1, .085), (0, -.085)): r.arm(i, V(x * r.k, g * r.k, r.hip[2] + .13 * r.k))
def cup(r, p, tilt=0): r.lathe([(.026, -.03), (.034, .035), (.030, .035), (.02, -.02)], move(*p) @ rot("y", tilt) @ grow(1.25), "metal", HELD, 10); r.dot(p, "haze", slack=.2)

# grandpa
@pose("grandpa.warm", 3, 1.6)
def _(r, t): seat(r, 0, 9, 9, -4 * (t > .5), breathe=0); z = r.hip[2] + .30 * r.k; [r.arm(i, V(.47 + .035 * cos(t + .3 * i), g * .075, z + .045 * sin(t + .35 * i)), elbow=(-.2, 0, -1)) for i, g in ((1, 1), (0, -1))]
def drinking(r, t, lean=2):
    u = (0, .55, 1, .45)[int(t * 4 + .01) % 4]; seat(r, 0, lean - 5 * u, 9 - 3 * u, 10 * (u == 1), breathe=0); k = r.k; a = V(.31 * k, -.08, r.hip[2] + .20 * k); b = r.hc + rot("z", r.yaw)[:3, :3] @ V(.215, -.02, -.085) * k; p = lerp(a, b, u) + V(.05, 0, 0) * math.sin(math.pi * u); r.arm(1, V(.24 * k, .09, r.hip[2] + .13 * k)); cup(r, p + V(.02, 0, .02), -40 * (u == 1)); r.arm(0, p + V(-.02, -.02, -.01), elbow=(-.1, -.3, -1))
@pose("drink", 4, 1.2)
def _(r, t): drinking(r, t)
@pose("grandpa.guitar", 4, 3.2, -48)
def _(r, t):
    seat(r, 0, 2, 9, -8, breathe=0, yaw=6 + 5 * sin(t)); k = r.k; c = V(.235, -.05, r.hip[2] + .20); n = unit(V(.12, 1, .42)); f = unit(V(1, -.1, .12)); u = np.cross(f, n); M = np.eye(4); M[:3, 0], M[:3, 1], M[:3, 2], M[:3, 3] = n, u, f, c
    for x, q in ((-.12, .185), (.105, .142)): r.lathe([(.01, -.045), (q, -.045), (q, .04), (.01, .042)], M @ move(x, 0, 0) @ grow(1, 1.02, 1), "guitar", HELD, 20)
    r.lathe([(.045, .043), (.01, .044)], M @ move(.05, 0, 0), "ink", HELD, 12); r.box((.40, .05, .03), M @ move(.42, 0, .03), "wood", HELD); r.box((.11, .075, .03), M @ move(.66, 0, .025), "plum", HELD); r.dot(c + n * .055 + f * .05, "ink", slack=.12)
    r.arm(1, c + n * (.46 + .07 * (sin(t) > .5) - .07 * (sin(t) < -.5)) + f * .05 - V(0, 0, .03), elbow=(-.1, .5, -1)); r.arm(0, c + n * -.05 + f * .085 + u * (.02 + .07 * cos(t)), elbow=(-.5, -.9, -.1))
@pose("grandpa.push", 6, 6)
def _(r, t): walk(r, t, 13, .23, None, 8, .73); [r.arm(i, V(.50 * r.k, g * .17, .92 * r.k), elbow=(-.3, 0, -1)) for i, g in ((1, 1), (0, -1))]
@pose("grandpa.carry", 6, 7)
def _(r, t):
    walk(r, t, 5, .235, None); r.arm(1, 4 + 24 * cos(t)); c = r.sh[0] + V(.10, -.10, -.27); r.tube([c + V(-.27, 0, -.05), c + V(-.12, 0, -.01), c + V(.12, 0, .03), c + V(.25, 0, .04)], [.045, .066, .066, .045], "bread", HELD); r.arm(0, c + V(.10, .03, -.05), elbow=(-1, -.2, -.5))
@pose("grandpa.pat", 3, 2.2)
def _(r, t): k = r.k; r.pose((-.13, .70 * k), 46, 16, 22); r.leg(1, -.14 * k); r.leg(0, .09 * k); r.arm(1, V(.13, .10, .47 * k), elbow=(-.6, .4, .2)); r.arm(0, V(.50 + .05 * cos(t), -.06, .53 + .045 * sin(t)), elbow=(-.3, 0, -.2))
# driver
@pose("driver.talk", 3, 1.8)
def _(r, t): seat(r, 0, 1, 7, 3 * (t > .5), breathe=0); k = r.k; r.arm(1, V(.24 * k, .09, r.hip[2] + .13 * k)); r.arm(0, V(.33 + .08 * cos(t), -.17, r.hip[2] + .36 + .10 * sin(t)), elbow=(-.1, -.3, -1))
@pose("wave", 3, 3.2, -52)
def _(r, t): breath(r, 0, lean=0, head=3, yaw=6); feet(r); r.arm(1, 5); k = r.k; r.arm(0, r.sh[0] + V(.06, -.17 - .10 * beat(t), .42 - .04 * beat(t)) * k, elbow=(.2, -1, -.6))
@pose("back", 2, .9, 90)
def _(r, t): breath(r, t, lean=1, yaw=0); feet(r, (0, 0)); hang(r)
# baker
@pose("baker.knead", 4, 3, -90)
def _(r, t):
    q = cos(t); r.pose((0, r.stand), 15 + 5 * q, 10, 0, 0); feet(r, (0, 0)); z = .93; d = V(.45 + .02 * q, 0, z); r.ball(d + V(.06, 0, -.01), (.12, .20 + .035 * q, .085 - .02 * q), "cream", OTHER)
    for i, g in ((1, 1), (0, -1)): r.arm(i, d + V(-.02 + .03 * q, g * (.10 + .02 * sin(t)), .115 - .025 * q + .035 * g * sin(t)), elbow=(-.2, g * .8, -.2))
@pose("baker.tray", 6, 6.5)
def _(r, t):
    walk(r, t, -3, .22, None); k = r.k; c = V(.43, 0, r.hip[2] + .33 * k); r.box((.46, .42, .025), move(*c), "metal", HELD); [r.ball(c + V(x, y, .05), (.085, .10, .075), "bread", OTHER) for x in (-.14, .0, .14) for y in (-.11, .1)]; [r.arm(i, c + V(-.12, g * .13, -.05), elbow=(-.4, 0, -1)) for i, g in ((1, 1), (0, -1))]
@pose("baker.lean", 2, .8)
def _(r, t): k = r.k; r.pose((.06, r.stand - .05), -9, 8 + 2.5 * (t >= .5), 4 * (t < .5)); r.leg(1, .13 * k); r.leg(0, .27 * k, 0, 6); r.arm(1, V(.20, -.05, r.hip[2] + .28 * k)); r.arm(0, V(.20, .07, r.hip[2] + .235 * k), elbow=(-.2, -.5, -1))
# writer: a desk .74 m high in front of a chair
DESK = .74
def atdesk(r, lean, slump, head, **k): seat(r, 0, lean, slump, head, breathe=0, h=.44, **k)
def pen(r, h): r.line(h + V(.02, -.01, .0), h + V(-.045, -.02, .13), "teal", part="teal")
@pose("writer.write", 4, 2.6)
def _(r, t): atdesk(r, 12, 12, -8); r.arm(1, V(.36, .14, DESK + .055)); h = V(.38 + (.0, .035, .07, .035)[int(t * 4 + .01) % 4], -.10, DESK + .055 + .012 * (int(t * 4 + .01) % 2)); r.arm(0, h, elbow=(-.6, -.6, -.3)); pen(r, h)
@pose("writer.think", 2, .7)
def _(r, t): atdesk(r, 15, 10, 5 + 6 * (t >= .5)); c = r.hc + V(.10, -.04, -.165) * r.k; r.arm(1, V(.36, .12, DESK + .055)); r.arm(0, c, elbow=(.5, -.2, -1))
@pose("writer.nap", 2, .7)
def _(r, t):
    k = r.k; b = r.q * .5 * (t >= .5); atdesk(r, 43, 34, -52); z = DESK + .17 * k; r.pose((0, .44 + .095 * k), 40, 30 + 3 * (t >= .5), -58, -35, headat=(.47, -.02, DESK + .235)); r.arm(1, V(.60, -.05, DESK + .05), elbow=(-.1, 1, .2)); r.arm(0, V(.62, .06, DESK + .055), elbow=(-.1, -1, .2))
@pose("writer.noodles", 4, 2)
def _(r, t):
    u = (0, .5, 1, .5)[int(t * 4 + .01) % 4]; atdesk(r, 8 + 4 * u, 10, -8 * u); c = V(.34, .03, DESK + .20); r.lathe([(.035, -.06), (.055, .06), (.05, .06), (.03, -.05)], move(*c) @ grow(1.25), "red", HELD, 12); r.dot(c + V(0, -.02, .075), "white", slack=.3); r.arm(1, c + V(-.01, .05, -.02), elbow=(-.1, .6, -1))
    m = r.hc + V(.20, -.05, -.10) * r.k; h = lerp(c + V(-.02, -.06, .13), m + V(-.03, -.05, -.02), u); r.arm(0, h, elbow=(-.2, -.8, -.6)); r.line(h, h + V(.10, .05, -.09 + .06 * u), "mauve")
    if u: r.line(lerp(c + V(0, -.04, .07), m, u) - V(0, 0, .09), lerp(c + V(0, -.04, .07), m, u), "cream", slack=.2)
@pose("window", 2, .8, 90)
def _(r, t): breath(r, t, lean=1, yaw=0, head=5); feet(r, (0, 0)); r.arm(1, 5); r.arm(0, 5) if r.who != "writer" else r.arm(0, V(.20, .02, r.hip[2] + .20), elbow=(-.2, -1, -.6))
# girl
def umbrella(r, p, part="red", rad=.50, tilt=-5, up=.80):
    """held at p; the top is up metres above the hand and leans back over the head"""
    d = rot("y", tilt)[:3, :3] @ V(0, 0, 1); c = V(*p) + d * up; o = c + V(-.13, -.6 * p[1], 0); M = move(*o) @ rot("y", tilt * .3); A = [(1, -.235), (.96, -.15), (.80, -.05), (.52, .025), (.22, .065), (.02, .08)]; dark = {"red": "plum", "coral": "mauve"}[part]
    r.lathe([(rad * a, z) for a, z in A], M, part, HAT, 20); r.lathe([(rad * .985, -.233), (rad * .7, -.06), (.01, .0)], M, dark, OTHER, 20); r.line(V(*p) + d * .05, c - d * .05, "ink", part="ink"); r.line(o + d * .08, o + d * .13, "ink", part="ink")
    for a in ((-.72, -2.2) if not r.small else ()):
        P = [M[:3, :3] @ V(rad * q * math.cos(a), rad * q * math.sin(a), z) + M[:3, 3] for q, z in A[:5]]; [r.line(u, w, dark, part=dark, limb=HAT, slack=.06, r=.006) for u, w in zip(P, P[1:])]
@pose("girl.umbrella", 6, 7)
def _(r, t): walk(r, t, 2, .22, None); h = V(.27, .11, r.hip[2] + .33); umbrella(r, h); r.arm(0, 4 - 24 * cos(t)); r.arm(1, h, elbow=(-.3, 0, -1))
@pose("girl.wait", 2, .9)
def _(r, t): breath(r, t, lean=0, head=-3); feet(r); h = V(.27, .11, r.hip[2] + .33); umbrella(r, h); r.arm(0, 5); r.arm(1, h, elbow=(-.3, 0, -1))
@pose("girl.doze", 2, .7)
def _(r, t): seat(r, 0, 3, 14 + 4 * (t >= .5), -30 - 5 * (t >= .5), breathe=0); lap(r, .22)
# kid
@pose("kid.run", 6, 10)
def _(r, t):
    k = r.k; f = [step(t + .5 * i, .34 * k, .22 * k, .36, 50) for i in (0, 1)]; up = r.q if round(t * 6) % 3 in (0, 2) else 0; r.pose((0, .70 * k + up), 13, 4, 6, twist=-14 * cos(t))
    for i in (1, 0): r.leg(i, *f[i])
    for i, g in ((1, 1), (0, -1)): a = g * cos(t); r.arm(i, r.sh[i] + V(.12 + .24 * a, (1, -1)[i == 0] * .05, -.20 + .13 * a) * k, elbow=(-1, 0, -.2))
@pose("kid.roll", 6, 5)
def _(r, t): walk(r, t, 24, .23, None, 14, .72); k = r.k; [r.arm(i, V(.40 + .02 * g * cos(t), g * .11, .62 + .05 * g * sin(t)), elbow=(-.2, 0, -1)) for i, g in ((1, 1), (0, -1))]
@pose("kid.sled", 2, 5)
def _(r, t):
    k = r.k; h = .24; r.pose((-.12, h + .10 * k), -17 - 3 * (t >= .5), 6, 8); r.leg(1, .33, h - .01, 40); r.leg(0, .33, h - .01, 40)
    for y in (-.15, .15): r.tube([(-.42, y, .035), (.32, y, .035), (.44, y, .07), (.50, y, .16), (.46, y, .24)], .024, "wood", HELD if y < 0 else OTHER); [r.tube([(x, y, .05), (x, y, .20)], .018, "wood", OTHER) for x in (-.28, .18)]
    r.box((.80, .38, .045), move(-.01, 0, .205), "coral", HELD); a = V(.12, -.10, h + .31 * k); r.arm(1, a + V(0, .2, 0)); r.arm(0, a); r.line(a, (.47, -.12, .22), "cream", part="cream")
@pose("kid.cheer", 3, 4, -58)
def _(r, t):
    k = r.k; up = r.q * (t < .2); r.pose((0, r.stand + up - (r.q if t > .6 else 0)), 0, 2, 12); [r.leg(i, g * .03, up, -20 * (up > 0)) for i, g in ((1, -1), (0, 1))]; [r.arm(i, r.sh[i] + V(.02, g * (.26 + .09 * beat(t)), .38 - .05 * beat(t)) * k, elbow=(0, g, -.2)) for i, g in ((1, 1), (0, -1))]
@pose("kid.up", 2, .9)
def _(r, t): breath(r, t, lean=-3, head=26); feet(r); hang(r)
# sweeper
def broom(r, b, a):
    """bristles at b, the end of the stick at a"""
    b, a = V(*b), V(*a); d = unit(a - b); r.line(b + d * .16, a, "peach", part="wood"); r.tube([b + d * .20, b + d * .12, b], [.03, .055, .085], "bread", HELD, flat=(1, .8), caps=(1, 0))
@pose("sweeper.sweep", 4, 3)
def _(r, t):
    q = cos(t); k = r.k; r.pose((-.02 + .03 * q, r.stand - .035), 13 + 4 * q, 10, -4, twist=10 * q); r.leg(1, -.13 * k); r.leg(0, .15 * k); b = V(.58 + .16 * q, -.14, .05 + .05 * (sin(t) > .5)); a = V(.06 - .08 * q, -.10, 1.30 * k); d = a - b; broom(r, b, a); r.arm(1, b + d * .86, elbow=(-.5, 0, -1)); r.arm(0, b + d * .60, elbow=(-.6, 0, -1))
@pose("sweeper.rest", 2, .8)
def _(r, t): k = r.k; r.sag = r.q * (t >= .5); b = V(.35, -.02, .045); a = V(.27, -.02, 1.16 * k); r.pose((-.04, r.stand - .02), 9, 6, 0); r.leg(1, -.06 * k); r.leg(0, .06 * k); broom(r, b, a); r.arm(1, a + V(-.01, .02, .0)); r.arm(0, a + V(-.0, -.03, -.09))
# fisher
@pose("fisher.haul", 4, 2.6)
def _(r, t):
    q = cos(t); k = r.k; r.pose((-.10 - .05 * q, .73 * k), -9 * q - 2, 6, 0); r.leg(1, -.20 * k); r.leg(0, .20 * k); z = r.hip[2] + .30 * k; u = .05 * sin(t); n, f = V(.17 - .12 * q, -.06, z + u), V(.15 + .10 * q, .03, z - u); r.line((-.14, -.17, .30), n, "peach", part="bread", slack=.3); r.line(n, (1.02, 0, z - .10), "peach", part="bread"); r.arm(1, f, elbow=(-.3, 0, -1)); r.arm(0, n, elbow=(-.7, 0, -.8))
@pose("fisher.row", 4, 2.2)
def _(r, t):
    q, w = cos(t), sin(t); k = r.k; seat(r, 0, 12 * q + 2, 7, -6 * q, .40, breathe=0); H = V(.40 + .15 * q, -.10, r.hip[2] + .27 + .05 * w); P = V(.18, -.42, r.hip[2] + .16); B = P + (P - H) * 1.75; r.arm(1, H + V(0, .22, 0), elbow=(-.6, 0, -1)); r.arm(0, H, elbow=(-.6, 0, -1)); r.line(H + V(0, .24, 0), P, "coral"); r.line(P, B, "coral"); r.tube([lerp(P, B, .72), B], [.035, .055], "wood", HELD, flat=(1, .4))
@pose("fisher.mend", 3, 2)
def _(r, t):
    seat(r, 0, 5, 14, -14, breathe=0); k = r.k; z = r.hip[2] + .10 * k
    for y in (-.13, .0, .13): r.tube([(.06, y * 1.5, z + .07), (.26, y * 1.5, z + .10), (.43, y * 1.5, z + .05), (.52, y * 1.5, z - .16), (.55, y * 1.5, .09)], .075, "net", OTHER)
    r.arm(1, V(.33, .06, z + .20)); r.arm(0, V(.32 + .05 * cos(t), -.10, z + .25 + .06 * sin(t)))
# lamplighter
def pole(r, a, b):
    a, b = V(*a), V(*b); d = unit(b - a); r.line(a, b - d * .06, "coral"); r.ball(b, .035, "flame", HELD); r.dot(b, "cream", slack=9); r.dot(b + V(0, 0, 1.0) * r.q, "amber", slack=9)
def shoulderpole(r): s = r.sh[0]; a = s + V(.36, -.02, -.20) * r.k; d = unit(s + V(-.02, -.02, .085) - a); pole(r, a - d * .12, a + d * 1.62); r.arm(0, a, elbow=(-.4, 0, -1))
@pose("lamplighter.light", 3, 1.2)
def _(r, t): k = r.k; breath(r, 0, lean=-3, head=24); feet(r, (.10, -.10)); u = (.0, 1, .6)[int(t * 3 + .01) % 3]; a = V(.24, -.02, 1.02 + .13 * u); b = V(.58, 0, 2.28 + .17 * u); d = unit(b - a); pole(r, a - d * .10, b); r.arm(1, a + d * .50, elbow=(.2, .3, -1)); r.arm(0, a + d * .06, elbow=(-.4, 0, -1))
# singers: the book is held low enough for the mouth to be seen
def book(r, c, tip=64):
    for g in (-1, 1): M = move(*c) @ rot("y", -tip) @ rot("x", -g * 16) @ move(0, g * .07, 0); r.box((.21, .15, .02), M @ move(.02, 0, .01), "page", HELD); r.box((.20, .16, .012), M @ move(0, 0, -.018), {"singer1": "deep", "singer2": "cream", "singer3": "red"}.get(r.who, "red"), OTHER)
@pose("sing", 3, 2.4, -90)
def _(r, t):
    u = (t + r.d.get("off", 0)) % 1; r.mouth = u < .55; b = r.q * (.3 < u < .72); r.pose((0, r.stand - b), 0, 3, 5 * (u < .55), (-9, 0, 8)[r.who[-1] == "2" and 1 or (2 if r.who[-1] == "3" else 0)]); feet(r, (0, 0)); k = r.k; c = V(.36, 0, r.hip[2] + .27 * k); book(r, c); [r.arm(i, c + V(-.01, g * .16, -.05), elbow=(-.2, g, -1), r=.95) for i, g in ((1, 1), (0, -1))]
# skaters
def skating(r, t, hands=True):
    """one leg carries and glides, the other pushes back and out and comes in again"""
    k = r.k; q = t * 2 % 1; near = t < .5; up = r.q if .3 < q < .6 else 0; r.flow = 58 if r.d.get("ends") else 0; r.wave = t; r.pose((0, .70 * k + up), 17, 5, 12, twist=(-10 if near else 10) * math.sin(math.pi * q))
    e = math.sin(math.pi * min(1, q * 1.15)); a = (.05 * k, .03, 0); b = (-.10 * k - .33 * k * e, .03 + .17 * k * e * (.35 + q), -28 * e)
    r.leg(1, *(b if near else a)); r.leg(0, *(a if near else b))
    if hands: s = math.sin(math.pi * q) * (1 if near else -1); r.arm(1, 6 + 42 * s); r.arm(0, 6 - 42 * s)
@pose("skate", 6, 6)
def _(r, t): skating(r, t)
@pose("glide", 2, 1.5)
def _(r, t): k = r.k; r.flow = 50 if r.d.get("ends") else 0; r.wave = t; r.pose((0, .70 * k), 14, 5, 10); r.leg(1, -.36 * k, .20 * k + .03 * (t >= .5), -30); r.leg(0, .05 * k, .03); r.arm(1, r.sh[1] + V(.34, .20, -.12 + .05 * (t >= .5)) * k); r.arm(0, r.sh[0] + V(-.30, -.14, -.20 - .05 * (t >= .5)) * k, elbow=(0, 0, 1))
@pose("spin", 6, 9)
def _(r, t): k = r.k; r.flow = 40 if r.d.get("ends") else 0; r.pose((0, r.stand), 0, 0, 6, 0); r.leg(0, .0, .03, -14, y=0); r.leg(1, .12 * k, .30 * k, -20, y=.05, knee=(1, .4, .2)); r.arm(1, r.sh[1] + V(.10, -.11, .46) * k, elbow=(0, 1, 0)); r.arm(0, r.sh[0] + V(.10, .11, .46) * k, elbow=(0, -1, 0))
# passers-by
def bag(r, i=0, swing=0): h = r.sh[i] + V(math.sin(math.radians(5 + swing)) * .47, (-1, 1)[i] * .05, -math.cos(math.radians(5 + swing)) * .47) * r.k; r.line(h, h + V(-.07, 0, -.10), "plum", part="plum"); r.line(h, h + V(.07, 0, -.10), "plum", part="plum"); r.box((.24, .10, .20), move(*(h + V(0, 0, -.20))), "cream", HELD); r.box((.245, .105, .05), move(*(h + V(0, 0, -.13))), "coral", HELD)
def presents(r, x=.36, z=None):
    z = r.hip[2] + .10 if z is None else z
    for sz, dx, p, rb in (((.36, .34, .20), 0, "red", "cream"), ((.28, .28, .17), -.02, "teal", "amber"), ((.19, .20, .12), .02, "amber", "red")): r.box(sz, move(x + dx, 0, z + sz[2] / 2), p, HELD); r.line((x + dx - .0, -sz[1] / 2 - .01, z + .01), (x + dx - .0, -sz[1] / 2 - .01, z + sz[2] - .01), rb, part=rb, slack=.05); z += sz[2]
    return z
def loaded(r): presents(r); z = r.hip[2] + .10; [r.arm(i, V(.40, g * .19, z + .03), elbow=(-.5, 0, -1)) for i, g in ((1, 1), (0, -1))]
SPECIAL = {}
def special(*n):
    def f(fn): [SPECIAL.__setitem__(k, fn) for k in n]; return fn
    return f
@special("p1.walk")
def _(r, t): walk(r, t, arms=None); a = 12 * cos(t); r.arm(1, 4 + 24 * cos(t)); r.arm(0, 5 - a); bag(r, 0, -a)
@special("p1.stand")
def _(r, t): breath(r, t, lean=1); feet(r); r.arm(1, 5); r.arm(0, 5); bag(r)
@special("p1.shop")
def _(r, t): breath(r, t, lean=2, yaw=-14, head=-4); feet(r, (0, 0)); r.arm(1, 5); r.arm(0, 5); bag(r)
@special("p2.walk")
def _(r, t): walk(r, t, 2, arms=None); h = V(.27, .11, r.hip[2] + .34); umbrella(r, h, "coral", .52); r.arm(0, 4 - 24 * cos(t)); r.arm(1, h, elbow=(-.3, 0, -1))
@special("p2.stand")
def _(r, t): breath(r, t, lean=0); feet(r); h = V(.27, .11, r.hip[2] + .34); umbrella(r, h, "coral", .52); r.arm(0, 5); r.arm(1, h, elbow=(-.3, 0, -1))
@special("p2.shop")
def _(r, t): breath(r, t, lean=2, yaw=12, head=-4); feet(r, (0, 0)); h = V(.17, -.17, r.hip[2] + .36); umbrella(r, h, "coral", .52, 8); r.arm(1, 5); r.arm(0, h, elbow=(-.3, -.6, -1))
@special("p3.walk")
def _(r, t): walk(r, t, -4, .23, None); loaded(r)
@special("p3.stand")
def _(r, t): breath(r, t, lean=-4); feet(r); loaded(r)
@special("p3.sit")
def _(r, t): seat(r, t); presents(r, .25, r.hip[2] + .09); [r.arm(i, V(.30, g * .20, r.hip[2] + .17)) for i, g in ((1, 1), (0, -1))]
@special("lamplighter.walk")
def _(r, t): walk(r, t, 3, arms=None); r.arm(1, 4 + 24 * cos(t)); shoulderpole(r)
@special("lamplighter.stand")
def _(r, t): breath(r, t, lean=1); feet(r); r.arm(1, 5); shoulderpole(r)

def tot(r, x, y, what, t):
    """the small child at its mother's side"""
    q = Rig("tot", r.px, r); q.M = move(x, y, 0); q.view = r.view
    if what == "walk": walk(q, t + .25, 3, .26, None)
    elif what == "sit": seat(q, t, h=SEAT)
    else: breath(q, (t + .5) % 1 if what == "stand" else t, lean=0, yaw=(10 if what == "shop" else -12), head=6); feet(q, (0, 0) if what == "shop" else (.02, -.03))
    return q
def join(r, q, i, what=None):
    """r gives hand i to the child"""
    h = q.M[:3, 3] + V(.05, 0, q.sh[1 - i][2] + .22); h[1] = lerp(q.M[1, 3], r.sh[i][1], .5); r.arm(i, h, elbow=(-.5, 0, -.5)); q.arm(1 - i, h - q.M[:3, 3], elbow=(-.3, 0, -1)); q.arm(i, 5); q.done(); r.missed += q.missed
@special("p4.walk")
def _(r, t): walk(r, t, arms=None); r.arm(1, 4 + 22 * cos(t)); join(r, tot(r, .30, -.30, "walk", t), 0)
@special("p4.stand")
def _(r, t): breath(r, t, lean=1); feet(r); r.arm(1, 5); join(r, tot(r, .30, -.30, "stand", t), 0)
@special("p4.shop")
def _(r, t): breath(r, t, lean=1, yaw=-10); feet(r, (0, 0)); r.arm(0, 5); join(r, tot(r, .02, .40, "shop", t), 1)
@special("p4.sit")
def _(r, t): seat(r, t); r.arm(1, V(.24 * r.k, .08, r.hip[2] + .13)); q = tot(r, .36, -.16, "sit", t); r.arm(0, V(.33, -.24, r.hip[2] + .30)); lap(q, .2); q.done(); r.missed += q.missed
@pose("shop", 2, .7, 90)
def _(r, t): breath(r, t, lean=3, yaw=-10, head=-4); feet(r, (0, 0)); r.arm(0, 5); r.arm(1, 5)
SPECIAL["p3.shop"] = lambda r, t: (breath(r, t, lean=-3, yaw=12), feet(r, (0, 0)), loaded(r))
def pair(px, t, view):
    """skater1 in front, skater2 behind, hand in hand"""
    a = Rig("skater1", px); a.view = view; a.M = move(.30, -.12, 0); skating(a, t, False); b = Rig("skater2", px, a); b.view = view; b.M = move(-.34, .10, 0); skating(b, t, False); h = V(-.02, .0, .93); a.arm(0, 6 + 24 * sin(t)); b.arm(1, 6 - 24 * sin(t)); a.arm(1, h - a.M[:3, 3], elbow=(-.6, 0, -1)); a.done(); b.M = move(-.34, .10, 0); b.arm(0, h - b.M[:3, 3], elbow=(-.4, 0, -1)); b.done(); b.missed += a.missed; return b


# ---------------------------------------------------------------- animals
class Beast(Body):
    def __init__(s, px=None): super().__init__(); s.px = px; s.missed = []; s.small = px is not None and px > .07; s.q = px or .02; s.view = -14
    def leg4(s, j, foot, l1, l2, r, part, limb, bend, tip=None): K, A, m = reach(V(*j), V(*foot) + V(0, 0, r[2]), l1, l2, (bend, 0, 0)); s.missed += [("paw", round(float(m), 3))] if m > .02 else []; s.tube([V(*j), K, A], r, part, limb); s.ball(A + V(.018, 0, 0), (r[2] * 1.35, r[2] * 1.1, r[2]), tip or part, limb)
def trot(u, S, lift, duty): u %= 1; return (S - 2 * S * u / duty, 0) if u < duty else (-S + 2 * S * (u - duty) / (1 - duty), lift * math.sin(math.pi * (u - duty) / (1 - duty)))

def dog(px, pose, t):
    s = Beast(px); f, b = "fox", "bib"
    def head(c, nod=0, yaw=-14):
        c = s_snap(s, V(*c)); M = s.M; s.M = M @ move(*c) @ rot("z", yaw) @ pitch(nod) @ grow(1.12 if s.small else 1.0); s.ball((0, 0, 0), (.105, .095, .095), f, HEAD); q = 1.45 if s.small else 1; s.tube([(.06, 0, -.02), (.13, 0, -.032), (.185, 0, -.036)], np.array([.066, .050, .036]) * q, b, HEAD); s.ball((.225, 0, -.025), .026, "ink", HEAD); s.dot((.215 if s.small else .225, 0, -.02), "ink", slack=.1)
        for y in (-.055, .055): N = move(-.035, y, .065) @ rot("x", -y * 300) @ rot("y", -14); s.lathe([(.046, 0), (.040, .05)], N, f, HAT, 8); s.lathe([(.040, .05), (.022, .10), (.002, .135)], N, "plum", HAT, 8)
        s.dot((.088, -.06, .022), "ink", on=("fox", "bib"), slack=.05); s.M = M; return c
    def collar(a, r): q = np.linspace(0, tau, 13); s.tube([V(*a) + V(r * .55 * math.sin(x) * .5, r * math.cos(x), r * math.sin(x) * .75) for x in q], .036, "red", SCARF, caps=(0, 0), n=8); s.tube([V(*a) + V(.05, -r * .8, -.02), V(*a) + V(.05, -r, -.13)], [.035, .045], "red", SCARF, flat=(.6, 1), caps=(1, 0))
    def tail(a, up, side=0): u = math.radians(up); P = [V(*a) + V(-math.cos(u * x) * .30 * x, side * x * x, math.sin(u * x) * .30 * x) for x in (0, .33, .66, 1)]; s.tube(P[:4], [.040, .055, .055, .040], f, OTHER); s.ball(P[3], .043, b, OTHER)
    def trunk(a, m, c, ra=.115, rc=.135): s.tube([a, m, c], [ra, (ra + rc) / 2, rc], f, TORSO); s.ball(V(*c) + V(.055, 0, -.035), (.10, .10, .115), b, TORSO)
    if pose in ("walk", "run", "wag"):
        up = 0
        if pose == "walk": F = [trot(t + o, .115, .055, .66) for o in (.25, .75, 0, .5)]; up = s.q * (.25 < (t * 2 % 1) < .6) * .6; a = 0
        elif pose == "run": a = 9 * cos(t); F = [trot(t + o, .21, .10, .42) for o in (.0, .10, .52, .62)]; up = s.q * (.25 < t % 1 < .9)
        else: F = [(0, 0)] * 4; a = 0
        z = .43 + up; r = math.radians(a); d = V(.21 * math.cos(r), 0, .21 * math.sin(r)); C = V(0, 0, z); hipp, sho = C - d, C + d
        for (x, h), base, y, L in ((F[1], sho, .07, FLEG), (F[3], hipp, .07, FLEG), (F[0], sho, -.07, LEG), (F[2], hipp, -.07, LEG)): fr = base is sho; s.leg4(base + V(.0, y, -.05), (base[0] + x + (.01 if fr else -.03), y, h), .19 if fr else .20, .20, (.055, .038, .032), f, L, -1, b)
        trunk(hipp, C + V(0, 0, .0), sho); nk = sho + V(.13, 0, .15); s.tube([sho + V(.02, 0, .04), nk], [.105, .082], f, TORSO); collar(sho + V(.105, 0, .12), .10); run = pose == "run"
        head(sho + V(.20 + .03 * run, 0, .235 - .03 * run) , 0 if not run else 4); tail(hipp + V(-.09, 0, .05), {"walk": 48 + 8 * cos(t), "run": 12 - 14 * cos(t), "wag": 62}[pose], .13 * cos(t) if pose == "wag" else 0)
        if pose == "wag": s.v[-1] = s.v[-1] + V(.05 * cos(t), 0, .04 * cos(t)) @ s.M[:3, :3].T
    elif pose in ("sit", "look"):
        look = pose == "look"; hipp = V(-.13, 0, .14); sho = V(.09, 0, .39); trunk(hipp, lerp(hipp, sho, .5) + V(-.02, 0, .02), sho, .135, .125)
        for y, L in ((.075, FLEG), (-.075, LEG)): s.leg4(sho + V(.02, y * .85, -.05), (.15, y, 0), .18, .18, (.055, .040, .034), f, L, -1, b); s.tube([hipp + V(.0, y * 1.35, .02), hipp + V(.13, y * 1.7, .0)], [.105, .06], f, L); s.tube([(-.05, y * 1.7, .035), (.08, y * 1.7, .032)], [.036, .034], b, L)
        s.tube([sho, sho + V(.045, 0, .13)], [.10, .085], f, TORSO); collar(sho + V(.035, 0, .105), .10); head(sho + V(.075, 0, .235 + 0), (26 if look else 2) - (0 if t < .5 else 7), -14 if t < .5 or look else -30); tail(hipp + V(-.10, 0, -.075), 8 + 20 * (t >= .5))
    else:   # lie: asleep, nose on the paws
        b1 = .018 * (t >= .5) + (s.q * .5 if t >= .5 else 0); s.tube([(-.26, 0, .125), (-.06, 0, .135 + b1), (.13, 0, .125)], [.12, .138 + b1 * .4, .115], f, TORSO); s.tube([(-.18, -.10, .10), (-.05, -.15, .05), (.03, -.15, .035)], [.095, .05, .034], f, LEG); s.tube([(.14, -.07, .05), (.38, -.09, .032)], [.045, .034], b, LEG); s.tube([(.14, .07, .05), (.36, .07, .032)], [.045, .034], b, FLEG); s.ball((.20, 0, .10), (.09, .09, .09), b, TORSO); collar((.215, 0, .125), .085); head((.31, 0, .135), -8, -26); s.marks = [m for m in s.marks if not (m["paint"] == "ink" and m["on"])]; c = s.at((.36, -.10, .145)); s.marks.append(dict(k="dot", p=c, paint="plum", on=("fox", "bib"), size=1, slack=.12))
        s.tube([(-.34, -.05, .09), (-.33, -.17, .06), (-.18, -.23, .05)], [.05, .058, .045], f, OTHER); s.ball((-.14, -.235, .05), .045, b, OTHER)
    return s
def s_snap(s, p):
    if not s.px: return p
    a = math.radians(s.view); r = V(math.cos(a), -math.sin(a), 0); x, z = p @ r, p[2]; return p + r * (round(x / s.px) * s.px - x) + V(0, 0, round(z / s.px) * s.px - z)

def cat(px, pose, t):
    s = Beast(px); f = "cat"; g = 1.30 if s.small else 1.18; s.M = grow(g)
    def head(c, yaw=-20, nod=0, eyes=True):
        c = s_snap(s, V(*c) * g) / g; M = s.M; s.M = M @ move(*c) @ rot("z", yaw) @ pitch(nod); s.ball((0, 0, 0), (.096, .102, .086), f, HEAD); s.ball((.085, 0, -.026), (.030, .036, .028), f, HEAD)
        for y in (-.062, .062): s.lathe([(.050, .0), (.036, .035), (.010, .080)], move(-.005, y, .045) @ rot("x", -y * 160), f, HAT, 8)
        if eyes: [s.dot((.088, y, .012), "amber", on=("cat",), slack=.05) for y in (-.046,)]
        if px and pose != "back": [s.dot((x, 0, .125), "ink", slack=9) for x in ((-.055, .045) if not s.small else (-.02,))]   # ear tips, too fine to survive
        s.M = M; return c
    def collar(a, r=.066): q = np.linspace(0, tau, 11); s.tube([V(*a) + V(r * .5 * math.sin(x), r * math.cos(x), r * .55 * math.sin(x)) for x in q], .021, "red", SCARF, caps=(0, 0), n=6); s.dot(V(*a) + V(.03, -r, .0), "red", slack=.06)
    def tail(P, r=.026): s.tube(P, r * (1.25 if s.small else 1), f, OTHER)
    if pose == "walk":
        F = [trot(t + o, .085, .04, .66) for o in (.25, .75, 0, .5)]; z = .255
        for (x, h), bx, y, L in ((F[1], .14, .045, FLEG), (F[3], -.15, .045, FLEG), (F[0], .14, -.045, LEG), (F[2], -.15, -.045, LEG)): s.leg4((bx, y, z - .02), (bx + x, y, h), .125, .12, (.045, .030, .025), f, L, -1)
        s.tube([(-.17, 0, z), (0, 0, z + .005), (.15, 0, z + .01)], [.075, .078, .072], f, TORSO); s.tube([(.15, 0, z + .02), (.20, 0, z + .07)], [.066, .055], f, TORSO); collar((.19, 0, z + .062)); head((.25, 0, z + .135)); w = .05 * cos(t); tail([(-.22, 0, z + .03), (-.29, 0, z + .13), (-.31 + w * .5, 0, z + .25), (-.27 + w, 0, z + .35)])
    elif pose == "sit":
        s.tube([(-.065, 0, .105), (-.03, 0, .19), (.04, 0, .28)], [.120, .108, .074], f, TORSO); [s.tube([(.065, y, .22), (.085, y, .025)], [.036, .026], f, L) for y, L in ((.035, FLEG), (-.035, LEG))]; s.tube([(-.05, -.07, .07), (.05, -.085, .035)], [.07, .035], f, LEG); collar((.055, 0, .315)); head((.075, 0, .405)); u = t >= .5; tail([(-.15, 0, .04), (-.23, -.02, .03), (-.29, -.02, .05 + .03 * u), (-.30 + .02 * u, -.02, .12 + .06 * u)])
    elif pose == "back":
        s.view = 90; s.tube([(0, 0, .12), (0, 0, .19), (0, 0, .28)], [.138, .118, .072], f, TORSO); s.tube([(0, 0, .305), (0, 0, .335)], [.088, .088], "red", SCARF, caps=(0, 0)); head((.01, 0, .42), 0, 0, False); w = .10 if t < .5 else .02; tail([(-.10, 0, .03), (-.14, -.10, .028), (-.13, -.19, .03 + (.06 if t >= .5 else -.0)), (-.12, -.20 - w, .05 + (.10 if t >= .5 else -.03))])
    elif pose == "curl":
        b = .012 * (t >= .5) + (s.q * .5 / g if t >= .5 else 0); s.ball((-.03, 0, .11 + b * .5), (.19, .15, .115 + b * .6), f, TORSO); head((.155, -.09, .11), -50, -14, False); q = np.linspace(-2.9, -.55, 8); tail([(-.02 + .19 * math.cos(a), .165 * math.sin(a), .035) for a in q], .030); collar((.09, -.05, .10), .06)
    else:   # stretch: chest down, seat up, tail high
        u = .02 * (t >= .5); [s.leg4((-.13, y, .25), (-.15, y, 0), .13, .125, (.05, .032, .026), f, L, -1) for y, L in ((.045, FLEG), (-.045, LEG))]; s.tube([(-.13, 0, .275 + u), (.02, 0, .20), (.14, 0, .105)], [.080, .074, .064], f, TORSO); [s.tube([(.14, y, .085), (.33 + u, y, .024)], [.036, .024], f, L) for y, L in ((.05, FLEG), (-.05, LEG))]; collar((.175, 0, .125), .06); head((.225, 0, .165 - u), -20, 8); tail([(-.19, 0, .31 + u), (-.25, 0, .40), (-.25 + 3 * u, 0, .50), (-.20 + 3 * u, 0, .565)])
    return s
ANIMAL = {"dog": (dog, dict(walk=(6, 8), run=(4, 10), sit=(2, .8), lie=(2, .7), look=(2, .7), wag=(2, 5))), "cat": (cat, dict(walk=(6, 8), sit=(2, 1), curl=(2, .6), stretch=(2, 1), back=(2, .8)))}

# ---------------------------------------------------------------- who does what
OWN = {
    "grandpa": "warm drink guitar push carry pat", "driver": "drink talk wave back", "baker": "knead tray lean", "writer": "write think nap noodles window", "girl": "umbrella wait wave doze", "kid": "run roll sled cheer up", "sweeper": "sweep rest", "fisher": "haul row mend", "lamplighter": "light",
    "singer1": "sing", "singer2": "sing", "singer3": "sing", "skater1": "skate glide spin pair", "skater2": "skate glide spin", "p1": "shop", "p2": "shop", "p3": "shop", "p4": "shop"}
def poses(who):
    """name -> (frames, fps) of everything this one can do"""
    if who in ANIMAL: return dict(ANIMAL[who][1])
    return {p: ((4, 5) if p == "pair" else POSE.get(f"{who}.{p}", POSE.get(p))[:2]) for p in ["stand", "walk", "sit"] + OWN[who].split()}
def view(who, pose):
    if who in ANIMAL: return 90 if pose == "back" else -14
    return -20 if pose == "pair" else POSE.get(f"{who}.{pose}", POSE.get(pose))[2]
def build(who, pose, phase=0.0, px=None):
    """-> Body with v, f, p, l, marks; feet on z = 0, the ground under the body at the origin, looking to +x"""
    if who in ANIMAL: return ANIMAL[who][0](px, pose, phase)
    if pose == "pair": return pair(px, phase, view(who, pose))
    r = Rig(who, px); r.view = view(who, pose); f = SPECIAL.get(f"{who}.{pose}") or POSE.get(f"{who}.{pose}", POSE.get(pose))[3]; f(r, phase); return r.done()

# ---------------------------------------------------------------- Blender
RAMPS = {   # five steps by the fire and five by moon and sky for the parts pal.RAMP does not have; ALB for ink.py's table, colours as in PART
    p: (" ".join((a, a, b, b, c)), " ".join((a, a, b, b, c))) for p, (_, s) in PART.items() for a, b, c in [s.split()]}
ALB = {c: p for p, (c, _) in PART.items()}
def mesh(name, body, coll, M, material, thin=True):
    """one object out of a Body; faces carry col, part and limb"""
    import bpy
    B = body
    if thin:
        B = Body(); B.v, B.f, B.p, B.l, B.count = list(body.v), list(body.f), list(body.p), list(body.l), list(body.count)
        for m in body.marks:
            if m["k"] == "line": B.tube([m["a"], m["b"]], m["r"], m["part"], m["limb"], n=8)
            elif m["paint"] in ("ink", "plum") and m["on"]: B.ball(m["p"], .014, "ink", HEAD, n=8, m=6)
            elif m["on"]: B.ball(m["p"], .02, "amber" if m["paint"] == "amber" else "white", OTHER, n=8, m=6)
    P, F = np.concatenate(B.v), np.concatenate(B.f); part, limb = np.concatenate(B.p), np.concatenate(B.l); P = P @ M[:3, :3].T + M[:3, 3]; me = bpy.data.meshes.new(name); me.vertices.add(len(P)); me.vertices.foreach_set("co", P.astype(np.float32).ravel()); me.loops.add(F.size); me.loops.foreach_set("vertex_index", F.astype(np.int32).ravel()); me.polygons.add(len(F)); me.polygons.foreach_set("loop_start", np.arange(0, F.size, 4, dtype=np.int32))
    me.update(calc_edges=True); col = np.ones((len(F), 4), np.float32); col[:, :3] = np.array([PART[x][0] for x in PARTS])[part] / 100
    me.attributes.new("col", "FLOAT_COLOR", "FACE").data.foreach_set("color", col.ravel()); me.attributes.new("part", "FLOAT", "FACE").data.foreach_set("value", part.astype(np.float32)); me.attributes.new("limb", "FLOAT", "FACE").data.foreach_set("value", limb.astype(np.float32)); me.attributes.new("g", "FLOAT_VECTOR", "POINT").data.foreach_set("vector", P.astype(np.float32).ravel())
    me.materials.append(material); me.shade_smooth(); ob = bpy.data.objects.new(name, me); coll.objects.link(ob); return ob
def figure(who, pose, phase=0.0, at=(0, 0, 0), turn=None, coll=None, px=None, material=None):
    """one puppet in the scene, as a single object with lib's flat material"""
    import px as _, lib   # px first: it knows where lib lives
    B = build(who, pose, phase, px); M = move(*at) @ rot("z", view(who, pose) if turn is None else turn); return mesh(f"{who}.{pose}", B, coll or lib.coll("people"), M, material or lib.mat("flat"), px is None)
