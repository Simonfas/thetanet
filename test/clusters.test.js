import test from "node:test";
import assert from "node:assert/strict";
import { clusters } from "../src/clusters.js";

test("zoom separates nearby locations while preserving shared groups", () => {
  const rows = [1, 2, 1, null].map(lat => ({ lat, lng: 10 }));
  const at = scale => clusters(rows, p => ({ x: 0, y: p.lat * scale }))
    .map(c => c.group.length);
  assert.deepEqual(at(20), [3]);
  assert.deepEqual(at(80), [2, 1]);
});
