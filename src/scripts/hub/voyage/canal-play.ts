// What the canal and the page do to each other (theme-overhaul-spec, section 3.5, M1 to M12): fireflies
// settle on the card the reader looks at, a chorus sends a wave of light over the cards, and the
// buttons in the scene windows call the fireflies, paddle the boat and drum a rhythm. The scene owns
// the picture; everything on the page goes through the kit's output channel and its limits.

import {
  CHORUS_BEATS,
  CHORUS_S,
  createDriver,
  createRhythm,
  DRIVER_HOLD_PERIODS,
  rhythmTap,
  RHYTHM_TEXT,
  smoothstep,
  type Driver,
} from "../firefly-sync";
import { createOutput } from "../world/output";
import type { Bus, CardInfo, HubEventMap, PageModel } from "../world/types";

export interface CanalActions {
  /** The fireflies answer from this point of the screen (viewport CSS px). */
  call(x: number, y: number): void;
  /** A ring on the water at this point of the screen. */
  ring(x: number, y: number): void;
  paddle(side: -1 | 1): void;
  /** Every tree takes up one beat now. */
  chorus(): void;
}

export interface CanalPlay {
  /** Some thirty times a second, at scene time t. */
  step(t: number, dt: number): void;
  /** The scene's own chorus has started: light crosses the cards. */
  wave(t: number): void;
  /** The rhythm the fireflies follow now, placed on the screen; null while there is none. */
  rhythm(): { driver: Driver; x: number; y: number } | null;
  /** The scene stands still: nothing stays in the air or half lit. */
  rest(): void;
  dispose(): void;
}

const ATTENDED_GLOW = 0.75;
const SWELL = 0.7;
const SWELL_S = 1.7;
/** Cards answer one after the other, and not every chorus reaches the page. */
const CROSS_S = 0.28;
const WAVE_GAP_S = 26;
const LAND_S = 0.8;
const LEAVE_S = 1.2;
const PICK_S = 1.1;
const PICK_STAY_S = 6;
/** Scrolling faster than this, in px per second, shakes the fireflies off a card. */
const TAKEOFF = 1800;

interface Visit {
  slug: string;
  u: number;
  /** Perch id of the output channel, 0 while still in the air. */
  id: number;
  landAt: number;
  leaveAt: number;
}

