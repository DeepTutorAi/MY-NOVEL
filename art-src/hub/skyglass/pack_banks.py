# python pack_banks.py <name>...: the three lights and the coverage of a bank as square roots of value / 2.5 in one PNG
import os, sys, numpy as np; from PIL import Image; os.makedirs("plates", exist_ok=True)
for n in sys.argv[1:]:
    A = [np.load(f"raw/{n}-{s}.npy").astype(np.float32) for s in ("sky", "back", "left")]; al = np.clip(A[0][..., 3], 0, 1); un = np.maximum(al, .02)
    ch = [np.sqrt(np.clip(a[..., 1] / un / 2.5, 0, 1)) for a in A]
    print(n, al.shape, [f"{(a[..., 1][al > .5] / un[al > .5]).mean():.2f}/{np.percentile(a[..., 1][al > .5], 99):.2f}" for a in A])
    Image.fromarray((np.dstack(ch + [al]) * 255 + .5).astype(np.uint8)).save(f"plates/{n}.png")
    bg = np.array([.05, .06, .13]); r = [c ** 2 * 2.5 for c in ch]
    look = (r[0][..., None] * np.array([.16, .18, .36]) + r[1][..., None] * np.array([1., .6, .38]) * .9); look = look * al[..., None] + bg * (1 - al[..., None])
    Image.fromarray((np.clip(look, 0, 1) ** (1 / 2.2) * 255).astype(np.uint8)).save(f"raw/{n}-look.png")
