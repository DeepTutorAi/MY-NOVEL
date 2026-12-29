// The live scene of the December town (theme key `xmas`): a window into a small pixel town that runs on Thai time. It asks
// nothing of the reader; the view only leans a little with the pointer.

import type { BindOptions, HubSceneHandle } from "../../world/types";
import { createStageHost, StageError } from "../host";
import { loadArt } from "./art";
import { PLACE_CODE } from "./places";
import { createTour, type Tour } from "./tour";
import { PLACES, type PlaceKey } from "./town-core";
import { createTownRenderer, type TownRenderer } from "./town-renderer";

const ART = `${import.meta.env.BASE_URL.replace(/\/?$/, "/")}assets/hub/voyage/town/`;
/** Canvas pixels at most; beyond that one canvas pixel covers two or more whole screen pixels. */
const MAX_PIXELS = 3.2e6;
/** Pace while only the town moves, and how long the full pace lasts after the pointer moved. */
const REST_MS = 33;
const AWAKE_MS = 1200;
/** A place that cannot be loaded is most often a moment without network: the tour looks elsewhere after PAUSE_S and asks for it again after AWAY_S. */
const PAUSE_S = 10;
const AWAY_S = 600;

export function mount(root: HTMLElement, _options?: BindOptions): HubSceneHandle | null {
  const host = createStageHost(root);
  root.append(host.canvas);
  const aim = { x: 0, y: 0 };
  const eye = { x: 0, y: 0 };
  let movedAt = 0;
  addEventListener(
    "pointermove",
    (event) => {
      aim.x = (event.clientX / innerWidth) * 2 - 1;
      aim.y = (event.clientY / innerHeight) * 2 - 1;
      movedAt = performance.now();
    },
    host.listen,
  );

  /** When a place was last found missing, in seconds of the page's own clock. */
  const missing = new Map<PlaceKey, number>();
  const away = (place: PlaceKey) => {
    const gone = performance.now() / 1000 - (missing.get(place) ?? Number.NEGATIVE_INFINITY);
    return gone > PAUSE_S && gone < AWAY_S;
  };
  const open = () => PLACES.filter((place) => PLACE_CODE[place] && !away(place));

  return host.open({
    key: "xmas",
    flag: "__xmasBgInitialized",
    stepKey: "piichan-novels:town-step",
    ratio(w, h) {
      const screen = devicePixelRatio || 1;
      let share = 1;
      while ((w * h * screen * screen) / (share * share) > MAX_PIXELS) share++;
      return screen / share;
    },
    layout() {},
    dispose() {
      delete root.dataset.townPlace;
    },
    restMs: () => (performance.now() - movedAt < AWAKE_MS ? 0 : REST_MS),
    async build(gpu, signal) {
      const now = () => Date.now() / 1000;
      const fetchPlace = async (town: TownRenderer, key: PlaceKey) => {
        const code = PLACE_CODE[key];
        if (!code) throw new Error(`the town has no place "${key}"`);
        const [{ place }, art] = await Promise.all([code(), loadArt(`${ART}${key}.bin`, signal)]);
        if (!signal.aborted) await town.open(key, place, art);
      };
      let town: TownRenderer | null = null;
      const underWay = new Set<PlaceKey>();
      const tour: Tour = createTour(now(), {
        open,
        ready: (place) => town?.has(place) ?? false,
        fetch(place) {
          if (!town || underWay.has(place)) return;
          underWay.add(place);
          fetchPlace(town, place)
            .catch((error: unknown) => {
              if (signal.aborted) return;
              console.error(error);
              missing.set(place, performance.now() / 1000);
            })
            .finally(() => underWay.delete(place));
        },
        settle: (...places) => town?.keep(...places),
      });
      const shared = await loadArt(`${ART}common.bin`, signal).catch((error: unknown) => {
        throw new StageError("plates", error);
      });
      const made = await createTownRenderer(gpu, shared).catch((error: unknown) => {
        throw new StageError("shader", error);
      });
      await fetchPlace(made, tour.first).catch((error: unknown) => {
        throw new StageError("plates", error);
      });
      town = made;
      return {
        resize: (width, height) => made.resize(width, height, width / root.clientWidth),
        draw(dt) {
          const lean = 1 - Math.exp(-dt * 3);
          eye.x += (aim.x - eye.x) * lean;
          eye.y += (aim.y - eye.y) * lean;
          const t = now();
          const scene = tour.at(t);
          root.dataset.townPlace = scene.place;
          made.draw(t * 1000, scene, eye);
          return true;
        },
        gpuMs: () => null,
        dispose: () => gpu.dispose(),
      };
    },
  });
}
