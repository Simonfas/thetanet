import test from "node:test";
import assert from "node:assert/strict";
import { checks, contrast, colourKeys, mix, palette, presets, readTheme, themeFile } from "../src/tema-model.js";

test("ThetaTema derives Theta tokens from six colours per mode", () => {
  const tokens = palette(presets[0].light);
  assert.equal(tokens.background, presets[0].light.background);
  assert.equal(tokens.ground, tokens.background);
  assert.equal(tokens.primary, presets[0].light.primary);
  assert.match(tokens["primary-foreground"], /^#(ffffff|000000)$/);
  for (const value of Object.values(tokens)) assert.match(value, /^#[0-9a-f]{6}$/);
});

test("Mixing colours moves them toward the target", () => {
  assert.equal(mix("#000000", "#ffffff", 0), "#000000");
  assert.equal(mix("#000000", "#ffffff", 1), "#ffffff");
  assert.equal(mix("#000000", "#ffffff", 0.5), "#808080");
});

test("Contrast follows WCAG: black on white is 21:1 and order does not matter", () => {
  assert.equal(Math.round(contrast("#000000", "#ffffff")), 21);
  assert.equal(contrast("#777777", "#ffffff"), contrast("#ffffff", "#777777"));
});

test("Every preset passes the readability checks in both modes", () => {
  for (const preset of presets) {
    for (const mode of ["light", "dark"]) {
      const failing = checks(preset[mode]).filter(row => !row.ok).map(row => row.id);
      assert.deepEqual(failing, [], `${preset.id} ${mode}`);
    }
  }
});

test("A low-contrast text colour fails the text check", () => {
  const colours = { ...presets[0].light, foreground: "#dddddd" };
  const text = checks(colours).find(row => row.id === "text");
  assert.equal(text.ok, false);
});

test("A theme file round-trips through readTheme", () => {
  const file = JSON.parse(JSON.stringify(themeFile({ name: "Test", light: presets[1].light, dark: presets[1].dark })));
  assert.equal(file.format, "thetatema");
  assert.equal(file.version, 1);
  const theme = readTheme(file);
  assert.equal(theme.name, "Test");
  for (const key of colourKeys) {
    assert.equal(theme.light[key], presets[1].light[key]);
    assert.equal(theme.dark[key], presets[1].dark[key]);
  }
});

test("readTheme rejects other formats and invalid colours", () => {
  const file = themeFile({ name: "Test", light: presets[0].light, dark: presets[0].dark });
  assert.throws(() => readTheme({ ...file, format: "other" }));
  assert.throws(() => readTheme({ ...file, version: 2 }));
  assert.throws(() => readTheme({ ...file, name: "x".repeat(61) }));
  assert.throws(() => readTheme({ ...file, tokens: { light: file.tokens.light } }));
  const broken = structuredClone(file);
  broken.tokens.dark.primary = "red";
  assert.throws(() => readTheme(broken));
});

test("readTheme accepts upper-case hex and returns lower case", () => {
  const file = structuredClone(themeFile({ name: "Test", light: presets[0].light, dark: presets[0].dark }));
  file.tokens.light.primary = "#0E7C7B";
  assert.equal(readTheme(file).light.primary, "#0e7c7b");
});
test("Custom details survive export and old themes derive them", () => {
  const file = themeFile({...presets[0], name:"Test", light:{...presets[0].light, mention:"#123456"}});
  assert.equal(readTheme(file).light.mention, "#123456");
  delete file.tokens.dark.verified;
  assert.equal(palette(readTheme(file).dark).verified, file.tokens.dark.primary);
});
test("Logo follows text unless a custom colour is saved", () => {
  const file = themeFile({...presets[0],name:"Test",dark:{...presets[0].dark,logo:"#abcdef"}});
  assert.equal(file.tokens.light.logo,file.tokens.light.foreground);
  assert.equal(readTheme(file).dark.logo,"#abcdef");
});
