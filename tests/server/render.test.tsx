/** @jsxImportSource @calvinjs/active-jsx/server */
import { describe, expect, test } from "bun:test";
import {
  render,
  renderDocument,
  type ServerComponent,
  unsafeHTML,
} from "@calvinjs/active-jsx/server";
import { signal } from "../signal.ts";

describe("server rendering", () => {
  test("serializes elements and children", () => {
    expect(render(<p>hello</p>)).toBe("<p>hello</p>");
    expect(render(<div id="a" class="b" />)).toBe(
      '<div id="a" class="b"></div>',
    );
  });

  test("escapes text content", () => {
    const evil = "<script>alert(1)</script>";
    expect(render(<p>{evil}</p>)).toBe(
      "<p>&lt;script&gt;alert(1)&lt;/script&gt;</p>",
    );
  });

  test("escapes attribute values", () => {
    const evil = '" onload="alert(1)';
    expect(render(<div title={evil} />)).toBe(
      '<div title="&quot; onload=&quot;alert(1)"></div>',
    );
  });

  test("void elements have no closing tag", () => {
    expect(render(<br />)).toBe("<br>");
    expect(render(<input type="text" value="a" />)).toBe(
      '<input type="text" value="a">',
    );
  });

  test("boolean attributes", () => {
    expect(render(<input disabled={true} />)).toBe("<input disabled>");
    expect(render(<input disabled={false} />)).toBe("<input>");
  });

  test("className becomes class and htmlFor becomes for", () => {
    expect(render(<div className="card" />)).toBe('<div class="card"></div>');
    expect(render(<label htmlFor="a" />)).toBe('<label for="a"></label>');
  });

  test("style objects and dataset are serialized", () => {
    expect(
      render(<div style={{ opacity: 0.5, backgroundColor: "red" }} />),
    ).toBe('<div style="opacity:0.5;background-color:red;"></div>');
    expect(render(<div dataset={{ userId: 3 }} />)).toBe(
      '<div data-user-id="3"></div>',
    );
  });

  test("fragments and arrays", () => {
    expect(
      render(
        <>
          <b>a</b>
          <i>b</i>
        </>,
      ),
    ).toBe("<b>a</b><i>b</i>");
    expect(render([1, "x", null, false, <b>c</b>])).toBe("1x<b>c</b>");
  });

  test("function components", () => {
    const Card: ServerComponent<{ title: string }> = ({ title, children }) => (
      <article>
        <h2>{title}</h2>
        {children}
      </article>
    );
    expect(render(<Card title="hi">body</Card>)).toBe(
      "<article><h2>hi</h2>body</article>",
    );
  });

  test("custom elements", () => {
    expect(render(<user-card name="ada" />)).toBe(
      '<user-card name="ada"></user-card>',
    );
  });

  test("reactive values are read once", () => {
    const value = signal("live");
    expect(render(<span title={value}>{value}</span>)).toBe(
      '<span title="live">live</span>',
    );
  });

  test("event handlers never reach the HTML", () => {
    const html = render(<button onClick={() => {}}>x</button>);
    expect(html).toBe("<button>x</button>");
  });

  test("unsafeHTML is the only escape hatch", () => {
    expect(render(<div>{unsafeHTML("<b>raw</b>")}</div>)).toBe(
      "<div><b>raw</b></div>",
    );
  });

  test("renderDocument prefixes a doctype and injects no scripts", () => {
    const html = renderDocument(
      <html lang="en">
        <head>
          <title>Static page</title>
        </head>
        <body>
          <h1>Hello</h1>
        </body>
      </html>,
    );
    expect(html.startsWith('<!doctype html><html lang="en">')).toBe(true);
    expect(html).not.toContain("<script");
    expect(html).not.toContain("active-jsx");
  });
});
