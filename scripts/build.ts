/**
 * Build the package.
 *
 *   bun run build
 *   bun run build --watch
 *
 * Output is unbundled ESM, one file per module, plus declarations. Keeping the
 * module graph means every entry point shares one instance of the cleanup
 * registry and the dev hooks, and consumers tree-shake exactly what they skip.
 * A single-file minified bundle is emitted alongside it for CDN use.
 */
import { watch } from "node:fs";
import { rm } from "node:fs/promises";

async function build(): Promise<void> {
  await rm("dist", { recursive: true, force: true });

  const types = Bun.spawnSync(["bunx", "tsc", "-p", "tsconfig.build.json"], {
    stdout: "inherit",
    stderr: "inherit",
  });
  if (types.exitCode !== 0) process.exit(types.exitCode ?? 1);

  const cdn = await Bun.build({
    entrypoints: ["src/index.ts"],
    outdir: "dist",
    naming: "active-jsx.min.js",
    target: "browser",
    format: "esm",
    minify: true,
    sourcemap: "linked",
  });
  if (!cdn.success) {
    for (const log of cdn.logs) console.error(log);
    process.exit(1);
  }

  const bundle = cdn.outputs.find((output) => output.path.endsWith(".js"));
  console.log(
    `built dist/ (esm + types) and dist/active-jsx.min.js (${bundle?.size ?? 0} bytes)`,
  );
}

await build();

if (process.argv.includes("--watch")) {
  let pending: ReturnType<typeof setTimeout> | undefined;
  watch("src", { recursive: true }, () => {
    clearTimeout(pending);
    pending = setTimeout(() => {
      build().catch((error) => console.error(error));
    }, 50);
  });
  console.log("watching src…");
}
