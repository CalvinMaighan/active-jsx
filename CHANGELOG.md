# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and this project
adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.0] - 2026-07-27

First release.

### Added

- Client JSX runtime (`jsx`, `jsxs`, `jsxDEV`, `Fragment`) creating native DOM
  nodes immediately, with function components, fragments, arrays, primitives
  and custom elements.
- Native prop handling: `class`/`className`, string and object styles,
  `dataset`, `data-*`, `aria-*`, boolean attributes, DOM-property-first
  handling for `value`, `checked`, `disabled`, `hidden`, `open` and friends,
  and automatic SVG namespacing.
- Native events through `addEventListener`, including a descriptor form for
  `capture`, `once`, `passive` and `signal`, and `on:` for case-sensitive
  custom events.
- Callback refs and object refs (`createRef`) pointing at the exact node.
- Structural reactive protocol (`ReactiveValue`, `isReactiveValue`, `map`) with
  fine-grained bindings for text, properties, attributes, classes, styles and
  dataset entries.
- `fromStore` adapter for keyed stores such as `@calvinjs/active-state`, with no
  dependency in either direction.
- Cleanup registry (`registerCleanup`, `dispose`, `disposeChildren`,
  `replaceNode`, `replaceChildren`, `removeNode`) with recursive disposal.
- Explicit structural primitives: `when`, `region`, `createRegion`.
- Keyed list reconciliation (`list`) preserving node identity, focus and local
  DOM state.
- Separate server renderer (`@calvinjs/active-jsx/server`) with escaping by
  default, `unsafeHTML`, void elements, style serialization and no client
  runtime references.
- TypeScript JSX types built on `HTMLElementTagNameMap`, `SVGElementTagNameMap`
  and `GlobalEventHandlersEventMap`, with reactive props, typed refs and event
  targets, and hyphenated custom elements.
- Development diagnostics in `jsx-dev-runtime` (duplicate keys, unsupported
  children, invalid handlers and refs, disposed regions, reparented nodes,
  unsafe HTML, subscriber errors) that cost production bundles nothing.
- Bun build, size budgets, benchmarks, five examples and CI.

[Unreleased]: https://github.com/calvinmaighan/active-jsx/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/calvinmaighan/active-jsx/releases/tag/v0.1.0