export function createCanalPlay(page: PageModel, bus: Bus, act: CanalActions, rng: () => number): CanalPlay {
  const out = createOutput({ key: "firefly", page, bus });
  const swells = new Map<string, number>();
  const glow = new Map<string, number>();
  const rhythm = createRhythm();
  let attended: string | null = null;
  let visit: Visit | null = null;
  let picked: { slug: string; at: number } | null = null;
  let beat: { driver: Driver; x: number; y: number; until: number } | null = null;
  let chorusUntil = 0;
  let announced = false;
  let waveAt = -Infinity;
  let breathAt = -Infinity;
  let breath = 0;
  let now = 0;
  let scrollY = window.scrollY;

  const cardOf = (slug: string) => page.getSnapshot().cards.find((card) => card.slug === slug);
  const onScreen = (card: CardInfo) => card.rect.y + card.rect.h > scrollY && card.rect.y < scrollY + window.innerHeight;
  const middle = (card: CardInfo) => [card.rect.x + card.rect.w / 2, card.rect.y - scrollY + card.rect.h / 2] as const;

  const leave = () => {
    if (visit && visit.id > 0) out.unperch(visit.id);
    visit = null;
  };
  const invite = (slug: string, landAt: number, leaveAt: number) => {
    if (visit?.slug === slug) {
      visit.leaveAt = Math.max(visit.leaveAt, leaveAt);
      return;
    }
    leave();
    visit = { slug, u: 0.16 + 0.68 * rng(), id: 0, landAt, leaveAt };
  };

  const onStage = ({ window: name, action, x, y }: HubEventMap["hub:stage"]) => {
    const { windows } = page.getSnapshot();
    const hit = name === "stage" ? windows.stageHit : windows.midHit;
    const at = [x ?? hit.x + hit.w / 2, y ?? hit.y - window.scrollY + hit.h / 2] as const;
    if (action !== "tap") {
      if (name === "stage") act.paddle(action === "left" ? -1 : 1);
      return;
    }
    if (name === "stage") {
      act.call(...at);
      return;
    }
    act.ring(...at);
    const tap = rhythmTap(rhythm, performance.now() / 1000);
    if (!tap.steady) return;
    beat = { driver: createDriver(tap.period, 0, 0), x: at[0], y: at[1], until: now + DRIVER_HOLD_PERIODS * tap.period };
    if (tap.beats < CHORUS_BEATS || chorusUntil > now) return;
    chorusUntil = now + CHORUS_S;
    out.beat(null, "chorus");
    if (!announced) out.announce?.(RHYTHM_TEXT);
    announced = true;
  };

  const attend = (slug: string | null) => {
    attended = slug;
    if (slug) invite(slug, now + LAND_S, Infinity);
    else if (visit) visit.leaveAt = now + LEAVE_S;
  };
  attend(bus.last("hub:attention")?.slug ?? null);

  const offs = [
    bus.on("hub:attention", ({ slug }) => attend(slug)),
    bus.on("hub:press", ({ slug }) => {
      leave();
      const card = cardOf(slug);
      if (card) act.call(...middle(card));
    }),
    bus.on("hub:pick", ({ slug }) => {
      if (!slug) return;
      act.chorus();
      picked = { slug, at: now + PICK_S };
    }),
    bus.on("hub:stage", onStage),
    bus.on("hub:modal", ({ open, kind }) => {
      // The output channel takes every perch off the page when a dialog opens.
      if (open && kind !== "picker") visit = null;
    }),
  ];

  return {
    step(t, dt) {
      now = t;
      const last = scrollY;
      scrollY = window.scrollY;
      if (dt > 0 && Math.abs(scrollY - last) / dt > TAKEOFF && visit) {
        const { slug } = visit;
        leave();
        if (slug === attended) invite(slug, t + LAND_S * 2, Infinity);
      }
      if (picked && t >= picked.at) {
        const { slug } = picked;
        picked = null;
        swells.set(slug, t);
        invite(slug, t, t + PICK_STAY_S);
      }
      if (visit && t >= visit.leaveAt) leave();
      if (visit && visit.id === 0 && t >= visit.landAt) {
        visit.id = out.perch(visit.slug, { kind: "firefly", u: visit.u });
        if (visit.id === 0) visit.landAt = t + 1;
      }
      if (beat) {
        if (chorusUntil > t) {
          beat.driver.radius = Infinity;
          beat.until = Math.max(beat.until, chorusUntil);
        }
        if (t > beat.until) beat = null;
      }

      for (const card of page.getSnapshot().cards) {
        if (card.kind !== "open" || !onScreen(card)) continue;
        const age = t - (swells.get(card.slug) ?? -Infinity);
        if (age >= 0 && age < dt) out.beat(card.slug, "wave");
        const swell = age < 0 || age > SWELL_S ? 0 : SWELL * (age < 0.4 ? smoothstep(0, 0.4, age) : 1 - smoothstep(0.4, SWELL_S, age));
        const goal = Math.max(attended === card.slug ? ATTENDED_GLOW : 0, swell);
        const before = glow.get(card.slug) ?? 0;
        // The output channel shapes the rise; the fall takes most of a second.
        const next = goal >= before ? goal : Math.max(goal, before - dt / 0.9);
        if (next === before) continue;
        glow.set(card.slug, next);
        out.card(card.slug, { "w-glow": next });
      }
      const age = t - breathAt;
      const next = age < 0 || age > 2 ? 0 : age < 0.6 ? smoothstep(0, 0.6, age) : 1 - smoothstep(0.6, 2, age);
      if (next !== breath) out.root({ "w-breath": next });
      breath = next;
    },

    wave(t) {
      if (t - waveAt < WAVE_GAP_S) return;
      waveAt = t;
      breathAt = t + 0.4;
      page
        .getSnapshot()
        .cards.filter((card) => card.kind === "open" && onScreen(card))
        .forEach((card, i) => {
          swells.set(card.slug, t + CROSS_S * (i + 1));
        });
    },

    rhythm: () => beat,

    rest() {
      leave();
      beat = null;
      picked = null;
      swells.clear();
      for (const slug of glow.keys()) out.card(slug, { "w-glow": 0 });
      glow.clear();
      breath = 0;
      out.root({ "w-breath": 0 });
    },

    dispose() {
      for (const off of offs) off();
      out.dispose();
    },
  };
}
