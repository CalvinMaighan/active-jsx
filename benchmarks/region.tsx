import { region } from "@calvinjs/active-jsx";
import { signal } from "../tests/signal.ts";
import { bench } from "./harness.ts";

export function run(): void {
  const view = signal(0);
  const host = document.createElement("div");
  host.appendChild(
    region(view, (value) => (
      <section>
        <h2>view {value}</h2>
        <p>content</p>
      </section>
    )),
  );
  document.body.appendChild(host);

  let n = 0;
  bench("replace a structural region", 5_000, () => {
    view.set(++n);
  });
}
