// Page adapter of the act cutscene (components/hizumi/ActCutscene.astro) on the shared runner. The
// rules (once per day since 06:00, ?resume=1 and back/forward never play, ?cutscene=replay forces)
// are the shared core's; what is Hizumi's: the played key hzm:cutscene:played:<act>, the scene per
// act (imported only when it will play), the console's motion switch counting as reduced motion,
// and focus returning to the chapter title.
import { createCutsceneRunner } from "../../_shared/cutscene/runner";
import { motionAllowed } from "../settings-core";
import { SFX_EVENT, type ActSceneContext, type ActSceneModule, type SfxName } from "./kit";

const COVER = "hz-cutscene-pending";
const SCENE_LOAD_BUDGET_MS = 3000;

declare global {
  interface Window {
    __hzCutsceneNav?: { path?: string; search?: string; traverse?: boolean; hold?(ms: number): void };
  }
}

const LOADERS: Record<number, () => Promise<ActSceneModule>> = {
  1: () => import("./act1-pa"),
  2: () => import("./act2-call"),
  3: () => import("./act3-sand"),
  4: () => import("./act4-waterline"),
};

const store = (() => {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
})();

export function setupActCutscene(): void {
  const root = document.documentElement;
  const uncover = () => root.classList.remove(COVER);
  const dialog = document.querySelector<HTMLDialogElement>("dialog.hz-cutscene");
  const stage = dialog?.querySelector<HTMLElement>("[data-cutscene-stage]");
  const controls = dialog?.querySelector<HTMLElement>("[data-cutscene-controls]");
  const skipButton = dialog?.querySelector<HTMLElement>("[data-cutscene-skip]");
  const startButton = dialog?.querySelector<HTMLElement>("[data-cutscene-start]");
  const act = Number(dialog?.dataset.act);
  const load = LOADERS[act];
  if (!dialog || !stage || !controls || !skipButton || !startButton || !load) {
    uncover();
    return;
  }
  const prompt = dialog.querySelector<HTMLElement>("[data-cutscene-prompt]");
  const nav = window.__hzCutsceneNav;
  const search = nav?.path === location.pathname && nav.search !== undefined ? nav.search : location.search;

  const context = (complete: () => void): ActSceneContext => ({
    stage,
    controls,
    prompt,
    complete,
    sfx: (name: SfxName) => window.dispatchEvent(new CustomEvent<SfxName>(SFX_EVENT, { detail: name })),
  });
  const clear = () => {
    controls.replaceChildren();
    stage.replaceChildren();
  };

  const runner = createCutsceneRunner<ActSceneModule>({
    dialog,
    skipButton,
    startButton,
    playedKey: `hzm:cutscene:played:${act}`,
    loadScene: () => {
      nav?.hold?.(SCENE_LOAD_BUDGET_MS);
      return load();
    },
    play(scene, run) {
      const handle = scene.play(context(run.complete));
      return {
        pause: () => handle.pause(),
        dispose: () => {
          try {
            handle.dispose();
          } finally {
            clear();
          }
        },
      };
    },
    still(run) {
      let cleanup: (() => void) | null = null;
      let cancelled = false;
      load().then(
        (scene) => {
          if (!cancelled) cleanup = scene.still(context(run.complete));
        },
        (error: unknown) => console.warn("[hizumi cutscene] the still could not load", error),
      );
      return () => {
        cancelled = true;
        cleanup?.();
        clear();
      };
    },
    focusAfterClose: () => {
      const title = document.querySelector<HTMLElement>(".hz-chapter-title") ?? document.getElementById("hz-main");
      if (title && !title.hasAttribute("tabindex")) title.setAttribute("tabindex", "-1");
      return title;
    },
    hasEntry: true,
    traversal: nav?.traverse === true,
    dev: import.meta.env.DEV,
    search,
    cover: { isActive: () => root.classList.contains(COVER), lift: uncover },
    reducedMotion: () => !motionAllowed(store, window.matchMedia("(prefers-reduced-motion: reduce)").matches),
    label: "hizumi cutscene",
  });
  dialog.addEventListener("close", clear);
  runner.start();
}
