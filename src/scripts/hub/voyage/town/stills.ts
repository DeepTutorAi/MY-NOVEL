// The town as still pictures, for small screens, for readers who keep the page still and where the live scene cannot run.
// They follow the same tour through the same hours; a page that stands still keeps the picture it opened with.

import { PLACE_CODE } from "./places";
import { momentAt, PLACES, slotAt, STAY_S, tourAt, type Moment, type PlaceKey } from "./town-core";

const ART = `${import.meta.env.BASE_URL.replace(/\/?$/, "/")}assets/hub/voyage/town/stills/`;

/** Where the eye should rest when a tall window shows only a part of the picture, in percent of its width. */
const FOCUS: Record<PlaceKey, number> = {
  bridge: 38, roofs: 38, quay: 40, square: 58, rink: 62, stop: 32, tram: 46, bakery: 64, room: 50, harbour: 60, hill: 34, clock: 66, house: 56, toys: 50, soup: 64, station: 57,
};

/** The old picture leaves once the new one has covered it; the fade itself is in XmasBackground.astro. */
const FADE_MS = 2600;

/** Night has two pictures, because the town after eleven is another one. */
export const stillOf = (place: PlaceKey, m: Moment): string => `${place}-${m.when === "night" && (m.hour >= 23 || m.hour < 6) ? "late" : m.when}.png`;

export interface Stills {
  readonly frame: HTMLElement;
  /** Looks again whether another picture is due, for example after the theme was opened anew. */
  check(): void;
  stop(): void;
}

export interface StillsNeeds {
  /** False while something else fills the window; nothing is fetched then. */
  wanted(): boolean;
  /** True for a reader who keeps the page still: the first picture stays. */
  calm(): boolean;
}

/** Shows the pictures inside `frame`, one after another as the tour goes on. */
export function startStills(frame: HTMLElement, needs: StillsNeeds): Stills {
  const open = PLACES.filter((place) => PLACE_CODE[place]);
  let shown = "";
  let timer = 0;
  let ended = false;

  const put = async (place: PlaceKey, name: string) => {
    const picture = new Image();
    picture.alt = "";
    picture.src = ART + name;
    picture.style.objectPosition = `${FOCUS[place]}% 88%`;
    await picture.decode();
    if (ended || name === shown || !needs.wanted()) return;
    shown = name;
    const before = [...frame.children];
    frame.append(picture);
    // The style of the first moment has to exist before it can change.
    void picture.offsetWidth;
    picture.dataset.shown = "";
    setTimeout(() => before.forEach((old) => old.remove()), FADE_MS);
  };

  const stop = () => {
    ended = true;
    clearTimeout(timer);
    document.removeEventListener("visibilitychange", check);
    frame.replaceChildren();
  };

  const check = () => {
    clearTimeout(timer);
    if (ended) return;
    if (!frame.isConnected) return stop();
    const m = momentAt(Date.now());
    const slot = slotAt(m.t);
    timer = window.setTimeout(check, Math.max(1, (slot + 1) * STAY_S - m.t) * 1000);
    // While something else fills the window the picture grows old; the next one shows the town as it is by then.
    if (!needs.wanted()) shown = "";
    else if (!document.hidden && (shown === "" || !needs.calm())) next(slot, m);
  };

  const next = (slot: number, m: Moment) => {
    const place = tourAt(slot, open);
    const name = stillOf(place, m);
    // Offline or missing: the picture before it, or the plain sky, stays.
    if (name !== shown) put(place, name).catch(() => {});
  };
  document.addEventListener("visibilitychange", check);
  check();

  return { frame, check, stop };
}
