const target = process.env.LOAD_URL;
if (!target)
  throw new Error("Määra LOAD_URL avaliku tulemuste lehe täieliku aadressina.");
const loadUrl: string = target;
const total = Math.max(1, Number(process.env.LOAD_REQUESTS ?? 1000));
const concurrency = Math.max(
  1,
  Math.min(total, Number(process.env.LOAD_CONCURRENCY ?? 100)),
);
const durations: number[] = [];
let failures = 0;
let next = 0;

async function worker() {
  while (true) {
    const index = next;
    next += 1;
    if (index >= total) return;
    const started = performance.now();
    try {
      const response = await fetch(loadUrl, { redirect: "follow" });
      if (!response.ok) failures += 1;
      await response.arrayBuffer();
    } catch {
      failures += 1;
    }
    durations.push(performance.now() - started);
  }
}

await Promise.all(Array.from({ length: concurrency }, () => worker()));
durations.sort((a, b) => a - b);
const percentile = (part: number) =>
  durations[
    Math.min(durations.length - 1, Math.floor(durations.length * part))
  ] ?? 0;
console.log(
  JSON.stringify(
    {
      target,
      total,
      concurrency,
      failures,
      successRate: `${(((total - failures) / total) * 100).toFixed(2)}%`,
      p50Ms: Math.round(percentile(0.5)),
      p95Ms: Math.round(percentile(0.95)),
      p99Ms: Math.round(percentile(0.99)),
    },
    null,
    2,
  ),
);
if (failures > 0) process.exitCode = 1;

export {};
