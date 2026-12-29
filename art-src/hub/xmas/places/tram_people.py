# The passengers of the tram sit close to the eye, so they are drawn at twice the size "m". Their drawings come from the shared
# people sheet, enlarged along their edges, so that everybody keeps the clothes and the bearing they have elsewhere.
import json, numpy as np
from kit import NONE

PEOPLE = np.load("people/people.npy"); POSES = json.load(open("people/people.json"))["poses"]


def pose(name, frame=0):
    """a figure of size m as a small picture, or None while the people kit does not have it"""
    found = POSES.get(name)
    if not found or not found.get("m"): return None
    x, y, w, h, ax, ay = found["m"][frame % len(found["m"])]
    return PEOPLE[y:y + h, x:x + w].copy()


def twice(a):
    """doubles a small picture; corners follow the outline instead of growing into blocks"""
    p = np.pad(a, 1, constant_values=NONE); up, down, left, right = p[:-2, 1:-1], p[2:, 1:-1], p[1:-1, :-2], p[1:-1, 2:]
    out = np.repeat(np.repeat(a, 2, 0), 2, 1); plain = (up != down) & (left != right)
    for dy, dx, m, v in ((0, 0, left == up, left), (0, 1, up == right, right), (1, 0, left == down, left), (1, 1, down == right, right)):
        q = plain & m; out[dy::2, dx::2][q] = v[q]
    return out
