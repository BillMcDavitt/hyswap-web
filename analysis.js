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
// USGS rolling_average rounds daily inputs to two decimals, ties to even.
function dailyInput(value) {
  const scaled = value * 100,
    floor = Math.floor(scaled);
  return (
    (scaled - floor === 0.5 && floor % 2 === 0 ? floor : Math.round(scaled)) /
    100
  );
}
function seasonal(entries, year) {
  const days = new Map();
  for (const [d, q] of entries) {
    const md = d.slice(5);
    if (!days.has(md)) days.set(md, { values: [], current: null });
    const row = days.get(md);
    row.values.push(dailyInput(q));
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

// Use month-day keys so a leap day never shifts subsequent observations.
function volumeYears(entries, water) {
  const groups = new Map();
  for (const [date, value, y] of cumulative(entries, water)) {
    if (!groups.has(y)) groups.set(y, new Map());
    groups.get(y).set(date.slice(5), value);
  }
  for (const [y, days] of groups) {
    const length = (Date.UTC(y + 1, 0, 1) - Date.UTC(y, 0, 1)) / 86400000;
    if (days.size !== length) groups.delete(y);
  }
  return groups;
}
function envelope(groups, selected, water) {
  const byDay = new Map();
  for (const days of groups.values())
    for (const [md, v] of days) {
      if (!byDay.has(md)) byDay.set(md, []);
      byDay.get(md).push(dailyInput(v));
    }
  const key = (md) => (water && md < "10-01" ? "1" + md : "0" + md);
  return [...byDay.keys()]
    .sort((a, b) => key(a).localeCompare(key(b)))
    .map((md) => {
      const v = byDay.get(md),
        p = thresholds(v);
      return [
        md,
        Math.min(...v),
        p[2],
        p[3],
        p[4],
        Math.max(...v),
        ...selected.map((y) => groups.get(y).get(md) ?? null),
        v.length,
      ];
    });
}
function similarity(sites) {
  const ids = [...sites.keys()],
    series = [...sites.values()];
  const dates = [...series[0].keys()]
    .filter((d) => series.every((m) => m.has(d)))
    .sort();
  const centered = series.map((m) => {
    const values = dates.map((d) => m.get(d));
    const mean = values.reduce((s, v) => s + v, 0) / values.length;
    if (values.every((v) => v === values[0])) return null;
    const diff = values.map((v) => v - mean);
    const norm = Math.sqrt(diff.reduce((s, v) => s + v * v, 0));
    return diff.map((v) => v / norm);
  });
  const rows = centered.map((a, i) => [
    ids[i],
    ...centered.map((b, j) => {
      if (!a || !b || dates.length < 2) return null;
      if (i === j) return 1;
      return Math.min(
        1,
        Math.max(
          -1,
          a.reduce((s, v, k) => s + v * b[k], 0),
        ),
      );
    }),
  ]);
  return { rows, dates };
}
if (typeof module !== "undefined")
  Object.assign(module.exports, { volumeYears, envelope, similarity });
