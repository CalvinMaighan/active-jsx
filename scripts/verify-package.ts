/**
 * Pack the package and consume it from a clean install.
 *
 *   bun run verify:package
 *
 * Catches everything `bun test` cannot see: exports map, declaration paths,
 * `files`, and whether the published JavaScript actually runs.
 */
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const root = process.cwd();
const dir = await mkdtemp(join(tmpdir(), "active-jsx-verify-"));

try {
  const pack = Bun.spawnSync(["bun", "pm", "pack", "--destination", dir], {
    stdout: "pipe",
    stderr: "inherit",
  });
  if (pack.exitCode !== 0) process.exit(pack.exitCode ?? 1);

  const { version } = await Bun.file(join(root, "package.json")).json();
  const tarball = join(dir, `calvinjs-active-jsx-${version}.tgz`);

  await Bun.write(
    join(dir, "app/package.json"),
    JSON.stringify({
      name: "verify-consumer",
      private: true,
      type: "module",
      dependencies: { "@calvinjs/active-jsx": tarball },
    }),
  );

  await Bun.write(
    join(dir, "app/client.tsx"),
    `import { createRef, list, when } from "@calvinjs/active-jsx";
const ref = createRef<HTMLInputElement>();
export const view = (
  <section>
    <input ref={ref} value="ok" disabled={false} />
    {when(true, () => <p>ok</p>)}
    <ul>{list([{ id: 1 }], (row) => row.id, (row) => <li>{row.id}</li>)}</ul>
  </section>
);
`,
  );

  await Bun.write(
    join(dir, "app/tsconfig.json"),
    JSON.stringify({
      compilerOptions: {
        lib: ["ESNext", "DOM", "DOM.Iterable"],
        target: "ES2022",
        module: "ESNext",
        moduleResolution: "bundler",
        strict: true,
        noEmit: true,
        skipLibCheck: true,
        jsx: "react-jsx",
        jsxImportSource: "@calvinjs/active-jsx",
      },
      include: ["*.tsx"],
    }),
  );

  const install = Bun.spawnSync(["bun", "install"], {
    cwd: join(dir, "app"),
    stdout: "pipe",
    stderr: "inherit",
  });
  if (install.exitCode !== 0) process.exit(install.exitCode ?? 1);

  // Server renderer, straight from the tarball.
  const { renderDocument, unsafeHTML } = await import(
    join(dir, "app/node_modules/@calvinjs/active-jsx/dist/server/index.js")
  );
  const { jsx } = await import(
    join(
      dir,
      "app/node_modules/@calvinjs/active-jsx/dist/server/jsx-runtime.js",
    )
  );
  const html = renderDocument(
    jsx("main", { children: ["<script>", unsafeHTML("<b>ok</b>")] }),
  );
  if (!html.startsWith("<!doctype html>") || html.includes("<script>")) {
    throw new Error(`unexpected server output: ${html}`);
  }

  // Client entry, bundled by a consumer's build.
  const built = await Bun.build({
    entrypoints: [join(dir, "app/client.tsx")],
    target: "browser",
    minify: true,
  });
  if (!built.success) {
    for (const log of built.logs) console.error(log);
    process.exit(1);
  }
  const code = await built.outputs[0]!.text();
  if (/\breact\b/.test(code) || !code.includes("createElementNS")) {
    throw new Error("client bundle does not look like active-jsx output");
  }

  const types = Bun.spawnSync(
    ["bunx", "tsc", "--noEmit", "-p", "tsconfig.json"],
    {
      cwd: join(dir, "app"),
      stdout: "inherit",
      stderr: "inherit",
    },
  );
  if (types.exitCode !== 0) process.exit(types.exitCode ?? 1);

  console.log(
    `clean install ok: server render, ${code.length} byte client bundle, types resolve`,
  );
} finally {
  await rm(dir, { recursive: true, force: true });
}
