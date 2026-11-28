// The reading guide (components/hizumi/ReadingGuide.astro), on by default; the console's guide
// switch hides all of it.
//
// - Follows SCENE_EVENT: the deck on the ship's side and the frame, the place, the day of five and
//   the time. In the left margin on wide screens; on narrow ones a strip under the top bar that
//   shows on each change of scene and then slides away.
// - Marks the first mention in the chapter of each open name (its card is open on the characters
//   page) and of each term from its first chapter; hover, focus or a tap shows a card. People from
//   the earlier books are marked as such for a reader who finished those books.
// - A reader back after three days or more gets a card with where they stopped.
//
// Call setupGuide() before setupReader(): it reads the saved place before the reader moves it, and
// listens before the first scene is announced.
import { hasActiveDevBypass } from "../_shared/dev-key";
import type { EarlierNovel, GuideData } from "../../data/hizumi/guide";
import { finishedEarlier, type EarlierBooks } from "./callbacks-core";
import { daysAway, deckSpan, firstMatch, frameNumber, recapDue } from "./guide-core";
import { DONE_PROGRESS, KEYS, maxChapterDone, readDone, readEntry } from "./progress-core";
import { SCENE_EVENT, type SceneChange } from "./scene-events";
import { SETTINGS_EVENT, readSwitch, type SettingsChange } from "./settings-core";

type Payload = GuideData & { earlier: Record<EarlierNovel, { title: string; href: string }> };

const store = (() => {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
})();

const NARROW = window.matchMedia("(max-width: 1179px)");
/** Where a scene without a deck stands. */
const TRACK_WHERE: Record<string, string> = { a: "บนเรือ", b: "ฝั่ง · โตเกียว", r: "บันทึก", c: "จุดนัดพบ" };
const STRIP_SHOW_MS = 4500;
const BLOCKS = "section.hz-scene > :not(header, .hz-wave)";

const readPayload = (): Payload | null => {
  try {
    const text = document.getElementById("hz-guide-data")?.textContent;
    return text ? (JSON.parse(text) as Payload) : null;
  } catch {
    return null;
  }
};

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text?: string): HTMLElementTagNameMap[K] => {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};

