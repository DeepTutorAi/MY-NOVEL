// The moth garden's own life (world-core clock, weather and events): wild moonflowers that
// open at dusk and close toward dawn, a moon halo on hazy nights, a gust running through the
// garden, a flight of moths crossing the moon, and a luna moth leaving its cocoon. Plain
// state and drawing; the scene decides where and when.

type G = CanvasRenderingContext2D;
const TAU = Math.PI * 2;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const smooth = (a: number, b: number, x: number) => {
  const u = clamp((x - a) / (b - a), 0, 1);
  return u * u * (3 - 2 * u);
};

/* ------------------------------------------------------------------ wild moonflowers */

export interface WildFlower {
  x: number;
  stem: number;
  lean: number;
  /** When in the night this one opens (0..0.3 of the world-core night), so they do not open as one. */
  wakes: number;
}

/**
 * Wild moonflowers low in the stage bed, in small clumps between the novels' own flowers (never
 * within `clear` px of one) and the lantern post; well under the novels' stems (`stem`).
 */
export function wildFlowers(w: number, cards: readonly number[], post: number, stem: number, rand: () => number, clear = 26): WildFlower[] {
  // The open stretches of bed between the post, the novels' flowers and the ends; a clump in each of the widest.
  const marks = [post, ...cards].sort((a, b) => a - b);
  const gaps: { a: number; b: number }[] = [];
  for (let i = 0; i <= marks.length; i++) {
    const a = i === 0 ? 10 : marks[i - 1] + clear;
    const b = i === marks.length ? w - 10 : marks[i] - clear;
    if (b - a > 16) gaps.push({ a, b });
  }
  gaps.sort((p, q) => q.b - q.a - (p.b - p.a));
  const list: WildFlower[] = [];
  for (const gap of gaps.slice(0, Math.max(3, Math.round(w / 260)))) {
    const cx = (gap.a + gap.b) / 2 + (rand() - 0.5) * (gap.b - gap.a) * 0.3;
    const n = 2 + Math.floor(rand() * 2);
    for (let k = 0; k < n; k++) {
      const x = cx + (k - (n - 1) / 2) * (12 + rand() * 8);
      const flower = { x, stem: stem * (0.3 + rand() * 0.2), lean: (rand() - 0.5) * 0.5, wakes: rand() * 0.3 };
      if (x >= gap.a && x <= gap.b) list.push(flower);
    }
  }
  return list;
}

/**
 * A wild moonflower: a thin stem with two small leaves and a small pale head, smaller than any
 * novel's. Flat fills and one glow sprite (no gradients), so a bed of them stays cheap to draw
 * every frame.
 */
export function drawWildFlower(g: G, fl: WildFlower, bed: number, open: number, warm: number, sway: number, glow: HTMLCanvasElement): void {
  const tipX = fl.x + (fl.lean + sway) * fl.stem;
  const tipY = bed - fl.stem;
  g.strokeStyle = "#0d1612";
  g.lineWidth = 1.1;
  g.lineCap = "round";
  g.beginPath();
  g.moveTo(fl.x, bed + 2);
  g.quadraticCurveTo(fl.x + fl.lean * fl.stem * 0.2, bed - fl.stem * 0.6, tipX, tipY);
  g.stroke();
  g.fillStyle = warm > 0.05 ? `rgb(${Math.round(14 + 40 * warm)},${Math.round(19 + 20 * warm)},${Math.round(17 + 4 * warm)})` : "#0a110f";
  const leaf = clamp(fl.stem * 0.16, 3, 6);
  for (const [at, side] of [
    [0.3, -1],
    [0.5, 1],
  ] as const) {
    const lx = fl.x + (tipX - fl.x) * at * at;
    const ly = bed - fl.stem * at;
    g.beginPath();
    g.ellipse(lx + side * leaf * 0.6, ly, leaf, leaf * 0.38, side * 0.5, 0, TAU);
    g.fill();
  }
  const r = clamp(fl.stem * 0.13, 3.5, 6);
  if (open <= 0.05) {
    // Still a bud.
    g.fillStyle = "#aab4b8";
    g.beginPath();
    g.ellipse(tipX, tipY - r * 0.4, r * 0.32, r * 0.75, fl.lean * 0.6, 0, TAU);
    g.fill();
    return;
  }
  const rr = r * (0.45 + 0.55 * open);
  g.globalCompositeOperation = "lighter";
  g.globalAlpha = (0.3 + 0.35 * warm) * open;
  g.drawImage(glow, tipX - rr * 2.4, tipY - rr * 2.4, rr * 4.8, rr * 4.8);
  g.globalCompositeOperation = "source-over";
  // Five fused petals, pale and faintly warmed by the lamp, round a yellow-green eye.
  g.globalAlpha = 0.95;
  g.fillStyle = `rgb(${Math.round(226 + 26 * warm)},${Math.round(230 - 4 * warm)},${Math.round(240 - 50 * warm)})`;
  g.beginPath();
  for (let i = 0; i <= 10; i++) {
    const a = (i / 10) * TAU - Math.PI / 2;
    const d = i % 2 === 0 ? rr : rr * (0.76 + 0.14 * open);
    if (i === 0) g.moveTo(tipX + Math.cos(a) * d, tipY + Math.sin(a) * d * 0.84);
    else g.lineTo(tipX + Math.cos(a) * d, tipY + Math.sin(a) * d * 0.84);
  }
  g.closePath();
  g.fill();
  g.fillStyle = "#e3e8a8";
  g.beginPath();
  g.arc(tipX, tipY, rr * 0.28, 0, TAU);
  g.fill();
  g.globalAlpha = 1;
}

