import { devHooks } from "../shared/dev.ts";
import type { Ref, RefObject } from "../shared/types.ts";
import { registerCleanup } from "./cleanup.ts";

/** `const el = createRef<HTMLInputElement>()` then `<input ref={el} />`. */
export function createRef<T>(): RefObject<T> {
  return { current: null };
}

/** Hand the exact native node to a callback ref or an object ref. */
export function applyRef<T extends Node>(node: T, ref: unknown): void {
  if (typeof ref === "function") {
    const cleanup = (ref as (node: T) => unknown)(node);
    if (typeof cleanup === "function") {
      registerCleanup(node, cleanup as () => void);
    }
    return;
  }

  if (ref && typeof ref === "object" && "current" in ref) {
    (ref as RefObject<T>).current = node;
    registerCleanup(node, () => {
      (ref as RefObject<T>).current = null;
    });
    return;
  }

  if (ref == null) return;

  devHooks.badRef?.(ref);
  throw new TypeError("active-jsx: ref needs a function or { current }");
}

export type { Ref, RefObject };
