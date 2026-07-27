/**
 * Serve the built examples.
 *
 *   bun run examples:serve
 */
const EXAMPLES = [
  "static",
  "counter",
  "todo-list",
  "active-state",
  "web-component",
];

const index = `<!doctype html><meta charset="utf-8"><title>active-jsx examples</title>
<link rel="stylesheet" href="/static/style.css">
<main><h1>active-jsx examples</h1><ul>${EXAMPLES.map(
  (name) => `<li><a href="/${name}/">${name}</a></li>`,
).join("")}</ul></main>`;

const server = Bun.serve({
  port: Number(process.env["PORT"] ?? 5173),
  async fetch(request) {
    const { pathname } = new URL(request.url);
    if (pathname === "/")
      return new Response(index, { headers: { "content-type": "text/html" } });

    const [name, ...rest] = pathname.slice(1).split("/");
    if (!name || !EXAMPLES.includes(name))
      return new Response("not found", { status: 404 });

    const file = Bun.file(
      `examples/${name}/dist/${rest.join("/") || "index.html"}`,
    );
    return (await file.exists())
      ? new Response(file)
      : new Response("not found", { status: 404 });
  },
});

console.log(`examples on ${server.url}`);
