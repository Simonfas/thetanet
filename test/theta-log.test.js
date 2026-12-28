import test from "node:test";
import assert from "node:assert/strict";
import { createLogFeed } from "../theta-log.js";
import { thetanetLog } from "../src/thetanet-log.js";

const hour = 3600000;
const sha = "a".repeat(40);
const commit = (extra = {}) => ({
  sha,
  html_url: "https://untrusted.example/",
  author: { login: "not-retained", avatar_url: "https://untrusted.example/avatar" },
  commit: {
    message: "Fix example\n\nPrivate body marker",
    committer: { date: "2026-12-27T14:00:00Z", email: "private@example.org" },
  },
  ...extra,
});
const response = (rows = [commit()]) => new Response(JSON.stringify(rows));

test("ThetaLog shares requests, minimises data and constructs source links", async () => {
  let calls = 0, release;
  const load = createLogFeed(async (url, options) => {
    calls++;
    assert.equal(url, "https://api.github.com/repos/osogdata/theta/commits?per_page=30");
    assert.equal(options.redirect, "error");
    assert.deepEqual(Object.keys(options.headers).sort(), ["Accept", "User-Agent", "X-GitHub-Api-Version"]);
    await new Promise(resolve => { release = resolve; });
    return response([commit(), commit()]);
  });
  const a = load(), b = load();
  release();
  const [first, second] = await Promise.all([a, b]);
  assert.deepEqual(first, second);
  assert.equal(first.unavailable, false);
  assert.equal(first.stale, false);
  assert.deepEqual(first.entries, [{
    id: sha, title: "Fix example", time: "2026-12-27T14:00:00.000Z",
    url: `https://github.com/osogdata/theta/commit/${sha}`,
  }]);
  assert.doesNotMatch(JSON.stringify(first), /Private|private|not-retained|untrusted/);
  await load();
  assert.equal(calls, 1);
});

test("ThetaLog retains stale results, backs off after failures, expires and recovers", async () => {
  let now = hour, calls = 0, fail = false;
  const load = createLogFeed(async () => {
    calls++;
    if (fail) return new Response("Rate limited", { status: 403 });
    return response();
  }, () => now);
  const first = await load();
  fail = true;
  now += hour;
  const stale = await load();
  assert.equal(stale.stale, true);
  assert.equal(stale.updated, first.updated);
  assert.deepEqual(stale.entries, first.entries);
  await load();
  assert.equal(calls, 2);
  now = first.updated + 24 * hour;
  assert.deepEqual(await load(), { entries: [], updated: null, stale: false, unavailable: true });
  fail = false;
  now += hour;
  assert.equal((await load()).unavailable, false);
});

test("ThetaLog bounds and validates upstream responses without exposing errors", async () => {
  for (const result of [
    () => new Response("x".repeat(1024 * 1024 + 1)),
    () => new Response("not JSON"),
    () => response({ message: "upstream error" }),
    () => response(Array.from({ length: 31 }, () => commit())),
    () => response([commit({ sha: "../elsewhere" })]),
    () => response([commit({ commit: { message: "x", committer: { date: "invalid" } } })]),
    () => response([null]),
    () => { throw Error("Internal details"); },
  ]) {
    let calls = 0;
    const load = createLogFeed(async () => { calls++; return result(); });
    assert.deepEqual(await load(), { entries: [], updated: null, stale: false, unavailable: true });
    await load();
    assert.equal(calls, 1);
  }
  const empty = await createLogFeed(async () => response([]))();
  assert.equal(empty.unavailable, false);
  assert.deepEqual(empty.entries, []);
});

test("ThetaNet history has stable IDs, valid dates and both languages", () => {
  assert.equal(new Set(thetanetLog.map(entry => entry.id)).size, thetanetLog.length);
  for (const entry of thetanetLog) {
    assert.equal(new Date(entry.date).toISOString().slice(0, 10), entry.date);
    for (const pair of [entry.title, ...entry.changes]) {
      assert.equal(pair.length, 2);
      assert.ok(pair.every(text => typeof text === "string" && text.trim()));
    }
  }
});
