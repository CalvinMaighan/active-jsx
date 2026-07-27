import { afterEach, describe, expect, test } from "bun:test";
import { fromStore, list, map, when } from "@calvinjs/active-jsx";
import * as ActiveState from "@calvinjs/active-state";

type User = { id: number; name: string };
type Users = { loading: boolean; items: User[] };

afterEach(() => {
  ActiveState.reset();
});

function boot(initial: Users) {
  ActiveState.init({ USERS: initial });
  return fromStore<Users>(ActiveState, "USERS");
}

describe("@calvinjs/active-state integration", () => {
  test("state slices bind through the structural protocol", () => {
    const users = boot({ loading: false, items: [{ id: 1, name: "ada" }] });
    const items = map(users, (state) => state.items);
    const loading = map(users, (state) => state.loading);

    const view = (
      <section>
        <ul>
          {list(
            items,
            (user) => user.id,
            (user) => (
              <li data-id={user.id}>{user.name}</li>
            ),
          )}
        </ul>
        {when(loading, () => (
          <p>loading…</p>
        ))}
      </section>
    ) as HTMLElement;

    expect(view.querySelectorAll("li").length).toBe(1);
    expect(view.textContent).not.toContain("loading");

    ActiveState.set("USERS", (previous: Users | undefined) => ({
      ...previous!,
      loading: true,
    }));
    expect(view.textContent).toContain("loading");
  });

  test("a JSON response updates only the affected nodes", () => {
    const users = boot({ loading: true, items: [{ id: 1, name: "ada" }] });
    const items = map(users, (state) => state.items);

    const host = document.createElement("ul");
    host.appendChild(
      list(
        items,
        (user) => user.id,
        (user) => <li data-id={user.id}>{user.name}</li>,
      ),
    );
    const first = host.querySelector('[data-id="1"]')!;

    // Simulated `await fetch(...).then((r) => r.json())`.
    const payload: Users = {
      loading: false,
      items: [
        { id: 1, name: "ada" },
        { id: 2, name: "grace" },
      ],
    };
    ActiveState.set("USERS", payload);

    expect(host.querySelectorAll("li").length).toBe(2);
    expect(host.querySelector('[data-id="1"]')).toBe(first);
  });

  test("active-state never learns about the DOM", () => {
    const users = boot({ loading: false, items: [] });
    // The adapter is structural: get + subscribe, nothing else.
    expect(typeof users.get).toBe("function");
    expect(typeof users.subscribe).toBe("function");
    expect(Object.keys(users).sort()).toEqual(["get", "subscribe"]);
  });
});
