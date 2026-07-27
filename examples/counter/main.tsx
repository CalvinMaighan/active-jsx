import { map } from "@calvinjs/active-jsx";
import { signal } from "../signal.ts";

const count = signal(0);
const doubled = map(count, (value) => value * 2);

function Counter() {
  return (
    <section class="counter">
      <output>{count}</output>
      <p>
        doubled: <strong>{doubled}</strong>
      </p>
      <div class="actions">
        <button type="button" onClick={() => count.set((value) => value - 1)}>
          −
        </button>
        <button type="button" onClick={() => count.set(0)}>
          reset
        </button>
        <button type="button" onClick={() => count.set((value) => value + 1)}>
          +
        </button>
      </div>
    </section>
  );
}

document.querySelector("#app")!.append(<Counter />);
