// The console (settings panel): opens from the top bar, closes on Escape, outside click or its close
// button, and is inert while closed so its controls are out of the tab order and the accessibility
// tree. Switches persist under hzm:settings:* and announce changes with SETTINGS_EVENT.
import {
  SETTINGS_EVENT,
  SETTING_KEYS,
  readSwitch,
  readVolume,
  type SettingsChange,
  type SwitchSetting,
} from "./settings-core";

const store = (() => {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
})();

const emit = (detail: SettingsChange) => window.dispatchEvent(new CustomEvent<SettingsChange>(SETTINGS_EVENT, { detail }));

export function setupConsole(): void {
  const panel = document.getElementById("hz-console");
  const openers = Array.from(document.querySelectorAll<HTMLButtonElement>("[data-hz-console-open]"));
  if (!panel) return;
  let returnFocus: HTMLElement | null = null;

  const isOpen = () => panel.hasAttribute("data-open");
  const setOpen = (open: boolean) => {
    if (open === isOpen()) return;
    if (open) {
      returnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      panel.inert = false;
      panel.setAttribute("data-open", "");
      panel.querySelector<HTMLElement>("[data-hz-console-close]")?.focus();
    } else {
      panel.removeAttribute("data-open");
      panel.inert = true;
      returnFocus?.focus();
    }
    for (const opener of openers) opener.setAttribute("aria-expanded", String(open));
  };

  for (const opener of openers) opener.addEventListener("click", () => setOpen(!isOpen()));
  panel.querySelector("[data-hz-console-close]")?.addEventListener("click", () => setOpen(false));
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && isOpen()) setOpen(false);
  });
  document.addEventListener("pointerdown", (event) => {
    if (!isOpen()) return;
    const target = event.target as Node;
    if (panel.contains(target) || openers.some((opener) => opener.contains(target))) return;
    setOpen(false);
  });

  for (const input of panel.querySelectorAll<HTMLInputElement>("input[data-hz-switch]")) {
    const name = input.dataset.hzSwitch as SwitchSetting;
    input.checked = readSwitch(store, name);
    input.addEventListener("change", () => {
      try {
        store?.setItem(SETTING_KEYS[name], input.checked ? "on" : "off");
      } catch {
        // Restricted storage: the change still applies to this page.
      }
      if (name === "motion") {
        if (input.checked) delete document.documentElement.dataset.hzMotion;
        else document.documentElement.dataset.hzMotion = "off";
      }
      emit({ name, value: input.checked });
    });
  }

  // The immersive mode moves things, so reduced motion (here or the system's) switches it off.
  const immersive = panel.querySelector<HTMLInputElement>('input[data-hz-switch="immersive"]');
  const note = panel.querySelector<HTMLElement>("[data-hz-immersive-note]");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const gateImmersive = () => {
    if (!immersive) return;
    const blocked = reduce.matches || !readSwitch(store, "motion");
    immersive.disabled = blocked;
    if (note) note.hidden = !blocked;
  };
  reduce.addEventListener("change", gateImmersive);
  window.addEventListener(SETTINGS_EVENT, (event) => {
    if ((event as CustomEvent<SettingsChange>).detail.name === "motion") gateImmersive();
  });
  gateImmersive();

  const volume = panel.querySelector<HTMLInputElement>("input[data-hz-volume]");
  if (volume) {
    volume.value = String(readVolume(store));
    volume.addEventListener("input", () => {
      try {
        store?.setItem(SETTING_KEYS.volume, volume.value);
      } catch {
        // Restricted storage: the change still applies to this page.
      }
      emit({ name: "volume", value: Number(volume.value) });
    });
  }
}
