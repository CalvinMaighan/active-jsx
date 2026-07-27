/** @jsxImportSource @calvinjs/active-jsx/server */
/**
 * Render the static example to HTML at build time.
 *
 *   bun run scripts/generate-static.tsx
 */
import { renderDocument } from "@calvinjs/active-jsx/server";
import { Page } from "../examples/static/page.tsx";

const OUT = "examples/static/dist";

const html = renderDocument(<Page />);

if (html.includes("<script")) {
  console.error("static output contains a script tag");
  process.exit(1);
}

await Bun.write(`${OUT}/index.html`, html);
await Bun.write(`${OUT}/style.css`, Bun.file("examples/style.css"));

console.log(`static example: ${OUT}/index.html (${html.length} bytes, 0 js)`);
