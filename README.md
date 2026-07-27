# active-jsx

> `active-jsx` is a lightweight JSX runtime for native DOM nodes and
> fine-grained reactive bindings. It does not use a virtual DOM, hydration, or
> component rerendering.

```tsx
const count = signal(0);

document.body.append(
  <button onClick={() => count.set(count.get() + 1)}>
    clicked {count} times
  </button>,
);
```

That `<button>` is a real `HTMLButtonElement`, created immediately. `{count}` is
one `Text` node. Clicking sets `text.data`. Nothing else runs.

- **1.56 kB gzip** for the JSX runtime, **2.74 kB** for the whole client API
- **zero runtime dependencies**
- works with `@calvinjs/active-state`, your own signals, or nothing at all
- a separate renderer serializes JSX to HTML with **zero client JavaScript**

---

## Contents

[What it is](#what-active-jsx-is) · [What it is not](#what-active-jsx-is-not) ·
[Install](#install) · [Bun](#bun-configuration) ·
[TypeScript](#typescript-configuration) · [Basic JSX](#basic-jsx) ·
[Components](#function-components) · [Fragments](#fragments) ·
[Events](#events) · [Refs](#refs) · [Reactive values](#reactive-values) ·
[active-state](#active-state-integration) ·
[Reactive properties](#reactive-properties-classes-and-styles) ·
[Conditionals](#conditional-regions) · [Keyed lists](#keyed-lists) ·
[Cleanup](#cleanup) · [Static HTML](#static-html-generation) ·
[Islands](#interactive-islands) · [Web Components](#web-components) ·
[Security](#security) · [Size](#bundle-size) ·
[Browsers](#browser-support) · [API](#api-reference) · [Roadmap](#roadmap) ·
[Contributing](#contributing) · [License](#license)

## What `active-jsx` is

A JSX runtime that produces DOM nodes, plus the smallest set of primitives that
make those nodes update: reactive bindings, an explicit region, and a keyed
list. Roughly 700 lines of TypeScript.

> The server owns documents. The client owns interactions. JSON moves data.
> Native DOM nodes are the rendering unit.

## What `active-jsx` is not

Not a framework. There is no virtual DOM, no hydration, no hooks, no context,
no synthetic events, no component instances, no lifecycle tree, no router, no
data layer, no CSS-in-JS, no server components, no streaming. A component is a
function that runs once and returns a node.

## Install

```bash
bun add @calvinjs/active-jsx
```

`@calvinjs/active-state` is an optional peer dependency. Install it only if you
want a shared keyed store:

```bash
bun add @calvinjs/active-state
```

## Bun configuration

Bun reads the JSX settings from `tsconfig.json`, so there is nothing else to
configure. To build a page:

```bash
bun build ./src/main.tsx --outdir ./dist --minify
```

## TypeScript configuration

Client (JSX becomes DOM nodes):

```jsonc
{
  "compilerOptions": {
    "jsx": "react-jsx",
    "jsxImportSource": "@calvinjs/active-jsx",
    "lib": ["ESNext", "DOM", "DOM.Iterable"]
  }
}
```

Server (JSX becomes an HTML string). Set it per file so the two never mix:

```tsx
/** @jsxImportSource @calvinjs/active-jsx/server */
```

…or per project/folder:

```jsonc
{
  "compilerOptions": {
    "jsx": "react-jsx",
    "jsxImportSource": "@calvinjs/active-jsx/server"
  }
}
```

`"jsx": "react-jsxdev"` selects the development runtime and its diagnostics.
No React is involved; `react-jsx` is only the name of TypeScript's automatic
runtime transform, and `@types/react` is never needed.

## Basic JSX

```tsx
const view = (
  <article class="card" data-id="7" aria-label="profile">
    <h2>Ada Lovelace</h2>
    <img src="/ada.png" alt="" width={64} />
    <input value="typed" disabled={false} />
  </article>
);

document.body.append(view); // view is an HTMLElement
```

Props follow the DOM, not a custom dialect:

- `class` and `className` both write the `class` attribute
- `style` accepts a string or an object (`{ opacity: 0.5, backgroundColor: "red" }`)
- `dataset={{ userId: 3 }}` writes `data-user-id`, and `data-*`/`aria-*` work directly
- `value`, `checked`, `selected`, `disabled`, `hidden`, `muted`, `open`,
  `indeterminate`, `multiple`, `readOnly`, `required`, `textContent`,
  `innerHTML` are set as **properties**; everything else is an attribute
- `true` renders a bare attribute, `false`/`null`/`undefined` removes it
- SVG elements are created in the SVG namespace automatically
- custom elements work with no registration and no configuration

`JSX.Element` is `Node`, so cast or use a `ref` when you need the exact type:

```tsx
const input = <input /> as HTMLInputElement;
```

## Function components

```tsx
import type { Component } from "@calvinjs/active-jsx";

const Card: Component<{ title: string }> = ({ title, children }) => (
  <article class="card">
    <h2>{title}</h2>
    {children}
  </article>
);

const view = <Card title="Hello">body</Card>;
```

A component is called once, when the JSX is evaluated. It may return a `Node`, a
`DocumentFragment`, a string or number, a reactive value, an array (nested
arrays included), or `null`/`undefined`/a boolean for nothing. It is never
re-invoked by the runtime, so `props` are plain values — pass a reactive value
when a prop needs to change.

## Fragments

```tsx
const rows = (
  <>
    <li>one</li>
    <li>two</li>
  </>
);
```

A fragment is a real `DocumentFragment`: no wrapper element, no marker nodes.

## Events

```tsx
<button onClick={(event) => console.log(event.currentTarget)}>save</button>
```

`addEventListener` is called with the exact node. There are no synthetic events
and no delegation. `onClick`, `onClick`-style camelCase (`onKeyDown`) and the
literal DOM name (`onKeydown`) all resolve to the same native event, because
everything after `on` is lowercased.

Listener options use the descriptor form:

```tsx
<div
  onScroll={{ handler: onScroll, passive: true }}
  onClick={{ handler: onceOnly, once: true, capture: true }}
/>
```

Custom events whose names are case-sensitive use the `on:` prefix:

```tsx
<my-widget on:valueChanged={(event) => console.log(event.detail)} />
```

Listeners are removed automatically when the subtree is disposed.

## Refs

```tsx
let button: HTMLButtonElement | undefined;

const view = (
  <button
    ref={(node) => {
      button = node;
      return () => console.log("disposed"); // optional cleanup
    }}
  >
    Save
  </button>
);
```

```tsx
import { createRef } from "@calvinjs/active-jsx";

const input = createRef<HTMLInputElement>();
const view = <input ref={input} />;
input.current?.focus();
```

Refs run after children are attached and receive the exact native node. Object
refs are set back to `null` on disposal.

## Reactive values

Anything with this shape is reactive:

```ts
interface ReactiveValue<T> {
  get(): T;
  subscribe(subscriber: (value: T) => void): () => void; // returns unsubscribe
}
```

That is the whole protocol — `isReactiveValue` checks it structurally. A signal
implementation is ten lines if you want one:

```ts
function signal<T>(initial: T) {
  let value = initial;
  const subscribers = new Set<(value: T) => void>();
  return {
    get: () => value,
    subscribe(fn: (value: T) => void) {
      subscribers.add(fn);
      return () => subscribers.delete(fn);
    },
    set(next: T) {
      if (Object.is(next, value)) return;
      value = next;
      for (const fn of [...subscribers]) fn(value);
    },
  };
}
```

Use one as a child and you get exactly one `Text` node:

```tsx
const count = signal(0);
const view = <span>{count}</span>;
// count.set(1) runs: text.data = "1"
```

`map` derives a value and only emits when the projection changes:

```ts
import { map } from "@calvinjs/active-jsx";

const name = map(user, (u) => u.name); // u.age changing does not touch the DOM
```

## active-state integration

`@calvinjs/active-state` is a keyed store, so one adapter turns a key into a
`ReactiveValue`. active-jsx never imports it — you pass the module in, which
keeps the dependency optional and the coupling at zero:

```tsx
import * as ActiveState from "@calvinjs/active-state";
import { fromStore, list, map } from "@calvinjs/active-jsx";

ActiveState.init({ USERS: { status: "idle", items: [] } });

const users = fromStore<UsersSlice>(ActiveState, "USERS");
const items = map(users, (slice) => slice.items);
const status = map(users, (slice) => slice.status);

const view = (
  <ul>
    {list(
      items,
      (user) => user.id,
      (user) => <li>{user.name}</li>,
    )}
  </ul>
);

// a JSON response updates the store; exact bindings update the DOM
const payload = await fetch("/api/users").then((r) => r.json());
ActiveState.set("USERS", { status: "ready", items: payload });
```

`active-state` stays independent and DOM-free; `active-jsx` stays state-library
free. See `examples/active-state`.

## Reactive properties, classes and styles

Any prop accepts a reactive value, and each binding owns exactly one DOM
operation:

```tsx
<button disabled={loading}>Save</button>          // button.disabled = …
<div aria-label={label} />                        // setAttribute on that node
<div class={statusClass} />                       // the class attribute
<div style={{ opacity, transform }} />            // only that style property
<div dataset={{ id }} />                          // that dataset entry
```

`classMap` builds a class string from a condition map, static or reactive:

```tsx
import { classMap } from "@calvinjs/active-jsx";

<div class={classMap({ card: true, active: isActive, loading })} />;
```

`styleMap` is a typed pass-through for readability — style objects already take
reactive values per property.

## Conditional regions

```tsx
import { when } from "@calvinjs/active-jsx";

<div>
  {when(
    isAuthenticated,
    () => <Dashboard />,
    () => <Login />,
  )}
</div>;
```

`when` renders the active branch between two comment anchors, disposes the old
branch before inserting the new one, subscribes only to the condition, and
re-renders only when the *truthiness* flips. Surrounding JSX is never touched.

For non-boolean structure, use `region`:

```tsx
import { region } from "@calvinjs/active-jsx";

{region(currentView, (value) => (value === "grid" ? <Grid /> : <List />))}
```

Structural replacement stays explicit: a plain ternary in JSX is evaluated once,
like any other JavaScript expression.

## Keyed lists

```tsx
import { list } from "@calvinjs/active-jsx";

<ul>
  {list(
    users,
    (user) => user.id,
    (user) => <UserCard user={user} />,
  )}
</ul>;
```

Entries are matched by key. Surviving keys keep their exact DOM nodes — focus,
scroll position, checkbox state, playing media and CSS transitions all survive a
reorder. New keys are created, missing keys are disposed and removed, and
entries may produce several sibling nodes. Duplicate keys are reported by the
development runtime.

Because a surviving key keeps its node, the render function is not re-run for
that entry. Put per-item values that change in a reactive value, or change the
key.

## Cleanup

```ts
import {
  dispose,
  disposeChildren,
  registerCleanup,
  replaceChildren,
  replaceNode,
  createRegion,
} from "@calvinjs/active-jsx";

dispose(node); // unsubscribe + remove listeners for node and its subtree
```

Every removal the library performs disposes first: `replaceNode`,
`replaceChildren`, `region.replace`, `region.clear`, `when` branch swaps and
`list` entry removal. `registerCleanup(node, fn)` adds your own teardown.

`createRegion` gives you the same guarantees imperatively, which is what you
want after a JSON response:

```ts
const content = createRegion(container);
content.replace(<Loading />);
content.replace(<Results data={data} />);
content.clear();
```

Removing a node with a raw DOM call (`node.remove()`, `innerHTML = ""`) cannot
be intercepted — the runtime installs no `MutationObserver` — so the
subscription stays alive until the source is collected. Use the library's
removal helpers, or call `dispose(node)` yourself. Custom elements should call
`dispose(this)` in `disconnectedCallback`.

## Static HTML generation

A separate runtime serializes JSX to HTML. It shares no code with the DOM
renderer and imports nothing from it.

```tsx
/** @jsxImportSource @calvinjs/active-jsx/server */
import { renderDocument } from "@calvinjs/active-jsx/server";

function Page() {
  return (
    <html lang="en">
      <head>
        <title>Static page</title>
      </head>
      <body>
        <main>
          <h1>Hello</h1>
          <p>This page ships no JavaScript.</p>
        </main>
      </body>
    </html>
  );
}

await Bun.write("./dist/index.html", renderDocument(<Page />));
```

Text and attributes are escaped, void elements are self-closing, `className`
becomes `class`, style objects are serialized, event handlers are dropped, and
nothing references the client runtime. There are no hydration scripts and no
marker attributes: the output is the HTML you wrote.

## Interactive islands

Most of a page is static HTML; only the interactive parts load JavaScript.

```html
<main>
  <h1>Account</h1>
  <div id="settings"></div>
  <script type="module" src="/assets/account-settings.js"></script>
</main>
```

```tsx
// account-settings.tsx
import { createRegion } from "@calvinjs/active-jsx";

const region = createRegion(document.querySelector("#settings")!);
region.replace(<SettingsForm />);
```

An island renders into an empty server-provided container, attaches behaviour to
known nodes, replaces an explicit region, or activates through a custom element.
There is no hydration: the server-rendered tree is never reconstructed,
reconciled or walked in the browser.

## Web Components

```tsx
import { dispose } from "@calvinjs/active-jsx";

class UserCard extends HTMLElement {
  connectedCallback() {
    this.replaceChildren(
      <article class="user-card">
        <h2>{this.getAttribute("name")}</h2>
      </article>,
    );
  }

  disconnectedCallback() {
    dispose(this);
  }
}

customElements.define("user-card", UserCard);
```

Light DOM is the recommended default for application UI: page styles apply and
nothing needs to cross a shadow boundary. Use Shadow DOM when you specifically
need isolation — attach a shadow root and append the same JSX to it.

Custom elements are also valid JSX tags. Any hyphenated tag is accepted and
loosely typed; declare its props by merging into `JSX.IntrinsicElements` when
you want them checked.

## Security

Server output escapes text and attribute values by default and drops malformed
attribute names. `unsafeHTML(trusted)` is the single, explicitly named escape
hatch, and passing user input to it is an XSS vulnerability. On the client,
`innerHTML` is the only unsafe sink and it is opt-in. No inline scripts, no
`eval`: a strict CSP works unmodified. Details in
[`docs/security.md`](docs/security.md).

## Bundle size

Measured with `bun run size` (each surface bundled alone, minified,
tree-shaken):

| surface | minified | gzip | brotli |
| --- | --- | --- | --- |
| client JSX runtime | 3,892 B | **1,560 B** | 1,344 B |
| \+ reactive bindings | 4,056 B | 1,631 B | 1,411 B |
| \+ keyed list | 4,946 B | 1,966 B | 1,717 B |
| \+ regions | 4,931 B | 1,942 B | 1,700 B |
| server renderer | 2,041 B | 943 B | 830 B |
| full client package | 6,987 B | **2,735 B** | 2,437 B |

Exports are side-effect free, so a bundler drops what you do not import: a page
that never calls `list()` does not pay for it. CI fails if any surface exceeds
its budget.

`dist/` ships unbundled ESM plus declarations, which is what makes that tree
shaking possible; `dist/active-jsx.min.js` is a single minified file for
`unpkg`/`jsdelivr`.

Benchmarks (`bun run benchmark`) run under happy-dom, not a browser engine, so
they are regression signals rather than performance claims. On that harness,
creating 1,000 elements through JSX is within a few percent of the equivalent
hand-written `document.createElement` code, and updating a reactive text node
costs about 40% more than assigning `text.data` yourself.

## Browser support

Modern evergreen browsers: Chrome/Edge 90+, Firefox 90+, Safari 15+. The runtime
uses `WeakMap`, `Map`, `Set`, `document.createElementNS`, `ChildNode.remove`,
`Element.replaceChildren`, `CSSStyleDeclaration.setProperty`, `dataset`,
`reportError` (with a `console.error` fallback) and optional chaining. No
polyfills are shipped and none are needed on those versions. Node/Bun are
supported for the server renderer, which touches no DOM API.

## API reference

### `@calvinjs/active-jsx` (client)

| Export | Description |
| --- | --- |
| `jsx`, `jsxs`, `Fragment` | automatic runtime entry points |
| `createElement(type, props)` | the same thing, callable directly |
| `createRef<T>()` | `{ current: T \| null }` |
| `when(condition, then, otherwise?)` | reactive conditional region |
| `region(source, render)` | reactive structural region |
| `createRegion(container)` | imperative region: `replace`, `clear` |
| `list(source, keyOf, render)` | keyed list |
| `classMap(map)`, `styleMap(style)` | class/style helpers |
| `bind(owner, source, apply)` | bind a reactive value to your own DOM work |
| `reactiveText(source)` | a `Text` node bound to a value |
| `dispose`, `disposeChildren`, `registerCleanup` | lifecycle |
| `replaceNode`, `replaceChildren`, `removeNode` | disposing DOM mutations |
| `appendChild`, `toNode`, `toNodes` | child normalization |
| `isReactiveValue`, `map`, `renderValue` | reactive protocol helpers |
| `fromStore(store, key)` | adapter for keyed stores such as active-state |

Types: `Component`, `JSXChild`, `JSXNode`, `ReactiveValue`, `Reactive`, `Ref`,
`RefObject`, `RefCallback`, `Cleanup`, `EventHandler`, `EventDescriptor`,
`StyleMap`, `ClassMap`, `KeyedStore`.

### `@calvinjs/active-jsx/server`

| Export | Description |
| --- | --- |
| `jsx`, `jsxs`, `Fragment` | serializing runtime |
| `render(node)` | JSX → HTML string, escaped |
| `renderDocument(node)` | `<!doctype html>` + `render` |
| `unsafeHTML(html)` | trusted, unescaped HTML |
| `isSafeHtml`, `escapeText`, `escapeAttribute`, `attributes` | building blocks |

Types: `SafeHtml`, `ServerChild`, `ServerComponent`.

### Entry points

`.`, `./client`, `./server`, `./jsx-runtime`, `./jsx-dev-runtime`,
`./server/jsx-runtime`, `./server/jsx-dev-runtime`.

## Examples

```bash
bun install
bun run examples        # build every example
bun run examples:serve  # http://localhost:5173
```

- `examples/static` — build-time HTML, zero JavaScript
- `examples/counter` — one reactive value, direct text-node updates
- `examples/todo-list` — keyed list, add/complete/remove/reorder
- `examples/active-state` — JSON fetch → store → exact bindings
- `examples/web-component` — custom element, light DOM, disposal

## Roadmap

Nothing here is required for 1.0; each item ships only if it stays small and
optional.

- an optional development-only detached-node diagnostic
- `list` move minimization when a measured workload needs it
- async server components, if they can stay out of the synchronous path
- a documented recipe for Shadow DOM styling

Explicitly out of scope: virtual DOM, hydration, hooks, context, synthetic
events, routers, data fetching, global state, CSS-in-JS, HTML-over-the-wire.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). `bun run check` runs lint, type tests,
tests, the build and the size budgets.

## License

MIT © Calvin Maighan
