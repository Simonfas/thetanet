import test from "node:test";
import assert from "node:assert/strict";
import { createLiveFeed, liveUrls } from "../theta-live.js";
import { coverage } from "../src/live-model.js";

const hour = 3600000;
const day = 86400000;

function memoryStore(rows = []) {
  return { read: () => rows, write: () => {} };
}

function eventPage(starts, { cursor = null, hasMore = false } = {}) {
  return Response.json({
    data: starts.map((startsAt, id) => ({ id, title: "x", startsAt, descriptionHtml: "<p>private</p>" })),
    page: { nextCursor: cursor, hasMore, limit: 100 },
  });
}

function groupsOnly(url) {
  if (url === liveUrls.groups) return Response.json({ data: { total: 100, withoutLocation: 40 } });
  if (url === liveUrls.publicGroups) return Response.json({ data: { total: 60, withoutLocation: 25 } });
  return null;
}

test("upcoming events are counted for 7 and 30 days from anonymous event pages", async () => {
  const now = Date.UTC(2026, 11, 29, 12);
  const starts = [
    new Date(now + 1 * day).toISOString(),
    new Date(now + 6 * day).toISOString(),
    new Date(now + 20 * day).toISOString(),
  ];
  const load = createLiveFeed({
    store: memoryStore(),
    now: () => now,
    request: async (url) => {
      const groups = groupsOnly(url);
      if (groups) return groups;
      const parsed = new URL(url);
      assert.equal(parsed.origin + parsed.pathname, liveUrls.events);
      assert.equal(parsed.searchParams.get("limit"), "100");
      assert.ok(parsed.searchParams.get("from") && parsed.searchParams.get("to"));
      if (!parsed.searchParams.get("cursor")) return eventPage(starts, { cursor: "next-page", hasMore: true });
      assert.equal(parsed.searchParams.get("cursor"), "next-page");
      return eventPage([new Date(now + 29 * day).toISOString()]);
    },
  });
  const result = await load();
  assert.deepEqual(result.events, { next7: 2, next30: 4, capped: false });
  assert.equal(result.withoutLocation, 40);
  assert.equal(result.publicWithoutLocation, 25);
});

test("a failing events request keeps group counts and hides only the event figures", async () => {
  const load = createLiveFeed({
    store: memoryStore(),
    now: () => Date.UTC(2026, 11, 29),
    request: async (url) => groupsOnly(url) ?? Promise.reject(new Error("offline")),
  });
  const result = await load();
  assert.equal(result.groups, 100);
  assert.equal(result.events, null);
  assert.equal(result.unavailable, false);
});

test("a repeated cursor is rejected instead of looping", async () => {
  const load = createLiveFeed({
    store: memoryStore(),
    now: () => Date.UTC(2026, 11, 29),
    request: async (url) => groupsOnly(url) ?? eventPage([], { cursor: "same", hasMore: true }),
  });
  assert.equal((await load()).events, null);
});

test("an event count that reaches the page limit is reported as a minimum", async () => {
  const now = Date.UTC(2026, 11, 29);
  let calls = 0;
  const load = createLiveFeed({
    store: memoryStore(),
    now: () => now,
    request: async (url) => {
      const groups = groupsOnly(url);
      if (groups) return groups;
      calls += 1;
      return eventPage([new Date(now + day).toISOString()], { cursor: "c" + calls, hasMore: true });
    },
  });
  const result = await load();
  assert.equal(calls, 10);
  assert.equal(result.events.capped, true);
  assert.equal(result.events.next30, 10);
});

test("stored event samples survive restarts and older rows without events stay valid", async () => {
  const now = Date.UTC(2026, 11, 29, 10);
  const rows = [
    { time: now - 2 * hour, groups: 90, publicGroups: 50 },
    { time: now - hour, groups: 95, publicGroups: 55, withoutLocation: 30, events: { next7: 4, next30: 12, capped: false } },
  ];
  const load = createLiveFeed({ store: memoryStore(rows), now: () => now, request: async () => { throw Error("offline"); } });
  const { history } = await load();
  assert.equal(history[0].events, null);
  assert.deepEqual(history[1].events, { next7: 4, next30: 12, capped: false });
  assert.equal(history[1].withoutLocation, 30);
});

test("a forced refresh fetches new counts even when the stored ones are fresh", async () => {
  const time = Date.UTC(2026, 11, 29, 10);
  let groups = 100;
  const load = createLiveFeed({
    store: memoryStore(),
    now: () => time,
    request: async (url) => {
      if (url === liveUrls.groups) return Response.json({ data: { total: groups, withoutLocation: 1 } });
      if (url === liveUrls.publicGroups) return Response.json({ data: { total: 50, withoutLocation: 1 } });
      return eventPage([]);
    },
  });
  assert.equal((await load()).groups, 100);
  groups = 120;
  assert.equal((await load()).groups, 100, "fresh cache is kept without force");
  assert.equal((await load({ force: true })).groups, 120, "force fetches again");
});

test("coverage reports location share and rejects inconsistent counts", () => {
  assert.deepEqual(coverage(200, 50), { withLocation: 150, withoutLocation: 50, share: 0.75 });
  assert.deepEqual(coverage(0, 0), { withLocation: 0, withoutLocation: 0, share: 0 });
  assert.equal(coverage(10, 11), null);
  assert.equal(coverage(null, 1), null);
});
