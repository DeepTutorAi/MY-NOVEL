// Paints the plants of the four rooms in the browser. Two canvases per wall: colour with coverage, and height
// (grey) for the raised paint. The gold, clouds and water belong to the shader. Units: pixels at S per metre.
const W = 2304, H = 1064;

function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => { const p = hex(a), q = hex(b); return "#" + p.map((v, i) => Math.round(lerp(v, q[i], clamp(t, 0, 1))).toString(16).padStart(2, "0")).join(""); };
const grey = (v) => { const g = Math.round(clamp(v, 0, 1) * 255); return `rgb(${g},${g},${g})`; };

class Wall {
  constructor(seed) {
    this.r = rng(seed);
    for (const k of ["c", "h"]) { const cv = document.createElement("canvas"); cv.width = W; cv.height = H; this[k + "v"] = cv; this[k] = cv.getContext("2d"); }
    this.h.fillStyle = "#000"; this.h.fillRect(0, 0, W, H);
    for (const g of [this.c, this.h]) { g.lineCap = "round"; g.lineJoin = "round"; }
  }
  n(a, b) { return a + (b - a) * this.r(); }
  pick(list) { return list[Math.floor(this.r() * list.length)]; }
  both(f) { for (const g of [this.c, this.h]) { g.save(); f(g, g === this.h); g.restore(); } }
}

// Smooth curve through points, sampled every few pixels.
function curve(pts, step = 5) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    const n = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
    for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; out.push([0, 1].map((j) => 0.5 * (2 * p1[j] + (p2[j] - p0[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * t3))); }
  }
  out.push(pts[pts.length - 1]); return out;
}

function ribbon(line, width) {
  const L = [], R = [];
  line.forEach((p, i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)]; const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1; const w = width(i / (line.length - 1), p) / 2; L.push([p[0] - (dy / d) * w, p[1] + (dx / d) * w]); R.push([p[0] + (dy / d) * w, p[1] - (dx / d) * w]); });
  const path = new Path2D(); L.forEach((p, i) => (i ? path.lineTo(...p) : path.moveTo(...p))); R.reverse().forEach((p) => path.lineTo(...p)); path.closePath(); return path;
}

// A bough: knotted outline, rounded height, pools of green and pale pigment dropped into wet ink.
function limb(w, pts, w0, w1, tone = { base: "#2a1c14", light: "#6a5138", moss: "#4f7a52", pale: "#b9ad8c" }, mossy = 1) {
  const line = curve(pts, 4), f1 = w.n(0, 9), f2 = w.n(0, 9);
  const wide = (t) => lerp(w0, w1, Math.pow(t, 0.8)) * (1 + 0.13 * Math.sin(t * 23 + f1) + 0.09 * Math.sin(t * 51 + f2));
  const body = ribbon(line, wide);
  const g = w.c; g.save(); g.fillStyle = tone.base; g.fill(body); g.clip(body);
  const big = w0 > 14;
  if (big) {
    for (let i = 0; i < line.length; i += 3) { const p = line[i], t = i / line.length, R = wide(t); g.strokeStyle = w.r() < 0.5 ? tone.light : "#150d09"; g.globalAlpha = w.n(0.1, 0.4); g.lineWidth = w.n(0.7, 2.4); const o = w.n(-0.5, 0.5) * R, q = line[Math.min(line.length - 1, i + Math.floor(w.n(4, 14)))]; g.beginPath(); g.moveTo(p[0] + o, p[1] + o * 0.3); g.quadraticCurveTo((p[0] + q[0]) / 2 + o + w.n(-4, 4), (p[1] + q[1]) / 2 + o * 0.3, q[0] + o * 0.9, q[1] + o * 0.3); g.stroke(); }
    const pools = Math.floor(line.length / 5 * mossy); // moss: small tufts that gather, never one round spot
    for (let i = 0; i < pools; i++) { const t = w.r(), p = line[Math.floor(t * (line.length - 1))], R0 = wide(t), col = w.r() < 0.72 ? tone.moss : tone.pale, cx = p[0] + w.n(-0.42, 0.42) * R0, cy = p[1] + w.n(-0.42, 0.42) * R0; for (let k = 0; k < 9; k++) { const R = Math.min(R0 * 0.2, 11) * w.n(0.35, 1), x = cx + w.n(-1, 1) * R0 * 0.2, y = cy + w.n(-1, 1) * R0 * 0.28; g.globalAlpha = w.n(0.2, 0.62); g.fillStyle = k % 3 ? col : mix(col, tone.base, 0.45); g.beginPath(); for (let q = 0; q < 9; q++) { const an = q * 0.7, rr = R * w.n(0.6, 1.15); g.lineTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr * 0.72); } g.closePath(); g.fill(); } }
  }
  g.restore();
  const k = w.h, steps = big ? 7 : 3, top = clamp(0.25 + w0 / 110, 0.25, 0.72);
  for (let i = 0; i < steps; i++) { const q = i / steps; k.fillStyle = grey(lerp(0.12, top, Math.sqrt(1 - (1 - q) * (1 - q)))); k.fill(ribbon(line, (t) => wide(t) * (1 - q * 0.92))); }
  if (big) { k.save(); k.clip(body); for (let i = 0; i < line.length; i += 4) { const p = line[i], R = wide(i / line.length); k.strokeStyle = w.r() < 0.5 ? "#000" : "#fff"; k.globalAlpha = 0.13; k.lineWidth = w.n(1, 3); const o = w.n(-0.45, 0.45) * R, q = line[Math.min(line.length - 1, i + 8)]; k.beginPath(); k.moveTo(p[0] + o, p[1]); k.lineTo(q[0] + o, q[1]); k.stroke(); } k.restore(); }
  return line;
}

