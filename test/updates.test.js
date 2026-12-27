import test from "node:test";
import assert from "node:assert/strict";
import { incidents } from "../src/status.js";
import { identity, adapt, csvScenes } from "../src/design/kit.js";
import { formats } from "../src/design/model.js";

test("incident recovery and gaps", () => {
  const rows = [500, 0, 200, 503].map((code, i) => ({
    time: i * 1800000,
    code,
  }));
  assert.equal(incidents(rows, 5500000)[0].current, true);
  const events = incidents(rows, 10000000);
  assert.equal(events.length, 2);
  assert.equal(events[1].end, 3600000);
  assert.equal(events[0].current, undefined);
});
test("identity, format changes and CSV substitution", () => {
  const d = identity("Test Brand", "{{city}}", (a) => a, 0);
  const before = JSON.stringify(d);
  for (const size of formats)
    assert.equal(adapt(d, ...size).layers[2].text, "TB");
  const rows = csvScenes('title;city\n"A;B";Århus\nC;Odense', d);
  assert.equal(rows[0].layers[0].text, "A;B");
  assert.equal(rows[1].layers[1].text, "Odense");
  assert.throws(() => csvScenes("wrong\n1", d));
  assert.equal(JSON.stringify(d), before);
});
