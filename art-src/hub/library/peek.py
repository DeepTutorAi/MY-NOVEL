# python peek.py <name> [scale] : one baked layer in the draft's light over a dark blue ground
import sys, numpy as np
from PIL import Image
n = sys.argv[1]; k = float(sys.argv[2]) if len(sys.argv) > 2 else 1
L = {g: np.load(f"wip/b-{n}-{g}.npy").astype(np.float32) for g in ("moon", "candle", "glow", "alpha")}
if n.startswith("g-"): x = L["moon"] * np.array([.35, .62, 1.24]) * .35 + (L["candle"] + L["glow"]) * np.array([.98, .56, .25]) * .5
else: x = L["moon"] * np.array([.353, .625, 1.24]) + L["candle"] * np.array([.98, .57, .25]) + L["glow"]
x = x + (1 - L["alpha"]) * np.array([.012, .02, .05]); x = 1 - np.exp(-x * 1.45); x = np.where(x <= .0031308, x * 12.92, 1.055 * np.power(np.maximum(x, 1e-6), 1 / 2.4) - .055); x = x + .16 * (x * x * (3 - 2 * x) - x)
im = Image.fromarray((np.clip(x, 0, 1) * 255).astype(np.uint8)); im = im.resize((int(im.width * k), int(im.height * k)), Image.LANCZOS) if k != 1 else im; im.save(f"wip/p-{n}.jpg", quality=90); print(n, im.size, {g: round(float(np.percentile(v, 99.5)), 2) for g, v in L.items()})
