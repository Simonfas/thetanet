import test from "node:test";
import assert from "node:assert/strict";
import { createLiveFeed, liveUrls } from "../theta-live.js";

const minute = 60000;
const hour = 3600000;
const day = 86400000;

function memoryStore(rows = []) {
  const saved = [];
  return {
    saved,
    read: () => rows,
    write: (value) => saved.push(structuredClone(value)),
  };
}

function upstream(counts) {
  return async (url) => {
    if (url === liveUrls.groups) return Response.json({ data: { total: counts.groups, withoutLocation: 1 } });
    if (url === liveUrls.publicGroups) return Response.json({ data: { total: counts.publicGroups, secret: "x" } });
    throw Error(`unexpected ${url}`);
  };
}

test("live count uses the Grupper page total and the public filter, stored hourly", async () => {
  let time = Date.UTC(2026, 11, 28, 10);
  const counts = { groups: 22296, publicGroups: 12913 };
  const store = memoryStore();
  const load = createLiveFeed({ store, now: () => time, request: async (url, options) => {
    assert.equal(options.redirect, "error");
    return upstream(counts)(url);
  } });
  const first = await load();
  assert.equal(first.groups, 22296);
  assert.equal(first.publicGroups, 12913);
  assert.deepEqual(first.history, [{ time, groups: 22296, publicGroups: 12913, withoutLocation: 1, publicWithoutLocation: null, events: null }]);
  assert.deepEqual(Object.keys(first).sort(), ["events", "groups", "history", "publicGroups", "publicWithoutLocation", "stale", "unavailable", "updated", "withoutLocation"]);
  assert.equal(store.saved.length, 1);

  time += 30 * minute;
  counts.groups = 22310;
  assert.equal((await load()).groups, 22296, "cached for an hour");
  time += hour;
  assert.equal((await load()).groups, 22310);
  assert.equal(store.saved.length, 2, "one new stored sample per hour");
});

test("Theta is asked at most once an hour, for each count, however often the page is viewed", async () => {
  let time = Date.UTC(2026, 11, 28, 10);
  const calls = [];
  const load = createLiveFeed({
    store: memoryStore(),
    now: () => time,
    request: async (url) => {
      calls.push(url);
      return upstream({ groups: 1, publicGroups: 1 })(url);
    },
  });
  for (let i = 0; i < 100; i++) {
    await load();
    time += 30000;
  }
  assert.equal(calls.length, 3, "many views within an hour cause one request per count, including events");
  time += hour;
  await load();
  assert.equal(calls.length, 6);
});

test("invalid upstream data is rejected and the last good count is kept", async () => {
  let time = Date.UTC(2026, 11, 28, 10);
  let valid = true;
  const load = createLiveFeed({
    store: memoryStore(),
    now: () => time,
    request: async (url) => valid
      ? upstream({ groups: 500, publicGroups: 200 })(url)
      : Response.json({ data: { total: "many" } }),
  });
  assert.equal((await load()).groups, 500);
  valid = false;
  time += hour + minute;
  const stale = await load();
  assert.equal(stale.groups, 500);
  assert.equal(stale.stale, true);
});

test("if either count fails, nothing is shown from that sample", async () => {
  const load = createLiveFeed({
    store: memoryStore(),
    request: async (url) => url === liveUrls.publicGroups
      ? Response.json({ data: { total: 5 } })
      : Promise.reject(new Error("offline")),
  });
  const result = await load();
  assert.equal(result.groups, null);
  assert.equal(result.unavailable, true);
});

test("history is loaded, compacted to daily points when older than 35 days", async () => {
  const time = Date.UTC(2026, 11, 28, 10);
  const old = [];
  for (let h = 0; h < 24 * 3; h++) old.push({ time: time - 60 * day + h * hour, groups: 100 + h, publicGroups: 50 + h });
  const load = createLiveFeed({
    store: memoryStore(old),
    now: () => time,
    request: upstream({ groups: 9999, publicGroups: 4000 }),
  });
  const { history } = await load();
  const older = history.filter((row) => row.time < time - 35 * day);
  assert.ok(older.length <= 4 && older.length < 72, "one sample per old day, not hourly");
  assert.equal(history.at(-1).time, time);
  assert.equal(history.at(-1).publicGroups, 4000);
});
