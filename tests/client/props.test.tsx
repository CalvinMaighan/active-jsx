import { describe, expect, test } from "bun:test";
import { classMap, createRef, styleMap } from "@calvinjs/active-jsx";

describe("props", () => {
  test("class and className both set the class attribute", () => {
    const el = (element: Node) => element as HTMLDivElement;
    expect(el(<div class="card" />).getAttribute("class")).toBe("card");
    expect(el(<div className="card" />).getAttribute("class")).toBe("card");
    expect(el(<div class={false} />).hasAttribute("class")).toBe(false);
  });

  test("classMap joins truthy entries", () => {
    const el = (
      <div class={classMap({ card: true, active: false, big: 1 })} />
    ) as HTMLDivElement;
    expect(el.getAttribute("class")).toBe("card big");
  });

  test("static style objects set individual properties", () => {
    const el = (
      <div style={styleMap({ opacity: 0.5, backgroundColor: "red" })} />
    ) as HTMLDivElement;
    expect(el.style.opacity).toBe("0.5");
    expect(el.style.backgroundColor).toBe("red");
  });

  test("string styles set the style attribute", () => {
    const el = (<div style="color: red" />) as HTMLDivElement;
    expect(el.getAttribute("style")).toBe("color: red");
  });

  test("boolean properties use the DOM property", () => {
    const button = (<button disabled={true} />) as HTMLButtonElement;
    expect(button.disabled).toBe(true);

    const enabled = (<button disabled={false} />) as HTMLButtonElement;
    expect(enabled.disabled).toBe(false);
    expect(enabled.hasAttribute("disabled")).toBe(false);
  });

  test("boolean attributes render as bare attributes", () => {
    const input = (
      <input required={true} aria-hidden={true} />
    ) as HTMLInputElement;
    expect(input.getAttribute("aria-hidden")).toBe("");
    expect(input.required).toBe(true);
  });

  test("input value and checked use properties, not attributes", () => {
    const input = (<input value="hello" checked={true} />) as HTMLInputElement;
    expect(input.value).toBe("hello");
    expect(input.checked).toBe(true);
    expect(input.getAttribute("value")).toBe(null);
  });

  test("select value picks the matching option", () => {
    const select = (
      <select value="b">
        <option value="a">a</option>
        <option value="b">b</option>
      </select>
    ) as HTMLSelectElement;
    expect(select.value).toBe("b");
    expect(select.selectedIndex).toBe(1);
  });

  test("data-* and aria-* pass through as attributes", () => {
    const el = (<div data-id="7" aria-label="close" />) as HTMLDivElement;
    expect(el.getAttribute("data-id")).toBe("7");
    expect(el.dataset["id"]).toBe("7");
    expect(el.getAttribute("aria-label")).toBe("close");
  });

  test("the dataset prop writes camelCase keys", () => {
    const el = (
      <div dataset={{ userId: 3, missing: null }} />
    ) as HTMLDivElement;
    expect(el.dataset["userId"]).toBe("3");
    expect(el.getAttribute("data-user-id")).toBe("3");
    expect(el.dataset["missing"]).toBeUndefined();
  });

  test("htmlFor becomes for", () => {
    expect(
      ((<label htmlFor="a" />) as HTMLLabelElement).getAttribute("for"),
    ).toBe("a");
    expect(((<label for="a" />) as HTMLLabelElement).getAttribute("for")).toBe(
      "a",
    );
  });

  test("svg attributes are set as attributes", () => {
    const path = (<path d="M0 0" stroke-width="2" />) as SVGElement;
    expect(path.getAttribute("d")).toBe("M0 0");
    expect(path.getAttribute("stroke-width")).toBe("2");
  });

  test("callback refs receive the exact node", () => {
    let seen: HTMLButtonElement | undefined;
    const button = (
      <button
        ref={(node) => {
          seen = node;
        }}
      >
        save
      </button>
    ) as HTMLButtonElement;
    expect(seen).toBe(button);
    // Children exist by the time the ref runs.
    expect(seen?.textContent).toBe("save");
  });

  test("object refs receive the exact node", () => {
    const input = createRef<HTMLInputElement>();
    const el = (<input ref={input} />) as HTMLInputElement;
    expect(input.current).toBe(el);
  });

  test("invalid refs throw", () => {
    expect(() => <div ref={"nope" as any} />).toThrow(TypeError);
  });
});
