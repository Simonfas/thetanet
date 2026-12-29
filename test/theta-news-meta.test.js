import test from "node:test";
import assert from "node:assert/strict";
import { createNewsFeed } from "../theta-news.js";
import { createMetaFeed } from "../theta-meta.js";

const hour = 3600000;

function memoryStore(rows = []) {
  const saved = [];
  return { saved, read: () => rows, write: (value) => saved.push(structuredClone(value)) };
}

const news = (overrides = {}) => ({
  id: 521205455565864,
  permalink: "/om/nyheder/521205455565864",
  excerpt: "Kort uddrag",
  thetaNews: { headline: " Nyhed ", publishAt: "2026-12-22T14:32:25.764Z", published: true },
  isHidden: false,
  author: { name: "Forfatter" },
  ...overrides,
});

test("news keeps only published items, without authors or unsafe links", async () => {
  const load = createNewsFeed(async () => Response.json({ data: [
    news(),
    news({ id: 2, thetaNews: { headline: "Kladde", publishAt: "2026-12-23T00:00:00Z", published: false } }),
    news({ id: 3, isHidden: true }),
    news({ id: "../x", permalink: "https://evil.example" }),
    news({ id: 4, permalink: "/om/nyheder/../../x", thetaNews: { headline: "Sikker", publishAt: "2026-12-24T00:00:00Z", published: true } }),
  ], page: { hasMore: false } }), () => Date.UTC(2026, 11, 29));
  const { entries, unavailable } = await load();
  assert.equal(unavailable, false);
  assert.deepEqual(entries.map((e) => e.id), ["4", "521205455565864"]);
  const first = entries.find((e) => e.id === "521205455565864");
  assert.equal(first.title, "Nyhed");
  assert.equal(first.url, "https://app.theta.dk/om/nyheder/521205455565864");
  assert.equal(JSON.stringify(entries).includes("Forfatter"), false);
  assert.equal(entries.find((e) => e.id === "4").url, "https://app.theta.dk/om/nyheder");
});

test("a failing news request is reported as unavailable instead of throwing", async () => {
  const load = createNewsFeed(async () => { throw Error("offline"); }, () => Date.UTC(2026, 11, 29));
  const result = await load();
  assert.deepEqual(result.entries, []);
  assert.equal(result.unavailable, true);
});

test("news is fetched at most once an hour", async () => {
  let time = Date.UTC(2026, 11, 29);
  let calls = 0;
  const load = createNewsFeed(async () => { calls += 1; return Response.json({ data: [news()], page: { hasMore: false } }); }, () => time);
  for (let i = 0; i < 20; i++) { await load(); time += 60000; }
  assert.equal(calls, 1);
  time += hour;
  await load();
  assert.equal(calls, 2);
  await load({ force: true });
  assert.equal(calls, 3, "the hourly timer forces a fetch even when the cache is fresh");
});

const meta = (build, extra = {}) => Response.json({ data: {
  version: "v1",
  build,
  release: { version: "0.8.0", commit: "6f653f0f4", builtAt: "2026-12-27T19:43:38.000Z" },
  pushPublicKey: "secret-looking",
  uploads: { maxImageSizeKb: 10240 },
  ...extra,
} });

test("only the first observation is marked and later builds are appended", async () => {
  let time = Date.UTC(2026, 11, 29, 10);
  let build = "main-222";
  const store = memoryStore();
  const load = createMetaFeed({ store, now: () => time, request: async () => meta(build) });
  let result = await load();
  assert.equal(result.current.build, "main-222");
  assert.equal(result.changes.length, 1);
  assert.equal(result.changes[0].first, true);
  time += hour;
  result = await load();
  assert.equal(store.saved.length, 1, "same build is not stored again");
  build = "main-230";
  time += hour;
  result = await load();
  assert.equal(store.saved.length, 2);
  assert.deepEqual(result.changes.map((c) => [c.build, c.first]), [["main-230", false], ["main-222", true]]);
  assert.equal(Object.hasOwn(result.current, "pushPublicKey"), false);
  assert.equal(Object.hasOwn(result.current, "uploads"), false);
});

test("stored builds are shown when the meta endpoint is unavailable", async () => {
  const time = Date.UTC(2026, 11, 29, 10);
  const rows = [{ time: time - 5 * hour, version: "v1", build: "main-220", release: "0.7.0", commit: null, builtAt: null }];
  const load = createMetaFeed({ store: memoryStore(rows), now: () => time, request: async () => { throw Error("offline"); } });
  const result = await load();
  assert.equal(result.current.build, "main-220");
  assert.equal(result.unavailable, false);
  assert.equal(result.stale, false);
});

test("invalid build identifiers are rejected", async () => {
  const load = createMetaFeed({
    store: memoryStore(),
    now: () => Date.UTC(2026, 11, 29),
    request: async () => meta("<script>"),
  });
  const result = await load();
  assert.equal(result.current, null);
  assert.equal(result.unavailable, true);
  assert.deepEqual(result.changes, []);
});
