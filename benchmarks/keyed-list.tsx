import { list } from "@calvinjs/active-jsx";
import { signal } from "../tests/signal.ts";
import { bench } from "./harness.ts";

type Row = { id: number; label: string };

const rows = (count: number, offset = 0): Row[] =>
  Array.from({ length: count }, (_, i) => ({
    id: i + offset,
    label: `row ${i + offset}`,
  }));

export function run(): void {
  bench("render a 1,000 item keyed list", 20, () => {
    const host = document.createElement("ul");
    host.appendChild(
      list(
        rows(1000),
        (row) => row.id,
        (row) => <li>{row.label}</li>,
      ),
    );
  });

  const items = signal(rows(1000));
  const host = document.createElement("ul");
  host.appendChild(
    list(
      items,
      (row) => row.id,
      (row) => <li>{row.label}</li>,
    ),
  );
  document.body.appendChild(host);

  let reversed = false;
  bench("reverse a 1,000 item keyed list", 20, () => {
    const next = [...items.get()];
    next.reverse();
    reversed = !reversed;
    items.set(next);
  });

  bench("swap two rows in a 1,000 item list", 200, () => {
    const next = [...items.get()];
    const a = next[1]!;
    next[1] = next[998]!;
    next[998] = a;
    items.set(next);
  });

  bench("replace every row (new keys)", 20, () => {
    items.set(rows(1000, Math.random()));
  });
}
