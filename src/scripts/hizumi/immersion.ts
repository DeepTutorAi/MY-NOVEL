// The immersive mode ("โหมดดื่มด่ำ", plan phase 2 P2b): opt-in from the console, off by default, and
// never under reduced motion or with the console's motion switch off. Body text never moves.
//
// - Hull impacts: a short vibration, where the device supports it, when an on-board paragraph that
//   strikes the hull reaches the reading line (at most one every ten seconds).
// - The list: on board before dawn on Day 5 the background, never the text, tilts a few degrees.
// - Lines lost: a paragraph where a call or a signal drops cuts the sound for a moment (audio.ts).
// - Lights out, the reading interaction of this novel: through the night of Day 4 the background goes
//   dark and the ship's low-location lighting runs down the left edge of the column. Its chevrons
//   take a charge as the reading line passes them and fade slowly after, like photoluminescent
//   paint: a glowing trail of where the reader has been, pointing on.
// The spatial sound (pan by frame, muffled by deck) is in audio.ts on the same switch.
import type { GuideData } from "../../data/hizumi/guide";
import { createScene } from "../_shared/scene-runtime";
import { COMMS_WORDS, IMPACT_WORDS, afterglow, impactPattern, listAngle, mentionsAny } from "./guide-core";
import { COMMS_EVENT, SCENE_EVENT, type SceneChange } from "./scene-events";
import { SETTINGS_EVENT, motionAllowed, readSwitch, type SettingsChange } from "./settings-core";

const store = (() => {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
})();

const IMPACT_GAP_MS = 10_000;
const COMMS_GAP_MS = 20_000;
const CHEVRON_STEP = 46;
const READING_LINE = 0.35;

