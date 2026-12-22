// What the library and the page do to each other (theme-overhaul-spec, section 3.1, M1 to M12): the card
// the reader looks at brightens its volume and its medallion, the buttons in the scene windows pull a
// volume from the ledge and open the great book, and a picked story sends a spark to its card. The
// scene owns the picture; everything on the page goes through the kit's output channel and its limits.

import { canBurst } from "../library-book";
import { createOutput } from "../world/output";
import type { Bus, CardInfo, PageModel } from "../world/types";

interface Place {
  x: number;
  y: number;
}

export interface HallActions {
  /** The ledge was tapped there (viewport CSS px); false when the tap was for something else. */
  tapStage(at: Place | null): boolean;
  /** Leaves fly up from a volume on the ledge. */
  leaveVolume(volume: number, count: number): void;
  wave(side: -1 | 1): void;
  /** The great book lets its leaves go; false when the tap was for something else. */
  openBook(at: Place | null): boolean;
  turnLeaf(): void;
  /** A spark flies from a volume to a place on the page. */
  comet(volume: number, to: Place, land: () => void): void;
  /** A burnt leaf's spark flies up to a medallion. */
  sendStar(slot: number, land: () => void): void;
}

export interface HallPlay {
  /** Place on the ledge of the volume whose card the reader looks at, or -1. */
  readonly attendedVolume: number;
  /** The volume that stands out of the row now, or -1. */
  pulled(t: number): number;
  /** How bright a medallion should be. */
  medal(slot: number, t: number): number;
  /** How bright the book of the nth coming story on the table should be. */
  coming(index: number): number;
  /** The reader tapped a medallion: its story is named and shown. False for the plain ones. */
  visit(slot: number, x: number, y: number): boolean;
  step(t: number, dt: number, scroll: number): void;
  /** The scene stands still: nothing on the page stays half lit. */
  rest(): void;
  dispose(): void;
}

/** Stories take the medallions from the second on, in the order of the shelf. */
const FIRST_MEDAL = 1;
const PULL_S = 2.6;
const FLARE_S = 1.6;
const STAR_AFTER_S = 5.5;
/** Each write to the page's root restyles it, and the steps between are too small to see. */
const ROOT_EVERY_S = 0.5;

export function createHallPlay(page: PageModel, bus: Bus, volumes: number, act: HallActions): HallPlay {
  const out = createOutput({ key: "pages-stars", page, bus });
  const flares = new Map<string, number>();
  let attended: string | null = null;
  let pull: { slug: string; until: number } | null = null;
  let stars: { slug: string; at: number }[] = [];
  let burstAt = -Infinity;
  let rootAt = -Infinity;
  let now = 0;

  const cards = () => page.getSnapshot().cards;
  const cardOf = (slug: string | null) => cards().find((card) => card.slug === slug);
  const slotOf = (slug: string) => FIRST_MEDAL + cards().findIndex((card) => card.slug === slug);
  /** The stories whose volumes stand on the ledge, from the left. */
  const shelved = () => cards().filter((card) => card.kind !== "upcoming").slice(0, volumes);
  const volumeOf = (slug: string | null) => shelved().findIndex((card) => card.slug === slug);
  /** The story the reader left off in, or the first one not begun. */
  const current = (): CardInfo | undefined => {
    const open = shelved().filter((card) => card.kind === "open");
    return open.find((card) => !card.finished && (card.read ?? 0) > 0) ?? open.find((card) => !card.finished) ?? open[0];
  };

  const attend = (slug: string | null) => {
    if (slug === attended) return;
    if (attended) out.card(attended, { "w-glow": 0 });
    attended = slug;
    const card = cardOf(slug);
    if (!slug || !card) return;
    flares.set(slug, now);
    out.card(slug, { "w-glow": 1, "w-lx": 0.5, "w-ly": -0.2 });
    out.beat(slug, "pull");
  };
  attend(bus.last("hub:attention")?.slug ?? null);

  const offs = [
    bus.on("hub:attention", ({ slug }) => attend(slug)),
    bus.on("hub:press", ({ slug }) => flares.set(slug, now + 0.05)),
    bus.on("hub:pick", ({ slug }) => {
      const card = cardOf(slug);
      if (!slug || !card) return;
      pull = { slug, until: now + PULL_S };
      act.comet(volumeOf(slug), { x: card.rect.x + card.rect.w / 2, y: card.rect.y + 6 }, () => {
        flares.set(slug, now);
        out.beat(slug, "star");
      });
    }),
    bus.on("hub:stage", ({ window: name, action, x, y }) => {
      const at = x === undefined || y === undefined ? null : { x, y };
      if (name === "stage") {
        if (action !== "tap") return act.wave(action === "left" ? -1 : 1);
        if (!act.tapStage(at)) return;
        const slug = current()?.slug;
        if (!slug) return;
        pull = { slug, until: now + PULL_S };
        act.leaveVolume(volumeOf(slug), 3);
        stars.push({ slug, at: now + STAR_AFTER_S });
        return;
      }
      if (action !== "tap") return act.turnLeaf();
      if (canBurst(now, burstAt) && act.openBook(at)) burstAt = now;
    }),
  ];

  const level = (card: CardInfo): number => {
    if (card.kind !== "open") return 0.8;
    return card.finished ? 2.2 : 1.15 + 0.9 * (card.read ?? 0);
  };

  return {
    get attendedVolume() {
      return attended === null ? -1 : volumeOf(attended);
    },
    pulled: (t) => (pull && t < pull.until ? volumeOf(pull.slug) : -1),
    medal(slot, t) {
      const card = cards()[slot - FIRST_MEDAL];
      if (!card) return 0.6;
      const age = t - (flares.get(card.slug) ?? -Infinity);
      const flare = age >= 0 && age < FLARE_S ? 2.6 * Math.sin((Math.PI * age) / FLARE_S) ** 0.7 : 0;
      return level(card) + (card.slug === attended ? 2.4 : 0) + flare;
    },
    coming(index) {
      const looked = cards().filter((card) => card.kind === "upcoming").findIndex((card) => card.slug === attended);
      if (looked < 0) return 1;
      return looked === index ? 2.5 : 0.35;
    },
    visit(slot, x, y) {
      const card = cards()[slot - FIRST_MEDAL];
      if (!card) return false;
      flares.set(card.slug, now);
      out.label(card.slug, { x, y: y + 26, plane: "sky" });
      out.focusCard(card.slug);
      return true;
    },
    step(t, _dt, scroll) {
      now = t;
      const due = stars.filter((entry) => t >= entry.at);
      if (due.length > 0) {
        stars = stars.filter((entry) => t < entry.at);
        for (const { slug } of due) {
          act.sendStar(slotOf(slug), () => {
            flares.set(slug, now);
            out.beat(slug, "star");
          });
        }
      }
      if (t - rootAt < ROOT_EVERY_S) return;
      rootAt = t;
      // The title's highlight follows the armillary's warm side; ribbons breathe with the great book.
      if (scroll < 400) out.root({ "w-light-x": 0.82 + 0.04 * Math.sin(t * 0.4), "w-light": 0.6 + 0.08 * Math.sin(t * 1.7) });
      out.root({ "w-breath": 0.5 + 0.4 * Math.sin(t * 1.1) });
    },
    rest() {
      pull = null;
      stars = [];
      flares.clear();
      if (attended) out.card(attended, { "w-glow": 0 });
    },
    dispose() {
      for (const off of offs) off();
      out.dispose();
    },
  };
}
