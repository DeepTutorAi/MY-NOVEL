# Figures only the bridge and the quay need, made with the people kit at other sizes: the town seen from behind as it looks up
# at the new year's sky (40 pixels for 1.7 m), and whoever walks past the mouth of the old man's arch (53 pixels).
#   blender -b --factory-startup -P places/quay_people.py -- render crowd|walkers      then   load("crowd") -> {who.pose: [(picture, ax, ay)]}
import math, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); XMAS = os.path.dirname(HERE); sys.path[:0] = [os.path.join(XMAS, "people"), XMAS]
import figures as fig, sheet as S
from body import V
SETS = {"crowd": (40, 4), "walkers": (53, 3)}

@fig.pose("watch", 2, .8, 90)
def _(r, t): fig.breath(r, t, lean=-3, yaw=0, head=15); fig.feet(r, (0, 0)); fig.hang(r)
@fig.pose("point", 2, .8, 90)
def _(r, t): fig.breath(r, 0, lean=-3, yaw=0, head=26); fig.feet(r, (0, 0)); r.arm(1, 5); r.arm(0, r.sh[0] + V(.20, -.20, .36 + .03 * (t > .4)) * r.k, elbow=(0, -1, -.6))
@fig.pose("cheerup", 4, 2.4, 90)
def _(r, t):
    k = r.k; r.pose((0, r.stand + r.q * (int(t * 4 + .01) == 1)), -3, None, 26, 0); fig.feet(r, (0, 0)); u = .05 * math.sin(2 * math.pi * t)
    for i, g in ((1, 1), (0, -1)): r.arm(i, r.sh[i] + V(.04, g * (.24 + u), .40 - u * g) * k, elbow=(0, g, -.2))
@fig.pose("ride", 4, 2.4, 90)
def _(r, t):
    k = r.k; fig.seat(r, 0, -4, 4, 24, breathe=0, yaw=0, h=0); u = .05 * math.sin(2 * math.pi * t)
    for i, g in ((1, 1), (0, -1)): r.arm(i, r.sh[i] + V(.04, g * (.26 + u), .34 + u * g) * k, elbow=(0, g, -.2))
@fig.pose("carrying", 2, .8, 90)
def _(r, t):
    fig.breath(r, t, lean=-2, yaw=0, head=8); fig.feet(r, (0, 0))
    for i, g in ((1, 1), (0, -1)): r.arm(i, r.sh[i] + V(.12, g * -.03, .12) * r.k, elbow=(0, g, -.7))
CROWD = [(w, "watch", 2) for w in ("grandpa", "baker", "girl", "fisher", "sweeper", "lamplighter", "writer", "singer1", "singer2", "singer3", "p1", "p2", "p3", "p4", "tot", "skater1", "skater2", "driver")] + [(w, "walk", 6) for w in ("grandpa", "driver", "baker", "girl", "kid", "fisher", "sweeper", "lamplighter", "singer1", "singer2", "singer3", "p1", "p2", "p3", "p4", "skater1", "dog")] + [("driver", "carrying", 2), ("grandpa", "point", 2), ("girl", "point", 2), ("p2", "point", 2), ("kid", "ride", 4), ("kid", "cheerup", 4), ("skater1", "cheerup", 4), ("singer3", "cheerup", 4), ("dog", "sit", 2), ("dog", "wag", 2)]
WALKERS = [("driver", "walk", 6), ("grandpa", "push", 6), ("dog", "walk", 6), ("baker", "walk", 6)]
def use(name):
    jobs = {"crowd": CROWD, "walkers": WALKERS}[name]; S.WIP = os.path.join(XMAS, "wip", "quay_" + name); S.SIZES = {"z": SETS[name]}; J = [(w, p, i, n, 1) for w, p, n in jobs for i in range(n)]; S.pages = lambda: [J[k:k + 48] for k in range(0, len(J), 48)]
    if name == "crowd": seen = fig.view; fig.view = lambda who, pose: 90 if who == "dog" else seen(who, pose)
def load(name): use(name); return S.sprites()[0]["z"]
if __name__ == "__main__" and "render" in sys.argv: use(sys.argv[-1]); S.render(())
