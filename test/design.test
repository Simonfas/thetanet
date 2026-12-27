import test from "node:test";
import assert from "node:assert/strict";
import {
  initial,
  theme,
  place,
  project,
  openProject,
  resize,
} from "../src/design/model.js";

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
