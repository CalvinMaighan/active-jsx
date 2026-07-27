import type { ReactiveValue } from "./types.ts";

/**
 * The shape of a keyed pub/sub store, e.g. `@calvinjs/active-state`.
 *
 * active-jsx never imports a state library; you pass the module in.
 */
export interface KeyedStore {
  get(key: any): unknown;
  subscribe(key: any, listener: (value: any) => void): () => void;
}

/**
 * Adapt one key of a keyed store into a `ReactiveValue`.
 *
 * ```ts
 * import * as ActiveState from "@calvinjs/active-state";
 * const user = fromStore<User>(ActiveState, USER.$);
 * ```
 */
export function fromStore<T = unknown>(
  store: KeyedStore,
  key: unknown,
): ReactiveValue<T> {
  return {
    get: () => store.get(key) as T,
    subscribe: (subscriber) => store.subscribe(key, subscriber),
  };
}
