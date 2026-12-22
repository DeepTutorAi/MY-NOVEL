// What the glass city and the page do to each other (theme-overhaul-spec, section 3.2, M1 to M12): the card
// the reader looks at turns its vane to the light and draws its figure in the windows, the buttons in the
// scene windows swing the mobile and call the capsule, a story picked at random runs down the lift's cables
// as a light. The voyage owns the picture; everything on the page goes through the kit's output channel.

import { createOutput } from "../world/output";
import type { Bus, CardInfo, PageModel } from "../world/types";

interface TowerActions {
  /** The mobile swings; `at` is where it was touched, null for the keyboard. */
  swing(at: { x: number; y: number } | null, side: -1 | 0 | 1): void;
  /** The bridge answers; `at` is where it was touched, null for the keyboard. */
  callCapsule(at: { x: number; y: number } | null): void;
  spin(slug: string): void;
  /** All vanes flash and a light runs down the cable to this height of the window. */
  flash(slug: string, y: number): void;
}

export interface TowerPlay {
  /** The story whose card the reader looks at, or one just picked. */
  readonly slug: string | null;
  /** Share of all open stories read so far, 0 to 1. */
  readonly read: number;
  /** How bright a coming story's building site burns against its rest. */
  site(index: number): number;
  /** A soft band of sunlight crosses the cards, not too often. */
  glint(t: number): void;
  step(t: number, ride: number): void;
  /** The scene stands still: nothing on the page stays half lit. */
  rest(): void;
  dispose(): void;
}

/** How long a picked story stays drawn, and how far apart two glints on the page are. */
const PICKED_S = 5.5;
const GLINT_EVERY_S = 2;
/** Each write to the page's root restyles it: the light on the cards changes in this many steps. */
const SKY_STEPS = 32;
const SITE = { rest: 1, on: 1.9, off: 0.42 };

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** How much daylight lies on the cards at a place of the ride: a little at dawn, most under the clouds, none at night. */
const daylight = (ride: number): number => (0.55 + 0.4 * smooth(0.02, 0.24, ride)) * (1 - smooth(0.42, 0.9, ride));

export function createTowerPlay(page: PageModel, bus: Bus, act: TowerActions): TowerPlay {
  const out = createOutput({ key: "skyglass", page, bus });
  let attended: string | null = null;
  let picked: { slug: string; until: number } | null = null;
  let glintAt = -Infinity;
  let sky = -1;
  let now = 0;
  let read = 0;

  const cards = () => page.getSnapshot().cards;
  const cardOf = (slug: string | null) => cards().find((card) => card.slug === slug);
  const coming = () => cards().filter((card) => card.kind === "upcoming");
  const count = () => {
    const open = cards().filter((card) => card.kind === "open");
    read = open.length === 0 ? 0 : open.reduce((sum, card: CardInfo) => sum + (card.finished ? 1 : Math.min(1, Math.max(0, card.read ?? 0))), 0) / open.length;
  };

  const attend = (slug: string | null) => {
    if (slug === attended) return;
    if (attended) out.card(attended, { "w-glow": 0 });
    attended = slug;
    if (slug && cardOf(slug)) out.card(slug, { "w-glow": 1 });
  };
  const glint = (t: number) => {
    if (t - glintAt < GLINT_EVERY_S) return;
    glintAt = t;
    out.beat(null, "glint");
  };
  count();
  attend(bus.last("hub:attention")?.slug ?? null);

  const offs = [
    bus.on("hub:attention", ({ slug }) => attend(slug)),
    bus.on("hub:press", ({ slug }) => act.spin(slug)),
    bus.on("hub:reading", count),
    bus.on("hub:layout", count),
    bus.on("hub:pick", ({ slug }) => {
      const card = cardOf(slug);
      if (!slug || !card) return;
      picked = { slug, until: now + PICKED_S };
      act.flash(slug, card.rect.y - window.scrollY + card.rect.h * 0.3);
      glint(now);
    }),
    bus.on("hub:stage", ({ window: name, action, x, y }) => {
      const at = x === undefined || y === undefined ? null : { x, y };
      if (name === "stage") return act.swing(at, action === "tap" ? 0 : action === "left" ? -1 : 1);
      act.callCapsule(at);
      glint(now);
    }),
  ];

  return {
    get slug() {
      return attended ?? picked?.slug ?? null;
    },
    get read() {
      return read;
    },
    site(index) {
      const looked = coming().findIndex((card) => card.slug === attended);
      if (looked < 0) return SITE.rest;
      return looked === index ? SITE.on : SITE.off;
    },
    glint,
    step(t, ride) {
      now = t;
      if (picked && t > picked.until) picked = null;
      const next = Math.round(daylight(ride) * SKY_STEPS) / SKY_STEPS;
      if (next === sky) return;
      sky = next;
      out.root({ "w-sky": sky, "w-sun": Math.round(94 - 40 * sky) });
    },
    rest() {
      picked = null;
    },
    dispose() {
      for (const off of offs) off();
      out.dispose();
    },
  };
}
