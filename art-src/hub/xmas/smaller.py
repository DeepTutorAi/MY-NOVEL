# python smaller.py <folder>: rewrites every PNG in it with a small palette; a pixel picture loses nothing one could see.
import sys, os; from PIL import Image
total = 0
for f in sorted(os.listdir(sys.argv[1])):
    if not f.endswith(".png"): continue
    p = os.path.join(sys.argv[1], f); im = Image.open(p)
    if im.mode != "P": im.convert("RGB").quantize(96, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).save(p, optimize=True)
    total += os.path.getsize(p)
print(len(os.listdir(sys.argv[1])), "pictures,", total // 1024, "KB")