export function setupGuide(): void {
  const article = document.querySelector<HTMLElement>("article.hz-chapter");
  const dock = document.querySelector<HTMLElement>("[data-hz-guide]");
  const payload = readPayload();
  if (!article || !dock || !payload) return;
  const entryId = article.dataset.entryId ?? "";
  const scenes = Array.from(article.querySelectorAll<HTMLElement>("section.hz-scene"));
  let on = readSwitch(store, "guide");
  let earlier: EarlierBooks = { tsukinomi: false, kusabi: false };
  try {
    earlier = finishedEarlier((key) => store?.getItem(key) ?? null);
  } catch {
    // Unreadable storage: nobody is greeted as a returning reader of the earlier books.
  }

  // ── where the scene is ──
  const ship = dock.querySelector<SVGSVGElement>("[data-hz-guide-ship]");
  const frameLine = dock.querySelector<SVGLineElement>("[data-hz-guide-frame]");
  const deckLabel = dock.querySelector<HTMLElement>("[data-hz-guide-deck]");
  const placeLabel = dock.querySelector<HTMLElement>("[data-hz-guide-place]");
  const timeLabel = dock.querySelector<HTMLElement>("[data-hz-guide-time]");
  const days = Array.from(dock.querySelectorAll<HTMLElement>("[data-day]"));
  let stripTimer = 0;

  const place = (scene: SceneChange) => {
    const onBoard = scene.track === "a" || scene.track === "c";
    const decks = onBoard ? deckSpan(scene.deck) : [];
    dock.dataset.track = scene.track;
    dock.toggleAttribute("data-on-deck", decks.length > 0);
    ship?.querySelectorAll<SVGGElement>("g[data-deck]").forEach((group) => {
      group.toggleAttribute("data-current", decks.includes(Number(group.dataset.deck)));
    });
    const frame = onBoard ? frameNumber(scene.frame) : null;
    if (frameLine) {
      const x = frame === null ? -10 : 22 + (Math.min(200, frame) / 200) * 146;
      frameLine.setAttribute("x1", x.toFixed(1));
      frameLine.setAttribute("x2", x.toFixed(1));
      frameLine.toggleAttribute("data-shown", frame !== null);
    }
    if (deckLabel) {
      const where = decks.length ? `DECK ${scene.deck}${frame !== null ? ` · FR ${frame}` : ""}` : (TRACK_WHERE[scene.track] ?? "");
      deckLabel.textContent = where;
    }
    if (placeLabel) placeLabel.textContent = scene.place ?? "";
    days.forEach((item) => {
      const day = Number(item.dataset.day);
      item.toggleAttribute("data-current", day === scene.day);
      item.toggleAttribute("data-past", scene.day !== undefined && day < scene.day);
    });
    if (timeLabel) timeLabel.textContent = scene.day ? `วันที่ ${scene.day}${scene.time ? ` · ${scene.time}` : ""}` : "หลังการเดินทาง";
    if (on && NARROW.matches) {
      dock.classList.add("is-showing");
      window.clearTimeout(stripTimer);
      stripTimer = window.setTimeout(() => dock.classList.remove("is-showing"), STRIP_SHOW_MS);
    }
  };

  window.addEventListener(SCENE_EVENT, (event) => place((event as CustomEvent<SceneChange>).detail));

  // ── names and terms ──
  const card = document.getElementById("hz-guide-card");
  const names = new Map(payload.names.map((name) => [name.id, name]));
  const terms = new Map(payload.terms.map((term) => [term.id, term]));
  let marked = false;

  const mark = (bypass: boolean) => {
    if (marked) return;
    marked = true;
    const finished = maxChapterDone(readDone(store));
    const items = [
      ...payload.names.filter((name) => bypass || name.opensAfter <= finished).map((name) => ({ kind: "name", id: name.id, tokens: name.tokens })),
      ...payload.terms.map((term) => ({ kind: "term", id: term.id, tokens: [term.term] })),
    ];
    const paragraphs = Array.from(article.querySelectorAll<HTMLElement>("section.hz-scene > p, section.hz-scene > blockquote"));
    const texts = paragraphs.map((paragraph) => paragraph.textContent ?? "");
    for (const item of items) {
      const at = texts.findIndex((text) => firstMatch(text, item.tokens) !== null);
      if (at < 0) continue;
      const walker = document.createTreeWalker(paragraphs[at], NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
        if (node.parentElement?.closest(".hz-mention")) continue;
        const hit = firstMatch(node.data, item.tokens);
        if (!hit) continue;
        const word = node.splitText(hit.index);
        word.splitText(hit.token.length);
        const button = el("button", "hz-mention", word.data);
        button.type = "button";
        button.tabIndex = on ? 0 : -1;
        button.dataset.kind = item.kind;
        button.dataset.id = item.id;
        button.setAttribute("aria-expanded", "false");
        word.replaceWith(button);
        break;
      }
    }
  };

  const fill = (button: HTMLElement): boolean => {
    if (!card) return false;
    const id = button.dataset.id ?? "";
    if (button.dataset.kind === "name") {
      const name = names.get(id);
      if (!name) return false;
      const parts: HTMLElement[] = [];
      if (name.ja) {
        const ja = el("p", "hz-card__ja", name.ja);
        ja.lang = "ja";
        parts.push(ja);
      }
      parts.push(el("p", "hz-card__title", name.name), el("p", "hz-card__role", name.role));
      const facts = el("ul", "hz-card__facts");
      for (const fact of name.facts) facts.append(el("li", "", fact));
      if (name.facts.length) parts.push(facts);
      if (name.from && earlier[name.from]) parts.push(el("p", "hz-card__from", `คนที่คุณเคยพบใน ${payload.earlier[name.from].title}`));
      card.dataset.kind = "name";
      card.replaceChildren(...parts);
      return true;
    }
    const term = terms.get(id);
    if (!term) return false;
    card.dataset.kind = "term";
    card.replaceChildren(
      ...[el("p", "hz-card__title", term.term), term.reading ? el("p", "hz-card__reading", term.reading) : null, el("p", "hz-card__def", term.definition)].filter(
        (part): part is HTMLParagraphElement => part !== null,
      ),
    );
    return true;
  };

  let current: HTMLElement | null = null;
  let hoverTimer = 0;
  const hide = () => {
    // A hover still waiting to open must not bring the card back after Escape or a click away.
    window.clearTimeout(hoverTimer);
    if (!card || !current) return;
    card.hidden = true;
    current.setAttribute("aria-expanded", "false");
    current.removeAttribute("aria-describedby");
    current = null;
  };

  const show = (button: HTMLElement) => {
    if (!on || !card || current === button) return;
    hide();
    if (!fill(button)) return;
    current = button;
    card.hidden = false;
    button.setAttribute("aria-expanded", "true");
    button.setAttribute("aria-describedby", card.id);
    const rect = button.getBoundingClientRect();
    const width = card.offsetWidth;
    const height = card.offsetHeight;
    const left = Math.min(Math.max(8, rect.left), window.innerWidth - width - 8);
    const below = rect.bottom + 10 + height < window.innerHeight;
    card.style.left = `${left}px`;
    card.style.top = `${below ? rect.bottom + 10 : Math.max(8, rect.top - height - 10)}px`;
  };

  article.addEventListener("click", (event) => {
    const button = (event.target as Element).closest<HTMLElement>(".hz-mention");
    if (!button) return;
    window.clearTimeout(hoverTimer);
    if (current === button) hide();
    else show(button);
  });
  article.addEventListener("pointerover", (event) => {
    if (event.pointerType !== "mouse") return;
    const button = (event.target as Element).closest<HTMLElement>(".hz-mention");
    if (!button) return;
    window.clearTimeout(hoverTimer);
    hoverTimer = window.setTimeout(() => show(button), 220);
  });
  article.addEventListener("pointerout", (event) => {
    if (event.pointerType !== "mouse" || !(event.target as Element).closest(".hz-mention")) return;
    window.clearTimeout(hoverTimer);
    hoverTimer = window.setTimeout(hide, 160);
  });
  // Keyboard focus opens the card; a click focuses too, and its own handler decides.
  article.addEventListener("focusin", (event) => {
    const button = (event.target as Element).closest<HTMLElement>(".hz-mention");
    if (button?.matches(":focus-visible")) show(button);
  });
  article.addEventListener("focusout", (event) => {
    if ((event.target as Element).closest(".hz-mention")) hide();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") hide();
  });
  window.addEventListener("scroll", hide, { passive: true });
  window.addEventListener("resize", hide);
  document.addEventListener("pointerdown", (event) => {
    if (current && !(event.target as Element).closest(".hz-mention")) hide();
  });

  // ── back after days away ──
  const recap = document.querySelector<HTMLElement>("[data-hz-recap]");
  const resumed = new URLSearchParams(location.search).get("resume") === "1";
  const previous = readEntry(store, entryId);
  const now = Date.now();
  const showRecap = () => {
    if (!recap || !previous || previous.progress >= DONE_PROGRESS || !recapDue(previous.savedAt, now)) return;
    const scene = scenes[previous.sceneIndex]?.dataset;
    const where = [`ฉากที่ ${previous.sceneIndex + 1} จาก ${scenes.length}`];
    if (scene?.day) where.push(`วันที่ ${scene.day}${scene.clockTime ? ` · ${scene.clockTime}` : ""}`);
    if (scene?.place) where.push(scene.place);
    recap.querySelector<HTMLElement>("[data-hz-recap-away]")!.textContent = `ห่างไป ${daysAway(previous.savedAt, now)} วัน · ครั้งก่อนคุณอ่านถึงตรงนี้`;
    recap.querySelector<HTMLElement>("[data-hz-recap-where]")!.textContent = where.join(" · ");
    recap.querySelector<HTMLElement>("[data-hz-recap-line]")!.textContent = previous.excerpt ? `“${previous.excerpt}”` : "";
    const go = recap.querySelector<HTMLButtonElement>("[data-hz-recap-go]")!;
    go.textContent = resumed ? "ย้อนไปต้นฉากนี้" : "ไปที่ที่อ่านค้างไว้";
    go.addEventListener("click", () => {
      const target = resumed ? scenes[previous.sceneIndex] : article.querySelectorAll<HTMLElement>(BLOCKS)[previous.blockIndex];
      if (target) {
        window.scrollTo({ top: target.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.3, behavior: "instant" });
        target.classList.add("hz-resume-flash");
        window.setTimeout(() => target.classList.remove("hz-resume-flash"), 3200);
      }
      recap.hidden = true;
    });
    recap.querySelector("[data-hz-recap-close]")?.addEventListener("click", () => {
      recap.hidden = true;
    });
    recap.hidden = false;
  };

  // ── on and off ──
  const apply = () => {
    dock.hidden = !on;
    document.documentElement.toggleAttribute("data-hz-guide-off", !on);
    // Switched off, a mention is plain text again: out of the tab order and unstyled (guide.css).
    article.querySelectorAll<HTMLElement>(".hz-mention").forEach((button) => {
      button.tabIndex = on ? 0 : -1;
    });
    if (!on) {
      hide();
      if (recap) recap.hidden = true;
    }
  };
  window.addEventListener(SETTINGS_EVENT, (event) => {
    const change = (event as CustomEvent<SettingsChange>).detail;
    if (change.name !== "guide") return;
    on = change.value === true;
    apply();
  });
  apply();
  if (on) showRecap();
  void hasActiveDevBypass(store, KEYS.bypass)
    .catch(() => false)
    .then((bypass) => mark(bypass));
}
