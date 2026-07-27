# Contributing

## Setup

```bash
bun install
bun run check   # lint + type tests + tests + build + size budgets
```

Useful individually:

```bash
bun test                 # unit, integration and DOM tests (happy-dom)
bun run test:types       # type-level tests, including @ts-expect-error cases
bun run lint             # biome
bun run format           # biome, writing changes
bun run build            # bundles + declarations into dist/
bun run size             # per-surface size table + budget check
bun run benchmark        # happy-dom benchmarks
bun run examples:serve   # build and serve the examples
```

## Ground rules

The package exists to stay small and predictable. Before adding code:

1. **No runtime dependencies.** Ever, in the published package.
2. **No virtual DOM, no rerendering, no hydration, no synthetic events, no
   hooks, no DOM scanning, no generated ids.** Reactive updates must mutate the
   exact node held by a subscriber closure.
3. **Client and server code stay apart.** `src/client` must not import
   `src/server` and vice versa; shared code lives in `src/shared` and must be
   DOM-free.
4. **Every removal disposes first.** New APIs that remove or replace nodes run
   cleanups before mutating the DOM.
5. **New public API needs a test, a type test if it is typed, and a README
   entry.**
6. **Size is a budget, not a vibe.** `bun run size` must pass; if a change
   legitimately grows a surface, update the budget in `scripts/size.ts` and say
   so in the PR.

Development diagnostics belong in `jsx-dev-runtime` through `devHooks`, so
production bundles keep the call site and not the message.

## Commits and releases

Conventional commits (`feat:`, `fix:`, `docs:`, `perf:`, `refactor:`, `test:`,
`chore:`), semantic versioning, and a `CHANGELOG.md` entry for anything
user-visible.

Releases are cut from a tag:

```bash
git tag v0.1.0 && git push origin v0.1.0
```

The release workflow reruns `bun run check` and publishes with npm provenance.
It needs an `NPM_TOKEN` repository secret with publish rights to the
`@calvinjs` scope; without it the workflow stops before publishing.