function twig(w, pts, w0, w1, col = "#4a2c22", h = 0.3) { const line = curve(pts, 5); const p = ribbon(line, (t) => lerp(w0, w1, t)); w.c.fillStyle = col; w.c.fill(p); w.h.fillStyle = grey(h); w.h.fill(p); return line; }

// ---- spring ------------------------------------------------------------------------------------------------
const PINK = { white: "#fff6f2", pale: "#fbdfe0", rose: "#eeadb8", deep: "#c4566f" };
function cherryPetal(g, r) { g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-r * 0.62, -r * 0.3, -r * 0.6, -r * 0.92, -r * 0.16, -r * 1.02); g.lineTo(0, -r * 0.88); g.lineTo(r * 0.16, -r * 1.02); g.bezierCurveTo(r * 0.6, -r * 0.92, r * 0.62, -r * 0.3, 0, 0); g.closePath(); }
function cherry(w, x, y, r, lift = 0.5) {
  const a = w.n(0, 7), squash = w.n(0.62, 1), tilt = w.n(0, 7), blush = w.r(), order = [0, 2, 4, 1, 3];
  w.both((g, isH) => {
    g.translate(x, y); g.rotate(tilt); g.scale(1, squash); g.rotate(a);
    for (const i of order) {
      g.save(); g.rotate((i * Math.PI * 2) / 5); cherryPetal(g, r);
      if (isH) { const q = g.createRadialGradient(0, -r * 0.62, r * 0.05, 0, -r * 0.55, r * 0.62); q.addColorStop(0, grey(lift + 0.3)); q.addColorStop(0.6, grey(lift + 0.2)); q.addColorStop(1, grey(lift - 0.05)); g.fillStyle = q; g.fill(); }
      else { const q = g.createRadialGradient(0, 0, 0, 0, -r * 0.2, r); const dim = w.back ? 0.42 : 0, K = (c) => mix(c, "#a8606a", dim); q.addColorStop(0, K(mix(PINK.rose, PINK.deep, 0.3 + blush * 0.4))); q.addColorStop(0.34, K(mix(PINK.pale, PINK.rose, blush * 0.7))); q.addColorStop(1, K(mix(PINK.white, PINK.pale, blush))); g.fillStyle = q; g.fill(); g.strokeStyle = "#d98a99"; g.globalAlpha = 0.5; g.lineWidth = 0.8; g.stroke(); }
      g.restore();
    }
    g.strokeStyle = isH ? grey(lift + 0.4) : "#b5475c"; g.lineWidth = r * 0.045;
    for (let i = 0; i < 11; i++) { const q = i * 0.571 + a, l = r * (0.28 + 0.16 * ((i * 7) % 5) / 5); g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(q) * l, Math.sin(q) * l); g.stroke(); g.fillStyle = isH ? grey(lift + 0.5) : "#e9bf55"; g.beginPath(); g.arc(Math.cos(q) * l, Math.sin(q) * l, r * 0.055, 0, 7); g.fill(); }
  });
}
function cherrySide(w, x, y, r, open) { // seen from the side, hanging from its stalk
  w.both((g, isH) => { g.translate(x, y); g.rotate(w.sideTurn); for (const q of open ? [-0.75, 0.75, -0.3, 0.3] : [-0.18, 0.18]) { g.save(); g.rotate(Math.PI + q); cherryPetal(g, r * (open ? 0.95 : 0.72)); g.fillStyle = isH ? grey(0.55 + 0.1 * Math.cos(q)) : mix(open ? PINK.pale : PINK.rose, open ? PINK.rose : PINK.deep, 0.35 + Math.abs(q) * 0.4); g.fill(); g.restore(); } g.fillStyle = isH ? grey(0.6) : "#8a2f3f"; g.beginPath(); g.ellipse(0, r * 0.05, r * 0.16, r * 0.26, 0, 0, 7); g.fill(); });
}
function strand(w, x0, y0, len, sway, size) { const back = w.back;
  const pts = [[x0, y0]]; const n = 6; for (let i = 1; i <= n; i++) { const t = i / n; pts.push([x0 + sway * Math.sin(t * 1.5) + w.n(-7, 7), y0 + len * t]); }
  const line = twig(w, pts, 4.6, 1, "#5a3a2c", 0.24); let d = w.n(0, 24); const marks = [];
  for (let i = 1; i < line.length; i++) { d -= Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]); if (d <= 0) { const t = i / line.length; marks.push([line[i], t]); d = lerp(24, 15, Math.sin(t * Math.PI)) + w.n(0, 13) + (t > 0.86 ? 12 : 0); } }
  for (const [p, t] of marks) {
    const full = Math.sin(clamp(t * 1.12, 0, 1) * Math.PI) * 0.75 + 0.35;
    for (let k = 0; k < 2; k++) { if (w.r() > full) continue; const side = w.r() < 0.5 ? -1 : 1, dx = side * w.n(5, 21), dy = w.n(9, 28), x = p[0] + dx, y = p[1] + dy; w.c.strokeStyle = "#7c5a3c"; w.c.lineWidth = 1.3; w.c.beginPath(); w.c.moveTo(...p); w.c.quadraticCurveTo(p[0] + dx * 0.9, p[1] + dy * 0.2, x, y); w.c.stroke(); w.sideTurn = -side * w.n(0, 0.5); const q = w.r(); if (t > 0.88 || q < 0.12) cherrySide(w, x, y, size * w.n(0.75, 1), q < 0.05); else cherry(w, x, y, size * w.n(0.78, 1.16) * (back ? 0.86 : 1), back ? w.n(0.16, 0.26) : w.n(0.42, 0.56)); }
    if (w.r() < 0.08) { const a = w.n(0.4, 2.6); w.both((g, isH) => { g.translate(...p); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(9, -8, 26, 0); g.quadraticCurveTo(9, 7, 0, 0); g.fillStyle = isH ? grey(0.4) : "#a5673a"; g.fill(); }); }
  }
}
// `long(u)` 0..1: how far strands hang at u across the wall; 0 leaves the gold bare.
function spring(seed, long, bough) {
  const w = new Wall(seed); for (const b of bough) limb(w, b.pts, b.w0, b.w1);
  const xs = []; for (let x = -30; x < W + 30; x += w.n(17, 31)) xs.push(x); xs.sort(() => w.r() - 0.5);
  xs.forEach((x, i) => { w.back = i < xs.length * 0.42; const l = long(x / W); if (l < 0.05 || w.r() > 0.42 + l * 0.7) return; strand(w, x, -30, H * l * w.n(0.55, 1.12) * (w.back ? 1.1 : 1), w.n(-34, 46), w.n(17, 21)); });
  return w;
}

