import { describe, expect, test } from "bun:test";
import {
  dispose,
  disposeChildren,
  registerCleanup,
  replaceChildren,
  replaceNode,
} from "@calvinjs/active-jsx";
import { signal } from "../signal.ts";

describe("cleanup", () => {
  test("dispose runs registered cleanups once", () => {
    const el = document.createElement("div");
    let calls = 0;
    registerCleanup(el, () => {
      calls++;
    });

    dispose(el);
    dispose(el);
    expect(calls).toBe(1);
  });

  test("dispose walks nested subtrees", () => {
    const value = signal("a");
    const tree = (
      <section>
        <div>
          <span title={value}>{value}</span>
        </div>
      </section>
    ) as HTMLElement;

    expect(value.subscribers).toBe(2);
    dispose(tree);
    expect(value.subscribers).toBe(0);
  });

  test("disposeChildren keeps the parent alive", () => {
    const value = signal("a");
    const parent = document.createElement("div");
    let parentCleanups = 0;
    registerCleanup(parent, () => {
      parentCleanups++;
    });
    parent.appendChild(<span>{value}</span>);

    disposeChildren(parent);
    expect(value.subscribers).toBe(0);
    expect(parentCleanups).toBe(0);
  });

  test("replaceChildren disposes the old children", () => {
    const value = signal("a");
    const parent = (<div>{<span>{value}</span>}</div>) as HTMLDivElement;

    replaceChildren(parent, <em>new</em>);
    expect(value.subscribers).toBe(0);
    expect(parent.innerHTML).toBe("<em>new</em>");

    replaceChildren(parent);
    expect(parent.childNodes.length).toBe(0);
  });

  test("replaceNode swaps one node and disposes it", () => {
    const value = signal("a");
    const parent = document.createElement("div");
    const old = (<span>{value}</span>) as HTMLSpanElement;
    parent.appendChild(old);

    replaceNode(old, <em>new</em>);
    expect(value.subscribers).toBe(0);
    expect(parent.innerHTML).toBe("<em>new</em>");
  });

  test("event listeners are removed on dispose", () => {
    let clicks = 0;
    const parent = (
      <div>
        <button
          onClick={() => {
            clicks++;
          }}
        />
      </div>
    ) as HTMLDivElement;
    const button = parent.firstChild as HTMLButtonElement;

    button.click();
    disposeChildren(parent);
    button.click();
    expect(clicks).toBe(1);
  });

  test("object refs are cleared on dispose", () => {
    const ref = { current: null as HTMLDivElement | null };
    const el = (<div ref={ref} />) as HTMLDivElement;
    expect(ref.current).toBe(el);

    dispose(el);
    expect(ref.current).toBe(null);
  });

  test("callback refs may return a cleanup", () => {
    let attached = false;
    const el = (
      <div
        ref={() => {
          attached = true;
          return () => {
            attached = false;
          };
        }}
      />
    ) as HTMLDivElement;

    expect(attached).toBe(true);
    dispose(el);
    expect(attached).toBe(false);
  });
});
