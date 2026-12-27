import assert from "node:assert/strict";
import { test } from "node:test";
import {
  alabasterRange, chandelierDiameter, downrod, fcToLux, foyerDrop, luxToFc,
  pendantLayout, pitchAngle, roomLumens, sconceProjection,
} from "./formulas.js";

function near(actual, expected, tolerance = 1e-9) {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} ≠ ${expected}`);
}

test("diameter uses one unit throughout", () => {
  assert.equal(chandelierDiameter(14, 16), 2.5);
  assert.equal(chandelierDiameter(168, 192), 30);
  near(chandelierDiameter(4.2672, 4.8768), 0.762);
});

test("a landing reduces both total drop and adjustable suspension", () => {
  assert.deepEqual(foyerDrop(240, 36, 96, 54, 6), { drop: 108, suspension: 48 });
  assert.equal(foyerDrop(240, 0, 96, 54, 6).suspension, 84);
  near(foyerDrop(6096, 914.4, 2438.4, 1371.6, 152.4).suspension, 1219.2);
});

test("an exact fit permits zero suspension, including decimal metres", () => {
  assert.equal(foyerDrop(2.4, 0, 2.1, 0.3).suspension, 0);
  assert.equal(downrod(2.4, 0, 0, 2.1, 0.3).rod, 0);
});

test("impossible drops, negative hardware and zero widths fail", () => {
  assert.throws(() => foyerDrop(120, 24, 84, 12, 1), RangeError);
  assert.throws(() => foyerDrop(120, 0, 84, 12, -1), RangeError);
  assert.throws(() => chandelierDiameter(10, 0), RangeError);
});

test("foot-candles and lux convert in both directions", () => {
  near(fcToLux(1), 10.76391041671);
  near(luxToFc(100), 9.290304);
  near(luxToFc(fcToLux(37.5)), 37.5);
  assert.equal(fcToLux(0), 0);
});

test("paired area and illuminance units give the same flux", () => {
  assert.equal(roomLumens(180, 20), 3600);
  near(roomLumens(16.7225472, 215.27820833419), 3600);
  assert.equal(roomLumens(20, 0), 0);
});

test("utilization, maintenance and separate transmission apply once", () => {
  near(roomLumens(180, 20, 0.60, 0.80), 7500);
  near(roomLumens(180, 20, 0.60, 0.80, 0.50), 15000);
});

test("alabaster increases the baseline by 45 to 60 percent", () => {
  assert.deepEqual(alabasterRange(7500), [10875, 12000]);
  assert.deepEqual(alabasterRange(0), [0, 0]);
  assert.throws(() => alabasterRange(-1), RangeError);
});

test("area, illuminance and loss factors have physical bounds", () => {
  for (const args of [[0, 20], [20, -1], [1, 1, 0], [1, 1, 1, 1.01],
    [1, 1, 1, 1, -0.5], [1, 1, 1e-200, 1e-200]]) {
    assert.throws(() => roomLumens(...args), RangeError);
  }
  assert.throws(() => luxToFc(-1), RangeError);
});

test("two pendants over an 84-inch island", () => {
  assert.deepEqual(pendantLayout(84, 16, 2), {
    centers: [21, 63], spacing: 42, gap: 26, endGap: 13,
  });
});

test("three pendants over the same island", () => {
  assert.deepEqual(pendantLayout(84, 10, 3), {
    centers: [14, 42, 70], spacing: 28, gap: 18, endGap: 9,
  });
  near(pendantLayout(2133.6, 254, 3).gap, 457.2);
});

test("a specified inset measures to the outer centers", () => {
  assert.deepEqual(pendantLayout(2400, 300, 3, 300), {
    centers: [300, 1200, 2100], spacing: 900, gap: 600, endGap: 150,
  });
});

test("a rim setback becomes a center inset after adding one radius", () => {
  const pair = pendantLayout(84, 12, 2, 12 + 6);
  const trio = pendantLayout(84, 12, 3, 6 + 6);
  assert.deepEqual(pair.centers, [18, 66]);
  assert.deepEqual(trio.centers, [12, 42, 72]);
  assert.equal(pair.gap, 36);
  assert.equal(trio.gap, 18);
});

test("touching, overlapping, overhanging or unsupported layouts fail", () => {
  for (const args of [[1.8, 0.6, 3], [72, 25, 3], [72, 16, 2, 7], [84, 10, 4]]) {
    assert.throws(() => pendantLayout(...args), RangeError);
  }
});

test("each whole pitch from 0/12 to 12/12 matches the reference table", () => {
  const angles = [0, 4.7636, 9.4623, 14.0362, 18.4349, 22.6199, 26.5651,
    30.2564, 33.6901, 36.8699, 39.8056, 42.5104, 45];
  angles.forEach((angle, pitch) => {
    near(pitchAngle(pitch), angle, 0.00005);
    near(downrod(120, 12, pitch, 84, 12).rod, 24 + pitch);
  });
});

test("6/12 pitch uses horizontal run and a plumb rod", () => {
  const result = downrod(120, 48, 6, 96, 18, 2);
  near(result.angle, 26.565051177078);
  assert.equal(result.mount, 144);
  assert.equal(result.drop, 48);
  assert.equal(result.rod, 28);
  near(downrod(3048, 1219.2, 6, 2438.4, 457.2, 50.8).rod, 711.2);
});

test("negative run descends from the reference, including fractional pitch", () => {
  near(downrod(144, -48, 4.5, 96, 18, 2).rod, 10);
  near(downrod(144, 0, 12, 96, 18, 2).rod, 28);
});

test("out-of-domain pitch and insufficient rod space fail", () => {
  for (const p of [-0.1, 12.1]) assert.throws(() => pitchAngle(p), RangeError);
  assert.throws(() => downrod(120, -48, 6, 96, 18), RangeError);
});

test("ADA lower edge is exclusive and upper edge inclusive", () => {
  assert.equal(sconceProjection(27, 5, "in"), "outside_band");
  assert.equal(sconceProjection(27.01, 5, "in"), "exceeds_limit");
  assert.equal(sconceProjection(80, 4, "in"), "within_limit");
  assert.equal(sconceProjection(80, 4.001, "in"), "exceeds_limit");
  assert.equal(sconceProjection(80.01, 5, "in"), "outside_band");
});

test("metric screening uses the published 100 mm limit", () => {
  assert.equal(sconceProjection(685, 150, "mm"), "outside_band");
  assert.equal(sconceProjection(2030, 100, "mm"), "within_limit");
  assert.equal(sconceProjection(2031, 105, "mm"), "outside_band");
  assert.equal(sconceProjection(150, 10, "cm"), "within_limit");
  assert.equal(sconceProjection(150, 10.2, "cm"), "exceeds_limit");
  assert.equal(sconceProjection(1500, 101.6, "mm"), "exceeds_limit");
});

test("sconce checks require an explicit unit and nonnegative dimensions", () => {
  assert.throws(() => sconceProjection(60, 4), RangeError);
  assert.throws(() => sconceProjection(60, 4, "ft"), RangeError);
  assert.throws(() => sconceProjection(60, -1, "in"), RangeError);
});

test("non-finite numbers, numeric strings and booleans are rejected", () => {
  for (const value of [NaN, Infinity, -Infinity, "1", true, null]) {
    assert.throws(() => roomLumens(10, value), TypeError);
    assert.throws(() => downrod(120, value, 6, 84, 10), TypeError);
  }
});