// ---- summer ------------------------------------------------------------------------------------------------
function blade(w, x, y, len, lean, wide, tone) {
  const tip = [x + lean, y - len], mid = [x + lean * w.n(0.1, 0.35), y - len * 0.55]; const line = curve([[x, y], mid, tip], 8); const shape = (t) => wide * Math.pow(Math.sin(Math.min(1, 0.22 + t * 0.78) * Math.PI), 0.62) * (1 - t * 0.15) + 0.5;
  const p = ribbon(line, shape), g = w.c; const dark = mix("#1d5a48", "#12403c", tone), light = mix("#5fa071", "#2f7f68", tone);
  g.save(); const q = g.createLinearGradient(0, y - len, 0, y); q.addColorStop(0, mix(light, "#a9bf6a", 0.35)); q.addColorStop(0.35, light); q.addColorStop(1, dark); g.fillStyle = q; g.fill(p); g.clip(p); g.globalAlpha = 0.5; g.strokeStyle = dark; g.lineWidth = wide * 0.5; const half = line.map((v) => [v[0] + wide * 0.27, v[1]]); g.stroke(new Path2D("M" + half.map((v) => v.map((n) => n.toFixed(1)).join(" ")).join("L"))); g.globalAlpha = 0.85; g.strokeStyle = "#c9b064"; g.lineWidth = 0.9; g.stroke(new Path2D("M" + line.map((v) => v.map((n) => n.toFixed(1)).join(" ")).join("L"))); g.restore();
  const base = 0.2 + 0.25 * tone; w.h.fillStyle = grey(base); w.h.fill(p); w.h.fillStyle = grey(base + 0.12); w.h.fill(ribbon(line, (t) => shape(t) * 0.62)); w.h.fillStyle = grey(base + 0.2); w.h.fill(ribbon(line, (t) => shape(t) * 0.22));
}
function irisPetal(g, l, wd, wave) { g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-wd * 0.3, -l * 0.25, -wd * (0.95 + wave), -l * 0.55, -wd * 0.62, -l * 0.86); g.bezierCurveTo(-wd * 0.4, -l * (1.03 + wave * 0.3), -wd * 0.12, -l * 0.96, 0, -l * 1.02); g.bezierCurveTo(wd * 0.14, -l * 0.96, wd * 0.42, -l * (1.04 - wave * 0.2), wd * 0.64, -l * 0.84); g.bezierCurveTo(wd * (0.95 - wave), -l * 0.52, wd * 0.3, -l * 0.22, 0, 0); g.closePath(); }
function iris(w, x, y, r) {
  const violet = w.r(), A = mix("#1b2c8f", "#3b2a90", violet), B = mix("#4663cf", "#6a55c9", violet), D = "#101a5c";
  const petals = [[-0.42, 0.82, 0.3, 0.3], [0.4, 0.86, 0.3, 0.34], [0, 0.95, 0.27, 0.4], [-2.05, 1.05, 0.5, 0.52], [2.0, 1.08, 0.5, 0.56], [3.14 + w.n(-0.16, 0.16), 1.12, 0.56, 0.66]];
  const turn = w.n(-0.18, 0.18), waves = petals.map(() => w.n(-0.12, 0.14));
  w.both((g, isH) => {
    g.translate(x, y); g.rotate(turn);
    petals.forEach(([a, l, wd, top], i) => {
      g.save(); g.rotate(a); irisPetal(g, r * l, r * wd, waves[i]);
      if (isH) { const q = g.createRadialGradient(0, -r * l * 0.62, 1, 0, -r * l * 0.6, r * l * 0.62); q.addColorStop(0, grey(top + 0.32)); q.addColorStop(0.55, grey(top + 0.2)); q.addColorStop(1, grey(top - 0.05)); g.fillStyle = q; g.fill(); }
      else {
        const q = g.createLinearGradient(0, 0, 0, -r * l); q.addColorStop(0, D); q.addColorStop(0.45, A); q.addColorStop(1, B); g.fillStyle = q; g.fill(); g.save(); g.clip(); g.strokeStyle = "#c5cdf5"; g.globalAlpha = 0.28; g.lineWidth = 0.9;
        for (let k = -4; k <= 4; k++) { g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(k * r * wd * 0.16, -r * l * 0.5, k * r * wd * 0.24, -r * l * 1.02); g.stroke(); } g.restore();
        g.strokeStyle = "#0d1450"; g.globalAlpha = 0.5; g.lineWidth = 1; g.stroke();
        if (i > 2) { g.globalAlpha = 1; const s = g.createLinearGradient(0, 0, 0, -r * l * 0.6); s.addColorStop(0, "#f4d77a"); s.addColorStop(0.5, "#fdf3dc"); s.addColorStop(1, "#fdf3dc00"); g.strokeStyle = s; g.lineWidth = r * 0.075; g.beginPath(); g.moveTo(0, -r * 0.08); g.lineTo(0, -r * l * 0.6); g.stroke(); }
      }
      g.restore();
    });
  });
}
function irisBud(w, x, y, r) { w.both((g, isH) => { g.translate(x, y); g.rotate(w.sideTurn); g.beginPath(); g.moveTo(-r * 0.16, r * 0.5); g.bezierCurveTo(-r * 0.3, -r * 0.2, -r * 0.12, -r * 0.8, 0, -r * 1.1); g.bezierCurveTo(r * 0.14, -r * 0.8, r * 0.3, -r * 0.2, r * 0.16, r * 0.5); g.closePath(); const q = g.createLinearGradient(0, r * 0.5, 0, -r); q.addColorStop(0, "#2f7358"); q.addColorStop(0.45, "#28449a"); q.addColorStop(1, "#4a5fd0"); g.fillStyle = isH ? grey(0.62) : q; g.fill(); }); }
// `clumps`: [u, base height 0..1 from the top, number of blades, height px].
function summer(seed, clumps) {
  const w = new Wall(seed);
  for (const [u, v, count, tall] of clumps) {
    const cx = u * W, cy = v * H, wide = count * 7.2; const items = [];
    for (let i = 0; i < count; i++) { const q = w.n(-1, 1); items.push({ z: w.r(), f: 0, x: cx + q * wide, y: cy + w.n(-10, 34), l: tall * w.n(0.62, 1.08) * (1 - 0.3 * q * q), lean: q * 60 + w.n(-46, 46) }); }
    for (let i = 0; i < Math.round(count * 0.3); i++) { const q = w.n(-1, 1); items.push({ z: 0.32 + w.r() * 0.68, f: w.r() < 0.8 ? 1 : 2, x: cx + q * wide * 0.92, y: cy, l: tall * w.n(0.66, 1.16) * (1 - 0.22 * q * q), lean: q * 26 + w.n(-14, 14) }); }
    items.sort((a, b) => a.z - b.z);
    for (const it of items) { if (!it.f) { blade(w, it.x, it.y, it.l, it.lean, w.n(15, 25), 1 - it.z); continue; } twig(w, [[it.x, it.y], [it.x + it.lean * 0.4, it.y - it.l * 0.5], [it.x + it.lean, it.y - it.l]], 7, 5.4, "#3d7f57", 0.4); w.sideTurn = w.n(-0.15, 0.15); if (it.f === 1) iris(w, it.x + it.lean, it.y - it.l, w.n(43, 58)); else irisBud(w, it.x + it.lean, it.y - it.l - 16, 40); }
  }
  return w;
}

