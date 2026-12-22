// What the garden and the page do to each other (theme-overhaul-spec, section 3.4): moths come to the card the reader
// looks at, its flower or its cocoon takes light, the buttons in the scene windows swing and hang lanterns, and a
// picked story draws moths. The scene owns the picture; everything on the page goes through the kit's output channel.

import { mayReland, perchLeaves } from "../mothlight-core";
import { createOutput } from "../world/output";
import type { Bus, CardInfo, PageModel } from "../world/types";

interface Place {
  x: number;
  y: number;
}

export interface GardenActions {
  /** Up to `count` moths leave for places on the page (viewport CSS px); `land` says whether the page took one. */
  send(count: number, to: (index: number) => Place | null, land: (index: number) => boolean): void;
  /** One comes back into the garden from there. */
  release(from: Place): void;
  /** A tap in the lantern's window: the place of the story whose flower was touched, else -1 and the lantern turns. */
  tapStage(at: Place | null): number;
  /** A tap under the bough: the place of the coming story whose cocoon was touched, else -1 and a lantern changes. */
  tapMid(at: Place | null): number;
  push(where: "stage" | "mid", side: -1 | 1): void;
  /** Where a story's flower or cocoon is on the screen, for its label. */
  spot(kind: "flower" | "cocoon", index: number): Place | null;
  startle(): void;
}

export interface GardenPlay {
  /** Light on the flower of the nth story of the shelf, and how far it stands open by itself, both 0..1. */
  flower(index: number, t: number): { light: number; open: number };
  /** Light in the cocoon of the nth coming story; 1 at rest. */
  cocoon(index: number, t: number): number;
  /** `speed` is the page's, in px per second; `lamp` is the strongest light on the screen, in shares of it. */
  step(t: number, speed: number, lamp: { x: number; y: number; power: number } | null): void;
  /** The scene stands still: nothing stays in the air or half lit. */
  rest(): void;
  dispose(): void;
}

/** How far the flower of a story stands open that is not read to its end, or that is still locked. */
const UNFINISHED = 0.9;
const LOCKED = 0.12;
const FLARE_S = 2.4;
const PICK_S = 6;
/** Moths look at a card for a moment before they come. */
const NOTICE_S = 0.22;
/** Each write to the page's root restyles it, and the steps between are too small to see. */
const ROOT_EVERY_S = 1;
const GUESTS = 2;
const PICK_GUESTS = 3;

