import test from "node:test";
import assert from "node:assert/strict";
import { localData } from "../src/local-data.js";

const store = new Map([
  ["language", "en"],
  ["theme", "dark"],
  ["thetadesign-projects", '[{"id":"a","name":"Banner"}]'],
  ["broken", "{not json"],
]);
globalThis.location = { origin: "https://thetanet.dk" };
globalThis.localStorage = {
  get length() { return store.size; },
  key: (i) => [...store.keys()][i] ?? null,
  getItem: (k) => (store.has(k) ? store.get(k) : null),
};

test("Local data export contains exactly this browser's ThetaNet storage", () => {
  const data = localData(new Date("2026-12-28T12:00:00Z"));
  assert.equal(data.format, "thetanet-local-data");
  assert.equal(data.exported, "2026-12-28T12:00:00.000Z");
  assert.equal(data.site, "https://thetanet.dk");
  assert.equal(data.available, true);
  assert.deepEqual(data.items.map((i) => i.key), [...store.keys()]);
  assert.equal(data.items[0].value, "en");
  assert.deepEqual(data.items[2].value, [{ id: "a", name: "Banner" }]);
  assert.equal(data.items[3].value, "{not json");
  assert.doesNotMatch(JSON.stringify(data), /undefined/);
});

test("Local data export reports unavailable storage without throwing", () => {
  const original = globalThis.localStorage;
  globalThis.localStorage = { get length() { throw Error("blocked"); } };
  const data = localData();
  assert.equal(data.available, false);
  assert.deepEqual(data.items, []);
  globalThis.localStorage = original;
});
