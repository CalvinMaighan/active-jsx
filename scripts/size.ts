/**
 * Measure what each public surface actually costs a browser.
 *
 * Every surface is bundled on its own (no code splitting) so the number is
 * "what you pay if you import exactly this", tree shaking included.
 *
 *   bun run size
 *   bun run scripts/size.ts --json
 */
import { rm } from "node:fs/promises";
import { brotliCompressSync, constants, gzipSync } from "node:zlib";

type Surface = {
  name: string;
  /** Module source used as the bundle entry point. */
  source: string;
  /** gzip budget in bytes; CI fails above it. */
  budget: number;
};

/** `keep` defeats tree shaking so the measurement is the real cost. */
const keep = (imports: string, values: string) =>
  `${imports}\n(globalThis as any).__keep = [${values}];`;

const SURFACES: Surface[] = [
  {
    name: "client jsx runtime",
    source: keep(
      `import { jsx, jsxs, Fragment } from "../src/client/jsx-runtime.ts";`,
      "jsx, jsxs, Fragment",
    ),
    budget: 1650,
  },
  {
    name: "+ reactive bindings",
    source: keep(
      `import { jsx, jsxs, Fragment } from "../src/client/jsx-runtime.ts";
import { bind, reactiveText } from "../src/client/reactive.ts";
import { dispose, disposeChildren } from "../src/client/cleanup.ts";`,
      "jsx, jsxs, Fragment, bind, reactiveText, dispose, disposeChildren",
    ),
    budget: 1725,
  },
  {
    name: "+ keyed list",
    source: keep(
      `import { jsx, jsxs, Fragment } from "../src/client/jsx-runtime.ts";
import { list } from "../src/client/list.ts";`,
      "jsx, jsxs, Fragment, list",
    ),
    budget: 2075,
  },
  {
    name: "+ regions",
    source: keep(
      `import { jsx, jsxs, Fragment } from "../src/client/jsx-runtime.ts";
import { region, when, createRegion } from "../src/client/region.ts";`,
      "jsx, jsxs, Fragment, region, when, createRegion",
    ),
    budget: 2050,
  },
  {
    name: "server renderer",
    source: keep(
      `import { jsx, jsxs, Fragment, render, renderDocument, unsafeHTML } from "../src/server/index.ts";`,
      "jsx, jsxs, Fragment, render, renderDocument, unsafeHTML",
    ),
    budget: 1000,
  },
  {
    name: "full client package",
    source: keep(`import * as api from "../src/index.ts";`, "api"),
    budget: 2900,
  },
];

const gzip = (code: string) => gzipSync(code, { level: 9 }).length;
const brotli = (code: string) =>
  brotliCompressSync(code, {
    params: { [constants.BROTLI_PARAM_QUALITY]: 11 },
  }).length;

const TEMP = ".size";
await rm(TEMP, { recursive: true, force: true });

const rows: {
  name: string;
  raw: number;
  gzip: number;
  brotli: number;
  budget: number;
}[] = [];

for (const [index, surface] of SURFACES.entries()) {
  const entry = `${TEMP}/entry-${index}.ts`;
  await Bun.write(entry, surface.source);

  const result = await Bun.build({
    entrypoints: [entry],
    target: "browser",
    format: "esm",
    minify: true,
    splitting: false,
  });
  if (!result.success) {
    for (const log of result.logs) console.error(log);
    process.exit(1);
  }

  const code = await result.outputs[0]!.text();
  rows.push({
    name: surface.name,
    raw: Buffer.byteLength(code),
    gzip: gzip(code),
    brotli: brotli(code),
    budget: surface.budget,
  });
}

await rm(TEMP, { recursive: true, force: true });

if (process.argv.includes("--json")) {
  console.log(JSON.stringify(rows, null, 2));
} else {
  console.log("surface                     min    gzip  brotli  budget");
  for (const row of rows) {
    const flag = row.gzip > row.budget ? " OVER" : "";
    console.log(
      `${row.name.padEnd(24)}${String(row.raw).padStart(6)}${String(row.gzip).padStart(8)}${String(row.brotli).padStart(8)}${String(row.budget).padStart(8)}${flag}`,
    );
  }
}

const over = rows.filter((row) => row.gzip > row.budget);
if (over.length > 0) {
  console.error(
    `\nsize budget exceeded: ${over.map((row) => row.name).join(", ")}`,
  );
  process.exit(1);
}
