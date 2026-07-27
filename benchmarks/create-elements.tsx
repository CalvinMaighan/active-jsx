import { bench } from "./harness.ts";

export function run(): void {
  bench("create 1,000 elements (jsx)", 100, () => {
    const host = document.createElement("div");
    for (let i = 0; i < 1000; i++) {
      host.appendChild(
        <div class="row" data-index={i}>
          <span>row {i}</span>
        </div>,
      );
    }
  });

  bench("create 1,000 elements (hand written dom)", 100, () => {
    const host = document.createElement("div");
    for (let i = 0; i < 1000; i++) {
      const row = document.createElement("div");
      row.setAttribute("class", "row");
      row.setAttribute("data-index", String(i));
      const span = document.createElement("span");
      span.append("row ", String(i));
      row.appendChild(span);
      host.appendChild(row);
    }
  });
}