// ---- autumn ------------------------------------------------------------------------------------------------
const FALL = [["#c5331b", "#8d1a16"], ["#d9481c", "#a82518"], ["#e2742a", "#b93f1a"], ["#b0241f", "#6f1218"], ["#dc9a35", "#c05a20"], ["#cf3f22", "#93201a"]];
function mapleShape(g, r, j) {
  const lobes = [[0, 1], [0.62, 0.92], [1.22, 0.72], [1.95, 0.42]]; const tips = [...lobes.slice(1).reverse().map(([a, l]) => [-a, l]), ...lobes];
  g.beginPath(); g.moveTo(0, r * 0.1);
  tips.forEach(([a, l], i) => { l *= 1 + 0.12 * Math.sin(j + i * 2.3); a += 0.07 * Math.sin(j * 1.7 + i); const X = (q, d) => [Math.sin(q) * d * r, -Math.cos(q) * d * r]; const wd = 0.2; g.lineTo(...X(a - 0.31, 0.27 * Math.max(l, 0.6))); g.quadraticCurveTo(...X(a - wd * 1.25, l * 0.6), ...X(a - wd * 0.62, l * 0.74)); g.lineTo(...X(a - wd * 0.66, l * 0.8)); g.quadraticCurveTo(...X(a - 0.05, l * 0.9), ...X(a, l)); g.quadraticCurveTo(...X(a + 0.05, l * 0.9), ...X(a + wd * 0.66, l * 0.8)); g.lineTo(...X(a + wd * 0.62, l * 0.74)); g.quadraticCurveTo(...X(a + wd * 1.25, l * 0.6), ...X(a + 0.31, 0.27 * Math.max(l, 0.6))); });
  g.closePath(); return tips;
}
function maple(w, x, y, r, a, z = 0.4, set) {
  const [A, B] = set ?? w.pick(FALL), j = w.n(0, 9), squash = w.n(0.7, 1), fade = w.r(), skew = w.n(-0.25, 0.25);
  w.both((g, isH) => {
    g.translate(x, y); g.rotate(a); g.transform(1, 0, skew, squash, 0, 0); const tips = mapleShape(g, r, j);
    if (isH) { const q = g.createRadialGradient(0, -r * 0.3, 0, 0, -r * 0.3, r * 0.85); q.addColorStop(0, grey(z + 0.3)); q.addColorStop(0.6, grey(z + 0.16)); q.addColorStop(1, grey(z)); g.fillStyle = q; g.fill(); }
    else { const q = g.createRadialGradient(0, -r * 0.1, 0, 0, -r * 0.3, r); q.addColorStop(0, mix(A, "#efb34a", 0.45 * fade)); q.addColorStop(0.5, A); q.addColorStop(1, B); g.fillStyle = q; g.fill(); g.strokeStyle = "#5c0f12"; g.globalAlpha = 0.45; g.lineWidth = 0.9; g.stroke(); }
    g.globalAlpha = isH ? 0.5 : 0.75; g.strokeStyle = isH ? grey(z) : "#e9b765"; g.lineWidth = isH ? 1.8 : 1; for (const [q, l] of tips) { g.beginPath(); g.moveTo(0, r * 0.08); g.lineTo(Math.sin(q) * l * r * 0.82, -Math.cos(q) * l * r * 0.82); g.stroke(); }
    g.globalAlpha = 1; g.strokeStyle = isH ? grey(z) : "#8a2a1c"; g.lineWidth = 1.7; g.beginPath(); g.moveTo(0, r * 0.06); g.quadraticCurveTo(r * 0.06, r * 0.35, r * 0.02, r * 0.6); g.stroke();
  });
}
function spray(w, x, y, a, len, width, depth, leaves) {
  const pts = [[x, y]]; let q = a, px = x, py = y; const n = 5; for (let i = 0; i < n; i++) { q += w.n(-0.22, 0.22) + 0.05; px += (Math.cos(q) * len) / n; py += (Math.sin(q) * len) / n; pts.push([px, py]); }
  const line = width > 9 ? limb(w, pts, width, width * 0.45, { base: "#241712", light: "#6a4a36", moss: "#56735a", pale: "#a99a78" }, 0.8) : twig(w, pts, width, Math.max(1.2, width * 0.35), "#3c231b", 0.25);
  if (depth > 0) for (let i = 0; i < 4 + depth; i++) { const t = w.n(0.18, 1), p = line[Math.floor(t * (line.length - 1))]; spray(w, p[0], p[1], q + (i % 2 ? 1 : -1) * w.n(0.35, 0.95), len * w.n(0.4, 0.62), width * 0.45, depth - 1, leaves); }
  if (depth <= 1) for (let i = 0; i < (depth ? 5 : 11); i++) { const p = line[Math.floor(w.n(0.15, 1) * (line.length - 1))]; leaves.push([p[0] + w.n(-34, 34), p[1] + w.n(-14, 44), w.n(24, 43), Math.PI + w.n(-0.9, 0.9), w.r()]); }
}
function autumn(seed, boughs, fallen) {
  const w = new Wall(seed), leaves = []; for (const b of boughs) spray(w, ...b, leaves);
  leaves.sort((a, b) => a[4] - b[4]); for (const [x, y, r, a, z] of leaves) maple(w, x, y, r, a, 0.14 + z * 0.5, z < 0.35 ? ["#7a1a1a", "#4a0f14"] : z < 0.6 ? w.pick([FALL[3], FALL[0]]) : w.pick([FALL[0], FALL[1], FALL[1], FALL[2], FALL[5], FALL[4]]));
  for (const [u, v, n, spread] of fallen) for (let i = 0; i < n; i++) maple(w, u * W + w.n(-1, 1) * spread, v * H + w.n(-1, 1) * spread * 0.3, w.n(24, 38), w.n(0, 7), 0.3);
  return w;
}

