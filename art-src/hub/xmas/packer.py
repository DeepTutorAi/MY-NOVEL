# Writes one art file of the town: gzip of [length of the head, 4 bytes][head as JSON][pictures as plain bytes, channel after channel].
import numpy as np, json, gzip, os
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.normpath(os.path.join(HERE, "../../../public/assets/hub/voyage/town"))
def write(name, pictures, data):
    """pictures: name -> uint8 array (h, w), (h, w, channels) or (layers, h, w, channels); data: anything JSON can hold"""
    head = {"pictures": {}, "data": data}; blob = b""
    for k, a in pictures.items():
        a = np.asarray(a); assert a.dtype == np.uint8, (k, a.dtype)
        if a.ndim == 2: a = a[None, ..., None]
        elif a.ndim == 3: a = a[None]
        n, h, w, c = a.shape; head["pictures"][k] = [w, h, c, n, len(blob)]; blob += np.ascontiguousarray(np.moveaxis(a, 3, 1)).tobytes()
    text = json.dumps(head, separators=(",", ":")).encode(); os.makedirs(OUT, exist_ok=True); path = os.path.join(OUT, name + ".bin")
    with open(path, "wb") as f: f.write(gzip.compress(len(text).to_bytes(4, "little") + text + blob, 9, mtime=0))
    print(name, os.path.getsize(path) // 1024, "KB packed,", len(blob) // 1024, "KB open"); return path
def sheet(sprites, wide=256):
    """name -> uint8 (h, w) of paint numbers; laid in rows with a free pixel between. Returns the sheet and name -> [x, y, w, h]"""
    x = y = row = 0; at = {}
    for k, a in sorted(sprites.items(), key=lambda q: -q[1].shape[0]):
        h, w = a.shape; assert w <= wide, k
        if x + w > wide: x = 0; y += row + 1; row = 0
        at[k] = [x, y, w, h]; x += w + 1; row = max(row, h)
    out = np.full((y + row, wide), 255, np.uint8)
    for k, a in sprites.items(): X, Y, w, h = at[k]; out[Y:Y + h, X:X + w] = a
    return out, at
