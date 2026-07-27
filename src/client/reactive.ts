import { devHooks } from "../shared/dev.ts";
import { renderValue } from "../shared/reactive-value.ts";
import type { ReactiveValue } from "../shared/types.ts";
import { registerCleanup } from "./cleanup.ts";

function report(error: unknown): void {
  devHooks.subscriberError?.(error);
  // One failing binding must not break sibling subscribers of the same source.
  if (typeof reportError === "function") reportError(error);
  else console.error(error);
}

/**
 * Apply `source` now and on every change, until `owner` is disposed.
 *
 * `apply` closes over the exact node it mutates. There is no lookup, no id and
 * no DOM query anywhere in the update path.
 */
export function bind<T>(
  owner: Node,
  source: ReactiveValue<T>,
  apply: (value: T) => void,
): void {
  const run = (value: T) => {
    try {
      apply(value);
    } catch (error) {
      report(error);
    }
  };
  run(source.get());
  registerCleanup(owner, source.subscribe(run));
}

/** One `Text` node bound to one reactive value. */
export function reactiveText(source: ReactiveValue<unknown>): Text {
  const text = document.createTextNode("");
  bind(text, source, (value) => {
    text.data = renderValue(value);
  });
  return text;
}
