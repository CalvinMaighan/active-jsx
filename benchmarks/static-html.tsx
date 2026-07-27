/** @jsxImportSource @calvinjs/active-jsx/server */
import { render } from "@calvinjs/active-jsx/server";
import { bench } from "./harness.ts";

const rows = Array.from({ length: 100 }, (_, i) => ({
  id: i,
  name: `row ${i}`,
}));

export function run(): void {
  bench("serialize a 100 row table to HTML", 1_000, () => {
    render(
      <table>
        <tbody>
          {rows.map((row) => (
            <tr data-id={row.id}>
              <td>{row.id}</td>
              <td>{row.name}</td>
            </tr>
          ))}
        </tbody>
      </table>,
    );
  });
}
