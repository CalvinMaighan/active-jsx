/**
 * Build every example into `examples/<name>/dist` and render the static one.
 *
 *   bun run examples
 */
import { rm } from "node:fs/promises";

const CLIENT_EXAMPLES = [
  "counter",
  "todo-list",
  "active-state",
  "web-component",
];

for (const name of CLIENT_EXAMPLES) {
  const outdir = `examples/${name}/dist`;
  await rm(outdir, { recursive: true, force: true });

  const result = await Bun.build({
    entrypoints: [`examples/${name}/main.tsx`],
    outdir,
    target: "browser",
    format: "esm",
    minify: true,
    sourcemap: "linked",
  });

  if (!result.success) {
    for (const log of result.logs) console.error(log);
    process.exit(1);
  }

  await Bun.write(
    `${outdir}/index.html`,
    (await Bun.file(`examples/${name}/index.html`).text()).replace(
      '"../style.css"',
      '"./style.css"',
    ),
  );
  await Bun.write(`${outdir}/style.css`, Bun.file("examples/style.css"));

  const bytes = result.outputs
    .filter((output) => output.path.endsWith(".js"))
    .reduce((total, output) => total + output.size, 0);
  console.log(`${name.padEnd(15)} ${outdir}/main.js (${bytes} bytes minified)`);
}

const staticExample = Bun.spawnSync(
  ["bun", "run", "scripts/generate-static.tsx"],
  { stdout: "inherit", stderr: "inherit" },
);
process.exit(staticExample.exitCode ?? 0);
