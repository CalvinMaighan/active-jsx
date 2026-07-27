import type { ReactiveValue } from "./types.ts";

/**
 * Structural check for the reactive protocol.
 *
 * Deliberately duck typed: active-jsx never imports a state library.
 */
export function isReactiveValue(
  value: unknown,
): value is ReactiveValue<unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as ReactiveValue).get === "function" &&
    typeof (value as ReactiveValue).subscribe === "function"
  );
}

/** Text projection used for reactive children and serialized output. */
export function renderValue(value: unknown): string {
  return value == null || typeof value === "boolean" ? "" : String(value);
}

/**
 * Derive a reactive value from another one.
 *
 * Emits only when the projected value changes (`Object.is`), so selecting one
 * field out of a state slice does not touch the DOM when a sibling changes.
 */
export function map<T, R>(
  source: ReactiveValue<T>,
  project: (value: T) => R,
): ReactiveValue<R> {
  return {
    get: () => project(source.get()),
    subscribe(subscriber) {
      let last = project(source.get());
      return source.subscribe((value) => {
        const next = project(value);
        if (Object.is(next, last)) return;
        last = next;
        subscriber(next);
      });
    },
  };
}
