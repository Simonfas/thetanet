import Papa from "papaparse";
import { initial, theme, themes, layer, place, resize } from "./model.js";

export function identity(name, tagline, t, variant) {
  const hash = Array.from(name).reduce(
    (n, c) => (31 * n + c.codePointAt(0)) >>> 0,
    0,
  );
  const scene = theme(initial(t), (hash + variant) % themes.length);
  const [title, sub] = scene.layers;
  title.text = name;
  sub.text = tagline;
  const mark = name
    .split(/\s+/)
    .slice(0, 2)
    .map((s) => Array.from(s)[0])
    .join("")
    .toUpperCase();
  scene.layers.push(
    layer("text", {
      role: "mark",
      text: mark,
      x: 0.5,
      y: 0.17,
      w: 0.35,
      h: 0.22,
      size: 0.055,
      color: title.color,
      font: title.font,
      underline: true,
    }),
  );
  return adapt(scene, scene.w, scene.h);
}
export function adapt(d, w, h) {
  const next = place(resize(d, w, h), d.position);
  // Keep the monogram in the upper quarter of wide and portrait layouts.
  next.layers = next.layers.map((l) =>
    l.role === "mark" && !l.locked
      ? { ...l, size: Math.min(0.12, (0.15 * h) / w) }
      : l,
  );
  return next;
}
export function csvScenes(text, d) {
  const result = Papa.parse(text, {
    header: true,
    skipEmptyLines: "greedy",
    delimitersToGuess: [",", ";", "\t"],
    transformHeader: (h) => h.trim(),
  });
  const fields = result.meta.fields;
  if (
    result.errors.some((e) => e.code !== "UndetectableDelimiter") ||
    !fields?.length ||
    fields.includes("") ||
    result.meta.renamedHeaders ||
    !result.data.length ||
    result.data.length > 100
  )
    throw Error();
  let used = false;
  const scenes = result.data.map((row) => ({
    ...d,
    layers: d.layers.map((l) => {
      if (l.kind !== "text" || l.hidden) return l;
      const value = (key) => {
        if (!Object.hasOwn(row, key)) throw Error();
        used = true;
        return row[key];
      };
      const text = l.text.includes("{{")
        ? l.text.replace(/\{\{([^{}]+)\}\}/g, (_, key) => value(key.trim()))
        : ["title", "sub"].includes(l.role) && fields.includes(l.role)
          ? value(l.role)
          : l.text;
      if (text.length > 1000) throw Error();
      return { ...l, text };
    }),
  }));
  if (!used) throw Error();
  return scenes;
}
