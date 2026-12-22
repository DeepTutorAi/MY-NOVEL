// Builds the forms of the silk away from the page. One message starts a run; every finished form goes back at
// once with its buffers handed over. The page ends the worker when it has what it needs.

import { buildForm } from "./silk-forms";
import type { BuiltForm, FormLayout } from "./silk-shape";

export interface SilkOrder {
  layout: FormLayout;
  forms: readonly number[];
}
export interface SilkDelivery {
  form: number;
  built: BuiltForm;
}

interface WorkerScope {
  onmessage: ((event: MessageEvent<SilkOrder>) => void) | null;
  postMessage(message: SilkDelivery, transfer: Transferable[]): void;
}
const scope = globalThis as unknown as WorkerScope;

scope.onmessage = ({ data: { layout, forms } }) => {
  for (const form of forms) {
    const steps = buildForm(form, layout);
    let step = steps.next();
    while (!step.done) step = steps.next();
    const built = step.value;
    scope.postMessage({ form, built }, [built.points.buffer, built.traits.buffer, built.guides.buffer]);
  }
};
