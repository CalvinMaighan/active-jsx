import { signal } from "../tests/signal.ts";
import { bench } from "./harness.ts";

export function run(): void {
  const count = signal(0);
  const view = (<span>{count}</span>) as HTMLSpanElement;
  document.body.appendChild(view);

  let next = 0;
  bench("update one reactive text node", 10_000, () => {
    count.set(++next);
  });

  const text = document.createTextNode("0");
  document.body.appendChild(text);
  let manual = 0;
  bench("update one Text node by hand", 10_000, () => {
    text.data = String(++manual);
  });
}