/** How open a wild flower is at a point of the night (world-core night): it opens after dusk and folds before dawn. */
export function wildOpen(night: number, wakes: number): number {
  return smooth(wakes * 0.6, wakes * 0.6 + 0.12, night) * (1 - 0.75 * smooth(0.86, 0.98, night));
}

/* ------------------------------------------------------------------ the moon's halo */

/** A ring of pale light round the moon on a hazy night, faintly warm inside and cool outside. */
export function drawMoonHalo(g: G, x: number, y: number, r: number, amount: number): void {
  if (amount < 0.02) return;
  const R = r * 4.2;
  const ring = g.createRadialGradient(x, y, R * 0.86, x, y, R * 1.14);
  ring.addColorStop(0, "rgba(255,226,200,0)");
  ring.addColorStop(0.42, `rgba(255,232,214,${(0.1 * amount).toFixed(3)})`);
  ring.addColorStop(0.55, `rgba(214,226,255,${(0.12 * amount).toFixed(3)})`);
  ring.addColorStop(1, "rgba(200,210,255,0)");
  g.fillStyle = ring;
  g.fillRect(x - R * 1.2, y - R * 1.2, R * 2.4, R * 2.4);
  const veil = g.createRadialGradient(x, y, r, x, y, R);
  veil.addColorStop(0, `rgba(210,215,240,${(0.06 * amount).toFixed(3)})`);
  veil.addColorStop(1, "rgba(210,215,240,0)");
  g.fillStyle = veil;
  g.fillRect(x - R, y - R, R * 2, R * 2);
}

/* ------------------------------------------------------------------ a flight across the moon */

/** Small pale moths crossing in a loose arc past the moon: offsets, phases and sizes. */
export function createFlight(count: number, rand: () => number): Float32Array {
  const f = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    f[i * 4] = (rand() - 0.5) * 2;
    f[i * 4 + 1] = (rand() - 0.5) * 2;
    f[i * 4 + 2] = rand() * TAU;
    f[i * 4 + 3] = 0.6 + rand() * 0.8;
  }
  return f;
}

export interface FlightDraw {
  p: number;
  t: number;
  /** The moon's viewport centre and radius: the flight passes in front of it. */
  mx: number;
  my: number;
  mr: number;
  W: number;
  scale: number;
}

/**
 * The flight: a loose stream of small moths on an arc through the moon, wings beating; pale in
 * the moonlight, dark where they cross the moon's face.
 */
