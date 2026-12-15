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