// ---- winter ------------------------------------------------------------------------------------------------
function snowCap(w, cx, cy, rx, ry) { // a lump of snow lying on what is under it
  const n = 9, top = [], bot = []; for (let i = 0; i <= n; i++) { const t = i / n, x = cx + (t * 2 - 1) * rx, e = Math.sqrt(Math.max(0, 1 - (t * 2 - 1) ** 2)); top.push([x, cy - e * ry * w.n(0.86, 1.14)]); bot.push([x, cy + e * ry * w.n(0.05, 0.42)]); }
  const line = [...curve(top, 6), ...curve(bot.reverse(), 6)]; const p = new Path2D("M" + line.map((v) => v.map((q) => q.toFixed(1)).join(" ")).join("L") + "Z");
  const q = w.c.createLinearGradient(0, cy - ry, 0, cy + ry * 0.5); q.addColorStop(0, "#ffffff"); q.addColorStop(0.6, "#eef2f6"); q.addColorStop(1, "#b9c8d8"); w.c.fillStyle = q; w.c.fill(p);
  w.h.save(); w.h.clip(p); const s = w.h.createRadialGradient(cx, cy - ry * 0.3, 0, cx, cy - ry * 0.3, Math.max(rx, ry)); s.addColorStop(0, grey(1)); s.addColorStop(0.55, grey(0.88)); s.addColorStop(1, grey(0.5)); w.h.fillStyle = s; w.h.fillRect(cx - rx * 1.2, cy - ry * 2, rx * 2.4, ry * 4); w.h.restore();
}
function pinePad(w, cx, cy, rx, ry) {
  const tufts = []; const n = Math.round((rx * ry) / 150); for (let i = 0; i < n; i++) { const a = w.n(0, Math.PI * 2), d = Math.sqrt(w.r()); tufts.push([cx + Math.cos(a) * d * rx, cy + Math.sin(a) * d * ry * (Math.sin(a) > 0 ? 0.55 : 1)]); }
  tufts.sort((a, b) => a[1] - b[1]);
  for (const [x, y] of tufts) { const L = w.n(26, 40), t = clamp((y - cy) / ry * 0.5 + 0.5, 0, 1), tone = mix("#4b8a66", "#143a33", t); w.both((g, isH) => { g.translate(x, y); g.strokeStyle = isH ? grey(0.35 + 0.25 * (1 - t)) : tone; for (let i = 0; i < 17; i++) { const a = -Math.PI * (0.04 + 0.92 * (i / 16)); g.lineWidth = 1.7; g.globalAlpha = isH ? 1 : 0.92; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * L, Math.sin(a) * L * 0.8); g.stroke(); } g.globalAlpha = 1; g.fillStyle = isH ? grey(0.6) : "#8a6a3c"; g.beginPath(); g.arc(0, 0, 2.6, 0, 7); g.fill(); }); }
  const lumps = Math.max(2, Math.round(rx / 42)); for (let i = 0; i < lumps; i++) { const t = (i + 0.5) / lumps * 2 - 1; snowCap(w, cx + t * rx * 0.86 + w.n(-8, 8), cy - ry * 0.78 * Math.sqrt(1 - t * t * 0.8) - 14, rx / lumps * w.n(1.1, 1.6), w.n(15, 27)); }
}
function camellia(w, x, y, r) {
  const a = w.n(0, 7), squash = w.n(0.78, 1);
  w.both((g, isH) => { g.translate(x, y); g.scale(1, squash); g.rotate(a);
    for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 5; i++) { g.save(); g.rotate(i * 1.2566 + ring * 0.63); const d = r * (ring ? 0.36 : 0.52), q = r * (ring ? 0.46 : 0.56); g.beginPath(); g.ellipse(0, -d, q * 0.92, q, 0, 0, 7); if (isH) { const k = g.createRadialGradient(0, -d * 1.1, 0, 0, -d, q); k.addColorStop(0, grey(0.72 + ring * 0.1)); k.addColorStop(1, grey(0.42 + ring * 0.12)); g.fillStyle = k; g.fill(); } else { const k = g.createRadialGradient(0, 0, 0, 0, -d, q * 1.5); k.addColorStop(0, "#6f0d18"); k.addColorStop(0.55, "#bb1c2a"); k.addColorStop(1, "#df4a49"); g.fillStyle = k; g.fill(); g.strokeStyle = "#5a0a14"; g.globalAlpha = 0.45; g.lineWidth = 1; g.stroke(); } g.restore(); }
    for (let i = 0; i < 16; i++) { const q = i * 0.39, l = r * (i % 2 ? 0.26 : 0.18); g.fillStyle = isH ? grey(0.95) : "#f1c64e"; g.beginPath(); g.arc(Math.cos(q) * l, Math.sin(q) * l, r * 0.055, 0, 7); g.fill(); } g.fillStyle = isH ? grey(0.85) : "#f8e3a0"; g.beginPath(); g.arc(0, 0, r * 0.13, 0, 7); g.fill(); });
}
function camelliaBush(w, cx, cy, wide, tall) {
  const list = []; for (let i = 0; i < (wide * tall) / 520; i++) { const a = w.n(0, Math.PI), d = Math.sqrt(w.r()); list.push([cx + Math.cos(a) * d * wide, cy - Math.sin(a) * d * tall, w.r()]); }
  list.sort((a, b) => a[2] - b[2]);
  for (const [x, y, z] of list) { const a = w.n(-0.9, 0.9) + (w.r() < 0.5 ? Math.PI : 0), l = w.n(38, 56); w.both((g, isH) => { g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(l * 0.25, -l * 0.34, l * 0.75, -l * 0.26, l, 0); g.bezierCurveTo(l * 0.75, l * 0.26, l * 0.25, l * 0.34, 0, 0); if (isH) { g.fillStyle = grey(0.25 + z * 0.3); g.fill(); g.strokeStyle = grey(0.18 + z * 0.3); g.lineWidth = 2.4; } else { const q = g.createLinearGradient(0, -l * 0.3, 0, l * 0.3); q.addColorStop(0, mix("#2d6a50", "#5b9a72", z)); q.addColorStop(0.5, mix("#1a4a3c", "#2f7558", z)); q.addColorStop(1, "#143a32"); g.fillStyle = q; g.fill(); g.strokeStyle = "#9db77a"; g.lineWidth = 1; g.globalAlpha = 0.7; } g.beginPath(); g.moveTo(0, 0); g.lineTo(l * 0.94, 0); g.stroke(); }); }
  for (let i = 0; i < Math.max(3, wide / 38); i++) camellia(w, cx + w.n(-0.8, 0.8) * wide, cy - w.n(0.16, 0.86) * tall, w.n(33, 45));
  for (let i = 0; i < wide / 24; i++) { const a = w.n(0.12, 0.88) * Math.PI, d = w.n(0.55, 1); snowCap(w, cx + Math.cos(a) * d * wide, cy - Math.sin(a) * d * tall - 10, w.n(22, 50), w.n(9, 18)); }
}
function winter(seed, trunks, pads, bushes) {
  const w = new Wall(seed); const tone = { base: "#33241c", light: "#7d614a", moss: "#5f8a72", pale: "#cfd6d2" };
  for (const t of trunks) { const line = limb(w, t.pts, t.w0, t.w1, tone, 1.2); for (let i = 8; i < line.length - 14; i += Math.floor(w.n(10, 24))) { const a = line[i], b = line[i + 6], flat = Math.abs(b[0] - a[0]) / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1); if (flat > 0.55 && w.r() < 0.85) snowCap(w, a[0], a[1] - lerp(t.w0, t.w1, i / line.length) * 0.46, w.n(20, 38), w.n(8, 14)); } }
  for (const [u, v, rx, ry] of pads) pinePad(w, u * W, v * H, rx, ry);
  for (const b of bushes) camelliaBush(w, b[0] * W, b[1] * H, b[2], b[3]);
  return w;
}

