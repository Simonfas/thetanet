import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { once } from "node:events";

test("Private filer, offentlige opslag og adgang til svar", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "thetanet-"));
  process.env.DATA_DIR = dir;
  const { default: app } = await import("../app.js");
  const server = app.listen(0, "127.0.0.1");
  t.after(() => {
    server.close();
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
  assert.equal((await call("/api/forms", "POST", {})).status, 400);
  const form = await call("/api/forms", "POST", {
    title: "Test",
    questions: [{ label: "Kommer du?", options: ["Ja", "Nej"] }],
  });
  const { id, key } = await form.json();
  const url = `/api/forms/${id}`;
  assert.equal((await call(`/data/forms/${id}.json`)).status, 404);
  assert.equal((await call(url, "POST", { answers: ["X"] })).status, 400);
  assert.equal((await call(url, "POST", { answers: ["Ja"] })).status, 204);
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
});
