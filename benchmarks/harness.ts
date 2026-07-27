export type Result = { name: string; ops: number; ms: number };

const results: Result[] = [];

/** Time `run` over `iterations` calls, after a short warmup. */
export function bench(name: string, iterations: number, run: () => void): void {
  for (let i = 0; i < Math.min(iterations, 50); i++) run();

  const start = performance.now();
  for (let i = 0; i < iterations; i++) run();
  const ms = performance.now() - start;

  results.push({ name, ops: (iterations / ms) * 1000, ms });
}

export function report(): void {
  const width = Math.max(...results.map((r) => r.name.length));
  console.log(`${"benchmark".padEnd(width)}      ops/s     total`);
  for (const result of results) {
    console.log(
      `${result.name.padEnd(width)}${Math.round(result.ops).toLocaleString("en-US").padStart(11)}${`${result.ms.toFixed(1)}ms`.padStart(10)}`,
    );
  }
}
