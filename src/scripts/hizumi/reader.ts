// Reading a Hizumi chapter or extra (layouts/hizumi/HizumiChapterLayout.astro).
//
// - Follows the scene at the reading line (35% of the viewport) and announces it (SCENE_EVENT): the
//   top bar shows the story day and the runaway clock, the backdrop changes place.
// - Saves the reader's place every 0.75 s of scrolling; ?resume=1 brings them back to that block.
// - Marks the entry finished near its end, and counts active reading time (any interaction, the
//   wheel and scrolling included, within the last minute, tab visible) toward the extras' signal.
// - Draws the scene rail on the right edge: one tick per scene, coloured by track.
// - Plays a seam's crossing once when it comes into view.
import { THRESHOLD_HOURS, runawayLabel } from "../../plugins/hizumi-scenes.mjs";
import {
  ACTIVE_WINDOW_MS,
  DONE_PROGRESS,
  addActiveSeconds,
  markDone,
  readEntry,
  saveEntry,
  secretThreshold,
} from "./progress-core";
import { ENTRY_DONE_EVENT, SCENE_EVENT, SEAM_EVENT, type SceneChange } from "./scene-events";
import { showToast } from "./toast";

const READING_LINE = 0.35;
const SAVE_EVERY_MS = 750;
const TICK_SECONDS = 5;

const store = (() => {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
})();

const excerptOf = (el: Element | undefined) => {
  const text = (el?.textContent ?? "").replace(/\s+/g, " ").trim();
  return text.length > 90 ? `${text.slice(0, 90)}…` : text;
};

const toRunaway = (value: string | undefined): number | null => (value && value !== "cal" ? Number(value) : null);

