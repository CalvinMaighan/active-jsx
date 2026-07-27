import { devHooks } from "../shared/dev.ts";
import type { EventDescriptor } from "../shared/types.ts";
import { registerCleanup } from "./cleanup.ts";

/**
 * `onClick` -> `click`, `on:MyEvent` -> `MyEvent` (case preserved).
 *
 * Native `addEventListener` only. There are no synthetic events, no delegation
 * root and no event pooling.
 */
export function addEvent(el: Element, key: string, value: unknown): void {
  const type = key[2] === ":" ? key.slice(3) : key.slice(2).toLowerCase();

  if (typeof value === "function") {
    const handler = value as EventListener;
    el.addEventListener(type, handler);
    registerCleanup(el, () => el.removeEventListener(type, handler));
    return;
  }

  if (value == null || value === false) return;

  if (
    typeof value === "object" &&
    typeof (value as any).handler === "function"
  ) {
    const { handler, ...options } = value as EventDescriptor;
    const listener = handler as EventListener;
    el.addEventListener(type, listener, options);
    registerCleanup(el, () => el.removeEventListener(type, listener, options));
    return;
  }

  devHooks.badEvent?.(type, value);
  throw new TypeError(`active-jsx: ${key} needs a function or { handler }`);
}
