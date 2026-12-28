import test from "node:test";
import assert from "node:assert/strict";
import { changeSince, forecast, milestoneProgress, nextMilestone } from "../src/live-model.js";

const day = 86400000;
const hour = 3600000;
const now = Date.UTC(2026, 11, 28, 12);

test("the next milestone and progress toward it are correct", () => {
  assert.equal(nextMilestone(12913), 15000);
  assert.equal(nextMilestone(100000), null);
  assert.equal(milestoneProgress(10000), 0);
  assert.equal(milestoneProgress(12500), 0.5);
  assert.equal(milestoneProgress(200000), 1);
});

test("change is only shown when history covers the period", () => {
  const series = [{ time: now - 2 * day, groups: 100 }, { time: now - hour, groups: 110 }];
  assert.equal(changeSince(series, now - day, 120), null);
  assert.deepEqual(changeSince(series, now - 2 * day, 120), { from: 100, diff: 20, percent: 20 });
});

test("forecast needs three days of samples before it predicts", () => {
  const series = Array.from({ length: 48 }, (_, h) => ({ time: now - (48 - h) * hour, groups: 1000 + h }));
  assert.equal(forecast(series, 1048, now).ready, false);
});

test("forecast estimates a steady linear growth and the next milestone", () => {
  const series = Array.from({ length: 6 * 24 }, (_, h) => ({
    time: now - (6 * 24 - h) * hour,
    groups: 14000 + 100 * ((h - 6 * 24 + 1) / 24) + 100 * 6,
  }));
  const groups = series.at(-1).groups;
  const result = forecast(series, groups, now);
  assert.equal(result.ready, true);
  assert.ok(Math.abs(result.perDay - 100) < 0.01, `${result.perDay}`);
  assert.equal(result.target, 15000);
  assert.ok(Math.abs(result.days - (15000 - groups) / 100) < 0.01);
  assert.equal(result.inYear, Math.round(groups + 36500));
});

test("flat or falling counts give no milestone date", () => {
  const series = Array.from({ length: 5 * 24 }, (_, h) => ({ time: now - (5 * 24 - h) * hour, groups: 13000 }));
  const result = forecast(series, 13000, now);
  assert.equal(result.ready, true);
  assert.equal(result.date, null);
  assert.equal(result.target, null);
});
