// The EPIRB beacon that guards the extras (pages/hizumi/extra/). Open after chapter 12 is finished and
// EXTRA_SECRET_READS chapters were read for real, or with the shared developer key. Spoiler protection
// only: like the other novels' extras, the check runs in the reader's browser.
import { hasActiveDevBypass } from "../_shared/dev-key";
import { bindDevKeyForm } from "../_shared/dev-key-form";
import { KEYS, extraGate, readDone, readSecretReads } from "./progress-core";
import { showToast } from "./toast";

const store = (() => {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
})();

async function gateNow() {
  const bypass = await hasActiveDevBypass(store, KEYS.bypass);
  return extraGate(readDone(store), readSecretReads(store), bypass);
}

export function setupBeacon(): void {
  const root = document.querySelector<HTMLElement>("[data-hz-beacon]");
  if (!root) return;
  const status = root.querySelector<HTMLElement>("[data-beacon-status]");
  const list = root.querySelector<HTMLElement>("[data-beacon-list]");
  const count = root.querySelector<HTMLElement>("[data-check-count]");
  const dev = root.querySelector<HTMLDetailsElement>("[data-dev-key]");

  const paint = async (announce: boolean) => {
    const gate = await gateNow();
    root.dataset.state = gate.open ? "received" : "waiting";
    root.querySelector('[data-check="last"]')?.toggleAttribute("data-met", gate.finishedLast);
    root.querySelector('[data-check="reads"]')?.toggleAttribute("data-met", gate.secretCount >= gate.needed);
    if (count) count.textContent = String(Math.min(gate.secretCount, gate.needed));
    if (status) status.textContent = gate.open ? "ได้รับสัญญาณ EPIRB แล้ว" : "รอสัญญาณจากเรือชูชีพ";
    if (list) list.hidden = !gate.open;
    if (dev && gate.open) dev.hidden = true;
    if (announce && gate.open) showToast("รับสัญญาณ EPIRB", "ตอนพิเศษทั้งสามเปิดให้อ่านแล้ว");
  };

  const controller = new AbortController();
  bindDevKeyForm({ root, storageKey: KEYS.bypass, signal: controller.signal, onOpen: () => paint(true) });
  void paint(false);
}

export function setupExtraEntry(): void {
  const locked = document.querySelector<HTMLElement>("[data-extra-locked]");
  void gateNow().then((gate) => {
    if (gate.open) {
      document.body.classList.remove("hz-locked");
      locked?.remove();
      window.dispatchEvent(new Event("resize"));
    } else if (locked) {
      locked.hidden = false;
    }
  });
}
