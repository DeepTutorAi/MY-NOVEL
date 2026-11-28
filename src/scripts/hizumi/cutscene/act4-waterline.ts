// Act IV: the fourth night. The ship in side elevation, line drawing; the sea rises inside it deck
// by deck. A light starts at Deck 2 aft; holding the button climbs it a deck at a time to the boat
// deck, where a lifeboat is lowered. Left alone, it climbs on its own after a while.
import { COLOR, FONT_MONO, holdButton, stageCanvas, stageCentre, stillCanvas, type ActSceneContext, type ActSceneHandle } from "./kit";

/** Decks drawn, bottom to top: index 0 is Deck 2. The boat deck is the last one. */
const DECKS = ["2", "3", "4", "5", "6", "7"];
const CLIMB_S = 0.9;
const AUTO_CLIMB_AFTER_S = 8;
const WATER_TOP = 1.35; // in decks above Deck 2's floor
const END_AFTER_BOAT_S = 2.2;

interface Geometry {
  left: number;
  right: number;
  keel: number;
  deckGap: number;
  deckY(i: number): number;
}

function geometry(width: number, height: number): Geometry {
  const { cx, cy, room } = stageCentre(width, height);
  const length = Math.min(width * 0.86, room * 1.9);
  const deckGap = Math.min(34, room / 9);
  const keel = cy + deckGap * 3.4;
  return {
    left: cx - length / 2,
    right: cx + length / 2,
    keel,
    deckGap,
    deckY: (i) => keel - deckGap * (i + 1.2),
  };
}

function drawShip(g: CanvasRenderingContext2D, geo: Geometry, water: number, light: number, boat: number) {
  const { left, right, keel, deckGap } = geo;
  const top = geo.deckY(DECKS.length - 1);
  const waterY = keel - deckGap * (1.2 + water);
  // hull outline: bow to the right
  g.lineWidth = 1.4;
  g.strokeStyle = COLOR.glass;
  g.beginPath();
  g.moveTo(left, top - deckGap * 0.4);
  g.lineTo(left + 10, keel - deckGap * 0.6);
  g.quadraticCurveTo(left + 30, keel, left + 80, keel);
  g.lineTo(right - 120, keel);
  g.quadraticCurveTo(right - 30, keel - 4, right, top + deckGap * 0.2);
  g.stroke();
  // superstructure and funnel
  g.strokeRect(left + 60, top - deckGap * 1.6, right - left - 200, deckGap * 1.2);
  g.beginPath();
  g.moveTo(left + 120, top - deckGap * 1.6);
  g.lineTo(left + 132, top - deckGap * 2.8);
  g.lineTo(left + 172, top - deckGap * 2.8);
  g.lineTo(left + 180, top - deckGap * 1.6);
  g.stroke();
  // decks, with labels
  g.font = `10px ${FONT_MONO}`;
  g.textAlign = "right";
  DECKS.forEach((deck, i) => {
    const y = geo.deckY(i);
    const flooded = y > waterY;
    g.strokeStyle = flooded ? "rgba(169, 188, 203, 0.25)" : "rgba(169, 188, 203, 0.65)";
    g.beginPath();
    g.moveTo(left + 14, y);
    g.lineTo(right - 24, y);
    g.stroke();
    g.fillStyle = flooded ? "rgba(154, 166, 182, 0.35)" : COLOR.dim;
    g.fillText(`DECK ${deck}`, left - 6, y + 3);
  });
  // frames along the keel
  g.strokeStyle = "rgba(169, 188, 203, 0.25)";
  for (let x = left + 60; x < right - 60; x += 28) {
    g.beginPath();
    g.moveTo(x, keel - 4);
    g.lineTo(x, keel);
    g.stroke();
  }
  // the stairwell aft
  const stairX = left + 70;
  g.strokeStyle = "rgba(240, 180, 100, 0.35)";
  g.beginPath();
  g.moveTo(stairX, geo.deckY(0));
  g.lineTo(stairX, geo.deckY(DECKS.length - 1));
  g.stroke();
  // the sea, inside and outside
  g.fillStyle = "rgba(13, 26, 42, 0.86)";
  g.fillRect(0, waterY, g.canvas.width, g.canvas.height);
  g.strokeStyle = "rgba(169, 155, 255, 0.7)";
  g.beginPath();
  const span = right - left + 200;
  for (let x = left - 100; x <= left - 100 + span; x += 6) {
    const y = waterY + Math.sin(x * 0.05 + water * 9) * 2.2;
    if (x === left - 100) g.moveTo(x, y);
    else g.lineTo(x, y);
  }
  g.stroke();
  // the light climbing
  const lightY = geo.deckY(0) - (geo.deckY(0) - geo.deckY(DECKS.length - 1)) * (light / (DECKS.length - 1));
  const glow = g.createRadialGradient(stairX, lightY - 6, 0, stairX, lightY - 6, 22);
  glow.addColorStop(0, "rgba(240, 180, 100, 0.95)");
  glow.addColorStop(1, "rgba(240, 180, 100, 0)");
  g.fillStyle = glow;
  g.fillRect(stairX - 24, lightY - 30, 48, 48);
  // the lifeboat lowered from the boat deck
  if (boat > 0) {
    const davitY = geo.deckY(DECKS.length - 1);
    const boatY = davitY + (waterY - davitY - 6) * Math.min(1, boat);
    g.strokeStyle = COLOR.glass;
    g.beginPath();
    g.moveTo(stairX + 40, davitY);
    g.lineTo(stairX + 40, boatY);
    g.stroke();
    g.fillStyle = COLOR.amber;
    g.beginPath();
    g.roundRect(stairX + 22, boatY - 6, 36, 10, 5);
    g.fill();
  }
}

export function play(ctx: ActSceneContext): ActSceneHandle {
  const hold = holdButton(ctx.controls, "ขึ้นไปชั้นบน (กดค้าง)");
  let light = 0;
  let water = 0;
  let boatAt = -1;
  let completed = false;
  let stageHeld = false;
  ctx.sfx("water");

  const { scene } = stageCanvas(
    ctx.stage,
    (g, frame) => {
      const { width, height, t, dt } = frame;
      const top = DECKS.length - 1;
      const climbing = hold.held() || stageHeld || (t > AUTO_CLIMB_AFTER_S && hold.idleFor(performance.now()) > 3);
      if (light < top && climbing) light = Math.min(top, light + dt / CLIMB_S);
      water = Math.min(WATER_TOP, water + dt * 0.09);
      if (light >= top && boatAt < 0) {
        boatAt = t;
        hold.el.disabled = true;
      }
      if (!completed && boatAt >= 0 && t - boatAt > END_AFTER_BOAT_S) {
        completed = true;
        ctx.complete();
      }
      g.fillStyle = COLOR.night;
      g.fillRect(0, 0, width, height);
      drawShip(g, geometry(width, height), water, light, boatAt < 0 ? 0 : (t - boatAt) / 1.6);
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
    g.fillStyle = COLOR.night;
    g.fillRect(0, 0, width, height);
    drawShip(g, geometry(width, height), WATER_TOP, DECKS.length - 1, 1);
  });
}
