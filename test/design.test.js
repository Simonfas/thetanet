import test from "node:test";
import assert from "node:assert/strict";
import {
  formats,
  initial,
  theme,
  place,
  project,
  openProject,
  resize,
} from "../src/design/model.js";

test("Gennemsigtig side gemmes og nulstilles ved skabelonskift", async () => {
  const d = initial(da => da);
  for (const fade of ["start", "end"]) {
    const saved = await openProject(project({ ...d, fade }));
    assert.equal(saved.fade, fade);
    assert.equal(theme(saved, 2).fade, "");
  }
});

test("Theta-formater og tidligere projektmål bevares", async () => {
  const d = initial((da) => da);
  assert.deepEqual([d.w, d.h], [1800, 600]);
  assert.deepEqual(formats[0], [d.w, d.h]);
  assert.deepEqual(formats[1], [2048, 1024]);
  assert.deepEqual(formats[5], [1024, 1024]);
  assert.deepEqual(formats[6], [2048, 640]);
  for (const [w, h] of [...formats, [1600, 540], [1200, 630], [800, 800]]) {
    const saved = resize(d, w, h);
    assert.deepEqual(await openProject(project(saved)), saved);
  }
});

test("Skabelonskift, placering og projektfil bevarer tekst og ekstra lag", async () => {
  const d = initial((da) => da);
  d.layers.push({
    ...d.layers[0],
    id: "custom",
    role: "",
    text: "Privat",
    hidden: true,
  });
  const next = place(theme(resize(d, 1200, 630), 3), 8);
  assert.equal(next.layers[0].align, "right");
  assert.equal(next.layers[0].text, d.layers[0].text);
  assert.deepEqual(next.layers[2], d.layers[2]);
  assert.deepEqual(await openProject(project(next)), next);
});

test("Projekter med eksterne billeder eller ugyldige størrelser afvises", async () => {
  const data = JSON.parse(await project(initial((da) => da)).text());
  for (const patch of [
    { assets: ["https://example.org/picture.png"] },
    { w: 50000 },
  ]) {
    await assert.rejects(
      openProject(new Blob([JSON.stringify({ ...data, ...patch })])),
    );
  }
});
