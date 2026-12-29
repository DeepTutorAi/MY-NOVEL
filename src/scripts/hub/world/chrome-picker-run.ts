// The theme picker sheet (spec 2.16 with 8.3 items 1, 2 and 10), loaded by
// chrome-picker.ts on first use. Opening, closing, live preview and preload, the choice
// between a theme's two scenes, and the delayed, rate-limited switch. Escape, focus trap, inert and hub:modal belong to dialogs.ts.

import { seasonOpen, themeByKey } from "../theme-core.mjs";
import { on } from "./bus";
import { disposeAll, listen, type Off } from "./chrome-dom";
import { setupMotionSwitch } from "./chrome-motion-switch";
import { choiceTheme, currentChoice, keepsV1, persistChoice, persistV1, preloadTheme, switchTheme } from "./chrome-switch";
import { activeThemeKey } from "./chrome-theme";
import type { HubThemeKey, PageModel } from "./types";

type Choice = HubThemeKey | "auto";

const APPLY_DELAY_MS = 400;
const SWITCH_GAP_MS = 1000;

/** The choice an option stands for; null for a theme whose season is over. */
const toChoice = (value: string): Choice | null => {
  const row = themeByKey(value);
  if (row) return seasonOpen(row, Date.now()) ? row.key : null;
  return value === "auto" ? "auto" : null;
};

/** Place name of a theme, read from its server-rendered picker option. */
function placeName(picker: HTMLElement, key: HubThemeKey): string {
  const radio = picker.querySelector<HTMLInputElement>(`input[name="hub-theme"][value="${key}"]`);
  const name = radio?.closest("label")?.querySelector(".hub-picker-name");
  return name?.textContent?.trim() ?? "";
}

export interface PickerSheet {
  open(): void;
  dispose(): void;
}

export function createPickerSheet(picker: HTMLElement, triggers: readonly HTMLButtonElement[], page: PageModel | null): PickerSheet {
  const card = picker.querySelector<HTMLElement>("[data-hub-theme-preview]");
  const radios = [...picker.querySelectorAll<HTMLInputElement>('input[type="radio"][name="hub-theme"]')];
  const options = picker.querySelector<HTMLElement>("fieldset") ?? picker;
  /** The v1 and v2 radios of every theme that has both. */
  const versions = [...picker.querySelectorAll<HTMLInputElement>('input[type="radio"][data-hub-version]')];
  const preloads = new Map<string, Promise<unknown>>();
  const offs: Off[] = [setupMotionSwitch(picker)];

  let pending: Choice | null = null;
  let applyTimer = 0;
  let lastSwitchAt = Number.NEGATIVE_INFINITY;

  const setExpanded = (value: boolean) => {
    for (const trigger of triggers) trigger.setAttribute("aria-expanded", String(value));
  };

  const setPreview = (key: HubThemeKey) => {
    if (card) card.dataset.hubThemePreview = key;
  };

  /** The scene marked in the sheet, which may still be on its way to the page. */
  const wantsV1 = (key: HubThemeKey) => {
    const marked = versions.find((radio) => radio.dataset.hubVersion === key && radio.checked);
    return marked ? marked.value === "v1" : keepsV1(key);
  };

  const preload = (key: HubThemeKey, v1: boolean) => {
    const name = `${key} ${v1}`;
    const started = preloads.get(name) ?? preloadTheme(key, v1);
    preloads.set(name, started);
    return started;
  };

  const preview = (choice: Choice) => {
    const key = choiceTheme(choice);
    setPreview(key);
    void preload(key, wantsV1(key));
  };

  const checkedChoice = (): Choice => toChoice(radios.find((radio) => radio.checked)?.value ?? "") ?? currentChoice();

  const fillAutoPlace = () => {
    const slot = picker.querySelector<HTMLElement>("[data-hub-auto-place]");
    if (slot) slot.textContent = placeName(picker, choiceTheme("auto"));
  };

  const apply = () => {
    applyTimer = 0;
    const choice = pending;
    if (choice === null) return;
    const wait = lastSwitchAt + SWITCH_GAP_MS - performance.now();
    if (wait > 0) {
      applyTimer = window.setTimeout(apply, wait);
      return;
    }
    pending = null;
    if (!toChoice(choice)) return;
    const target = choiceTheme(choice);
    const v1 = wantsV1(target);
    if (target !== activeThemeKey() || v1 !== keepsV1(target)) lastSwitchAt = performance.now();
    switchTheme(target, preload(target, v1), page, () => persistChoice(choice), v1);
  };

  const scheduleApply = (choice: Choice) => {
    pending = choice;
    window.clearTimeout(applyTimer);
    applyTimer = window.setTimeout(apply, APPLY_DELAY_MS);
  };

  const open = () => {
    if (picker.hasAttribute("data-open")) return;
    const choice = pending ?? currentChoice();
    for (const radio of radios) radio.checked = radio.value === choice;
    if (pending === null) for (const radio of versions) radio.checked = (radio.value === "v1") === keepsV1(radio.dataset.hubVersion as HubThemeKey);
    fillAutoPlace();
    setPreview(activeThemeKey());
    picker.setAttribute("data-open", "");
    setExpanded(true);
    (radios.find((radio) => radio.checked) ?? radios[0])?.focus();
  };

  const close = () => {
    if (!picker.hasAttribute("data-open")) return;
    picker.removeAttribute("data-open");
    setExpanded(false);
  };

  for (const closer of picker.querySelectorAll<HTMLElement>("[data-hub-picker-close]")) {
    offs.push(listen(closer, "click", close));
  }
  offs.push(
    listen(picker, "click", (event) => {
      if (event.target === picker) close();
    }),
  );

  const optionValue = (target: EventTarget | null): Choice | null => {
    if (!(target instanceof Element)) return null;
    const radio = target instanceof HTMLInputElement ? target : target.closest("label")?.control;
    return radio instanceof HTMLInputElement && radios.includes(radio) ? toChoice(radio.value) : null;
  };

  offs.push(
    listen(options, "pointerover", (event) => {
      const choice = optionValue(event.target);
      if (choice) preview(choice);
    }),
    listen(options, "pointerleave", () => setPreview(choiceTheme(checkedChoice()))),
    listen(options, "focusin", (event) => {
      const choice = optionValue(event.target);
      if (choice) preview(choice);
    }),
    // Choosing a scene also chooses its theme. A click rather than a change: the version of a theme that is
    // not on the page is marked already, and marking it again changes nothing.
    listen(options, "click", (event) => {
      const version = versions.find((radio) => radio === event.target);
      if (!version) return;
      const key = version.dataset.hubVersion as HubThemeKey;
      if (choiceTheme(checkedChoice()) !== key) for (const radio of radios) radio.checked = radio.value === key;
      const choice = checkedChoice();
      preview(choice);
      scheduleApply(choice);
    }),
    listen(options, "change", (event) => {
      const choice = optionValue(event.target);
      if (!choice) return;
      preview(choice);
      scheduleApply(choice);
    }),
    listen(document, "astro:before-preparation", close),
    // The page has just left a theme that closed: its option is gone from the sheet.
    on("hub:theme", ({ previous }) => {
      if (previous && !toChoice(previous)) close();
    }),
  );

  return {
    open,
    dispose() {
      disposeAll(offs);
      window.clearTimeout(applyTimer);
      if (pending !== null && toChoice(pending)) {
        const key = choiceTheme(pending);
        persistV1(key, wantsV1(key));
        persistChoice(pending);
      }
      pending = null;
      close();
      preloads.clear();
    },
  };
}
