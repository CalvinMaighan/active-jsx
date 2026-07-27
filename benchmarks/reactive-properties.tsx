import { signal } from "../tests/signal.ts";
import { bench } from "./harness.ts";

export function run(): void {
  const disabled = signal(false);
  const label = signal("save");
  const button = (
    <button disabled={disabled} title={label}>
      save
    </button>
  ) as HTMLButtonElement;
  document.body.appendChild(button);

  let flag = false;
  bench("update one reactive property", 10_000, () => {
    disabled.set((flag = !flag));
  });

  let n = 0;
  bench("update one reactive attribute", 10_000, () => {
    label.set(`save ${n++}`);
  });
}
