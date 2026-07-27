/**
 * Development diagnostics are opt-in hooks, not `if (__DEV__)` branches.
 *
 * Production bundles keep only `devHooks.x?.(…)` call sites (a few bytes) and
 * never the message strings, because the implementations live in
 * `jsx-dev-runtime`, which production code does not import.
 */
export interface DevHooks {
  duplicateKey?: (key: unknown) => void;
  badChild?: (child: unknown) => void;
  badEvent?: (name: string, value: unknown) => void;
  badRef?: (ref: unknown) => void;
  reparent?: (node: Node) => void;
  disposedRegion?: () => void;
  unsafeHTML?: (html: string) => void;
  subscriberError?: (error: unknown) => void;
}

export const devHooks: DevHooks = {};
