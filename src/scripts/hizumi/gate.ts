// The gate on every Hizumi URL while the novel is coming soon (pages/hizumi/gate.astro). The right
// password decrypts the page this gate carries and writes it over the gate; the key is kept for three
// days so the next pages open at once. Writing over the document is a full load, so the page runs as
// it would from a link. Mirrors scripts/sea/gate.ts on the shared seal (scripts/_shared/seal-core.mjs).
import { createAttemptTracker, type AttemptPolicy } from "../_shared/attempt-limit";
import { exportSealKey, importSealKey, normalizeSealPassword, openSealed } from "../_shared/seal-core.mjs";
import { HZM_ATTEMPTS_KEY, HZM_KEY_STORAGE, HZM_SEALED_ID, deriveHizumiKey } from "./seal-core.mjs";

const HOUR_MS = 60 * 60 * 1000;
const KEY_TTL_MS = 3 * 24 * HOUR_MS;
export const GATE_POLICY: AttemptPolicy = { lockAfter: 5, lockMs: 2 * HOUR_MS };

interface Sealed {
  iv: string;
  data: string;
}

const readSealed = (): Sealed | null => {
  const text = document.getElementById(HZM_SEALED_ID)?.textContent?.trim();
  if (!text) return null;
  try {
    const value = JSON.parse(text) as Partial<Sealed>;
    return typeof value.iv === "string" && typeof value.data === "string" ? { iv: value.iv, data: value.data } : null;
  } catch {
    return null;
  }
};

const safeGet = (key: string): string | null => {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
};

const showPage = (html: string): void => {
  document.open();
  document.write(html);
  document.close();
  window.addEventListener(
    "load",
    () => {
      if (location.hash) document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView();
    },
    { once: true },
  );
};

const showGate = (): void => document.documentElement.classList.remove("hz-gate-opening");

const lockMessage = (until: number): string => {
  const at = new Date(until);
  const time = at.toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" });
  return `ใส่รหัสผิดหลายครั้ง ลองใหม่ได้ตอน ${time} น.`;
};

const bindForm = (sealed: Sealed): void => {
  const form = document.querySelector<HTMLFormElement>("[data-gate-row]");
  const input = document.querySelector<HTMLInputElement>("[data-gate-input]");
  const button = document.querySelector<HTMLButtonElement>("[data-gate-open]");
  const error = document.querySelector<HTMLElement>("[data-gate-error]");
  const wait = document.querySelector<HTMLElement>("[data-gate-wait]");
  if (!form || !input || !button) return;

  const tracker = createAttemptTracker(HZM_ATTEMPTS_KEY, GATE_POLICY);
  const paint = () => {
    const status = tracker.status();
    form.hidden = status.locked;
    if (wait) {
      wait.hidden = !status.locked;
      wait.textContent = status.locked ? lockMessage(status.lockedUntil) : "";
    }
    if (error && status.locked) error.hidden = true;
  };

  let busy = false;
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const password = input.value;
    if (!normalizeSealPassword(password) || busy || tracker.status().locked) return;
    busy = true;
    button.disabled = true;
    // Counted before the slow step, so closing the tab during it does not skip the try.
    tracker.wrong();
    let html: string | null = null;
    let saved = "";
    try {
      const key = await deriveHizumiKey(password);
      html = await openSealed(sealed, key);
      saved = await exportSealKey(key);
    } catch {
      html = null;
    }
    busy = false;
    button.disabled = false;
    if (html === null) {
      input.value = "";
      if (error) error.hidden = false;
      paint();
      if (!form.hidden) input.focus();
      return;
    }
    tracker.clear();
    try {
      window.localStorage.setItem(HZM_KEY_STORAGE, `${saved}:${Date.now() + KEY_TTL_MS}`);
    } catch {
      // Restricted storage: this page opens, and the next one asks again.
    }
    showPage(html);
  });
  paint();
  input.focus();
};

const start = async (): Promise<void> => {
  const sealed = readSealed();
  if (!sealed) {
    // Built without the password: there is nothing to open, so there is no form either.
    document.querySelector<HTMLElement>("[data-gate-row]")?.toggleAttribute("hidden", true);
    document.querySelector<HTMLElement>("[data-gate-closed]")?.toggleAttribute("hidden", false);
    showGate();
    return;
  }
  const stored = safeGet(HZM_KEY_STORAGE);
  if (stored) {
    try {
      const [rawKey, rawExpires] = stored.split(":");
      const expiresAt = Number(rawExpires);
      if (!rawKey || !Number.isFinite(expiresAt) || Date.now() >= expiresAt) throw new Error("expired");
      showPage(await openSealed(sealed, await importSealKey(rawKey)));
      return;
    } catch {
      // Saved for an older password or expired after three days.
      try {
        window.localStorage.removeItem(HZM_KEY_STORAGE);
      } catch {
        // Nothing more to do: the form is shown either way.
      }
    }
  }
  bindForm(sealed);
  showGate();
};

void start();
