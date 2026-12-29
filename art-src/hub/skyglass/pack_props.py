# python pack_props.py <name>...: shares of light of a piece as square roots, two PNGs (dome, left, behind, coverage) and (own, within)
import sys, os, json, numpy as np; from PIL import Image; from scipy import ndimage as nd; os.makedirs("plates", exist_ok=True)
for n in sys.argv[1:]:
    L = {s: np.load(f"raw/{n}-{s}.npy").astype(np.float32) for s in ("sky", "left", "back", "own", "inner", "leaf") if os.path.exists(f"raw/{n}-{s}.npy")}; al = np.clip(L["sky"][..., 3], 0, 1); un = np.maximum(al, 1e-3); hard = al > .35
    idx = nd.distance_transform_edt(~hard, return_distances=False, return_indices=True)
    def ch(s, k):
        if s not in L: return np.zeros_like(al)
        v = L[s][..., 1] / un; v = np.where(al > .05, v, v[idx[0], idx[1]]); return np.sqrt(np.clip(v / k, 0, 1))
    A = np.dstack([ch("sky", 2.5), ch("left", 2.5), ch("back", 2.5), al]); B = np.dstack([ch("own", 4), ch("inner", 4), np.sqrt(np.clip(L["leaf"][..., 1], 0, 1)) if "leaf" in L else np.zeros_like(al)])
    print(n, al.shape, {s: f"{(L[s][..., 1][hard] / un[hard]).mean():.2f}/{np.percentile(L[s][..., 1][hard], 99):.2f}" for s in L})
    Image.fromarray((A * 255 + .5).astype(np.uint8)).save(f"plates/{n}-a.png"); Image.fromarray((B * 255 + .5).astype(np.uint8)).save(f"plates/{n}-b.png"); os.replace(f"raw/{n}.json", f"plates/{n}.json") if os.path.exists(f"raw/{n}.json") else None
    v = [A[..., i] ** 2 * 2.5 for i in range(3)] + [B[..., i] ** 2 * 4 for i in range(2)]; look = sum(c[..., None] * np.array(k) for c, k in zip(v, ([.10, .12, .24], [.0, .0, .0], [.9, .45, .25], [1., .62, .3], [.62, .5, 1.]))); look = look * al[..., None] + np.array([.10, .07, .13]) * (1 - al[..., None])
    Image.fromarray((np.clip(look, 0, 1) ** (1 / 2.2) * 255).astype(np.uint8)).save(f"raw/{n}-look.png")
