# python pack.py [seasons... or none]: the painted walls at the size the site shows them, in pack/. Colour is carried into the
# empty parts of a wall, so neither scaling nor compression can draw a dark line round a petal. The heights of a room's
# three walls lie in one grey picture: left, end, right. The loose pieces of the air come along every time.
import os, sys
import numpy as np
from PIL import Image
from scipy import ndimage

# The side walls are seen along their length and need fewer columns.
W, H, SIDE_W = 1920, 886, 1536
SIDES = ("left", "end", "right")
os.makedirs("pack", exist_ok=True)


def scaled(channel, w, h):
    return np.asarray(Image.fromarray(channel).resize((w, h), Image.LANCZOS))


def spill(rgb, cover):
    near = ndimage.distance_transform_edt(cover < 0.35, return_distances=False, return_indices=True)
    return np.where(cover[..., None] < 0.35, rgb[near[0], near[1]], rgb)


def save(rgb, cover, name):
    out = np.concatenate([spill(rgb, cover), cover[..., None]], 2)
    Image.fromarray((out * 255 + 0.5).astype(np.uint8), "RGBA").save(f"pack/{name}.png", compress_level=1)


pieces = np.asarray(Image.open("tex/atlas.png").convert("RGBA")).astype(np.float32) / 255
save(pieces[..., :3], pieces[..., 3], "pieces")

for season in [s for s in sys.argv[1:] if s != "none"] or ([] if sys.argv[1:] else ["spring", "summer", "autumn", "winter"]):
    rise = []
    for side in SIDES:
        wall = np.asarray(Image.open(f"tex/{season}-{side}.png").convert("RGBA")).astype(np.float32) / 255
        cover = wall[..., 3]
        w = W if side == "end" else SIDE_W
        small = [scaled(wall[..., k] * cover, w, H) for k in range(3)]
        a = scaled(cover, w, H).clip(0, 1)
        rgb = (np.stack(small, 2) / np.maximum(a, 0.02)[..., None]).clip(0, 1)
        save(rgb, a, f"{season}-{side}")
        high = np.asarray(Image.open(f"tex/{season}-{side}-h.png").convert("L")).astype(np.float32)
        rise.append(scaled(high, W // 2, H // 2).clip(0, 255).astype(np.uint8))
    Image.fromarray(np.concatenate(rise)).save(f"pack/{season}-rise.png")
    print(season)
