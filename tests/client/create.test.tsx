import { describe, expect, test } from "bun:test";
import type { Component } from "@calvinjs/active-jsx";
import { signal } from "../signal.ts";

describe("jsx creation", () => {
  test("creates a native element", () => {
    const el = (<div id="root" />) as HTMLDivElement;
    expect(el).toBeInstanceOf(HTMLElement);
    expect(el.tagName).toBe("DIV");
    expect(el.id).toBe("root");
  });

  test("creates svg elements in the svg namespace", () => {
    const svg = (<svg viewBox="0 0 10 10" />) as SVGElement;
    expect(svg.namespaceURI).toBe("http://www.w3.org/2000/svg");
    expect(svg.getAttribute("viewBox")).toBe("0 0 10 10");

    const circle = (<circle cx="1" />) as SVGElement;
    expect(circle.namespaceURI).toBe("http://www.w3.org/2000/svg");
  });

  test("nests children, arrays and nested arrays", () => {
    const el = (
      <ul>
        <li>a</li>
        {[<li>b</li>, [<li>c</li>]]}
      </ul>
    ) as HTMLUListElement;
    expect(el.querySelectorAll("li").length).toBe(3);
    expect(el.textContent).toBe("abc");
  });

  test("fragments produce a DocumentFragment with no wrapper", () => {
    const fragment = (
      <>
        <b>one</b>
        <i>two</i>
      </>
    ) as DocumentFragment;
    expect(fragment).toBeInstanceOf(DocumentFragment);
    expect(fragment.childNodes.length).toBe(2);

    const host = document.createElement("div");
    host.appendChild(fragment);
    expect(host.innerHTML).toBe("<b>one</b><i>two</i>");
  });

  test("skips null, undefined and boolean children", () => {
    const el = (
      <p>
        {null}
        {undefined}
        {false}
        {true}
        text
      </p>
    ) as HTMLParagraphElement;
    expect(el.textContent).toBe("text");
  });

  test("renders primitive children", () => {
    const el = (
      <p>
        {"a"}
        {1}
        {2n}
      </p>
    ) as HTMLParagraphElement;
    expect(el.textContent).toBe("a12");
  });

  test("function components are plain functions", () => {
    const Hello: Component<{ name: string }> = ({ name, children }) => (
      <h1>
        Hello {name}
        {children}
      </h1>
    );

    const el = (<Hello name="world">!</Hello>) as HTMLHeadingElement;
    expect(el.outerHTML).toBe("<h1>Hello world!</h1>");
  });

  test("components may return text, arrays, fragments or nothing", () => {
    const Text = () => "plain";
    const List = () => [<li>a</li>, <li>b</li>];
    const Nothing = () => null;

    expect((<Text />).textContent).toBe("plain");
    expect((<List />).childNodes.length).toBe(2);
    expect((<Nothing />).childNodes.length).toBe(0);
  });

  test("components may return a reactive value", () => {
    const label = signal("a");
    const Label = () => label;
    const node = <Label />;
    expect(node.textContent).toBe("a");
    label.set("b");
    expect(node.textContent).toBe("b");
  });

  test("custom elements work without registration", () => {
    const el = (<user-card name="ada" />) as HTMLElement;
    expect(el.tagName).toBe("USER-CARD");
    expect(el.getAttribute("name")).toBe("ada");
  });

  test("rejects unsupported children", () => {
    expect(() => <div>{{ nope: true } as any}</div>).toThrow(TypeError);
  });
});
