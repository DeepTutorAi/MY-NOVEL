// The painted rooms as still pictures, for small screens, for readers who keep the page still and where the live scene
// cannot run: one for each room and one of the open country, which change as the page scrolls. The first lies in the
// style sheet (FusumaBackground.astro); the others are fetched when the reader comes to them.

import { on } from "../world/bus";
import { stillAt, walkAt } from "./rooms-core";

const ART = `${import.meta.env.BASE_URL.replace(/\/?$/, "/")}assets/hub/voyage/fusuma/`;
/** Windows that are taller than wide have pictures of their own. */
const TALL = "(max-aspect-ratio: 4/5)";
/** The old picture leaves once the new one has covered it; the fade itself is in FusumaBackground.astro. */
const FADE_MS = 1100;

export interface RoomsStills {
  readonly frame: HTMLElement;
  /** Looks again which picture is due, for example after the theme was opened anew. */
  check(): void;
  stop(): void;
}

/** `wanted` is false while something else fills the window; nothing is fetched then. */
export function startStills(frame: HTMLElement, wanted: () => boolean): RoomsStills {
  const sky = frame.parentElement;
  const tall = matchMedia(TALL);
  const life = new AbortController();
  let shown = "";
  let mid = 0;
  let waiting = 0;

  const measure = () => {
    const strip = document.querySelector('[data-hub-window="mid"]')?.getBoundingClientRect();
    mid = strip ? strip.top + scrollY + strip.height / 2 : 0;
  };

  const place = () => {
    const h = innerHeight;
    return stillAt(walkAt(scrollY, { w: innerWidth, h, range: Math.max(1, document.documentElement.scrollHeight - h), mid, ground: 0, bar: 0 }));
  };

  const leave = (pictures: readonly Element[]) => setTimeout(() => pictures.forEach((old) => old.remove()), FADE_MS);

  const put = async (name: string, at: number) => {
    const picture = new Image();
    picture.alt = "";
    picture.dataset.place = String(at);
    picture.src = ART + name;
    await picture.decode();
    if (life.signal.aborted || name !== shown) return;
    const before = [...frame.children];
    frame.append(picture);
    // The style of the first moment has to exist before it can change.
    void picture.offsetWidth;
    picture.dataset.shown = "";
    leave(before);
  };

  const look = () => {
    waiting = 0;
    if (life.signal.aborted) return;
    if (!frame.isConnected) return stop();
    if (!wanted()) {
      shown = "";
      frame.replaceChildren();
      if (sky && !sky.querySelector("canvas[data-voyage]")) delete sky.dataset.room;
      return;
    }
    const at = place();
    if (sky) sky.dataset.room = String(at);
    const name = `still-${tall.matches ? "tall" : "wide"}-${at}.avif`;
    if (name === shown) return;
    shown = name;
    if (at === 0) {
      const before = [...frame.children] as HTMLElement[];
      for (const old of before) delete old.dataset.shown;
      leave(before);
      return;
    }
    // Offline or missing: the picture before it stays, and this one is asked for again when the reader comes back to its place.
    put(name, at).catch(() => {});
  };
  const soon = () => {
    waiting ||= requestAnimationFrame(look);
  };
  const check = () => {
    measure();
    soon();
  };
  const offLayout = on("hub:layout", check);

  function stop() {
    life.abort();
    offLayout();
    cancelAnimationFrame(waiting);
    frame.replaceChildren();
  }

  const listen = { signal: life.signal, passive: true };
  addEventListener("scroll", soon, listen);
  addEventListener("resize", check, listen);
  tall.addEventListener("change", check, listen);
  check();
  return { frame, check, stop };
}
