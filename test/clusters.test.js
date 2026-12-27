import test from "node:test";
import assert from "node:assert/strict";
import { clusters, focusedClusters } from "../src/clusters.js";

test("zoom separates nearby locations while preserving shared groups", () => {
  const rows = [1, 2, 1, null].map(lat => ({ lat, lng: 10 }));
  const at = scale => clusters(rows, p => ({ x: 0, y: p.lat * scale }))
    .map(c => c.group.length);
  assert.deepEqual(at(20), [3]);
  assert.deepEqual(at(80), [2, 1]);
});

test("zoom splits only the focused circle and reuses other circles", () => {
  const rows = [100, 160, 600, 660].map(lng => ({lat: 0, lng}));
  const select = focusedClusters(rows, (item, z) => ({x: item.lng * 2 ** (z - 7), y: 100}));
  const at = (z, x) => select(z, {x, y:100}, 800, 400);
  const initial = at(6, 100);
  const left = at(7, 100);
  assert.deepEqual(left.map(c => c.group.length), [1,1,2]);
  assert.equal(left[2], initial[1]);
  assert.deepEqual(at(7, 600).map(c => c.group.length), [2,1,1]);
  assert.equal(at(7, 100)[0], left[0]);
  assert.deepEqual(at(6, 100), initial);
});
