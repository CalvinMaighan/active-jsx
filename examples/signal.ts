import type { ReactiveValue } from "@calvinjs/active-jsx";

export interface Signal<T> extends ReactiveValue<T> {
  set(value: T | ((previous: T) => T)): void;
}

/**
 * Ten lines of state. active-jsx binds to anything with `get` + `subscribe`,
 * so an example does not need a state library.
 */
export function signal<T>(initial: T): Signal<T> {
  let value = initial;
  const subscribers = new Set<(value: T) => void>();

  return {
    get: () => value,
    subscribe(subscriber) {
      subscribers.add(subscriber);
      return () => subscribers.delete(subscriber);
    },
    set(next) {
      const resolved =
        typeof next === "function" ? (next as (p: T) => T)(value) : next;
      if (Object.is(resolved, value)) return;
      value = resolved;
      for (const subscriber of [...subscribers]) subscriber(value);
    },
  };
}