// ---- the twelve walls: left, end, right for each season ----------------------------------------------------
const P = (...list) => list.map(([u, v]) => [u * W, v * H]);
const bell = (u, c, s) => Math.exp(-(((u - c) / s) ** 2));
window.WALLS = {
  "spring-end": () => spring(11, (u) => 0.72 * bell(u, 1.0, 0.17) + 0.62 * bell(u, 0.01, 0.075) + 0.30 * bell(u, 0.72, 0.16), [{ pts: P([1.02, 0.2], [0.93, 0.1], [0.82, 0.055], [0.68, 0.05], [0.53, 0.035], [0.44, -0.02]), w0: 62, w1: 14 }, { pts: P([-0.02, 0.06], [0.05, 0.03], [0.14, -0.02]), w0: 30, w1: 10 }]),
  "spring-left": () => spring(12, (u) => 0.42 + 0.3 * Math.sin(u * 7 + 1), [{ pts: P([-0.02, 0.02], [0.3, 0.06], [0.6, 0.02], [1.02, 0.05]), w0: 34, w1: 22 }]),
  "spring-right": () => spring(13, (u) => 0.45 + 0.3 * Math.sin(u * 6 + 3), [{ pts: P([0.62, 1.05], [0.6, 0.75], [0.66, 0.5], [0.6, 0.26], [0.44, 0.1], [0.2, 0.04], [-0.02, 0.05]), w0: 112, w1: 26 }, { pts: P([0.63, 0.42], [0.76, 0.2], [0.9, 0.09], [1.03, 0.05]), w0: 60, w1: 20 }]),
  "summer-end": () => summer(21, [[0.07, 0.99, 34, 640], [0.2, 1.02, 22, 420], [0.42, 1.03, 16, 300], [0.58, 1.02, 18, 340], [0.78, 1.02, 24, 460], [0.94, 0.99, 36, 700]]),
  "summer-left": () => summer(22, [[0.08, 1.0, 28, 560], [0.3, 1.02, 34, 680], [0.56, 1.0, 26, 500], [0.8, 1.02, 36, 720], [0.97, 1.0, 20, 480]]),
  "summer-right": () => summer(23, [[0.04, 1.0, 26, 620], [0.24, 1.02, 34, 720], [0.48, 1.0, 26, 480], [0.72, 1.02, 36, 680], [0.95, 1.0, 26, 560]]),
  "autumn-end": () => autumn(31, [[W * 1.03, H * 0.1, 2.9, 760, 46, 3], [W * 1.03, H * 0.34, 2.75, 420, 26, 2], [-W * 0.03, H * 0.04, 0.3, 620, 36, 3], [-W * 0.02, H * 0.3, 0.5, 300, 18, 2]], [[0.3, 0.86, 7, 200], [0.66, 0.9, 9, 260]]),
  "autumn-left": () => autumn(32, [[-W * 0.02, H * 0.06, 0.16, 900, 44, 3], [W * 0.45, -H * 0.03, 0.7, 640, 34, 3], [W * 1.03, H * 0.08, 2.8, 520, 30, 3]], [[0.3, 0.9, 7, 240], [0.75, 0.88, 7, 240]]),
  "autumn-right": () => autumn(33, [[W * 1.03, H * 0.04, 2.95, 900, 46, 3], [W * 0.5, -H * 0.03, 2.3, 620, 32, 3], [-W * 0.03, H * 0.1, 0.35, 520, 30, 3]], [[0.25, 0.88, 7, 240], [0.7, 0.9, 7, 240]]),
  "winter-end": () => winter(41, [{ pts: P([-0.03, 0.78], [0.05, 0.6], [0.04, 0.42], [0.12, 0.27], [0.24, 0.22], [0.38, 0.13]), w0: 96, w1: 16 }, { pts: P([1.03, 0.3], [0.94, 0.26], [0.86, 0.16], [0.74, 0.13]), w0: 50, w1: 12 }], [[0.05, 0.2, 150, 66], [0.17, 0.12, 170, 60], [0.3, 0.17, 150, 52], [0.4, 0.1, 110, 42], [0.13, 0.42, 120, 48], [0.95, 0.13, 150, 62], [0.82, 0.1, 150, 52], [0.73, 0.15, 90, 38], [0.96, 0.36, 110, 46]], [[0.9, 1.03, 250, 250], [0.05, 1.04, 210, 190]]),
  "winter-left": () => winter(42, [{ pts: P([0.52, 1.04], [0.48, 0.76], [0.55, 0.52], [0.46, 0.32], [0.3, 0.2], [0.12, 0.15]), w0: 116, w1: 22 }, { pts: P([0.52, 0.5], [0.66, 0.36], [0.82, 0.3], [0.95, 0.2]), w0: 54, w1: 14 }], [[0.1, 0.16, 170, 66], [0.27, 0.14, 190, 70], [0.46, 0.18, 200, 78], [0.64, 0.24, 180, 66], [0.8, 0.2, 180, 66], [0.95, 0.15, 150, 58], [0.24, 0.42, 130, 50], [0.88, 0.42, 120, 48]], [[0.16, 1.03, 240, 220], [0.86, 1.03, 260, 240]]),
  "winter-right": () => winter(43, [{ pts: P([0.4, 1.04], [0.46, 0.74], [0.38, 0.5], [0.5, 0.3], [0.68, 0.2], [0.88, 0.14]), w0: 110, w1: 22 }, { pts: P([0.42, 0.46], [0.28, 0.34], [0.1, 0.28]), w0: 50, w1: 16 }], [[0.06, 0.2, 170, 66], [0.22, 0.26, 180, 66], [0.4, 0.17, 200, 76], [0.58, 0.16, 190, 70], [0.76, 0.13, 180, 64], [0.93, 0.15, 170, 62], [0.12, 0.45, 120, 46], [0.7, 0.4, 130, 50]], [[0.8, 1.03, 260, 230], [0.1, 1.03, 220, 220]]),
};
window.paintWall = (name) => { const w = window.WALLS[name](); return [w.cv.toDataURL("image/png"), w.hv.toDataURL("image/png")]; };

