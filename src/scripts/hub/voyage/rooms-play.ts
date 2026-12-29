// What the painted rooms and the page do to each other (theme-overhaul-spec, section 3.4): the lamps burn up for the
// story the reader looks at, the buttons in the scene windows send light and petals over the leaf, and a story picked
// at random is shown by light on both sides of its card. The scene owns the picture; everything on the page goes
// through the kit's output channel.

import { createOutput } from "../world/output";
import type { Bus, CardInfo, PageModel, Rect } from "../world/types";

export interface Place {
  x: number;
  y: number;
}

export interface RoomsActions {
  /** Light runs over the leaf from this point of the window (CSS px), and what the season drops flies up there. */
  touch(at: Place): void;
  /** A draught to one side. */
  blow(side: -1 | 1, strength?: number): void;
}

export interface RoomsPlay {
  /** How much brighter than usual the lamps burn, 0..1. */
  flare(t: number): number;
  /** Colour of the story in the reader's eye, if there is one. */
  accent(): string | null;
  /** Share of the shelf that has been read, 0..1. */
  read(): number;
  /** `candle` is the light in the reader's hand, in shares of the window. */
  step(t: number, candle: Place): void;
  dispose(): void;
}

const FLARE_S = 2.6;
const PICK_S = 6;
/** Each write to the page's root restyles it, and the steps between are too small to see. */
const ROOT_EVERY_S = 1;

export function createRoomsPlay(page: PageModel, bus: Bus, act: RoomsActions): RoomsPlay {
  const out = createOutput({ key: "fusuma", page, bus });
  let attended: string | null = null;
  let picked: { slug: string; until: number } | null = null;
  let flaredAt = -Infinity;
  let rootAt = -Infinity;
  let now = 0;
  let pickTimer = 0;

  const cards = () => page.getSnapshot().cards;
  const cardOf = (slug: string | null) => cards().find((card) => card.slug === slug);

  const attend = (slug: string | null) => {
    if (slug === attended) return;
    if (attended && attended !== picked?.slug) out.card(attended, { "w-glow": 0 });
    attended = cardOf(slug) ? slug : null;
    if (attended) out.card(attended, { "w-glow": 0.8 });
  };
  attend(bus.last("hub:attention")?.slug ?? null);

  /** The middle of a strip where it is in the window now. */
  const middle = (strip: Rect): Place => {
    const { x, y, w, h } = page.toViewport(strip);
    return { x: x + w / 2, y: y + h / 2 };
  };
  /** Points on the walls left and right of a card, at the height of its picture. */
  const beside = (card: CardInfo): Place[] => {
    const { x, y, w } = page.toViewport(card.rect);
    const { h } = page.toViewport(card.media);
    return [x - 46, x + w + 46].filter((at) => at > 8 && at < innerWidth - 8).map((at) => ({ x: at, y: y + h / 2 }));
  };

  const offs = [
    bus.on("hub:attention", ({ slug }) => attend(slug)),
    bus.on("hub:press", ({ slug }) => {
      flaredAt = now;
      out.beat(slug, "gust");
      act.blow(now % 2 < 1 ? -1 : 1, 1.6);
    }),
    bus.on("hub:pick", ({ slug }) => {
      const card = cardOf(slug);
      if (!card) return;
      if (picked && picked.slug !== attended) out.card(picked.slug, { "w-glow": 0 });
      picked = { slug: card.slug, until: now + PICK_S };
      flaredAt = now;
      out.card(card.slug, { "w-glow": 1 });
      out.beat(card.slug, "gust");
      // The page brings the card into the window first.
      clearTimeout(pickTimer);
      pickTimer = window.setTimeout(() => {
        if (picked?.slug === card.slug) beside(card).forEach(act.touch);
      }, 700);
    }),
    bus.on("hub:stage", ({ window: name, action, x, y }) => {
      if (action !== "tap") return act.blow(action === "left" ? -1 : 1);
      act.touch(x === undefined || y === undefined ? middle(page.getSnapshot().windows[name]) : { x, y });
    }),
  ];

  return {
    flare(t) {
      const age = t - flaredAt;
      return Math.max(attended ? 0.55 : 0, picked ? 0.8 : 0, age >= 0 && age < FLARE_S ? 1 - age / FLARE_S : 0);
    },
    accent: () => cardOf(picked?.slug ?? attended)?.accent ?? null,
    read() {
      const shelf = cards().filter((card) => card.kind === "open");
      return shelf.length === 0 ? 0 : shelf.reduce((sum, card) => sum + (card.finished ? 1 : (card.read ?? 0)), 0) / shelf.length;
    },
    step(t, candle) {
      now = t;
      if (picked && t > picked.until) {
        if (attended !== picked.slug) out.card(picked.slug, { "w-glow": 0 });
        picked = null;
      }
      if (t - rootAt < ROOT_EVERY_S) return;
      rootAt = t;
      out.root({ "w-light-x": candle.x, "w-light-y": candle.y, "w-light": 0.5, "w-breath": 0.5 + 0.5 * Math.sin((2 * Math.PI * t) / 9) });
    },
    dispose() {
      clearTimeout(pickTimer);
      for (const off of offs) off();
      out.dispose();
    },
  };
}
