import { devHooks } from "../shared/dev.ts";
import { isReactiveValue, map } from "../shared/reactive-value.ts";
import type { JSXChild, ReactiveValue } from "../shared/types.ts";
import { toNode } from "./children.ts";
import { dispose } from "./cleanup.ts";
import { bind } from "./reactive.ts";

/** Two comment nodes delimit a region. They are the only "identity" it needs. */
export function createAnchors(): [Comment, Comment] {
  return [document.createComment(""), document.createComment("")];
}

/** Dispose + remove everything strictly between the anchors. */
export function clearRange(start: Comment, end: Comment): void {
  const parent = end.parentNode;
  if (!parent) {
    devHooks.disposedRegion?.();
    return;
  }
  let node = start.nextSibling;
  while (node && node !== end) {
    const next = node.nextSibling;
    dispose(node);
    parent.removeChild(node);
    node = next;
  }
}

export function insertBefore(end: Comment, child: JSXChild): void {
  const parent = end.parentNode;
  if (!parent) {
    devHooks.disposedRegion?.();
    return;
  }
  parent.insertBefore(toNode(child), end);
}

/**
 * A structural region: when `source` changes, the old content is disposed and
 * replaced. Surrounding JSX is untouched.
 */
export function region<T>(
  source: ReactiveValue<T> | T,
  render: (value: T) => JSXChild,
): DocumentFragment {
  const [start, end] = createAnchors();
  const fragment = document.createDocumentFragment();
  fragment.appendChild(start);
  fragment.appendChild(end);

  const set = (value: T) => {
    clearRange(start, end);
    insertBefore(end, render(value));
  };

  if (isReactiveValue(source)) {
    const initial = {};
    let last: unknown = initial;
    bind(start, source as ReactiveValue<T>, (value) => {
      if (Object.is(value, last)) return;
      last = value;
      set(value);
    });
  } else {
    set(source as T);
  }

  return fragment;
}

/**
 * Reactive conditional. Only re-renders when the truthiness flips.
 *
 * ```tsx
 * {when(isAuthenticated, () => <Dashboard />, () => <Login />)}
 * ```
 */
export function when(
  condition: ReactiveValue<unknown> | unknown,
  then: () => JSXChild,
  otherwise?: () => JSXChild,
): Node {
  const render = (value: unknown) =>
    value ? then() : otherwise ? otherwise() : null;

  return isReactiveValue(condition)
    ? region(map(condition, Boolean), render)
    : toNode(render(condition));
}

export interface Region {
  /** Dispose current content, insert `next`. */
  replace(next: JSXChild): void;
  /** Dispose and remove current content. */
  clear(): void;
}

/**
 * Imperative region inside an existing container, for partial replacement
 * after a JSON response. Boundaries are exact node references.
 */
export function createRegion(container: Node): Region {
  const [start, end] = createAnchors();
  container.appendChild(start);
  container.appendChild(end);

  return {
    replace(next) {
      clearRange(start, end);
      insertBefore(end, next);
    },
    clear() {
      clearRange(start, end);
    },
  };
}
