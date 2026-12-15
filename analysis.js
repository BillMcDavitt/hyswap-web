const levels = [5, 10, 25, 50, 75, 90, 95];
function thresholds(values) {
  const sorted = [...values].sort((a, b) => a - b);
  return levels.map((p) => {
    const rank = Math.min(
      sorted.length - 1,
      Math.max(0, ((sorted.length + 1) * p) / 100 - 1),
    );
    const i = Math.floor(rank);
    const v = sorted[i] + (sorted[Math.ceil(rank)] - sorted[i]) * (rank - i);
    return v > 0 && v < 0.001 ? 0 : v;
  });
}
function duration(values) {
  const counts = new Map();
  for (const q of values) counts.set(q, (counts.get(q) || 0) + 1);
  let n = 0;
  return [...counts.keys()]
    .sort((a, b) => b - a)
    .map((q) => {
      n += counts.get(q);
      return [(100 * n) / (values.length + 1), q, n];
    });
}
function seasonal(entries, year) {
  const days = new Map();
  for (const [d, q] of entries) {
    const md = d.slice(5);
    if (!days.has(md)) days.set(md, { values: [], current: null });
    const row = days.get(md);
    row.values.push(q);
    if (d.slice(0, 4) === String(year)) row.current = q;
  }
  return [...days.keys()].sort().map((md) => {
    const { current, values } = days.get(md);
    return [md, current, ...thresholds(values), values.length];
  });
}
function cumulative(entries, water) {
  let last, total;
  return entries.map(([d, q]) => {
    const year = +d.slice(0, 4) + (water && +d.slice(5, 7) >= 10 ? 1 : 0);
    if (year !== last) total = 0;
    last = year;
    total += q;
    return [d, total * 0.0000229568 * 86400, year];
  });
}
function runoff(q, area) {
  return (q * 86400 * 0.3048 ** 3) / (area * 1000);
}
if (typeof module !== "undefined")
  module.exports = { thresholds, duration, seasonal, cumulative, runoff };
