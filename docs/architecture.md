# Architecture

> The server owns documents. The client owns interactions. JSON moves data.
> Native DOM nodes are the rendering unit.

## The whole model in one paragraph

`jsx("div", props)` calls `document.createElement("div")` and returns it. Props
are written straight onto that element. Children are appended straight onto that
element. If a prop or a child is a *reactive value*, the runtime subscribes and
the subscriber closure keeps a reference to the exact `Text` node, property,
attribute, style property or dataset entry it owns. When the value changes, that
one closure runs. Nothing else in the page is consulted, compared or rebuilt.

There is no virtual DOM, no component instance tree, no scheduler, no
reconciler, no hydration, and no lookup by id or selector.

## Layers

```
src/shared     protocol + types, no DOM, no HTML  (used by both renderers)
src/client     JSX -> DOM nodes                   (browser only)
src/server     JSX -> HTML string                 (no DOM APIs at all)
```

`src/index.ts` re-exports the client only. The server renderer is reachable
solely through `@calvinjs/active-jsx/server`, so a build that serializes HTML
never pulls in DOM code, and a browser bundle never pulls in the serializer.
Nothing in `src/client` imports `src/server` or vice versa; both may import
`src/shared`.

## The reactive protocol

```ts
interface ReactiveValue<T> {
  get(): T;
  subscribe(subscriber: (value: T) => void): () => void;
}
```

That is the entire contract, checked structurally by `isReactiveValue`. It is
deliberately not an import: active-jsx has zero runtime dependencies and no
knowledge of `@calvinjs/active-state`, signals libraries or test doubles.

Implementations are allowed to emit immediately on `subscribe`. Every binding
applies `source.get()` first and every apply is idempotent, so an extra
immediate emission is harmless.

`@calvinjs/active-state` is a *keyed* store rather than a value object, so the
adapter is one function, `fromStore(store, key)`, which is nine lines and lives
in `src/shared/store.ts`. active-state itself is unchanged and knows nothing
about active-jsx or the DOM. Field selection uses `map(source, project)`, which
suppresses emissions when the projection is unchanged.

## Update paths

| JSX | What is created | What updates |
| --- | --- | --- |
| `<span>{count}</span>` | one `Text` node | `text.data = …` |
| `<button disabled={loading}>` | nothing extra | `button.disabled = …` |
| `<div aria-label={label}>` | nothing extra | `setAttribute` on that element |
| `<div class={classMap({ … })}>` | nothing extra | the `class` attribute |
| `<div style={{ opacity }}>` | nothing extra | that one style property |
| `{when(flag, a, b)}` | two comment anchors | the nodes between the anchors |
| `{region(value, render)}` | two comment anchors | the nodes between the anchors |
| `{list(items, key, render)}` | two comment anchors + entries | moved/created/removed entries |

Comment anchors are the only markers the runtime adds, they carry no ids, and
they are never searched for: the closures hold the node objects directly.

## Cleanup

`WeakMap<Node, Cleanup[]>` maps a node to the callbacks that must run when it
goes away: subscription teardown, `removeEventListener`, object-ref clearing,
user cleanups returned from callback refs.

`dispose(node)` walks the subtree depth-first and runs the callbacks. Every
library API that removes or replaces nodes (`replaceNode`, `replaceChildren`,
`region.replace`, `when`, `list` entry removal) disposes first and mutates the
DOM second.

The map is weak in both directions of interest: the library holds no strong
reference to a DOM node, so a node removed *outside* the library (a raw
`element.remove()`, `innerHTML = ""`) is still collectable — its cleanups simply
never run, which leaks the subscription for as long as the source lives. That is
the documented trade-off for having no global `MutationObserver`. Custom
elements should call `dispose(this)` in `disconnectedCallback`.

## Development diagnostics

Diagnostics are hooks, not `if (__DEV__)` branches:

```ts
// shared/dev.ts
export const devHooks: DevHooks = {};
// somewhere in the runtime
devHooks.duplicateKey?.(key);
```

`jsx-dev-runtime` assigns the implementations, and `"jsx": "react-jsxdev"` is
what imports it. A production bundle therefore contains the optional call sites
(a few bytes each) and none of the message strings, with no build-time define,
no dual dist and no `process.env` reference in browser code.

## Deliberate non-features

Virtual DOM, hydration, hooks, context, synthetic events, component
reconciliation, lifecycle trees, generated ids, DOM scanning, a router, a fetch
client, CSS-in-JS, streaming SSR. Each one exists to solve a problem created by
rerendering, and nothing here rerenders.

## Known trade-offs

- **SVG tag detection.** A dashless tag the HTML parser reports as
  `HTMLUnknownElement` is created in the SVG namespace, cached per tag. This
  covers every SVG element without shipping a tag list. Tags that exist in both
  languages (`a`, `title`, `script`, `style`) are created as HTML; inside an
  `<svg>` use `document.createElementNS` for those.
- **`JSX.Element` is `Node`.** TypeScript has one JSX element type per runtime,
  so `<div />` is a `Node`. Use a `ref` or a cast when you need the precise
  element type.
- **Disposal is a plain recursive walk** over `childNodes`. Fine for the trees
  regions and lists actually remove; revisit if a profile ever disagrees.
- **List reconciliation is a single linear pass** with a key map and
  `insertBefore`. It is not a longest-increasing-subsequence move minimizer: a
  full reversal moves every node. Node identity is always preserved.
