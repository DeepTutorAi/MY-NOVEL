// Hub theme registry and resolution. Inlined raw (exports stripped) into the
// head bridge on every page; the bind contract is documented in the spec, 2.5.

/** @typedef {import("./world/types").HubThemeKey} HubThemeKey */
/** @typedef {import("./world/types").HubThemeRow} HubThemeRow */
/** @typedef {import("./world/types").RotationEpoch} RotationEpoch */
/** @typedef {import("./world/types").ResolveInput} ResolveInput */
/** @typedef {import("./world/types").ResolvedTheme} ResolvedTheme */

/** @type {readonly HubThemeRow[]} */
export const HUB_THEMES = [
  { key: "xmas", bind: "XmasBg", container: "xmas-bg-container", themeColor: "#2d2852", enabled: true, season: ["12-15", "01-02"] },
  { key: "fusuma", bind: "FusumaBg", container: "fusuma-bg-container", themeColor: "#17100c", enabled: true },
  { key: "pages-stars", bind: "PagesStarsBg", container: "pages-stars-bg-container", themeColor: "#07060c", enabled: true },
  { key: "skyglass", bind: "SkyglassBg", container: "skyglass-bg-container", themeColor: "#9db8d2", enabled: true },
  { key: "constellation", bind: "DynamicCityBg", container: "constellation-bg-container", themeColor: "#060812", enabled: true },
  { key: "mothlight", bind: "MothlightBg", container: "mothlight-bg-container", themeColor: "#06050b", enabled: true },
  { key: "firefly", bind: "FireflyBg", container: "firefly-bg-container", themeColor: "#050a10", enabled: true },
];

// Append-only: a new epoch starts at a future Monday 07:00 +07:00; never edit a started one.
/** @type {readonly RotationEpoch[]} */
export const ROTATION_EPOCHS = [
  { from: "2026-01-05T07:00:00+07:00", order: ["constellation", "mothlight", "firefly", "pages-stars"] },
  { from: "2026-11-23T07:00:00+07:00", order: ["pages-stars", "skyglass", "constellation", "mothlight", "firefly"] },
  { from: "2027-01-04T07:00:00+07:00", order: ["fusuma", "pages-stars", "skyglass", "constellation", "mothlight", "firefly"] },
];

/** @type {HubThemeKey} */
export const HUB_FALLBACK = "pages-stars";
export const OVERRIDE_KEY = "piichan-novels:theme-override";
export const MOTION_KEY = "piichan-novels:hub-motion";
// The open season's theme when the reader chose it; the override above stays as it was and holds again afterwards.
export const SEASON_KEY = "piichan-novels:season-theme";
// Keys of the themes the reader keeps on their first scene (v1), space separated; the rest show v2 where there is one.
export const V1_KEY = "piichan-novels:hub-v1";

/**
 * @param {string} bind
 * @returns {string}
 */
export function lowerFirst(bind) {
  return bind.charAt(0).toLowerCase() + bind.slice(1);
}

/**
 * @param {unknown} key
 * @returns {HubThemeRow | null}
 */
export function themeByKey(key) {
  return HUB_THEMES.find((row) => row.key === key) ?? null;
}

/**
 * A theme without a season is always open; the days of a season are Thai days (UTC+7), first and last included.
 * @param {HubThemeRow} row
 * @param {number} nowMs
 * @returns {boolean}
 */
export function seasonOpen({ season }, nowMs) {
  if (!season) return true;
  if (!Number.isFinite(nowMs)) return false;
  const day = new Date(nowMs + 25200000).toISOString().slice(5, 10);
  const [from, to] = season;
  return from > to ? day >= from || day <= to : day >= from && day <= to;
}

/**
 * The theme whose season it is, if any.
 * @param {number} nowMs
 * @returns {HubThemeRow | null}
 */
export function seasonRow(nowMs) {
  return HUB_THEMES.find((row) => row.enabled && row.season && seasonOpen(row, nowMs)) ?? null;
}

/**
 * @param {number} nowMs
 * @param {readonly RotationEpoch[]} [epochs]
 * @returns {HubThemeKey}
 */
export function weeklyTheme(nowMs, epochs = ROTATION_EPOCHS) {
  if (!Number.isFinite(nowMs) || epochs.length === 0) return HUB_FALLBACK;
  let epoch = epochs[0];
  for (const next of epochs) if (Date.parse(next.from) <= nowMs) epoch = next;
  const weeks = Math.floor((nowMs - Date.parse(epoch.from)) / 604800000);
  return epoch.order[weeks >= 0 ? weeks % epoch.order.length : 0];
}

/**
 * @param {ResolveInput} input
 * @returns {ResolvedTheme}
 */
export function resolveTheme({ param, stored, seasonal, session, nowMs }) {
  /** @param {unknown} key */
  const lasting = (key) => HUB_THEMES.find((row) => row.key === key && row.enabled && !row.season);
  const storedRow = lasting(stored);
  const invalidStored = stored != null && !storedRow;
  const season = seasonRow(nowMs);
  const paramRow = themeByKey(param);
  if (paramRow && seasonOpen(paramRow, nowMs)) return { key: paramRow.key, source: "param", invalidStored };
  if (season && seasonal === season.key) return { key: season.key, source: "stored", invalidStored };
  if (storedRow) return { key: storedRow.key, source: "stored", invalidStored };
  const sessionRow = lasting(session);
  if (sessionRow) return { key: sessionRow.key, source: "session", invalidStored };
  if (season) return { key: season.key, source: "season", invalidStored };
  return { key: weeklyTheme(nowMs), source: "weekly", invalidStored };
}
