export const types = [
  "text",
  "short",
  "choice",
  "multi",
  "yes",
  "rating",
  "stars",
  "emoji",
  "number",
  "slider",
  "date",
  "time",
  "rank",
  "matrix",
];
export const lists = ["choice", "multi", "rank", "matrix"];
export const days = [1, 7, 14, 30, 60, 90];
export const design = {
  description: "",
  welcome: "",
  thanks: "",
  banner: "",
  accent: "#6e31ff",
  font: "system-ui",
  layout: "normal",
  progress: true,
  numbered: true,
};
export const schedule = { start: 0, end: 0, cap: 500, closed: false };
export const kind = (q) => q.type ?? (q.options.length ? "choice" : "text");
const text = (s, n, empty = false) =>
  typeof s === "string" && s.length <= n && (empty || !!s.trim());
const list = (a, draft) =>
  Array.isArray(a) &&
  a.length >= 2 &&
  a.length <= 10 &&
  a.every((s) => text(s, 100, draft)) &&
  (draft || new Set(a.map((s) => s.trim())).size === a.length);
export function definition(input, draft = false) {
  if (
    !text(input?.title, 120, draft) ||
    !Array.isArray(input.questions) ||
    !input.questions.length ||
    input.questions.length > 15
  )
    return null;
  const {
    description,
    welcome,
    thanks,
    banner,
    accent,
    font,
    layout,
    progress,
    numbered,
  } = { ...design, ...input.design };
  if (
    ![description, welcome, thanks].every((s) => text(s, 800, true)) ||
    !text(banner, 100, true) ||
    !text(accent, 7) ||
    !/^#[\da-f]{6}$/i.test(accent) ||
    !["system-ui", "Georgia", "Verdana", "monospace"].includes(font) ||
    !["normal", "compact", "step"].includes(layout) ||
    typeof progress !== "boolean" ||
    typeof numbered !== "boolean"
  )
    return null;
  const questions = [];
  for (const q of input.questions) {
    if (!text(q?.label, 200, draft) || !Array.isArray(q.options)) return null;
    const type = kind(q),
      { label, options, required = true, help = "" } = q;
    if (
      !types.includes(type) ||
      typeof required !== "boolean" ||
      !text(help, 300, true) ||
      (lists.includes(type) ? !list(options, draft) : options.length !== 0)
    )
      return null;
    const item = { type, label, options, required, help };
    if (q.explain !== undefined) {
      if (
        !["choice", "multi"].includes(type) ||
        !Array.isArray(q.explain) ||
        q.explain.length !== options.length ||
        !q.explain.every((x) => typeof x === "boolean")
      )
        return null;
      if (q.explain.some(Boolean)) item.explain = q.explain;
    }
    if (type === "matrix") {
      if (!list(q.rows, draft)) return null;
      item.rows = q.rows;
    }
    if (type === "rating") {
      if (![5, 10].includes(q.scale)) return null;
      item.scale = q.scale;
    }
    if (["number", "slider"].includes(type)) {
      const { min = "", max = "" } = q;
      if (
        ![min, max].every(
          (x) =>
            (draft && (x === "" || Number.isFinite(x))) ||
            (type === "number" && x === "") ||
            (Number.isSafeInteger(x) && Math.abs(x) <= 1e9),
        ) ||
        (!draft && min !== "" && max !== "" && max <= min)
      )
        return null;
      Object.assign(item, { min, max });
    }
    questions.push(item);
  }
  return {
    title: input.title,
    questions,
    design: {
      description,
      welcome,
      thanks,
      banner,
      accent,
      font,
      layout,
      progress,
      numbered,
    },
  };
}
export function validSchedule(s, expires) {
  return (
    s &&
    typeof s.closed === "boolean" &&
    Number.isInteger(s.cap) &&
    s.cap >= 1 &&
    s.cap <= 500 &&
    [s.start, s.end].every(
      (v) => Number.isSafeInteger(v) && v >= 0 && v <= expires,
    ) &&
    (!s.end || s.start < s.end)
  );
}
export const blank = (v) => v === "" || (Array.isArray(v) && !v.length);
export const optionLabel = (value) =>
  typeof value === "string" ? value : value?.option;
export const needsText = (q, label) => !!q.explain?.[q.options.indexOf(label)];
function validOption(q, value) {
  const label = optionLabel(value);
  if (!q.options.includes(label)) return false;
  return needsText(q, label)
    ? typeof value === "object" &&
        Object.keys(value).length === 2 &&
        text(value.text, 1000)
    : typeof value === "string";
}
export function accepts(q, v) {
  if (blank(v)) return q.required === false;
  const k = kind(q);
  if (k === "choice") return validOption(q, v);
  if (k === "multi")
    return (
      Array.isArray(v) &&
      v.length <= q.options.length &&
      v.every((x) => validOption(q, x)) &&
      new Set(v.map(optionLabel)).size === v.length
    );
  if (["rank", "matrix"].includes(k)) {
    if (
      !Array.isArray(v) ||
      v.length > 10 ||
      !v.every((x) => q.options.includes(x))
    )
      return false;
    return k === "matrix"
      ? v.length === q.rows.length
      : new Set(v).size === v.length && v.length === q.options.length;
  }
  if (!text(v, k === "short" ? 200 : 1000)) return false;
  switch (k) {
    case "text":
    case "short":
      return true;
    case "yes":
      return ["yes", "no"].includes(v);
    case "time":
      return /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
    case "date":
      return (
        /^\d{4}-\d\d-\d\d$/.test(v) &&
        Number.isFinite(Date.parse(v)) &&
        new Date(v).toISOString().startsWith(v)
      );
    case "slider":
    case "number":
      return (
        /^-?\d+(\.\d+)?$/.test(v) &&
        Number.isFinite(+v) &&
        (k !== "slider" || Number.isInteger(+v)) &&
        (q.min === "" || +v >= q.min) &&
        (q.max === "" || +v <= q.max)
      );
    default:
      return /^(10|[1-9])$/.test(v) && +v <= (q.scale || 5);
  }
}
