import type { Cleanup, JSXChild } from "../shared/types.ts";
// Cycle with children.ts is intentional and safe: both sides only call
// hoisted function declarations, never module-level values.
import { appendChild, toNode } from "./children.ts";

/**
 * Node -> cleanups. Weak so detached nodes stay collectable: the library never
 * holds a strong reference to a DOM node.
 */
const registry = new WeakMap<Node, Cleanup[]>();

/** Attach a cleanup callback to the lifetime of `node`. */
export function registerCleanup(node: Node, cleanup: Cleanup): void {
  const list = registry.get(node);
  if (list) list.push(cleanup);
  else registry.set(node, [cleanup]);
}

/** Run cleanups for `node` and everything below it. Does not remove the node. */
export function dispose(node: Node): void {
  disposeChildren(node);
  const list = registry.get(node);
  if (!list) return;
  registry.delete(node);
  for (let i = list.length - 1; i >= 0; i--) list[i]!();
}

/** Run cleanups for every descendant of `node`. */
export function disposeChildren(node: Node): void {
  // ponytail: plain recursion over childNodes. Swap for a subtree marker if a
  // profile ever shows disposal of huge static trees as a cost.
  for (let child = node.firstChild; child; child = child.nextSibling) {
    dispose(child);
  }
}

/** Dispose + remove every child of `parent`, then append `next`. */
export function replaceChildren(parent: Node, ...next: JSXChild[]): void {
  disposeChildren(parent);
  while (parent.firstChild) parent.removeChild(parent.firstChild);
  appendChild(parent, next);
}

/** Dispose `current`, then put `next` in its place. */
export function replaceNode(current: ChildNode, next: JSXChild): void {
  const node = toNode(next);
  current.replaceWith(node);
  dispose(current);
}

/** Dispose + remove `node`. */
export function removeNode(node: ChildNode): void {
  dispose(node);
  node.remove();
}
