const assert = require("node:assert/strict");
const {
  thresholds,
  duration,
  seasonal,
  cumulative,
  runoff,
} = require("./analysis.js");
assert.deepEqual(duration([0, 2, 2, 5]), [
  [20, 5, 1],
  [60, 2, 3],
  [80, 0, 4],
]);
assert.deepEqual(thresholds([1, 2, 3, 4]), [1, 1, 1.25, 2.5, 3.75, 4, 4]);
assert.equal(thresholds([0.0001])[3], 0);
const days = [
  ["2020-02-29", 10],
  ["2020-03-01", 5],
  ["2021-03-01", 7],
];
const seasons = seasonal(days, 2021);
assert.equal(seasons[0][1], null);
assert.equal(seasons[1][5], 6);
const boundary = [
  ["2020-09-30", 2],
  ["2020-10-01", 3],
  ["2021-01-01", 8],
];
assert.deepEqual(
  cumulative(boundary, true).map((r) => r[2]),
  [2020, 2021, 2021],
);
assert.equal(cumulative(boundary, true)[1][1], 3 * 0.0000229568 * 86400);
assert.equal(cumulative(boundary, false)[2][1], 8 * 0.0000229568 * 86400);
assert.ok(Math.abs(runoff(1, 1) - 2.4465755455488) < 1e-10);
const { volumeYears, envelope, similarity } = require("./analysis.js");
const entries = Array.from({ length: 731 }, (_, i) => [
  new Date(Date.UTC(2019, 0, 1 + i)).toISOString().slice(0, 10),
  1,
]);
assert.deepEqual([...volumeYears(entries, true).keys()], [2020]);
assert.deepEqual([...volumeYears(entries.slice(1), false).keys()], [2020]);
const years = volumeYears(entries, false);
const leap = envelope(years, [2019, 2020], false).find((r) => r[0] === "02-29");
assert.equal(leap[6], null);
assert.equal(leap.at(-1), 1);
assert.equal(leap[7], 60 * 0.0000229568 * 86400);
const a = new Map(entries.slice(0, 5).map(([d], i) => [d, i]));
const b = new Map([...a].slice(1).map(([d, q]) => [d, -q]));
const sites = new Map([
  ["A", a],
  ["B", b],
  ["C", new Map(entries.slice(0, 4))],
]);
const result = similarity(sites);
assert.equal(result.dates.length, 3);
assert.ok(Math.abs(result.rows[0][2] + 1) < 1e-12);
assert.equal(result.rows[0][3], null);
assert.equal(
  similarity(
    new Map([
      ["A", a],
      ["D", new Map(entries.slice(5))],
    ]),
  ).dates.length,
  0,
);

const { periodStats, flowEvents } = require("./analysis.js");
const sampleDays = [0, 1, 2, 3, 4, 5, 6, null, 10, 10, 0].map((q, i) => [
  new Date(Date.UTC(2020, 0, 1 + i)).toISOString().slice(0, 10),
  q,
]);
const stats = periodStats(sampleDays);
assert.equal(stats.zero, 2);
assert.equal(stats.observed, 10);
assert.equal(stats.missing, 1);
assert.equal(stats.mean, 4.1);
assert.equal(stats.min7, 3);
assert.equal(stats.max7, 3);
assert.equal(stats.highDate, "2020-01-09");
assert.equal(periodStats(sampleDays.slice(6)).min7, null);
assert.equal(periodStats(sampleDays.slice(0, 1)).cv, null);
const events = flowEvents(sampleDays, 4, true);
assert.equal(events.observed, 10);
assert.equal(events.hits, 4);
assert.deepEqual(
  events.events.map((e) => [e.length, e.partial]),
  [
    [2, true],
    [2, true],
  ],
);
assert.equal(events.annual, null);
assert.equal(flowEvents(sampleDays, 1, false).hits, 2);
assert.equal(flowEvents(entries, 0, true).annual, 0.5);
