import { describe, expect, test } from "bun:test";
import { createRegion, dispose, region, when } from "@calvinjs/active-jsx";
import { signal } from "../signal.ts";

describe("regions", () => {
  test("when renders the active branch only", () => {
    const authenticated = signal(false);
    const host = (
      <div>
        {when(
          authenticated,
          () => (
            <span>dashboard</span>
          ),
          () => (
            <span>login</span>
          ),
        )}
      </div>
    ) as HTMLDivElement;

    expect(host.textContent).toBe("login");
    authenticated.set(true);
    expect(host.textContent).toBe("dashboard");
  });

  test("when does not re-render while truthiness is stable", () => {
    const user = signal<{ name: string } | null>(null);
    let renders = 0;
    const host = (
      <div>
        {when(user, () => {
          renders++;
          return <span>in</span>;
        })}
      </div>
    ) as HTMLDivElement;

    expect(renders).toBe(0);
    user.set({ name: "ada" });
    expect(renders).toBe(1);
    user.set({ name: "grace" });
    expect(renders).toBe(1);
    expect(host.textContent).toBe("in");
  });

  test("when disposes the previous branch", () => {
    const flag = signal(true);
    const value = signal("a");
    const host = (
      <div>
        {when(
          flag,
          () => (
            <span title={value}>{value}</span>
          ),
          () => (
            <em>off</em>
          ),
        )}
      </div>
    ) as HTMLDivElement;

    expect(value.subscribers).toBe(2);
    flag.set(false);
    expect(value.subscribers).toBe(0);
    expect(host.textContent).toBe("off");
  });

  test("region swaps structure on value change", () => {
    const view = signal<"grid" | "list">("grid");
    const host = (
      <div>
        {region(view, (value) =>
          value === "grid" ? <b>grid</b> : <i>list</i>,
        )}
      </div>
    ) as HTMLDivElement;

    expect(host.innerHTML).toContain("<b>grid</b>");
    view.set("list");
    expect(host.innerHTML).toContain("<i>list</i>");
    expect(host.innerHTML).not.toContain("<b>");
  });

  test("region leaves siblings untouched", () => {
    const view = signal(1);
    const host = (
      <div>
        <header>head</header>
        {region(view, (value) => (
          <span>{value}</span>
        ))}
        <footer>foot</footer>
      </div>
    ) as HTMLDivElement;
    const header = host.querySelector("header");
    const footer = host.querySelector("footer");

    view.set(2);
    expect(host.querySelector("header")).toBe(header);
    expect(host.querySelector("footer")).toBe(footer);
    expect(host.querySelector("span")!.textContent).toBe("2");
  });

  test("createRegion replaces and clears imperatively", () => {
    const container = document.createElement("div");
    container.appendChild(<p>static</p>);
    const content = createRegion(container);

    content.replace(<span>loading</span>);
    expect(container.textContent).toBe("staticloading");

    const value = signal("x");
    content.replace(<span>{value}</span>);
    expect(value.subscribers).toBe(1);

    content.replace(
      <>
        <span>a</span>
        <span>b</span>
      </>,
    );
    expect(value.subscribers).toBe(0);
    expect(container.querySelectorAll("span").length).toBe(2);

    content.clear();
    expect(container.textContent).toBe("static");
  });

  test("disposing the host unsubscribes the region", () => {
    const view = signal(1);
    const host = (
      <div>
        {region(view, (value) => (
          <span>{value}</span>
        ))}
      </div>
    ) as HTMLDivElement;

    expect(view.subscribers).toBe(1);
    dispose(host);
    expect(view.subscribers).toBe(0);
  });

  test("when accepts a static condition", () => {
    const node = when(
      true,
      () => <b>yes</b>,
      () => <i>no</i>,
    );
    expect((node as HTMLElement).outerHTML).toBe("<b>yes</b>");
  });
});