export function drawFlight(g: G, flight: Float32Array, d: FlightDraw): void {
  const fade = smooth(0, 0.1, d.p) * (1 - smooth(0.88, 1, d.p));
  if (fade < 0.02) return;
  const n = flight.length / 4;
  const spanX = Math.max(d.W * 0.5, d.mr * 30);
  for (const dark of [false, true]) {
    g.fillStyle = dark ? `rgba(26,20,44,${(0.85 * fade).toFixed(3)})` : `rgba(222,238,228,${(0.72 * fade).toFixed(3)})`;
    g.beginPath();
    for (let i = 0; i < n; i++) {
      const ox = flight[i * 4];
      const oy = flight[i * 4 + 1];
      const ph = flight[i * 4 + 2];
      const sz = flight[i * 4 + 3] * d.scale;
      const u = d.p * 1.3 - 0.15 + ox * 0.08;
      const x = d.mx - spanX / 2 + spanX * u;
      const y = d.my + d.mr * 3 * Math.sin((u - 0.5) * 2.2) + oy * d.mr * 1.6 + Math.sin(d.t * 2 + ph) * 3;
      if (Math.hypot(x - d.mx, y - d.my) < d.mr * 0.95 !== dark) continue;
      // Two broad wings from the body: tips high on the upbeat, level on the downbeat.
      const span = 3.6 * sz;
      const lift = span * (0.1 + 0.6 * (0.5 + 0.5 * Math.sin(d.t * 9 + ph)));
      for (const side of [-1, 1]) {
        g.moveTo(x, y);
        g.quadraticCurveTo(x + side * span * 0.45, y - lift * 0.9, x + side * span, y - lift);
        g.quadraticCurveTo(x + side * span * 0.75, y + span * 0.2, x + side * span * 0.2, y + span * 0.35);
        g.closePath();
      }
    }
    g.fill();
  }
}

/* ------------------------------------------------------------------ emergence */

/** The cocoon's shiver while the moth works its way out (0..1 of the event). */
export function emergeShake(p: number, t: number): number {
  const work = smooth(0, 0.08, p) * (1 - smooth(0.36, 0.44, p));
  return work * 0.5 * Math.sin(t * 23) * (0.6 + 0.4 * Math.sin(t * 3.1));
}

export interface NewbornDraw {
  p: number;
  t: number;
  /** The cocoon in window px, and the top the moth rises to. */
  x: number;
  y: number;
  top: number;
  scale: number;
  glow: HTMLCanvasElement;
}

/**
 * The luna moth out of its cocoon: a glow as the case splits, wings unfolding while it hangs
 * there, then a climb out of the window with slow, wide beats.
 */
export function drawNewborn(g: G, d: NewbornDraw): void {
  if (d.p < 0.4) return;
  const burst = smooth(0.4, 0.46, d.p) * (1 - smooth(0.46, 0.62, d.p));
  if (burst > 0.01) {
    const r = 28 * d.scale;
    g.globalCompositeOperation = "lighter";
    g.globalAlpha = 0.8 * burst;
    g.drawImage(d.glow, d.x - r, d.y - r, r * 2, r * 2);
    g.globalAlpha = 1;
    g.globalCompositeOperation = "source-over";
  }
  const unfold = smooth(0.44, 0.7, d.p);
  const climb = smooth(0.7, 1, d.p);
  const fade = 1 - smooth(0.92, 1, d.p);
  const x = d.x + Math.sin(d.t * 1.4) * 10 * climb;
  const y = d.y + 6 * d.scale - (d.y - d.top + 30) * climb;
  const beat = climb > 0 ? 0.35 + 0.65 * Math.abs(Math.sin(d.t * 5)) : 1;
  const wing = (3 + 7 * unfold) * d.scale;
  g.fillStyle = `rgba(190,232,206,${(0.9 * fade).toFixed(3)})`;
  g.beginPath();
  g.ellipse(x - wing * 0.6, y, wing * 0.7, wing * beat, -0.4, 0, TAU);
  g.ellipse(x + wing * 0.6, y, wing * 0.7, wing * beat, 0.4, 0, TAU);
  g.fill();
  // The long tails of the hind wings.
  g.strokeStyle = `rgba(190,232,206,${(0.7 * fade).toFixed(3)})`;
  g.lineWidth = Math.max(0.8, d.scale);
  g.beginPath();
  g.moveTo(x - 1, y + wing * 0.6);
  g.lineTo(x - wing * 0.5, y + wing * 1.7 * unfold);
  g.moveTo(x + 1, y + wing * 0.6);
  g.lineTo(x + wing * 0.5, y + wing * 1.7 * unfold);
  g.stroke();
  g.fillStyle = `rgba(244,239,226,${fade.toFixed(3)})`;
  g.fillRect(x - 0.8 * d.scale, y - wing * 0.4, 1.6 * d.scale, wing * 1.1);
}