export function setupImmersion(): void {
  const article = document.querySelector<HTMLElement>("article.hz-chapter");
  const backdrop = document.querySelector<HTMLElement>("[data-hz-backdrop]");
  const canvas = document.querySelector<HTMLCanvasElement>("[data-hz-lll]");
  if (!article) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const blackout = new Set<number>(
    (() => {
      try {
        return (JSON.parse(document.getElementById("hz-guide-data")?.textContent ?? "{}") as Partial<GuideData>).blackout ?? [];
      } catch {
        return [];
      }
    })(),
  );
  const scenes = Array.from(article.querySelectorAll<HTMLElement>("section.hz-scene"));
  const allowed = () => readSwitch(store, "immersive") && motionAllowed(store, reduce.matches);
  let active = allowed();
  let scene: SceneChange | null = null;

  // ── impacts and lost lines ──
  const paragraphs = Array.from(article.querySelectorAll<HTMLElement>("section.hz-scene > p"));
  const impacts = new Set(
    paragraphs.filter((p) => {
      const track = p.parentElement?.dataset.track;
      return (track === "a" || track === "c") && mentionsAny(p.textContent ?? "", IMPACT_WORDS);
    }),
  );
  const comms = new Set(paragraphs.filter((p) => mentionsAny(p.textContent ?? "", COMMS_WORDS)));
  let lastImpact = 0;
  let lastComms = 0;
  if ("IntersectionObserver" in window && (impacts.size > 0 || comms.size > 0)) {
    // A band one percent high at the reading line.
    const line = new IntersectionObserver(
      (entries) => {
        if (!active) return;
        const now = Date.now();
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const p = entry.target as HTMLElement;
          if (impacts.has(p) && now - lastImpact > IMPACT_GAP_MS && typeof navigator.vibrate === "function") {
            lastImpact = now;
            const runaway = p.parentElement?.dataset.runaway;
            navigator.vibrate(impactPattern(runaway && runaway !== "cal" ? Number(runaway) : null));
          }
          if (comms.has(p) && now - lastComms > COMMS_GAP_MS) {
            lastComms = now;
            window.dispatchEvent(new CustomEvent(COMMS_EVENT));
          }
        }
      },
      { rootMargin: `-${READING_LINE * 100}% 0px -${(1 - READING_LINE) * 100 - 1}% 0px` },
    );
    new Set([...impacts, ...comms]).forEach((p) => line.observe(p));
  }

  // ── the list and the dark ──
  const tilt = () => {
    if (!backdrop) return;
    const angle = active && scene ? listAngle(scene.track, scene.day, scene.runaway) : 0;
    const radians = (angle * Math.PI) / 180;
    const ratio = Math.max(window.innerWidth / window.innerHeight, window.innerHeight / window.innerWidth);
    // Scaled just enough that the tilted picture still covers the corners.
    const scale = angle === 0 ? 1 : Math.cos(radians) + ratio * Math.sin(radians);
    backdrop.style.setProperty("--hz-list", `${angle}deg`);
    backdrop.style.setProperty("--hz-list-scale", scale.toFixed(3));
  };

  // ── low-location lighting ──
  let chevrons: { y: number; charge: number }[] = [];
  let strip = { left: 0, width: 0 };
  const measure = () => {
    chevrons = [];
    for (const index of blackout) {
      const section = scenes[index];
      if (!section) continue;
      const top = section.getBoundingClientRect().top + window.scrollY;
      for (let y = top + 28; y < top + section.offsetHeight - 20; y += CHEVRON_STEP) chevrons.push({ y, charge: 0 });
    }
    const column = article.getBoundingClientRect();
    const wide = column.left >= 44;
    strip = wide ? { left: column.left - 26, width: 16 } : { left: column.left + 3, width: 10 };
    if (canvas) {
      canvas.style.left = `${strip.left}px`;
      canvas.style.width = `${strip.width}px`;
    }
  };

  let lastLine: number | null = null;
  const draw = (ctx: CanvasRenderingContext2D, width: number, height: number, dt: number) => {
    ctx.clearRect(0, 0, width, height);
    const top = canvas?.getBoundingClientRect().top ?? 0;
    const line = window.scrollY + window.innerHeight * READING_LINE;
    // Everything the reading line swept over since the last frame takes a charge, however fast.
    const from = Math.min(lastLine ?? line, line) - CHEVRON_STEP / 2;
    const to = Math.max(lastLine ?? line, line) + CHEVRON_STEP / 2;
    lastLine = line;
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (const chevron of chevrons) {
      chevron.charge = chevron.y > from && chevron.y < to ? 1 : afterglow(chevron.charge, dt);
      const y = chevron.y - window.scrollY - top;
      if (y < -12 || y > height + 12) continue;
      const glow = chevron.charge;
      ctx.strokeStyle = `rgba(205, 236, 150, ${(0.12 + 0.82 * glow).toFixed(3)})`;
      ctx.shadowColor = "rgba(205, 236, 150, 0.9)";
      ctx.shadowBlur = 9 * glow;
      ctx.beginPath();
      ctx.moveTo(2, y - 4);
      ctx.lineTo(width / 2, y + 3);
      ctx.lineTo(width - 2, y - 4);
      ctx.stroke();
    }
  };

  const lll = canvas
    ? createScene({
        canvas,
        container: canvas,
        dprCap: 2,
        resize: () => undefined,
        render: (ctx, frame) => draw(ctx, frame.width, frame.height, frame.dt),
        reducedMotionFrame: (ctx, frame) => ctx.clearRect(0, 0, frame.width, frame.height),
      })
    : null;
  let lit = false;

  const dark = () => {
    const isDark = active && scene !== null && blackout.has(scene.index);
    document.documentElement.classList.toggle("hz-dark", isDark);
    if (!canvas || !lll) return;
    if (isDark && !lit) {
      canvas.hidden = false;
      measure();
      lll.start();
      lit = true;
    } else if (!isDark && lit) {
      lll.stop();
      canvas.hidden = true;
      lit = false;
    }
  };

  window.addEventListener(SCENE_EVENT, (event) => {
    scene = (event as CustomEvent<SceneChange>).detail;
    tilt();
    dark();
  });
  window.addEventListener("resize", () => {
    tilt();
    if (lit) measure();
  });
  window.addEventListener("reader-type-change", () => {
    if (lit) measure();
  });
  const apply = () => {
    active = allowed();
    document.documentElement.toggleAttribute("data-hz-immersive", active);
    tilt();
    dark();
  };
  window.addEventListener(SETTINGS_EVENT, (event) => {
    const name = (event as CustomEvent<SettingsChange>).detail.name;
    if (name === "immersive" || name === "motion") apply();
  });
  reduce.addEventListener("change", apply);
  apply();
}
