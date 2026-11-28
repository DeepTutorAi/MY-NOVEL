// @ts-check
// Hizumi scenes. `pnpm hizumi:sync` writes one `::scene{...}` line at the start of every scene of a
// chapter, from the data in src/data/hizumi/scenes.ts. Here each marker becomes the scene's header
// and each scene its own <section>, so the page can change per track (ship, mainland, record) while
// the prose stays exactly as drafted. Only files under src/content/hizumi/ are touched.
import { visit } from "unist-util-visit";

const HIZUMI_CONTENT = "/src/content/hizumi/";

/** @param {any} file */
function isHizumiFile(file) {
  return String(file?.path || file?.history?.[0] || "")
    .replaceAll("\\", "/")
    .includes(HIZUMI_CONTENT);
}

/** The AETHEL runaway begins on the evening of Day 2 (kb/worldbuilding/machine_and_vessel.md 2.3). */
export const RUNAWAY_START = { day: 2, hour: 18 };
/** The lethal threshold the clock counts toward. */
export const THRESHOLD_HOURS = 72;

/**
 * Whole hours since the runaway began, or null before it (the device still in calibrated mode).
 * @param {number | undefined} day
 * @param {string | undefined} time "HH:MM"
 * @returns {number | null}
 */
export function runawayHours(day, time) {
  if (!day) return null;
  const match = /^(\d{1,2}):(\d{2})$/.exec(time ?? "");
  const hour = match ? Number(match[1]) + Number(match[2]) / 60 : 0;
  const hours = (day - RUNAWAY_START.day) * 24 + hour - RUNAWAY_START.hour;
  return hours < 0 ? null : Math.floor(hours);
}

/** @param {number | null} hours */
export function runawayLabel(hours) {
  return hours === null ? "CAL" : `T+${String(hours).padStart(2, "0")}h`;
}

const SCENE_KEYS = ["track", "day", "time", "place", "deck", "frame", "pov", "dateLabel"];

/** Turns `::scene{...}` into a marker the rehype step below can read. */
export function remarkHizumiScenes() {
  /** @param {any} tree @param {any} file */
  const transform = (tree, file) => {
    if (!isHizumiFile(file)) return;
    visit(tree, "leafDirective", (node) => {
      if (node.name !== "scene") return;
      /** @type {Record<string, string | string[]>} */
      const properties = { className: ["hz-scene-mark"] };
      for (const key of SCENE_KEYS) {
        const value = node.attributes?.[key];
        if (typeof value === "string" && value !== "") properties[`data${key[0].toUpperCase()}${key.slice(1)}`] = value;
      }
      // A childless paragraph renamed to a div: plain mdast, so the stray-directive pass leaves it alone.
      node.type = "paragraph";
      node.children = [];
      node.data = { hName: "div", hProperties: properties };
      delete node.name;
      delete node.attributes;
    });
  };
  return transform;
}

/** @param {string} tagName @param {Record<string, unknown>} properties @param {any[]} children */
const el = (tagName, properties, children) => ({ type: "element", tagName, properties, children });
/** @param {string} value */
const text = (value) => ({ type: "text", value });
/** @param {string} className @param {string} value */
const span = (className, value) => el("span", { className: [className] }, [text(value)]);

const WAVE_WIDTH = 120;
const WAVE_BASELINE = 8;
const WAVE_POINTS = 48;

/**
 * The scene divider (plan 5.5): a standing wave on a string with fixed ends, three loops across. Its
 * amplitude and the second harmonic that bends it out of shape grow with the story day.
 * @param {string | number | undefined} day
 * @returns {string} an SVG path in a 120 × 16 box, baseline at y = 8
 */
export function standingWavePath(day) {
  const d = Math.min(Math.max(Number(day) || 1, 1), 5);
  const amplitude = 1.6 + (d - 1) * 1.1;
  const warp = (d - 1) * 0.11;
  const shape = (/** @type {number} */ x) => Math.sin(3 * Math.PI * x) + warp * Math.sin(6 * Math.PI * x + 0.9) * Math.sin(Math.PI * x);
  const samples = Array.from({ length: WAVE_POINTS + 1 }, (_, i) => shape(i / WAVE_POINTS));
  const peak = Math.max(...samples.map(Math.abs));
  const points = samples.map((y, i) => `${((i / WAVE_POINTS) * WAVE_WIDTH).toFixed(1)} ${(WAVE_BASELINE - (y / peak) * amplitude).toFixed(2)}`);
  return `M${points.join(" L")}`;
}

/** @param {string | undefined} day */
const waveDivider = (day) =>
  el("svg", { className: ["hz-wave"], viewBox: `0 0 ${WAVE_WIDTH} 16`, ariaHidden: "true", focusable: "false" }, [el("path", { d: standingWavePath(day) }, [])]);

/**
 * The visible header of a scene, per track.
 * @param {Record<string, string | undefined>} s
 * @param {string} ref
 * @param {string | undefined} clockTime
 */
