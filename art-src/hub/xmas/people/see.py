# see.py <out.png> <zoom> <bg> <size> who.pose who.pose + who.pose ... : a strip of poses to look at ("+" starts a new row, "who.*" = all)
import sys, sheet, pickle, os
import figures as fig
a = sys.argv[1:]; O, R = sheet.sprites({n.split('.')[0] for n in a[4:]}); sheet.birds(O, R); O = O[a[3]]; rows = [[]]
for n in a[4:]:
    if n == "+": rows.append([]); continue
    rows[-1] += [k for k in O if k.startswith(n[:-1])] if n.endswith("*") else [n]
im = sheet.strip(O, rows, a[2], int(a[1])); im.save(a[0]); print(im.size)
