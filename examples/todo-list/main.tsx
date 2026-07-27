import { classMap, list, map, when } from "@calvinjs/active-jsx";
import { signal } from "../signal.ts";

type Todo = { id: number; title: string; done: boolean };

const todos = signal<Todo[]>([
  { id: 1, title: "read the README", done: true },
  { id: 2, title: "delete a framework", done: false },
  { id: 3, title: "ship a static page", done: false },
]);

const remaining = map(todos, (items) => items.filter((t) => !t.done).length);
const empty = map(todos, (items) => items.length === 0);

let nextId = 4;

const update = (id: number, patch: Partial<Todo>) =>
  todos.set((items) =>
    items.map((item) => (item.id === id ? { ...item, ...patch } : item)),
  );

const move = (id: number, offset: number) =>
  todos.set((items) => {
    const index = items.findIndex((item) => item.id === id);
    const target = index + offset;
    if (index < 0 || target < 0 || target >= items.length) return items;
    const next = [...items];
    const [item] = next.splice(index, 1);
    next.splice(target, 0, item!);
    return next;
  });

function TodoItem(todo: Todo) {
  return (
    <li class={classMap({ done: todo.done })} data-id={todo.id}>
      <input
        type="checkbox"
        checked={todo.done}
        onChange={(event) =>
          update(todo.id, { done: event.currentTarget.checked })
        }
      />
      <span>{todo.title}</span>
      <button type="button" onClick={() => move(todo.id, -1)}>
        ↑
      </button>
      <button type="button" onClick={() => move(todo.id, 1)}>
        ↓
      </button>
      <button
        type="button"
        onClick={() =>
          todos.set((items) => items.filter((i) => i.id !== todo.id))
        }
      >
        remove
      </button>
    </li>
  );
}

function App() {
  let input: HTMLInputElement | undefined;

  return (
    <section>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          const title = input?.value.trim();
          if (!title) return;
          todos.set((items) => [
            ...items,
            { id: nextId++, title, done: false },
          ]);
          input!.value = "";
          input!.focus();
        }}
      >
        <input
          type="text"
          placeholder="what needs doing?"
          ref={(node) => {
            input = node;
          }}
        />
        <button type="submit">add</button>
      </form>

      <ul>
        {list(
          todos,
          (todo) => todo.id,
          (todo) => (
            <TodoItem {...todo} />
          ),
        )}
      </ul>

      {when(empty, () => (
        <p class="muted">Nothing left. Reordering keeps the same DOM nodes.</p>
      ))}

      <p class="muted">
        <strong>{remaining}</strong> remaining
      </p>
    </section>
  );
}

document.querySelector("#app")!.append(<App />);
