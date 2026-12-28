import test from "node:test";
import assert from "node:assert/strict";
import { cleanName, list, open, remove, rename } from "../src/design/library.js";

const key = "thetadesign-projects";
const store = new Map();
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
};
const seed = (entries) => store.set(key, JSON.stringify(entries));
const entry = (id, name, updated, data = "{}") => ({ id, name, updated, data });

test("ThetaDesign library lists, renames and deletes only saved entries", async () => {
  seed([
    entry("a", "Ældre", "2026-12-01T10:00:00.000Z"),
    entry("b", "Nyeste", "2026-12-28T10:00:00.000Z"),
    { id: "broken", name: 1 },
    null,
  ]);
  assert.deepEqual(list().map((e) => e.name), ["Nyeste", "Ældre"]);
  assert.equal(list()[0].data, undefined, "List must not expose project data");

  rename("a", "  Ny titel  ");
  assert.equal(list().find((e) => e.id === "a").name, "Ny titel");

  remove("b");
  assert.deepEqual(list().map((e) => e.id), ["a"]);
});

test("ThetaDesign library opens saved project data as a file-like blob", async () => {
  seed([entry("a", "Test", "2026-12-28T10:00:00.000Z", '{"version":1}')]);
  const blob = open("a");
  assert.equal(await blob.text(), '{"version":1}');
  assert.equal(open("missing"), undefined);
});

test("ThetaDesign library names are trimmed and limited", () => {
  assert.equal(cleanName("  Julekort  "), "Julekort");
  assert.equal(cleanName("   "), "ThetaDesign");
  assert.equal(cleanName("x".repeat(200)).length, 80);
});

test("ThetaDesign library tolerates corrupt storage", () => {
  store.set(key, "{not json");
  assert.deepEqual(list(), []);
  store.delete(key);
});
