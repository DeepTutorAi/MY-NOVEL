// What the silk and the page do to each other (theme-overhaul-spec, section 3.3, M1 to M12): the figure of the
// story the reader looks at tightens and shines, the buttons in the scene windows send a wave up the strands
// or the shuttle across, and a story picked at random is fetched by all strands at once. The scene owns the
// picture; everything on the page goes through the kit's output channel and its limits.

import { createOutput } from "../world/output";
import type { Bus, CardInfo, PageModel } from "../world/types";

interface Place {
  x: number;
  y: number;
}

export interface SilkActions {
  /** The pool was tapped there (window css px), or called from the keyboard. */
  tapPool(at: Place | null): void;
  /** The falling silk is twisted to one side. */
  twist(side: -1 | 1): void;
  /** The shuttle crosses the cloth on that side; 0 lets the loom choose. */
  weave(side: -1 | 0 | 1): void;
  /** The strands of that story snap taut. */
  snap(card: CardInfo): void;
  /** All strands gather into a comet that flies to the card. */
  fetch(card: CardInfo, land: () => void): void;
}

export interface SilkPlay {
  /** The card the reader looks at, or null. */
  readonly attended: CardInfo | null;
  /** A shooting star has passed over the title. */
  glint(): void;
  step(t: number): void;
  /** The scene stands still: nothing on the page stays half lit. */
  rest(): void;
  dispose(): void;
}

/** Each write to the page's root restyles it, and the steps between are too small to see. */
const ROOT_EVERY_S = 0.5;

export function createSilkPlay(page: PageModel, bus: Bus, act: SilkActions): SilkPlay {
  const out = createOutput({ key: "constellation", page, bus });
  let attended: string | null = null;
  let rootAt = -Infinity;

  const cards = () => page.getSnapshot().cards;
  const cardOf = (slug: string | null) => cards().find((card) => card.slug === slug) ?? null;

  const attend = (slug: string | null) => {
    if (slug === attended) return;
    if (attended) out.card(attended, { "w-glow": 0 });
    attended = slug;
    const card = cardOf(slug);
    if (!slug || !card) return;
    // The light comes from the gutter its figure stands in.
    const left = card.rect.x + card.rect.w / 2 < page.getSnapshot().viewport.w / 2;
    out.card(slug, { "w-glow": 1, "w-lx": left ? -0.1 : 1.1, "w-ly": 0.4 });
    out.beat(slug, "tug");
  };
  attend(bus.last("hub:attention")?.slug ?? null);

  const offs = [
    bus.on("hub:attention", ({ slug }) => attend(slug)),
    bus.on("hub:press", ({ slug }) => {
      const card = cardOf(slug);
      if (card) act.snap(card);
    }),
    bus.on("hub:pick", ({ slug }) => {
      const card = cardOf(slug);
      if (slug && card) act.fetch(card, () => out.beat(slug, "resonance"));
    }),
    bus.on("hub:stage", ({ window: name, action, x, y }) => {
      const side = action === "left" ? -1 : 1;
      if (name === "mid") return act.weave(action === "tap" ? 0 : side);
      if (action !== "tap") return act.twist(side);
      act.tapPool(x === undefined || y === undefined ? null : { x, y });
      // The wave runs up behind the first row of cards.
      for (const card of cards().slice(0, 2)) out.beat(card.slug, "resonance");
    }),
  ];

  return {
    get attended() {
      return cardOf(attended);
    },
    glint: () => out.beat(null, "title-glint"),
    step(t) {
      if (t - rootAt < ROOT_EVERY_S) return;
      rootAt = t;
      out.root({ "w-light-x": 0.5, "w-light": 0.6 + 0.08 * Math.sin(t * 0.7), "w-breath": 0.5 + 0.4 * Math.sin(t * 0.9) });
    },
    rest() {
      if (attended) out.card(attended, { "w-glow": 0 });
    },
    dispose() {
      for (const off of offs) off();
      out.dispose();
    },
  };
}
