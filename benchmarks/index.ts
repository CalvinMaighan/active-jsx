/**
 * bun run benchmark
 *
 * These run against happy-dom, not a real browser engine, so treat the numbers
 * as regression signals and relative comparisons — not as browser performance
 * claims.
 */
import { GlobalRegistrator } from "@happy-dom/global-registrator";

GlobalRegistrator.register();

const { report } = await import("./harness.ts");

for (const module of [
  await import("./create-elements.tsx"),
  await import("./reactive-text.tsx"),
  await import("./reactive-properties.tsx"),
  await import("./keyed-list.tsx"),
  await import("./region.tsx"),
  await import("./static-html.tsx"),
]) {
  module.run();
}

report();