export function createGardenPlay(page: PageModel, bus: Bus, act: GardenActions, rng: () => number): GardenPlay {
  const out = createOutput({ key: "mothlight", page, bus });
  const flares = new Map<string, number>();
  let attended: string | null = null;
  let endedAt = -Infinity;
  let invite: { slug: string; at: number; count: number } | null = null;
  let picked: { slug: string; until: number } | null = null;
  let guests: { slug: string; id: number; u: number }[] = [];
  /** Moths on their way to a card, and until when they are waited for. */
  let coming = 0;
  let expectedUntil = Infinity;
  let calmSince: number | null = null;
  let rootAt = -Infinity;
  let now = 0;

  const cards = () => page.getSnapshot().cards;
  const cardOf = (slug: string | null) => cards().find((card) => card.slug === slug);
  const shelved = () => cards().filter((card) => card.kind !== "upcoming");
  const upcoming = () => cards().filter((card) => card.kind === "upcoming");
  const welcome = (slug: string) => attended === slug || (picked?.slug === slug && now < picked.until);
  const edge = (card: CardInfo, u: number): Place => {
    const rect = page.toViewport(card.rect);
    return { x: rect.x + u * rect.w, y: rect.y - 4 };
  };
  const inView = ({ y }: Place) => y > 12 && y < innerHeight - 12;

  const part = (guest: { slug: string; id: number; u: number }) => {
    out.unperch(guest.id);
    const card = cardOf(guest.slug);
    if (card) act.release(edge(card, guest.u));
  };

  const call = ({ slug, count }: { slug: string; count: number }) => {
    const wanted = Math.min(count, PICK_GUESTS) - guests.filter((guest) => guest.slug === slug).length - coming;
    if (wanted <= 0) return;
    const seats = Array.from({ length: wanted }, (_, i) => Math.min(0.94, Math.max(0.06, (i + 0.25 + 0.5 * rng()) / wanted)));
    coming += wanted;
    act.send(
      wanted,
      (i) => {
        const card = cardOf(slug);
        if (!card || !welcome(slug)) return null;
        const at = edge(card, seats[i]);
        return inView(at) ? at : null;
      },
      (i) => {
        coming = Math.max(0, coming - 1);
        const id = welcome(slug) && mayReland(true, calmSince, now * 1000) ? out.perch(slug, { kind: "moth", u: seats[i] }) : 0;
        if (id <= 0) return false;
        guests.push({ slug, id, u: seats[i] });
        out.beat(slug, "perch");
        return true;
      },
    );
    // Those that turn round on the way never land; after this time nobody is expected any more.
    expectedUntil = now + 4;
  };

  const attend = (slug: string | null) => {
    if (slug === attended) return;
    if (attended) {
      out.card(attended, { "w-glow": 0 });
      endedAt = now;
    }
    attended = slug;
    const card = cardOf(slug);
    if (!slug || !card) return;
    flares.set(slug, now);
    out.card(slug, { "w-glow": 0.75, "w-lx": 0.5, "w-ly": -0.2 });
    invite = { slug, at: now + NOTICE_S, count: GUESTS };
  };
  attend(bus.last("hub:attention")?.slug ?? null);

  const offs = [
    bus.on("hub:attention", ({ slug }) => attend(slug)),
    bus.on("hub:press", ({ slug }) => {
      flares.set(slug, now);
      out.beat(slug, "flutter");
      // The page has let go of them already; without this they would be gone instead of flying off.
      guests.forEach(part);
      guests = [];
      invite = null;
      act.startle();
    }),
    bus.on("hub:pick", ({ slug }) => {
      if (!slug || !cardOf(slug)) return;
      picked = { slug, until: now + PICK_S };
      flares.set(slug, now);
      out.card(slug, { "w-glow": 0.85, "w-lx": 0.5, "w-ly": -0.2 });
      invite = { slug, at: now + 0.5, count: PICK_GUESTS };
    }),
    bus.on("hub:stage", ({ window: name, action, x, y }) => {
      if (action !== "tap") return act.push(name, action === "left" ? -1 : 1);
      const at = x === undefined || y === undefined ? null : { x, y };
      const [kind, list, index] = name === "stage" ? (["flower", shelved(), act.tapStage(at)] as const) : (["cocoon", upcoming(), act.tapMid(at)] as const);
      const card = list[index];
      if (!card) return;
      flares.set(card.slug, now);
      const spot = act.spot(kind, index);
      if (spot) out.label(card.slug, { x: spot.x, y: spot.y - 14, plane: name });
    }),
  ];

  /** 1 while the story is looked at, and for a moment after it was touched or picked. */
  const light = (card: CardInfo, t: number): number => {
    const age = t - (flares.get(card.slug) ?? -Infinity);
    const flare = age >= 0 && age < FLARE_S ? 1 - age / FLARE_S : 0;
    return Math.max(welcome(card.slug) ? 1 : 0, flare);
  };

  return {
    flower(index, t) {
      const card = shelved()[index];
      if (!card) return { light: 0, open: 0 };
      return { light: light(card, t), open: card.kind === "locked" ? LOCKED : card.finished ? 1 : UNFINISHED };
    },
    cocoon(index, t) {
      const list = upcoming();
      const card = list[index];
      if (!card) return 1;
      const own = light(card, t);
      const others = list.some((other) => other !== card && other.slug === attended);
      return others ? 0.45 : 1 + 1.6 * own;
    },
    step(t, speed, lamp) {
      now = t;
      if (speed > 60) calmSince = null;
      else calmSince ??= t * 1000;
      if (t > expectedUntil) {
        coming = 0;
        expectedUntil = Infinity;
      }
      if (invite && t >= invite.at) {
        if (welcome(invite.slug)) call(invite);
        invite = null;
      }
      if (picked && t > picked.until) {
        if (attended !== picked.slug) out.card(picked.slug, { "w-glow": 0 });
        endedAt = t;
        picked = null;
      }
      const leaving = guests.filter(({ slug }) => perchLeaves(speed, welcome(slug), welcome(slug) ? null : endedAt * 1000, t * 1000));
      if (leaving.length > 0) {
        guests = guests.filter((guest) => !leaving.includes(guest));
        leaving.forEach(part);
      }
      if (t - rootAt < ROOT_EVERY_S) return;
      rootAt = t;
      out.root({ "w-light-x": lamp?.x ?? 0.5, "w-light-y": lamp?.y ?? 0.3, "w-light": lamp?.power ?? 0.2, "w-breath": 0.5 + 0.5 * Math.sin((2 * Math.PI * t) / 9) });
    },
    rest() {
      invite = null;
      picked = null;
      coming = 0;
      for (const { id } of guests) out.unperch(id);
      guests = [];
      flares.clear();
      if (attended) out.card(attended, { "w-glow": 0 });
      out.root({ "w-breath": 0.5, "w-light": 0.4 });
    },
    dispose() {
      for (const off of offs) off();
      out.dispose();
    },
  };
}
