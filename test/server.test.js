import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync, readFileSync, existsSync, readdirSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { once } from "node:events";
import { createHash } from "node:crypto";
import { getPage, languages, sitePages } from "../seo-content.js";

test("Private filer, offentlige opslag og adgang til svar", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "thetanet-"));
  const keyDir = mkdtempSync(join(tmpdir(), "thetanet-key-"));
  process.env.FORM_KEY_FILE = join(keyDir, "test.key");
  writeFileSync(process.env.FORM_KEY_FILE, randomBytes(32), {mode:0o600});
  process.env.DATA_DIR = dir;
  process.env.TRUST_PROXY = "1";
  process.env.MAP_SOURCE = "local";
  const realFetch = globalThis.fetch;
  t.mock.method(globalThis, "fetch", (url, options) => {
    if (String(url).startsWith("https://api.github.com/repos/osogdata/theta/commits")) {
      return Promise.resolve(new Response(JSON.stringify([{
        sha: "a".repeat(40),
        commit: { message: "Example update", committer: { date: "2026-12-28T10:00:00Z" } },
      }])));
    }
    if (String(url).startsWith("https://app.theta.dk/api/v1/meta")) {
      return Promise.resolve(Response.json({ data: { version: "v1", build: "main-test", release: { version: "0.8.0", commit: "6f653f0f4", builtAt: "2026-12-27T19:43:38.000Z" }, pushPublicKey: "private" } }));
    }
    if (String(url).startsWith("https://app.theta.dk/api/v1/theta-news")) {
      return Promise.resolve(Response.json({ data: [
        { id: 521205455565864, permalink: "/om/nyheder/521205455565864", excerpt: "Kort uddrag", thetaNews: { headline: "Testnyhed", publishAt: "2026-12-22T14:32:25.764Z", published: true }, isHidden: false, author: { name: "Forfatter Navn" } },
        { id: 1, permalink: "/om/nyheder/1", excerpt: "Skjult", thetaNews: { headline: "Ikke publiceret", publishAt: "2026-12-22T14:32:25.764Z", published: false }, isHidden: false },
      ], page: { hasMore: false } }));
    }
    return realFetch(url, options);
  });
  const { default: app } = await import("../app.js");
  const server = app.listen(0, "127.0.0.1");
  t.after(() => {
    server.close();
    rmSync(keyDir, { recursive: true, force: true });
    rmSync(dir, { recursive: true, force: true });
  });
  await once(server, "listening");
  await t.test("Gamle adresser viderestiller til danske sider", async () => {
    const id = "a".repeat(48);
    for (const [from, to] of [
      ["/rules", "/regler"],
      ["/apps/", "/katalog"],
      ["/forms", "/formularer"],
      [`/f/${id}`, `/formularer/${id}`],
      ["/design/", "/design"],
      ["/log/", "/log"],
      ["/index.html", "/"],
    ]) {
      const response = await fetch(
        `http://127.0.0.1:${server.address().port}${from}?a=1`,
        { redirect: "manual" },
      );
      assert.equal(response.status, 308);
      assert.equal(response.headers.get("location"), to + "?a=1");
    }
  });
  const call = (path, method = "GET", data, key) =>
    fetch(`http://127.0.0.1:${server.address().port}${path}`, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(key && { Authorization: `Bearer ${key}` }),
      },
      body: JSON.stringify(data),
    });

  writeFileSync(
    join(dir, "apps.json"),
    JSON.stringify([
      { title: "Test", url: "https://example.org", privateNote: "private" },
    ]),
  );
  assert.equal((await call("/data/apps.json")).status, 404);
  const apps = await call("/api/apps");
  assert.match(apps.headers.get("x-robots-tag"), /noindex/);
  assert.deepEqual(await apps.json(), [
    { title: "Test", url: "https://example.org" },
  ]);
  await t.test("Billedværktøjer og WASM-worker blokerer netværkskald", async () => {
    for (const path of ["/billede", "/design"]) {
      const response = await call(path);
      const policy = response.headers.get("content-security-policy");
      assert.match(policy, /connect-src 'none'/);
      assert.match(policy, /form-action 'none'/);
    }
    const workerName = readdirSync(new URL("../dist/assets/", import.meta.url)).find(name => /^image-worker-[\w-]+\.js$/.test(name));
    assert.ok(workerName, "Build must contain the local image decoder worker");
    const worker = await call("/assets/" + workerName, "HEAD");
    assert.equal(worker.status, 200);
    const policy = worker.headers.get("content-security-policy");
    assert.match(policy, /connect-src 'none'/);
    assert.match(policy, /script-src 'self' 'wasm-unsafe-eval'/);
    assert.doesNotMatch(policy, /'unsafe-eval'/);
  });
  await t.test("ThetaRSS", async () => {
    const now = Date.now();
    writeFileSync(join(dir, "status.json"), JSON.stringify(
      [503, 0, 200].map((code, i) => ({ code, time: now - (2-i)*60000, ms: i === 2 ? 3000 : 100 }))
    ));
    for (const [feed, count] of Object.entries({ nedbrud: 1, genoprettet: 1, langsom: 1, maalinger: 3, katalog: 1, nyheder: 1 })) {
      for (const lang of ["da", "en"]) {
        const response = await call(`/api/rss/${feed}?lang=${lang}`);
        assert.match(response.headers.get("content-type"), /application\/rss\+xml/);
        const body = await response.text();
        assert.equal(body.split("<item>").length - 1, count);
        assert.doesNotMatch(body, /private/);
        if (feed === "nyheder") {
          assert.match(body, /Testnyhed/);
          assert.match(body, /https:\/\/app\.theta\.dk\/om\/nyheder\/521205455565864/);
          assert.doesNotMatch(body, /Forfatter Navn|Ikke publiceret/);
        }
        if (feed === "genoprettet") assert.match(body, lang === "en" ? /Recovered/ : /Genoprettet/);
      }
    }
    assert.equal((await call("/api/rss/forms")).status, 404);
  });
  await t.test("ThetaLog route, same-origin API and source links", async () => {
    const page = await call("/log");
    assert.equal(page.status, 200);
    assert.match(page.headers.get("content-type"), /text\/html/);
    assert.match(page.headers.get("content-security-policy"), /connect-src 'self'/);
    const result = await call("/api/log");
    assert.equal(result.status, 200);
    assert.equal(result.headers.get("cache-control"), "no-store");
    assert.equal(result.headers.get("referrer-policy"), "no-referrer");
    assert.match(result.headers.get("x-robots-tag"), /noindex/);
    const data = await result.json();
    assert.equal(data.entries[0].title, "Example update");
    assert.equal(data.unavailable, false);
    assert.equal(data.production.current.build, "main-test");
    assert.equal(data.production.changes[0].first, true);
    assert.equal(data.production.current.version, "v1");
    assert.equal(Object.hasOwn(data.production.current, "pushPublicKey"), false);
  });
  await t.test("SEO HTML, source language, crawler parity and private-page boundaries", async () => {
    for (const path of Object.keys(sitePages)) {
      for (const lang of languages) {
        const response = await call(path + "?lang=" + lang + "&search=private-test-marker");
        assert.equal(response.status, 200, path);
        assert.equal(response.headers.get("content-language"), lang);
        const html = await response.text();
        const page = getPage(path, lang);
        assert.ok(html.includes(page.title));
        assert.ok(html.includes(page.guide[0].heading));
        assert.ok(html.includes(`rel="canonical" href="${page.url}"`));
        assert.ok(!html.includes("private-test-marker"));
        if (page.index) {
          const schema = html.match(/<script type="application\/ld\+json" id="site-schema">([\s\S]*?)<\/script>/)[1];
          const hash = createHash("sha256").update(schema).digest("base64");
          assert.ok(response.headers.get("content-security-policy").includes(`'sha256-${hash}'`));
          assert.equal(response.headers.get("x-robots-tag"), null);
        } else {
          assert.match(response.headers.get("x-robots-tag"), /noindex/);
          assert.match(html, /name="robots" content="noindex, nofollow"/);
        }
      }
    }
    const url = `http://127.0.0.1:${server.address().port}/qr?lang=en`;
    const regular = await (await fetch(url)).text();
    const bot = await (await fetch(url, { headers: { "User-Agent": "OAI-SearchBot", Host: "untrusted.example" } })).text();
    assert.equal(bot, regular);
    assert.ok(!bot.includes("untrusted.example"));
    const privateId = "c".repeat(48);
    const privatePage = await call("/formularer/" + privateId);
    assert.equal(privatePage.headers.get("cache-control"), "private, no-store");
    assert.ok(!(await privatePage.text()).includes(privateId));
    for (const path of ["/robots.txt", "/sitemap.xml", "/llms.txt", "/llms.en.txt", "/llms-full.txt", "/llms-full.en.txt"]) {
      const response = await call(path);
      assert.equal(response.status, 200, path);
      assert.doesNotMatch(await response.text(), /private-test-marker/);
    }
    const image = await call("/social/forside-da-v1.jpg", "HEAD");
    assert.equal(image.status, 200);
    assert.match(image.headers.get("content-type"), /image\/jpeg/);
    assert.equal(image.headers.get("cross-origin-resource-policy"), "cross-origin");
    const missing = await call("/not-a-real-page");
    assert.equal(missing.status, 404);
    assert.match(missing.headers.get("x-robots-tag"), /noindex/);
  });
  assert.equal((await call("/api/forms", "POST", {})).status, 400);
  const form = await call("/api/forms", "POST", {
    title: "Test",
    questions: [{ label: "Kommer du?", options: ["Ja", "Nej"] }],
  });
  const { id, key } = await form.json();
  const url = `/api/forms/${id}`;
  await t.test("Private headers, cache, input limits and origins", async () => {
    const view = await call(url);
    assert.match(view.headers.get("cache-control"), /no-store/);
    assert.equal(view.headers.get("referrer-policy"), "no-referrer");
    assert.ok(view.headers.get("strict-transport-security"));
    assert.equal(view.headers.get("access-control-allow-origin"), null);
    assert.equal(view.headers.get("x-powered-by"), null);
    assert.equal((await call(url, "POST", {answers:["a".repeat(262144)]})).status, 413);
    const post = headers => fetch(`http://127.0.0.1:${server.address().port}${url}`, {
      method: "POST", headers, body: "private-marker",
    });
    assert.equal((await post({"Content-Type":"text/plain"})).status,415);
    const malformed = await post({"Content-Type":"application/json"});
    assert.equal(malformed.status,400);
    assert.doesNotMatch(await malformed.text(), /private-marker|SyntaxError/);
    assert.equal((await post({"Content-Type":"application/json","Sec-Fetch-Site":"cross-site"})).status,403);
    assert.equal((await call(url + "/extra")).status,404);
  });
  assert.equal((await call(`/data/forms/${id}.json`)).status, 404);
  assert.equal((await call(url, "POST", { answers: ["X"] })).status, 400);
  assert.equal((await call(url, "POST", { answers: ["Ja"] })).status, 204);
  const path = join(dir, "forms", id + ".json");
  const disk = readFileSync(path, "utf8");
  assert.equal(JSON.parse(disk).version, 1);
  assert(!disk.includes(key) && !disk.includes('"answers"') && !disk.includes("Kommer du?"));
  const publicView = await (await call(url)).json();
  assert.equal(publicView.key, undefined);
  assert.equal(publicView.answers, undefined);
  assert.equal((await call(url, "DELETE")).status, 403);
  assert.equal((await call(url, "GET", undefined, "wrong")).status, 403);
  const admin = await (await call(url, "GET", undefined, key)).json();
  assert.deepEqual(admin.answers, [["Ja"]]);
  await t.test("Administration, samtidige ændringer og adgang", async () => {
    const change = (action, revision, extra = {}, secret = key) =>
      call(url, "POST", { action, revision, ...extra }, secret);
    assert.equal((await change("clear", 0, {}, "bad")).status, 403);
    const settings = { ...admin.settings, cap: 1 };
    assert.equal((await change("settings", 0, { settings })).status, 200);
    const submit = () => call(url, "POST", { answers: ["Nej"] });
    assert.equal((await submit()).status, 409);
    assert.equal((await change("remove", 0, { index: 0 })).status, 409);
    assert.equal((await change("remove", 1, { index: 0 })).status, 200);
    assert.equal(
      (await change("settings", 2, { settings: { ...settings, closed: true } }))
        .status,
      200,
    );
    assert.equal((await submit()).status, 409);
    assert.equal(
      (
        await change("settings", 3, {
          settings: { ...settings, start: Date.now() + 60000 },
        })
      ).status,
      200,
    );
    assert.equal((await submit()).status, 409);
    assert.equal((await change("settings", 4, { settings })).status, 200);
    assert.equal((await submit()).status, 204);
    assert.equal((await change("clear", 5)).status, 200);
    const rotated = await (await change("rotate", 6)).json();
    assert.equal((await call(url, "GET", undefined, key)).status, 403);
    const updated = await (
      await call(url, "GET", undefined, rotated.key)
    ).json();
    assert.deepEqual(updated.answers, []);
    assert.equal(
      (await call(url, "DELETE", undefined, rotated.key)).status,
      204,
    );
  });
  assert.equal((await call(url)).status, 404);
  assert.equal(existsSync(path), false);
  await t.test("IP limits use only the last hop from the local proxy", async () => {
    const proxyCall = ip => fetch(`http://127.0.0.1:${server.address().port}/api/forms`, {
      method:"POST", headers:{"Content-Type":"application/json","X-Forwarded-For":ip}, body:"{}",
    });
    for (let i=1;i<=15;i++)
      assert.equal((await proxyCall(`192.0.2.${i}, 198.51.100.1`)).status,400);
    assert.equal((await proxyCall("192.0.2.16, 198.51.100.1")).status,429);
    assert.equal((await proxyCall("198.51.100.2")).status,400);
  });
});
