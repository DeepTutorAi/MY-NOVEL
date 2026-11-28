// Act II: day three. A call in progress; the bars fall one by one and the timer stops. Calling back
// rings into nothing. After the second try, or a while without one, the act begins.
import { COLOR, FONT_MONO, FONT_SIGN, pressButton, stageCanvas, stageCentre, stillCanvas, type ActSceneContext, type ActSceneHandle } from "./kit";

const START_SECONDS = 41;
const DROP_AT = [3.2, 4.4, 5.3, 6.1];
const END_IDLE_S = 7;

type Mode = "talking" | "dropped" | "dialling" | "failed";

interface PhoneState {
  bars: number;
  seconds: number;
  mode: Mode;
  dots: number;
}

function drawPhone(g: CanvasRenderingContext2D, cx: number, cy: number, scale: number, state: PhoneState, collapse: number) {
  const w = 200;
  const h = 380;
  g.save();
  g.translate(cx, cy + 20);
  g.scale(scale, scale);
  // interference around the phone: rings that flatten as the line goes
  for (let i = 0; i < 9; i += 1) {
    const r = 150 + i * 14;
    const squash = 1 - collapse * 0.92;
    g.strokeStyle = `rgba(169, 155, 255, ${0.22 * (1 - collapse) + 0.04})`;
    g.lineWidth = 1;
    g.beginPath();
    g.ellipse(0, 0, r, r * squash, 0, 0, Math.PI * 2);
    g.stroke();
  }
  // body
  g.fillStyle = "#0a0e16";
  g.strokeStyle = COLOR.dim;
  g.lineWidth = 2;
  g.beginPath();
  g.roundRect(-w / 2, -h / 2, w, h, 26);
  g.fill();
  g.stroke();
  // screen
  g.fillStyle = state.mode === "talking" ? "#14223a" : "#0f1724";
  g.beginPath();
  g.roundRect(-w / 2 + 10, -h / 2 + 12, w - 20, h - 24, 18);
  g.fill();
  // signal bars, top left
  for (let i = 0; i < 4; i += 1) {
    const on = i < state.bars;
    g.fillStyle = on ? COLOR.ink : "rgba(154, 166, 182, 0.25)";
    g.fillRect(-w / 2 + 24 + i * 7, -h / 2 + 34 - (i + 1) * 4, 4, (i + 1) * 4);
  }
  // caller disc (no name)
  g.strokeStyle = COLOR.glass;
  g.lineWidth = 1.5;
  g.beginPath();
  g.arc(0, -60, 38, 0, Math.PI * 2);
  g.stroke();
  g.beginPath();
  g.arc(0, -70, 12, 0, Math.PI * 2);
  g.moveTo(-22, -36);
  g.quadraticCurveTo(0, -60, 22, -36);
  g.stroke();
  // status and timer
  g.textAlign = "center";
  g.fillStyle = COLOR.ink;
  g.font = `600 17px ${FONT_SIGN}`;
  const label =
    state.mode === "talking" ? "กำลังสนทนา" : state.mode === "dropped" ? "สายหลุด" : state.mode === "dialling" ? `กำลังโทรออก${".".repeat(state.dots)}` : "ติดต่อปลายทางไม่ได้";
  g.fillText(label, 0, 20);
  g.font = `15px ${FONT_MONO}`;
  g.fillStyle = state.mode === "talking" ? COLOR.ink : COLOR.dim;
  const mm = String(Math.floor(state.seconds / 60)).padStart(2, "0");
  const ss = String(Math.floor(state.seconds % 60)).padStart(2, "0");
  g.fillText(`${mm}:${ss}`, 0, 46);
  // end-call button
  g.fillStyle = state.mode === "talking" || state.mode === "dialling" ? "#b23a3a" : "rgba(178, 58, 58, 0.35)";
  g.beginPath();
  g.arc(0, h / 2 - 62, 24, 0, Math.PI * 2);
  g.fill();
  g.restore();
}

export function play(ctx: ActSceneContext): ActSceneHandle {
  const state: PhoneState = { bars: 4, seconds: START_SECONDS, mode: "talking", dots: 0 };
  let droppedAt = -1;
  let tries = 0;
  let dialStart = -1;
  let lastAction = 0;
  let completed = false;
  let time = 0;

  const call = pressButton(ctx.controls, "โทรกลับอีกครั้ง", () => {
    if (state.mode !== "dropped" && state.mode !== "failed") return;
    tries += 1;
    state.mode = "dialling";
    dialStart = time;
    lastAction = time;
    ctx.sfx("dial");
  });
  call.disabled = true;

  const { scene } = stageCanvas(ctx.stage, (g, frame) => {
    const { width, height, t, dt } = frame;
    time = t;
    const { cx, cy, room } = stageCentre(width, height);
    if (state.mode === "talking") {
      state.seconds += dt;
      const bars = 4 - DROP_AT.filter((at) => t >= at).length;
      // a flicker before each bar goes
      state.bars = DROP_AT.some((at) => t > at - 0.25 && t < at) && Math.sin(t * 60) > 0 ? bars - 1 : bars;
      if (bars === 0) {
        state.mode = "dropped";
        state.bars = 0;
        droppedAt = t;
        lastAction = t;
        call.disabled = false;
        ctx.sfx("call-drop");
      }
    } else if (state.mode === "dialling") {
      state.dots = Math.floor(((t - dialStart) * 2) % 4);
      if (t - dialStart > 2.6) {
        state.mode = "failed";
        lastAction = t;
      }
    }
    if (!completed && droppedAt >= 0 && state.mode !== "dialling" && (tries >= 2 || t - lastAction > END_IDLE_S)) {
      completed = true;
      call.disabled = true;
      ctx.complete();
    }
    const collapse = droppedAt < 0 ? 0 : Math.min(1, (t - droppedAt) / 1.2);
    g.fillStyle = COLOR.night;
    g.fillRect(0, 0, width, height);
    drawPhone(g, cx, cy, Math.max(0.55, Math.min(1, room / 430)), state, collapse);
  });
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
    drawPhone(g, cx, cy, Math.max(0.55, Math.min(1, room / 430)), { bars: 0, seconds: 47, mode: "dropped", dots: 0 }, 1);
  });
}
