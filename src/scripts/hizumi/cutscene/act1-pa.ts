// Act I: the gala. A microphone on the stage starts to howl; holding the button (or the stage) turns
// the gain down until it is quiet, then the ship's chime sounds and the act begins. If the reader does
// nothing, a technician settles it after a while.
import { COLOR, FONT_MONO, holdButton, stageCanvas, stageCentre, stillCanvas, type ActSceneContext, type ActSceneHandle } from "./kit";

const RISE = 0.22;
const FALL = 0.7;
const QUIET = 0.08;
const QUIET_HOLD_S = 1.1;
const AUTO_FIX_S = 9;
const END_AFTER_CHIME_S = 1.8;

function drawMic(ctx: CanvasRenderingContext2D, cx: number, cy: number, scale: number) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.strokeStyle = COLOR.ink;
  ctx.lineWidth = 2;
  // stand and base
  ctx.beginPath();
  ctx.moveTo(0, 46);
  ctx.lineTo(0, 170);
  ctx.moveTo(-38, 172);
  ctx.lineTo(38, 172);
  ctx.stroke();
  // capsule
  ctx.beginPath();
  ctx.roundRect(-17, -46, 34, 92, 17);
  ctx.fillStyle = COLOR.steel;
  ctx.fill();
  ctx.stroke();
  // grille
  ctx.lineWidth = 1;
  ctx.strokeStyle = COLOR.dim;
  for (let y = -34; y <= -2; y += 6) {
    ctx.beginPath();
    ctx.moveTo(-12, y);
    ctx.lineTo(12, y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawWaves(ctx: CanvasRenderingContext2D, width: number, cx: number, cy: number, level: number, t: number) {
  // rings around the capsule
  for (let i = 0; i < 6; i += 1) {
    const phase = (t * (0.6 + level * 1.6) + i / 6) % 1;
    const r = 40 + phase * (120 + level * 160);
    ctx.strokeStyle = `rgba(169, 155, 255, ${(1 - phase) * level * 0.7})`;
    ctx.lineWidth = 1 + level * 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy - 10, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  // the waveform across the stage
  const y0 = cy + 150;
  const amp = 4 + level * 46;
  const freq = 0.012 + level * 0.05;
  ctx.strokeStyle = level > 0.6 ? COLOR.violet : COLOR.glass;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let x = 0; x <= width; x += 3) {
    const jitter = Math.sin(x * 0.31 + t * 37) * level * level * 8;
    const y = y0 + Math.sin(x * freq + t * (6 + level * 30)) * amp * Math.sin((x / width) * Math.PI) + jitter;
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
}

function drawChime(ctx: CanvasRenderingContext2D, cx: number, cy: number, since: number) {
  for (let i = 0; i < 2; i += 1) {
    const p = Math.min(1, Math.max(0, (since - i * 0.35) / 1.4));
    if (p <= 0) continue;
    ctx.strokeStyle = `rgba(240, 180, 100, ${(1 - p) * 0.8})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy - 10, 50 + p * 240, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawGain(ctx: CanvasRenderingContext2D, width: number, level: number) {
  ctx.font = `12px ${FONT_MONO}`;
  ctx.fillStyle = COLOR.dim;
  ctx.textAlign = "left";
  ctx.fillText(`GAIN ${(level * 100).toFixed(0).padStart(3, " ")}%`, 20, 30);
  ctx.fillStyle = level > 0.6 ? COLOR.violet : COLOR.glass;
  ctx.fillRect(20, 40, (width * 0.25) * level, 3);
}

export function play(ctx: ActSceneContext): ActSceneHandle {
  const hold = holdButton(ctx.controls, "ปรับเกนไมค์ (กดค้าง)");
  let level = 0.18;
  let quietFor = 0;
  let chimedAt = -1;
  let completed = false;
  let stageHeld = false;
  let howled = false;

  const { scene } = stageCanvas(
    ctx.stage,
    (g, frame) => {
      const { width, height, t, dt } = frame;
      const { cx, cy, room } = stageCentre(width, height);
      const now = performance.now();
      const holding = hold.held() || stageHeld;
      if (chimedAt < 0) {
        const idle = hold.idleFor(now);
        const technician = t > AUTO_FIX_S && idle > 3;
        level += (holding || technician ? -FALL : RISE * (1.2 - level)) * dt;
        level = Math.min(1, Math.max(0, level));
        if (level > 0.75 && !howled) {
          howled = true;
          ctx.sfx("feedback");
        }
        quietFor = level < QUIET && t > 1.5 ? quietFor + dt : 0;
        if (quietFor > QUIET_HOLD_S) {
          chimedAt = t;
          ctx.sfx("chime");
          hold.el.disabled = true;
        }
      } else {
        level = Math.max(0, level - dt * 0.5);
        if (!completed && t - chimedAt > END_AFTER_CHIME_S) {
          completed = true;
          ctx.complete();
        }
      }

      g.fillStyle = COLOR.night;
      g.fillRect(0, 0, width, height);
      // stage light
      const light = g.createRadialGradient(cx, cy - 40, 10, cx, cy, room * 0.8);
      light.addColorStop(0, "rgba(240, 180, 100, 0.14)");
      light.addColorStop(1, "rgba(240, 180, 100, 0)");
      g.fillStyle = light;
      g.fillRect(0, 0, width, height);
      drawWaves(g, width, cx, cy, level, t);
      drawMic(g, cx, cy, Math.max(0.6, Math.min(1.1, room / 360)));
      if (chimedAt >= 0) drawChime(g, cx, cy, t - chimedAt);
      drawGain(g, width, level);
    },
    (pointer) => {
      stageHeld = pointer.down;
    },
  );
  scene.start();
  return {
    pause: () => scene.stop(),
    dispose: () => scene.destroy(),
  };
}

export function still(ctx: ActSceneContext): () => void {
  return stillCanvas(ctx.stage, (g, width, height) => {
    const { cx, cy, room } = stageCentre(width, height);
    g.fillStyle = COLOR.night;
    g.fillRect(0, 0, width, height);
    drawWaves(g, width, cx, cy, 0.12, 0.2);
    drawMic(g, cx, cy, Math.max(0.6, Math.min(1.1, room / 360)));
  });
}
