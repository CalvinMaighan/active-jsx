import { describe, expect, test } from "bun:test";
import { bind, classMap, dispose, map } from "@calvinjs/active-jsx";
import { signal } from "../signal.ts";

describe("reactive bindings", () => {
  test("a reactive child becomes one Text node", () => {
    const count = signal(0);
    const span = (<span>count: {count}</span>) as HTMLSpanElement;

    expect(span.childNodes.length).toBe(2);
    const text = span.childNodes[1] as Text;
    expect(text.nodeType).toBe(3);
    expect(span.textContent).toBe("count: 0");

    count.set(5);
    // The exact same Text node is mutated.
    expect(span.childNodes[1]).toBe(text);
    expect(text.data).toBe("5");
    expect(span.textContent).toBe("count: 5");
  });

  test("reactive DOM properties update in place", () => {
    const loading = signal(false);
    const button = (
      <button disabled={loading}>save</button>
    ) as HTMLButtonElement;

    expect(button.disabled).toBe(false);
    loading.set(true);
    expect(button.disabled).toBe(true);
  });

  test("reactive attributes update in place", () => {
    const label = signal("close");
    const el = (<div aria-label={label} />) as HTMLDivElement;

    expect(el.getAttribute("aria-label")).toBe("close");
    label.set("dismiss");
    expect(el.getAttribute("aria-label")).toBe("dismiss");
  });

  test("reactive classes", () => {
    const active = signal(false);
    const el = (
      <div class={classMap({ card: true, active })} />
    ) as HTMLDivElement;

    expect(el.getAttribute("class")).toBe("card");
    active.set(true);
    expect(el.getAttribute("class")).toBe("card active");
  });

  test("reactive styles only touch the affected property", () => {
    const opacity = signal(1);
    const el = (
      <div style={{ opacity, transform: "scale(1)" }} />
    ) as HTMLDivElement;

    expect(el.style.opacity).toBe("1");
    opacity.set(0.25);
    expect(el.style.opacity).toBe("0.25");
    expect(el.style.transform).toBe("scale(1)");
  });

  test("reactive dataset values", () => {
    const id = signal(1);
    const el = (<div dataset={{ id }} />) as HTMLDivElement;

    expect(el.dataset["id"]).toBe("1");
    id.set(2);
    expect(el.dataset["id"]).toBe("2");
  });

  test("one source can drive several DOM operations", () => {
    const value = signal("a");
    const el = (
      <div title={value} data-value={value}>
        {value}
      </div>
    ) as HTMLDivElement;

    expect(el.title).toBe("a");
    value.set("b");
    expect(el.getAttribute("title")).toBe("b");
    expect(el.getAttribute("data-value")).toBe("b");
    expect(el.textContent).toBe("b");
    expect(value.subscribers).toBe(3);
  });

  test("map only emits when the projection changes", () => {
    const user = signal({ name: "ada", age: 36 });
    const name = map(user, (u) => u.name);
    let updates = 0;
    const span = (<span>{name}</span>) as HTMLSpanElement;
    const text = span.firstChild as Text;
    const original = text.data;

    const stop = name.subscribe(() => {
      updates++;
    });
    user.set({ name: "ada", age: 37 });
    expect(updates).toBe(0);
    user.set({ name: "grace", age: 45 });
    expect(updates).toBe(1);
    expect(span.textContent).toBe("grace");
    expect(original).toBe("ada");
    stop();
  });

  test("disposal unsubscribes every binding", () => {
    const value = signal("a");
    const el = (<div title={value}>{value}</div>) as HTMLDivElement;
    expect(value.subscribers).toBe(2);

    dispose(el);
    expect(value.subscribers).toBe(0);

    value.set("b");
    expect(el.getAttribute("title")).toBe("a");
  });

  test("a throwing binding does not break its siblings", () => {
    const value = signal("a");
    const reported: unknown[] = [];
    const originalError = console.error;
    const originalReport = globalThis.reportError;
    console.error = (error: unknown) => reported.push(error);
    globalThis.reportError = (error: unknown) => reported.push(error);

    try {
      // Registered first, so it runs before the sibling binding.
      bind(document.createElement("div"), value, () => {
        throw new Error("boom");
      });
      const span = (<span>{value}</span>) as HTMLSpanElement;

      value.set("b");
      expect(span.textContent).toBe("b");
      // Once for the initial apply, once for the update: reported, not swallowed.
      expect(reported.length).toBe(2);
    } finally {
      console.error = originalError;
      globalThis.reportError = originalReport;
    }
  });
});
