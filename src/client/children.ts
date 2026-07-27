import { devHooks } from "../shared/dev.ts";
import { isReactiveValue } from "../shared/reactive-value.ts";
import type { JSXChild } from "../shared/types.ts";
import { reactiveText } from "./reactive.ts";

/**
 * Append a JSX child to a parent node, creating real DOM nodes immediately.
 *
 * Nothing is queued, diffed or scheduled.
 */
export function appendChild(parent: Node, child: JSXChild): void {
  if (child == null || typeof child === "boolean") return;

  if (typeof child === "object") {
    if (child instanceof Node) {
      if (child.parentNode) devHooks.reparent?.(child);
      parent.appendChild(child);
      return;
    }
    if (Array.isArray(child)) {
      for (let i = 0; i < child.length; i++) appendChild(parent, child[i]);
      return;
    }
    if (isReactiveValue(child)) {
      parent.appendChild(reactiveText(child));
      return;
    }
  } else if (typeof child !== "function" && typeof child !== "symbol") {
    parent.appendChild(document.createTextNode(String(child)));
    return;
  }

  devHooks.badChild?.(child);
  throw new TypeError(`active-jsx: unsupported JSX child (${typeof child})`);
}

/**
 * Normalize any JSX child into exactly one node.
 *
 * A single node is returned as-is (no wrapper); anything else becomes a
 * `DocumentFragment`.
 */
export function toNode(child: JSXChild): Node {
  if (child instanceof Node) return child;
  const fragment = document.createDocumentFragment();
  appendChild(fragment, child);
  return fragment.childNodes.length === 1 ? fragment.firstChild! : fragment;
}

/** Normalize a JSX child into the list of nodes it produced. */
export function toNodes(child: JSXChild): ChildNode[] {
  const fragment = document.createDocumentFragment();
  appendChild(fragment, child);
  return Array.from(fragment.childNodes) as ChildNode[];
}
