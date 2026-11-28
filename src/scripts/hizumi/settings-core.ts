// Reader settings of Hizumi. Global like the other novels' settings (not per profile): they describe
// the reader's device and taste, not their progress. Storage prefix "hzm:" (see reader-type-core.ts).

export const SETTINGS_EVENT = "hzm:settings-change";

export const SETTING_KEYS = {
  motion: "hzm:settings:motion",
  sound: "hzm:settings:sound",
  volume: "hzm:settings:volume",
  guide: "hzm:settings:guide",
  immersive: "hzm:settings:immersive",
} as const;

export type SwitchSetting = "motion" | "sound" | "guide" | "immersive";

/** Motion and the reading guide start on; sound and the immersive mode wait to be chosen. */
export const SWITCH_DEFAULTS: Record<SwitchSetting, boolean> = {
  motion: true,
  sound: false,
  guide: true,
  immersive: false,
};

export const DEFAULT_VOLUME = 0.4;

export interface SettingsStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function readSwitch(store: SettingsStore | null, name: SwitchSetting): boolean {
  let raw: string | null = null;
  try {
    raw = store?.getItem(SETTING_KEYS[name]) ?? null;
  } catch {
    raw = null;
  }
  if (raw === "on") return true;
  if (raw === "off") return false;
  return SWITCH_DEFAULTS[name];
}

export function readVolume(store: SettingsStore | null): number {
  let raw: string | null = null;
  try {
    raw = store?.getItem(SETTING_KEYS.volume) ?? null;
  } catch {
    raw = null;
  }
  const value = raw === null ? Number.NaN : Number(raw);
  return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : DEFAULT_VOLUME;
}

export interface SettingsChange {
  name: SwitchSetting | "volume";
  value: boolean | number;
}

/** Motion is off when the reader turned it off here or asked the system for reduced motion. */
export function motionAllowed(store: SettingsStore | null, prefersReduced: boolean): boolean {
  return !prefersReduced && readSwitch(store, "motion");
}
