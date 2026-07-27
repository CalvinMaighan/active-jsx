import { fromStore, list, map, region } from "@calvinjs/active-jsx";
import * as ActiveState from "@calvinjs/active-state";

type User = { id: number; name: string; email: string };
type UsersSlice = { status: "idle" | "loading" | "ready"; items: User[] };

// 1. one keyed store, initialised once
ActiveState.init({
  USERS: { status: "idle", items: [] } satisfies UsersSlice,
});

// 2. the slice becomes a ReactiveValue; `map` selects fields without re-emitting
const users = fromStore<UsersSlice>(ActiveState, "USERS");
const status = map(users, (slice) => slice.status);
const items = map(users, (slice) => slice.items);
const count = map(items, (list) => list.length);

// 3. a JSON API call, faked with a timeout so the example runs offline
const PAGES: User[][] = [
  [
    { id: 1, name: "Ada Lovelace", email: "ada@example.com" },
    { id: 2, name: "Grace Hopper", email: "grace@example.com" },
  ],
  [
    { id: 2, name: "Grace Hopper", email: "grace@example.dev" },
    { id: 3, name: "Radia Perlman", email: "radia@example.com" },
    { id: 1, name: "Ada Lovelace", email: "ada@example.com" },
  ],
];

let page = 0;

async function loadUsers() {
  ActiveState.set(
    "USERS",
    (slice: UsersSlice | undefined): UsersSlice => ({
      ...slice!,
      status: "loading",
    }),
  );

  // Stand-in for: await fetch("/api/users").then((response) => response.json())
  const payload = await new Promise<User[]>((resolve) =>
    setTimeout(() => resolve(PAGES[page++ % PAGES.length]!), 400),
  );

  ActiveState.set("USERS", { status: "ready", items: payload });
}

function App() {
  return (
    <section>
      <button type="button" onClick={loadUsers}>
        fetch users
      </button>

      {region(status, (value) =>
        value === "loading" ? <p class="muted">loading…</p> : null,
      )}

      <ul>
        {list(
          items,
          (user) => user.id,
          (user) => (
            <li data-id={user.id}>
              <span>
                <strong>{user.name}</strong> · {user.email}
              </span>
            </li>
          ),
        )}
      </ul>

      <p class="muted">
        <strong>{count}</strong> users. Fetch twice: only the changed rows are
        rebuilt, the row for Grace keeps its DOM node.
      </p>
    </section>
  );
}

document.querySelector("#app")!.append(<App />);