// What moves in the air, four cells of 192: a petal, a maple leaf, a dragonfly and a crane, both seen from above with the head up.
function dragonfly(g, r) {
  for (const side of [-1, 1]) for (const [at, turn, long, wide] of [[-0.42, -0.16, 0.92, 0.17], [-0.24, 0.2, 0.84, 0.21]]) {
    g.save(); g.translate(0, r * at); g.scale(side, 1); g.rotate(turn); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(r * long * 0.3, -r * wide * 0.7, r * long * 0.9, -r * wide * 0.8, r * long, -r * 0.02); g.bezierCurveTo(r * long * 0.95, r * wide * 0.55, r * long * 0.4, r * wide * 0.6, 0, r * 0.03); g.closePath();
    g.fillStyle = "#e9f4f2"; g.globalAlpha = 0.62; g.fill(); g.clip(); g.globalAlpha = 0.6; g.strokeStyle = "#4d6f78"; g.lineWidth = 1; for (let k = 0; k < 7; k++) { g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(r * long * 0.5, r * wide * (k / 3 - 1) * 0.6, r * long, r * wide * (k / 3 - 1) * 0.7); g.stroke(); } for (let k = 2; k < 11; k++) { g.beginPath(); g.moveTo(r * long * k * 0.09, -r); g.lineTo(r * long * k * 0.09 + 3, r); g.stroke(); }
    g.globalAlpha = 1; g.fillStyle = "#1c2f3d"; g.fillRect(r * long * 0.82, -r * wide * 0.72, r * 0.09, r * 0.05); g.restore();
  }
  g.lineCap = "round"; for (const [col, w0] of [["#16303f", 1], ["#3f86a0", 0.62], ["#a9dbe0", 0.2]]) { g.strokeStyle = col; g.lineWidth = r * 0.075 * w0; g.beginPath(); g.moveTo(0, -r * 0.1); g.lineTo(0, r * 0.94); g.stroke(); g.lineWidth = r * 0.17 * w0; g.beginPath(); g.moveTo(0, -r * 0.5); g.lineTo(0, -r * 0.14); g.stroke(); }
  g.strokeStyle = "#16303f"; g.lineWidth = 1.6; for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(-r * 0.036, r * (0.12 + k * 0.13)); g.lineTo(r * 0.036, r * (0.12 + k * 0.13)); g.stroke(); }
  for (const side of [-1, 1]) { g.fillStyle = "#1d5a5e"; g.beginPath(); g.ellipse(side * r * 0.07, -r * 0.63, r * 0.075, r * 0.09, 0, 0, 7); g.fill(); g.fillStyle = "#bdeee4"; g.beginPath(); g.arc(side * r * 0.055, -r * 0.665, r * 0.022, 0, 7); g.fill(); }
}
function crane(g, r) {
  for (const side of [-1, 1]) { g.save(); g.scale(side, 1); const wing = new Path2D(); wing.moveTo(0, -r * 0.2); wing.bezierCurveTo(r * 0.3, -r * 0.36, r * 0.62, -r * 0.34, r * 0.98, -r * 0.1); wing.bezierCurveTo(r * 0.8, r * 0.02, r * 0.4, r * 0.16, 0, r * 0.16); wing.closePath(); g.fillStyle = "#fbf6ec"; g.fill(wing); g.clip(wing);
    g.fillStyle = "#1b1a22"; for (let k = 0; k < 9; k++) { const x = r * (0.06 + k * 0.105), y = r * (0.15 - k * 0.026); g.beginPath(); g.moveTo(x, y - r * 0.13); g.quadraticCurveTo(x + r * 0.1, y - r * 0.02, x + r * 0.05, y + r * 0.09); g.lineTo(x - r * 0.05, y + r * 0.09); g.closePath(); g.fill(); }
    g.strokeStyle = "#cfc3b2"; g.lineWidth = 1.2; for (let k = 1; k < 9; k++) { g.beginPath(); g.moveTo(r * k * 0.1, -r * 0.3); g.lineTo(r * (k * 0.1 + 0.03), r * 0.04); g.stroke(); } g.restore(); }
  g.lineCap = "round"; g.strokeStyle = "#23202a"; g.lineWidth = r * 0.03; for (const x of [-0.02, 0.02]) { g.beginPath(); g.moveTo(r * x, r * 0.3); g.lineTo(r * x * 0.6, r * 0.86); g.stroke(); }
  g.fillStyle = "#fbf6ec"; g.beginPath(); g.ellipse(0, 0, r * 0.1, r * 0.34, 0, 0, 7); g.fill(); g.strokeStyle = "#1b1a22"; g.lineWidth = r * 0.055; g.beginPath(); g.moveTo(0, -r * 0.3); g.lineTo(0, -r * 0.7); g.stroke(); g.fillStyle = "#fbf6ec"; g.beginPath(); g.ellipse(0, -r * 0.76, r * 0.045, r * 0.075, 0, 0, 7); g.fill(); g.fillStyle = "#c2281f"; g.beginPath(); g.arc(0, -r * 0.8, r * 0.032, 0, 7); g.fill(); g.strokeStyle = "#8f8a78"; g.lineWidth = r * 0.02; g.beginPath(); g.moveTo(0, -r * 0.83); g.lineTo(0, -r * 0.95); g.stroke();
}
window.atlas = () => { const w = new Wall(5), S = 192; const cv = document.createElement("canvas"); cv.width = S * 4; cv.height = S; const g = cv.getContext("2d");
  g.save(); g.translate(S / 2, S * 0.92); cherryPetal(g, S * 0.8); const q = g.createLinearGradient(0, 0, 0, -S * 0.8); q.addColorStop(0, "#e58fa2"); q.addColorStop(0.5, "#fbdde0"); q.addColorStop(1, "#fff4f1"); g.fillStyle = q; g.fill(); g.restore();
  w.c.clearRect(0, 0, W, H); maple(w, S / 2, S * 0.6, S * 0.52, 0, 0.4, ["#d8451d", "#9c1f18"]); g.drawImage(w.cv, 0, 0, S, S, S, 0, S, S);
  for (const [i, draw] of [[2, dragonfly], [3, crane]]) { g.save(); g.translate(S * (i + 0.5), S / 2); draw(g, S * 0.47); g.restore(); } return cv.toDataURL("image/png"); };
