import { describe, expect, test } from "bun:test";
import { dispose, list } from "@calvinjs/active-jsx";
import { signal } from "../signal.ts";

type Item = { id: number; label: string };

const item = (id: number, label = `item-${id}`): Item => ({ id, label });

function mount(items: ReturnType<typeof signal<Item[]>>) {
  const host = document.createElement("ul");
  host.appendChild(
    list(
      items,
      (entry) => entry.id,
      (entry) => <li data-id={entry.id}>{entry.label}</li>,
    ),
  );
  return host;
}

const labels = (host: HTMLElement) =>
  [...host.querySelectorAll("li")].map((li) => li.textContent);

describe("keyed list", () => {
  test("initial render", () => {
    const items = signal([item(1), item(2)]);
    const host = mount(items);
    expect(labels(host)).toEqual(["item-1", "item-2"]);
  });

  test("append, prepend and insert reuse existing nodes", () => {
    const items = signal([item(1), item(2)]);
    const host = mount(items);
    const first = host.querySelector("li")!;

    items.set([item(1), item(2), item(3)]);
    expect(labels(host)).toEqual(["item-1", "item-2", "item-3"]);

    items.set([item(0), item(1), item(2), item(3)]);
    expect(labels(host)).toEqual(["item-0", "item-1", "item-2", "item-3"]);

    items.set([item(0), item(1), item(9), item(2), item(3)]);
    expect(labels(host)).toEqual([
      "item-0",
      "item-1",
      "item-9",
      "item-2",
      "item-3",
    ]);
    // The node created for key 1 is still the same object.
    expect(host.querySelector('[data-id="1"]')).toBe(first);
  });

  test("remove disposes the removed entries only", () => {
    const items = signal([item(1), item(2), item(3)]);
    const host = mount(items);
    const kept = host.querySelector('[data-id="3"]')!;

    items.set([item(3)]);
    expect(labels(host)).toEqual(["item-3"]);
    expect(host.querySelector('[data-id="3"]')).toBe(kept);
  });

  test("reorder moves existing nodes", () => {
    const items = signal([item(1), item(2), item(3)]);
    const host = mount(items);
    const nodes = [...host.querySelectorAll("li")];

    items.set([item(3), item(1), item(2)]);
    expect(labels(host)).toEqual(["item-3", "item-1", "item-2"]);
    expect([...host.querySelectorAll("li")]).toEqual([
      nodes[2]!,
      nodes[0]!,
      nodes[1]!,
    ]);
  });

  test("reversal keeps every node identity", () => {
    const items = signal([item(1), item(2), item(3), item(4)]);
    const host = mount(items);
    const byKey = new Map(
      [...host.querySelectorAll("li")].map((li) => [li.dataset["id"], li]),
    );

    items.set([item(4), item(3), item(2), item(1)]);
    expect(labels(host)).toEqual(["item-4", "item-3", "item-2", "item-1"]);
    for (const li of host.querySelectorAll("li")) {
      expect(byKey.get(li.dataset["id"])).toBe(li);
    }
  });

  test("replacing data keeps nodes when keys are stable", () => {
    const items = signal([item(1, "old")]);
    const host = mount(items);
    const node = host.querySelector("li")!;

    items.set([item(1, "new")]);
    // Same key, same node: item content is not re-rendered by the list.
    expect(host.querySelector("li")).toBe(node);
  });

  test("preserves focus and local DOM state across reorders", () => {
    const items = signal([item(1), item(2)]);
    const host = document.createElement("div");
    document.body.appendChild(host);
    host.appendChild(
      list(
        items,
        (entry) => entry.id,
        (entry) => <input data-id={entry.id} />,
      ),
    );

    const input = host.querySelector<HTMLInputElement>('[data-id="1"]')!;
    input.value = "typed";
    input.focus();
    expect(document.activeElement).toBe(input);

    items.set([item(2), item(1)]);
    expect(host.querySelector('[data-id="1"]')).toBe(input);
    expect(input.value).toBe("typed");
    expect(document.activeElement).toBe(input);
    host.remove();
  });

  test("entries may produce several sibling nodes", () => {
    const items = signal([item(1), item(2)]);
    const host = document.createElement("dl");
    host.appendChild(
      list(
        items,
        (entry) => entry.id,
        (entry) => (
          <>
            <dt>{entry.label}</dt>
            <dd>{entry.id}</dd>
          </>
        ),
      ),
    );

    expect(host.querySelectorAll("dt").length).toBe(2);
    items.set([item(2)]);
    expect(host.querySelectorAll("dt").length).toBe(1);
    expect(host.querySelector("dt")!.textContent).toBe("item-2");
  });

  test("duplicate keys are reported and still render", () => {
    const warnings: unknown[] = [];
    const original = console.warn;
    console.warn = (...args: unknown[]) => warnings.push(args[0]);
    try {
      const items = signal([item(1), item(1)]);
      const host = mount(items);
      expect(host.querySelectorAll("li").length).toBe(2);
      expect(warnings.length).toBe(1);

      items.set([item(1)]);
      expect(host.querySelectorAll("li").length).toBe(1);
    } finally {
      console.warn = original;
    }
  });

  test("disposing the container unsubscribes the list", () => {
    const items = signal([item(1)]);
    const host = mount(items);
    expect(items.subscribers).toBe(1);

    dispose(host);
    expect(items.subscribers).toBe(0);
  });

  test("accepts a static array", () => {
    const host = document.createElement("ul");
    host.appendChild(
      list(
        [item(1), item(2)],
        (entry) => entry.id,
        (entry) => <li>{entry.label}</li>,
      ),
    );
    expect(labels(host)).toEqual(["item-1", "item-2"]);
  });
});
