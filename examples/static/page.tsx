/** @jsxImportSource @calvinjs/active-jsx/server */
import type { SafeHtml } from "@calvinjs/active-jsx/server";

const links = [
  { href: "../counter/index.html", label: "Counter" },
  { href: "../todo-list/index.html", label: "Todo list" },
  { href: "../active-state/index.html", label: "active-state" },
  { href: "../web-component/index.html", label: "Web component" },
];

export function Page(): SafeHtml {
  return (
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>active-jsx · static page</title>
        <link rel="stylesheet" href="./style.css" />
      </head>
      <body>
        <main>
          <h1>Static page</h1>
          <p class="lede">
            This document was serialized by{" "}
            <code>@calvinjs/active-jsx/server</code> at build time. It ships
            zero JavaScript: no runtime, no hydration script, no framework
            marker attributes.
          </p>
          <section>
            <h2>Interactive examples</h2>
            <ul>
              {links.map((link) => (
                <li>
                  <a href={link.href}>{link.label}</a>
                </li>
              ))}
            </ul>
          </section>
          <p class="muted">
            View source: the only asset this page loads is a stylesheet.
          </p>
        </main>
      </body>
    </html>
  );
}