function sceneHeader(s, ref, clockTime) {
  const day = s.day ? Number(s.day) : undefined;
  const hours = runawayHours(day, clockTime);
  const common = {
    dataTrack: s.track,
    dataRunaway: hours === null ? "cal" : String(hours),
  };

  if (s.track === "a" || s.track === "c") {
    const parts = [];
    const sign = [];
    if (s.deck) sign.push(span("hz-sign__deck", `DECK ${s.deck}`));
    if (s.frame) sign.push(span("hz-sign__frame", s.frame));
    if (sign.length > 0) parts.push(el("span", { className: ["hz-sign__plate"] }, sign));
    if (s.place) parts.push(span("hz-sign__place", s.place));
    const when = [day ? `DAY ${day}` : "", s.time ?? ""].filter(Boolean).join(" · ");
    if (when) parts.push(span("hz-sign__when", when));
    parts.push(el("span", { className: ["hz-sign__clock"], ariaHidden: "true" }, [text(runawayLabel(hours))]));
    return el("header", { className: ["hz-scene-head", s.track === "c" ? "hz-sign hz-sign--converge" : "hz-sign"], ...common }, parts);
  }

  if (s.track === "b") {
    const cells = [
      el("span", { className: ["hz-row__cell"], dataCol: "ref" }, [text(ref)]),
      el("span", { className: ["hz-row__cell"], dataCol: "day" }, [text(day ? `วันที่ ${day}` : "—")]),
      el("span", { className: ["hz-row__cell"], dataCol: "time" }, [text(s.time ?? "—")]),
      el("span", { className: ["hz-row__cell"], dataCol: "place" }, [text(s.place ?? "—")]),
    ];
    return el("header", { className: ["hz-scene-head", "hz-row"], ...common }, cells);
  }

  const record = [];
  if (s.dateLabel) record.push(span("hz-record__when", s.dateLabel));
  else if (s.time || day) record.push(span("hz-record__when", [day ? `DAY ${day}` : "", s.time ?? ""].filter(Boolean).join(" · ")));
  if (s.place) record.push(span("hz-record__place", s.place));
  record.push(span("hz-record__ref", ref));
  return el("header", { className: ["hz-scene-head", "hz-record"], ...common }, record);
}

/** @param {any} node */
const isMarker = (node) => {
  const value = node?.properties?.className;
  return node?.type === "element" && node.tagName === "div" && (Array.isArray(value) ? value.includes("hz-scene-mark") : value === "hz-scene-mark");
};

/**
 * Wraps every scene in <section class="hz-scene"> with its header first.
 * The scene reference reads "<chapter>-<scene>", both two digits, from the file name (07.md).
 */
export function rehypeHizumiScenes() {
  /** @param {any} tree @param {any} file */
  const transform = (tree, file) => {
    if (!isHizumiFile(file) || !Array.isArray(tree.children)) return;
    const path = String(file?.path || file?.history?.[0] || "").replaceAll("\\", "/");
    const entry = /\/(chapters|extras)\/(\d{2})\.md$/.exec(path);
    const prefix = entry ? `${entry[1] === "extras" ? "X" : ""}${entry[2]}` : "00";

    /** @type {any[]} */
    const out = [];
    /** @type {any} */
    let current = null;
    let index = 0;
    /** @type {{ day?: string, time?: string }} */
    let clock = {};
    /** @type {string | undefined} */
    let previousTrack;
    let callDropMarked = false;

    for (const node of tree.children) {
      if (isMarker(node)) {
        const p = node.properties ?? {};
        /** @type {Record<string, string | undefined>} */
        const s = {
          track: p.dataTrack,
          day: p.dataDay,
          time: p.dataTime,
          place: p.dataPlace,
          deck: p.dataDeck,
          frame: p.dataFrame,
          pov: p.dataPov,
          dateLabel: p.dataDateLabel,
        };
        // The story clock keeps the last stated time while the day does not change.
        if (s.time) clock = { day: s.day, time: s.time };
        else if (s.day !== clock.day) clock = { day: s.day };
        const clockTime = s.time ?? clock.time;
        const ref = `${prefix}-${String(index + 1).padStart(2, "0")}`;
        /** @type {Record<string, unknown>} */
        const properties = { className: ["hz-scene"], id: `scene-${index + 1}`, dataSceneIndex: String(index) };
        for (const [key, value] of Object.entries(s)) {
          if (value) properties[`data${key[0].toUpperCase()}${key.slice(1)}`] = value;
        }
        if (clockTime) properties.dataClockTime = clockTime;
        const hours = runawayHours(s.day ? Number(s.day) : undefined, clockTime);
        properties.dataRunaway = hours === null ? "cal" : String(hours);
        // A change of track gets a seam; chapter 4's first cut from the mainland to the ship is the
        // moment the call drops (outline, chapter 4), so that seam collapses instead of crossing.
        if (previousTrack && s.track && previousTrack !== s.track) {
          properties.dataSwitch = `${previousTrack}-${s.track}`;
          if (prefix === "04" && previousTrack === "b" && s.track === "a" && !callDropMarked) {
            properties.dataSeam = "call-drop";
            callDropMarked = true;
          }
        }
        previousTrack = s.track;
        // A break inside one track gets the standing-wave divider; a change of track has its seam.
        const opening = index > 0 && !properties.dataSwitch ? [waveDivider(s.day)] : [];
        current = el("section", properties, [...opening, sceneHeader(s, ref, clockTime)]);
        out.push(current);
        index += 1;
        continue;
      }
      if (current) current.children.push(node);
      else out.push(node);
    }

    tree.children = out;
  };
  return transform;
}
