// Gets the forms built: in a worker, or where a worker cannot run, in short slices between the page's own work.

import { breathe } from "./gl-core";
import type { FormLayout } from "./silk-shape";
import type { SilkDelivery, SilkOrder } from "./silk-worker";

/** Longest slice of building on the page itself. */
const SLICE_MS = 6;

export interface Maker {
  stop(): void;
}

/** `failed` is told once if the forms cannot be built in any way; nothing is told after stop(). */
export function makeForms(order: SilkOrder, deliver: (delivery: SilkDelivery) => void, failed: (error: unknown) => void): Maker {
  let stopped = false;
  let worker: Worker | null = null;
  const missing = new Set(order.forms);

  const end = () => {
    worker?.terminate();
    worker = null;
  };
  const arrive = (delivery: SilkDelivery) => {
    if (stopped) return;
    missing.delete(delivery.form);
    if (missing.size === 0) end();
    deliver(delivery);
  };
  const buildHere = async () => {
    end();
    try {
      for (const form of [...missing]) {
        const built = await inSlices(form, order.layout, () => stopped);
        if (!built) return;
        arrive({ form, built });
      }
    } catch (error) {
      if (!stopped) failed(error);
    }
  };

  try {
    worker = new Worker(new URL("./silk-worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = ({ data }: MessageEvent<SilkDelivery>) => arrive(data);
    worker.onerror = (event) => {
      event.preventDefault();
      if (!stopped) void buildHere();
    };
    worker.postMessage(order);
  } catch {
    // A page policy may forbid workers.
    void buildHere();
  }
  return {
    stop() {
      stopped = true;
      end();
    },
  };
}

async function inSlices(form: number, layout: FormLayout, stopped: () => boolean) {
  const { buildForm } = await import("./silk-forms");
  const steps = buildForm(form, layout);
  for (;;) {
    const until = performance.now() + SLICE_MS;
    let step = steps.next();
    while (!step.done && performance.now() < until) step = steps.next();
    if (step.done) return step.value;
    await breathe();
    if (stopped()) return null;
  }
}
