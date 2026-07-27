import type { ReactiveValue } from "@calvinjs/active-jsx";

export interface Signal<T> extends ReactiveValue<T> {
  set(value: T): void;
  /** Number of live subscribers — used to assert cleanup. */
  readonly subscribers: number;
}

/** Minimal reactive source: proves active-jsx binds to the protocol, not a library. */
export function signal<T>(initial: T): Signal<T> {
  let value = initial;
  const subscribers = new Set<(value: T) => void>();

  return {
    get: () => value,
    subscribe(subscriber) {
      subscribers.add(subscriber);
      return () => {
        subscribers.delete(subscriber);
      };
    },
    set(next) {
      if (Object.is(next, value)) return;
      value = next;
      for (const subscriber of [...subscribers]) subscriber(value);
    },
    get subscribers() {
      return subscribers.size;
    },
  };
}
