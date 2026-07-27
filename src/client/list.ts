import { devHooks } from "../shared/dev.ts";
import { isReactiveValue } from "../shared/reactive-value.ts";
import type { JSXChild, ReactiveValue } from "../shared/types.ts";
import { toNodes } from "./children.ts";
import { dispose } from "./cleanup.ts";
import { bind } from "./reactive.ts";
import { createAnchors } from "./region.ts";

type Entry = { nodes: ChildNode[] };

function removeEntry(parent: Node, entry: Entry): void {
  for (const node of entry.nodes) {
    dispose(node);
    parent.removeChild(node);
  }
}

/**
 * Keyed list. Entries are matched by key, existing nodes are moved rather than
 * rebuilt, and removed entries are disposed.
 *
 * ```tsx
 * {list(users, (user) => user.id, (user) => <UserCard user={user} />)}
 * ```
 */
export function list<T, K>(
  source: ReactiveValue<readonly T[]> | readonly T[],
  keyOf: (item: T, index: number) => K,
  render: (item: T, index: number) => JSXChild,
): DocumentFragment {
  const [start, end] = createAnchors();
  const fragment = document.createDocumentFragment();
  fragment.appendChild(start);
  fragment.appendChild(end);

  let entries = new Map<K, Entry>();
  // Entries produced by duplicate keys: rebuilt every pass so they can never
  // become untracked, detached nodes.
  let extras: Entry[] = [];

  const create = (item: T, index: number): Entry => {
    const nodes = toNodes(render(item, index));
    // An entry always owns at least one node so it keeps a position.
    if (nodes.length === 0) nodes.push(document.createComment(""));
    return { nodes };
  };

  const reconcile = (items: readonly T[]) => {
    const parent = end.parentNode;
    if (!parent) return;

    for (const entry of extras) removeEntry(parent, entry);
    extras = [];

    const next = new Map<K, Entry>();
    let cursor: Node | null = start.nextSibling;

    for (let index = 0; index < items.length; index++) {
      const item = items[index] as T;
      const key = keyOf(item, index);

      let entry: Entry;
      if (next.has(key)) {
        devHooks.duplicateKey?.(key);
        entry = create(item, index);
        extras.push(entry);
      } else {
        const existing = entries.get(key);
        if (existing) {
          entries.delete(key);
          entry = existing;
        } else {
          entry = create(item, index);
        }
      }

      if (entry.nodes[0] === cursor) {
        cursor = entry.nodes[entry.nodes.length - 1]!.nextSibling;
      } else {
        for (const node of entry.nodes) parent.insertBefore(node, cursor);
      }
      if (!next.has(key)) next.set(key, entry);
    }

    for (const entry of entries.values()) removeEntry(parent, entry);

    entries = next;
  };

  if (isReactiveValue(source)) {
    bind(start, source as ReactiveValue<readonly T[]>, reconcile);
  } else {
    // Anchors are still in the detached fragment: it is a valid parent.
    reconcile(source as readonly T[]);
  }

  return fragment;
}
