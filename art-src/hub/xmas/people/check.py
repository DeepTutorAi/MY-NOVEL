# python check.py [reach]: is every pose of the brief in the sheet, with the right number of frames, inside the picture, standing on its anchor?
# With "reach" it also builds every puppet and tells which hands and feet end short of what they should touch.
import json, os, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE, os.path.join(HERE, "..")]
import pal
ALL = "stand2 walk6 sit2"; WANT = {
    "grandpa": ALL + " warm3 drink4 guitar4 push6 carry6 pat3", "driver": ALL + " drink4 talk3 wave3 back2", "baker": ALL + " knead4 tray6 lean2", "writer": ALL + " write4 think2 nap2 noodles4 window2", "girl": ALL + " umbrella6 wait2 wave3 doze2",
    "kid": ALL + " run6 roll6 sled2 cheer3 up2", "sweeper": ALL + " sweep4 rest2", "fisher": ALL + " haul4 row4 mend3", "lamplighter": ALL + " light3", "singer1": ALL + " sing3", "singer2": ALL + " sing3", "singer3": ALL + " sing3",
    "skater1": ALL + " skate6 glide2 spin6 pair4", "skater2": ALL + " skate6 glide2 spin6 pair4", "p1": ALL + " shop2", "p2": ALL + " shop2", "p3": ALL + " shop2", "p4": ALL + " shop2", "dog": "walk6 run4 sit2 lie2 look2 wag2", "cat": "walk6 sit2 curl2 stretch2 back2", "gull": "fly4 stand2", "pigeon": "fly4 peck3 stand1"}
A = np.load(os.path.join(HERE, "people.npy")); J = json.load(open(os.path.join(HERE, "people.json"))); bad = []; n = 0; want = {f"{w}.{p[:-1]}": int(p[-1]) for w, s in WANT.items() for p in s.split()}
if A.dtype != np.uint8 or A.shape != (J["h"], J["w"]) or J["w"] > 1024: bad.append(("sheet", A.dtype, A.shape))
if set(np.unique(A)) - set(range(len(pal.NAMES))) - {255}: bad.append("unknown paint")
if set(want) != set(J["poses"]): bad.append(("poses", sorted(set(want) ^ set(J["poses"]))))
PINGPONG = ("writer.write", "writer.noodles", "grandpa.drink", "driver.drink")   # there and back again: one frame comes twice
flying = ("gull.fly", "pigeon.fly")
for name, k in want.items():
    q = J["poses"].get(name)
    if not q: continue
    for size in "sm":
        if len(q[size]) != k: bad.append((name, size, len(q[size]), k))
        P = []
        for x, y, w, h, ax, ay in q[size]:
            n += 1; S = A[y:y + h, x:x + w]; P.append(S.tobytes() + bytes([w]))
            if S.shape != (h, w) or not ((S[0] != 255).any() and (S[-1] != 255).any() and (S[:, 0] != 255).any() and (S[:, -1] != 255).any()): bad.append((name, size, "rectangle"))
            if name not in flying and not (h - 3 <= ay <= h + 2): bad.append((name, size, "anchor", h, ay))
        if len(set(P)) < k - (name in PINGPONG): bad.append((name, size, f"only {len(set(P))} different of {k}"))
print(A.shape, len(J["poses"]), "poses", n, "frames;", "problems:" if bad else "no problems", *bad, sep="\n  " if bad else " ")
if "reach" in sys.argv:
    import figures as F
    for who in list(F.OWN) + list(F.ANIMAL):
        for p, (k, _) in F.poses(who).items():
            for size, px in (("s", 1.7 / 20), ("m", 1.7 / 32), ("close", None)):
                m = max([c for i in range(k) for _, c in F.build(who, p, i / k, px).missed] + [0]) / (px or .053)
                if m > .5: print(f"{who}.{p} {size}: {m:.1f} art pixels short")