export function setupReader(): void {
  const article = document.querySelector<HTMLElement>("article.hz-chapter");
  if (!article) return;
  const id = article.dataset.entryId ?? "";
  const extra = article.dataset.kind === "extras";
  const chapter = extra ? undefined : Number(article.dataset.number);
  const label = article.dataset.label ?? "";
  const threshold = secretThreshold(Number(article.dataset.readingMinutes) || 30);
  const scenes = Array.from(article.querySelectorAll<HTMLElement>("section.hz-scene"));
  const blocks = Array.from(article.querySelectorAll<HTMLElement>("section.hz-scene > :not(header, .hz-wave)"));
  const rail = document.querySelector<HTMLElement>("[data-hz-scenerail]");
  const clockDay = document.querySelector<HTMLElement>("[data-hz-clock-day]");
  const clockRunaway = document.querySelector<HTMLElement>("[data-hz-clock-runaway]");
  const runawayBar = document.querySelector<HTMLElement>("[data-hz-runaway-bar]");
  document.body.classList.add("hz-reading");

  // ── the scene in view ──
  let currentScene = -1;
  const sceneAtLine = () => {
    const line = window.innerHeight * READING_LINE;
    let found = 0;
    for (let i = 0; i < scenes.length; i += 1) {
      if (scenes[i].getBoundingClientRect().top <= line) found = i;
      else break;
    }
    return found;
  };

  const announce = (index: number) => {
    const scene = scenes[index];
    if (!scene) return;
    const previous = scenes[currentScene];
    currentScene = index;
    const data = scene.dataset;
    const day = data.day ? Number(data.day) : undefined;
    const runaway = toRunaway(data.runaway);
    const detail: SceneChange = {
      index,
      track: data.track ?? "a",
      chapter,
      extra,
      day,
      time: data.clockTime,
      deck: data.deck,
      frame: data.frame,
      place: data.place,
      runaway,
      switchedFrom: previous && previous.dataset.track !== data.track ? previous.dataset.track : undefined,
      seam: data.seam,
    };
    document.body.dataset.hzTrack = detail.track;
    if (day) document.body.dataset.hzDay = String(day);
    if (clockDay) clockDay.textContent = day ? `DAY ${day}${detail.time ? ` · ${detail.time}` : ""}` : data.dateLabel ? "หลังจากนั้น" : "—";
    if (clockRunaway) clockRunaway.textContent = extra && !day ? "—" : runawayLabel(runaway);
    if (runawayBar) runawayBar.parentElement?.style.setProperty("--hz-runaway", String(Math.min(1, (runaway ?? 0) / THRESHOLD_HOURS)));
    rail?.querySelectorAll("i").forEach((tick, i) => tick.toggleAttribute("data-current", i === index));
    window.dispatchEvent(new CustomEvent<SceneChange>(SCENE_EVENT, { detail }));
  };

  // ── progress ──
  const ratio = () => {
    const rect = article.getBoundingClientRect();
    const scrollable = Math.max(1, rect.height - window.innerHeight * 0.6);
    return Math.min(1, Math.max(0, -rect.top + window.innerHeight * 0.4) / scrollable);
  };

  const blockAtLine = () => {
    const line = window.innerHeight * READING_LINE;
    let found = 0;
    for (let i = 0; i < blocks.length; i += 1) {
      if (blocks[i].getBoundingClientRect().top <= line) found = i;
      else break;
    }
    return found;
  };

  const hadProgress = readEntry(store, id) !== null;
  let lastSave = 0;
  let finished = false;
  // A locked extra has no visible text: nothing is read, so nothing is saved or timed.
  const readable = () => !document.body.classList.contains("hz-locked") && article.offsetHeight > 0;

  const save = (force = false) => {
    if (!readable()) return;
    const now = Date.now();
    const share = ratio();
    if (!force && now - lastSave < SAVE_EVERY_MS) return;
    if (share < 0.004 && !hadProgress) return;
    lastSave = now;
    const blockIndex = blockAtLine();
    const scene = scenes[currentScene]?.dataset;
    saveEntry(
      store,
      id,
      { progress: Number(share.toFixed(4)), blockIndex, sceneIndex: Math.max(0, currentScene), excerpt: excerptOf(blocks[blockIndex]), savedAt: now },
      { id, path: location.pathname, label, day: scene?.day ? Number(scene.day) : undefined, runaway: scene?.runaway },
    );
    if (!finished && share >= DONE_PROGRESS) {
      finished = true;
      if (markDone(store, id)) {
        window.dispatchEvent(new CustomEvent(ENTRY_DONE_EVENT, { detail: { id } }));
        const reveals = article.dataset.reveals;
        if (reveals) showToast("มีชื่อใหม่ในบัญชีรายชื่อ", `${reveals} เปิดอ่านได้ในหน้าตัวละครแล้ว`);
      }
    }
  };

  // ── scene rail ──
  const drawRail = () => {
    if (!rail) return;
    const top = article.getBoundingClientRect().top + window.scrollY;
    const height = Math.max(1, article.offsetHeight);
    rail.replaceChildren(
      ...scenes.map((scene, i) => {
        const tick = document.createElement("i");
        const at = (scene.getBoundingClientRect().top + window.scrollY - top) / height;
        tick.style.setProperty("--at", `${(at * 100).toFixed(2)}%`);
        tick.dataset.track = scene.dataset.track ?? "a";
        if (i === currentScene) tick.setAttribute("data-current", "");
        return tick;
      }),
    );
  };

  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      const index = sceneAtLine();
      if (index !== currentScene) announce(index);
      rail?.style.setProperty("--hz-read", ratio().toFixed(4));
      save();
    });
  };

  // ── resume ──
  const params = new URLSearchParams(location.search);
  if (params.get("resume") === "1") {
    const saved = readEntry(store, id);
    const target = saved ? blocks[Math.min(saved.blockIndex, blocks.length - 1)] : undefined;
    if (target) {
      if ("scrollRestoration" in history) history.scrollRestoration = "manual";
      const place = () => window.scrollTo({ top: target.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.3, behavior: "instant" });
      place();
      // Fonts and images can still move the block; correct a few times.
      let tries = 0;
      const correct = () => {
        tries += 1;
        place();
        if (tries < 4) window.setTimeout(correct, 250);
      };
      window.setTimeout(correct, 250);
      target.classList.add("hz-resume-flash");
      window.setTimeout(() => target.classList.remove("hz-resume-flash"), 3200);
    }
    params.delete("resume");
    const query = params.toString();
    history.replaceState(history.state, "", `${location.pathname}${query ? `?${query}` : ""}${location.hash}`);
  }

  // ── seams ──
  const seams = scenes.filter((scene) => scene.dataset.switch);
  if ("IntersectionObserver" in window && seams.length > 0) {
    const seen = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const scene = entry.target as HTMLElement;
          scene.classList.add("is-seen");
          seen.unobserve(scene);
          window.dispatchEvent(new CustomEvent(SEAM_EVENT, { detail: { from: scene.dataset.switch?.split("-")[0], to: scene.dataset.track, seam: scene.dataset.seam } }));
        }
      },
      { rootMargin: "0px 0px -20% 0px" },
    );
    seams.forEach((scene) => seen.observe(scene));
  } else {
    seams.forEach((scene) => scene.classList.add("is-seen"));
  }

  // ── active reading ──
  let lastActive = Date.now();
  const touch = () => {
    lastActive = Date.now();
  };
  for (const type of ["scroll", "wheel", "keydown", "pointermove", "pointerdown", "touchstart"] as const) {
    window.addEventListener(type, touch, { passive: true });
  }
  window.setInterval(() => {
    if (!readable() || document.visibilityState !== "visible" || Date.now() - lastActive > ACTIVE_WINDOW_MS) return;
    addActiveSeconds(store, id, TICK_SECONDS, threshold);
  }, TICK_SECONDS * 1000);

  // ── wire up ──
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", () => {
    drawRail();
    onScroll();
  });
  window.addEventListener("reader-type-change", () => {
    drawRail();
    onScroll();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") save(true);
  });
  window.addEventListener("pagehide", () => save(true));
  if (document.fonts?.ready) void document.fonts.ready.then(drawRail);
  drawRail();
  announce(sceneAtLine());
  rail?.style.setProperty("--hz-read", ratio().toFixed(4));
}
