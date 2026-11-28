// What Hizumi remembers about a reader, and the rules that follow from it. Pure: no DOM, so node:test
// can check it. Keys live under "hzm:reading:", "hzm:secret:", "hzm:characters:" and
// "hzm:extra-bypassed", which the profile interceptor scopes per reader
// (components/_shared/ProfileStorageInterceptor.astro).

export const KEYS = {
  last: "hzm:reading:last",
  entry: (id: string) => `hzm:reading:entry:${id}`,
  done: "hzm:reading:done",
  secretReads: "hzm:secret:reads",
  secretTimers: "hzm:secret:timers",
  seenReveals: "hzm:characters:seen",
  bypass: "hzm:extra-bypassed",
} as const;

export const CHAPTER_IDS = Array.from({ length: 13 }, (_, n) => `chapter-${String(n).padStart(2, "0")}`);
export const EXTRA_IDS = ["extra-01", "extra-02", "extra-03"];

/** Reading past this share of an entry counts as finished. */
export const DONE_PROGRESS = 0.985;
/** Interaction within this window keeps the active-reading timer running. */
export const ACTIVE_WINDOW_MS = 60_000;
/** Chapters 1–12 that must have been read for real (active time) to receive the extras' signal. */
export const EXTRA_SECRET_READS = 9;

export interface Store {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface EntryProgress {
  progress: number;
  blockIndex: number;
  sceneIndex: number;
  excerpt: string;
  savedAt: number;
}

export interface LastRead extends EntryProgress {
  id: string;
  path: string;
  label: string;
  day?: number;
  runaway?: string;
}

const readJson = <T>(store: Store | null, key: string): T | null => {
  try {
    const raw = store?.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
};

const writeJson = (store: Store | null, key: string, value: unknown): void => {
  try {
    store?.setItem(key, JSON.stringify(value));
  } catch {
    // Restricted storage: progress is kept for this visit only.
  }
};

const readList = (store: Store | null, key: string): string[] => {
  const value = readJson<unknown>(store, key);
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
};

export function readDone(store: Store | null): string[] {
  return readList(store, KEYS.done);
}

/** Adds an entry to the finished list; returns true when it was not there before. */
export function markDone(store: Store | null, id: string): boolean {
  const done = readDone(store);
  if (done.includes(id)) return false;
  writeJson(store, KEYS.done, [...done, id]);
  return true;
}

export function readSecretReads(store: Store | null): string[] {
  return readList(store, KEYS.secretReads);
}

export function readTimers(store: Store | null): Record<string, number> {
  const value = readJson<Record<string, unknown>>(store, KEYS.secretTimers);
  const out: Record<string, number> = {};
  if (value && typeof value === "object") {
    for (const [key, seconds] of Object.entries(value)) if (typeof seconds === "number" && seconds >= 0) out[key] = seconds;
  }
  return out;
}

/** Seconds of active reading after which a chapter counts as read for real: 30% of its estimate, 5–15 min. */
export function secretThreshold(readingMinutes: number): number {
  const seconds = Math.round(readingMinutes * 60 * 0.3);
  return Math.min(900, Math.max(300, seconds));
}

/** Adds active seconds to an entry's timer; returns true when it crossed the threshold just now. */
export function addActiveSeconds(store: Store | null, id: string, seconds: number, threshold: number): boolean {
  const timers = readTimers(store);
  const before = timers[id] ?? 0;
  const after = before + seconds;
  timers[id] = after;
  writeJson(store, KEYS.secretTimers, timers);
  if (before < threshold && after >= threshold) {
    const reads = readSecretReads(store);
    if (!reads.includes(id)) writeJson(store, KEYS.secretReads, [...reads, id]);
    return true;
  }
  return false;
}

export function readEntry(store: Store | null, id: string): EntryProgress | null {
  const value = readJson<Partial<EntryProgress>>(store, KEYS.entry(id));
  if (!value || typeof value.progress !== "number") return null;
  return {
    progress: Math.min(1, Math.max(0, value.progress)),
    blockIndex: typeof value.blockIndex === "number" ? value.blockIndex : 0,
    sceneIndex: typeof value.sceneIndex === "number" ? value.sceneIndex : 0,
    excerpt: typeof value.excerpt === "string" ? value.excerpt : "",
    savedAt: typeof value.savedAt === "number" ? value.savedAt : 0,
  };
}

export function saveEntry(store: Store | null, id: string, progress: EntryProgress, last: Omit<LastRead, keyof EntryProgress>): void {
  writeJson(store, KEYS.entry(id), progress);
  writeJson(store, KEYS.last, { ...progress, ...last });
}

export function readLast(store: Store | null): LastRead | null {
  const value = readJson<Partial<LastRead>>(store, KEYS.last);
  if (!value || typeof value.id !== "string" || typeof value.path !== "string") return null;
  const entry = readEntry(store, value.id);
  if (!entry) return null;
  return {
    ...entry,
    id: value.id,
    path: value.path,
    label: typeof value.label === "string" ? value.label : "",
    day: typeof value.day === "number" ? value.day : undefined,
    runaway: typeof value.runaway === "string" ? value.runaway : undefined,
  };
}

/** Highest chapter number finished, or -1. */
export function maxChapterDone(done: readonly string[]): number {
  let max = -1;
  for (const id of done) {
    const match = /^chapter-(\d{2})$/.exec(id);
    if (match) max = Math.max(max, Number(match[1]));
  }
  return max;
}

export interface ExtraGate {
  open: boolean;
  finishedLast: boolean;
  secretCount: number;
  needed: number;
}

/** The extras open after chapter 12 is finished and enough chapters were read for real. */
export function extraGate(done: readonly string[], secretReads: readonly string[], bypass: boolean): ExtraGate {
  const finishedLast = done.includes("chapter-12");
  const secretCount = secretReads.filter((id) => /^chapter-(0[1-9]|1[0-2])$/.test(id)).length;
  return {
    open: bypass || (finishedLast && secretCount >= EXTRA_SECRET_READS),
    finishedLast,
    secretCount,
    needed: EXTRA_SECRET_READS,
  };
}

/** The closing edition can be printed on the home page once chapter 12, which ends with it, is finished. */
export function aftermathPrinted(done: readonly string[], bypass: boolean): boolean {
  return bypass || done.includes("chapter-12");
}
