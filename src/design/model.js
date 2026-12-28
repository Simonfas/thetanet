export const fonts = [
  "Inter",
  "Montserrat",
  "Nunito",
  "Roboto Slab",
  "Playfair Display",
];
export const formats = [
  [1800, 600],
  [2048, 1024],
  [1080, 1080],
  [1080, 1350],
  [1080, 1920],
  [1024, 1024],
  [2048, 640],
];
export const themes = [
  [
    "Theta Klassisk",
    "Theta Classic",
    "#5320d0",
    "#965cff",
    "#ffffff",
    0,
    "orb",
  ],
  ["Havblik", "Seaside", "#174972", "#50c6cf", "#ffffff", 1, "wave"],
  ["Skov", "Forest", "#16372c", "#49896a", "#fff3ce", 3, "forest"],
  ["Minimalistisk", "Minimal", "#f9f7f1", "#f9f7f1", "#21212a", 4, "frame"],
  ["Solnedgang", "Sunset", "#ffba73", "#ec6c86", "#411e44", 2, "sun"],
  ["Nordlys", "Aurora", "#141440", "#148884", "#dcfff4", 1, "wave"],
  ["Fællesskab", "Community", "#e0d9ff", "#a3f4dc", "#351473", 2, "orb"],
  ["Professionel", "Professional", "#10254a", "#284980", "#ffffff", 0, "frame"],
  ["Mørk", "Dark", "#141225", "#362059", "#e2c6ff", 3, "grid"],
  ["Tom", "Blank", "#ffffff", "#ffffff", "#222233", 0, "none"],
];
export const types = [
  "text",
  "image",
  "rect",
  "circle",
  "triangle",
  "line",
  "arrow",
  "heart",
  "star",
  "pin",
];
export const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
export const uid = () => crypto.randomUUID();
export function layer(kind, extra = {}) {
  return {
    id: uid(),
    kind,
    x: 0.5,
    y: 0.5,
    w: 0.2,
    h: 0.24,
    angle: 0,
    alpha: 1,
    color: "#ffffff",
    hidden: false,
    locked: false,
    group: "",
    shadow: 0,
    radius: 0,
    flip: false,
    role: "",
    text: "",
    font: 0,
    size: 0.07,
    bold: true,
    italic: false,
    underline: false,
    spacing: 0,
    leading: 1.2,
    outline: 0,
    stroke: "#151127",
    align: "center",
    brightness: 100,
    contrast: 100,
    saturation: 100,
    blur: 0,
    crop: 1,
    panX: 0,
    panY: 0,
    ...extra,
  };
}
export function initial(t) {
  return {
    w: formats[0][0],
    h: formats[0][1],
    theme: 0,
    bg: themes[0][2],
    end: themes[0][3],
    gradient: true,
    fade: "",
    transparent: false,
    position: 4,
    layers: [
      layer("text", {
        role: "title",
        w: 0.86,
        h: 0.26,
        text: t("Vores fællesskab", "Our community"),
        y: 0.415,
      }),
      layer("text", {
        role: "sub",
        w: 0.86,
        h: 0.16,
        text: t("Sammen gør vi en forskel", "Together we make a difference"),
        size: 0.033,
        bold: false,
        y: 0.65,
      }),
    ],
  };
}
export function place(d, pos) {
  const col = pos % 3,
    row = Math.floor(pos / 3);
  const both =
    d.layers.some((l) => l.role === "sub" && l.text && !l.hidden) &&
    d.layers.some((l) => l.role === "title" && l.text && !l.hidden);
  const gap = Math.min(0.235, (0.105 * d.w) / d.h);
  const y = [0.13 + gap * 0.4, 0.5, 0.87 - gap * 0.4][row];
  return {
    ...d,
    position: pos,
    layers: d.layers.map((l) => {
      if (!["title", "sub"].includes(l.role) || l.locked) return l;
      return {
        ...l,
        x: 0.5,
        w: 0.86,
        align: ["left", "center", "right"][col],
        y: y + (both ? (l.role === "title" ? -0.36 : 0.64) * gap : 0),
      };
    }),
  };
}
export function theme(d, i) {
  const [, , bg, end, color, font] = themes[i];
  return {
    ...d,
    bg,
    end,
    theme: i,
    gradient: bg !== end,
    fade: "",
    transparent: false,
    layers: d.layers.map((l) =>
      l.kind === "text" && l.role && !l.locked ? { ...l, color, font } : l,
    ),
  };
}
export function resize(d, w, h) {
  return {
    ...d,
    w,
    h,
    layers: d.layers.map((l) => {
      if (l.role === "bg" || l.kind === "text") return l;
      const ratio = ((d.w / d.h) * l.w) / l.h;
      const width = Math.min(l.w, (0.95 * h * ratio) / w);
      return { ...l, w: width, h: (width * w) / h / ratio };
    }),
  };
}
export function saveFile(blob, name) {
  const a = document.createElement("a");
  a.download = name;
  a.href = URL.createObjectURL(blob);
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
// Only decoded pixels enter the scene. Drop the file name, metadata and original bytes.
export async function pixels(file) {
  if (
    !file ||
    file.size > 32 * 1024 * 1024 ||
    !["image/png", "image/jpeg", "image/webp"].includes(file.type)
  )
    throw Error();
  const bitmap = await createImageBitmap(file);
  try {
    const c = document.createElement("canvas");
    const scale = Math.min(
      1,
      4096 / Math.max(bitmap.width, bitmap.height),
      Math.sqrt(10000000 / (bitmap.width * bitmap.height)),
    );
    c.width = Math.max(1, Math.round(bitmap.width * scale));
    c.height = Math.max(1, Math.round(bitmap.height * scale));
    c.getContext("2d").drawImage(bitmap, 0, 0, c.width, c.height);
    return c;
  } finally {
    bitmap.close();
  }
}
export function project(d) {
  const assets = new Map();
  const layers = d.layers.map(({ image, ...l }) => {
    if (!image) return l;
    if (!assets.has(image)) assets.set(image, assets.size);
    return { ...l, asset: assets.get(image) };
  });
  const images = [...assets.keys()];
  if (
    layers.length > 500 ||
    images.length > 100 ||
    images.reduce((sum, c) => sum + c.width * c.height, 0) > 60000000
  )
    throw Error();
  const blob = new Blob(
    [
      JSON.stringify({
        ...d,
        version: 1,
        layers,
        assets: images.map((c) => c.toDataURL()),
      }),
    ],
    { type: "application/json" },
  );
  if (blob.size > 100 * 1024 * 1024) throw Error();
  return blob;
}
export async function openProject(file) {
  if (file.size > 100 * 1024 * 1024) throw Error();
  const d = JSON.parse(await file.text());
  const within = (v, a, b) => Number.isFinite(v) && v >= a && v <= b;
  const color = (v) => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v);
  if (
    d.version !== 1 ||
    ![d.w, d.h].every((n) => Number.isInteger(n) && within(n, 100, 4096)) ||
    !themes[d.theme] ||
    !Number.isInteger(d.theme) ||
    !color(d.bg) ||
    !color(d.end) ||
    !Array.isArray(d.layers) ||
    d.layers.length > 500 ||
    !Array.isArray(d.assets) ||
    d.assets.length > 100
  )
    throw Error();
  const assets = [];
  let area = 0;
  for (const src of d.assets) {
    if (typeof src !== "string" || !src.startsWith("data:image/png;base64,"))
      throw Error();
    const bytes = Uint8Array.from(atob(src.slice(22)), (s) => s.charCodeAt(0));
    const header = new DataView(bytes.buffer);
    if (
      header.getUint32(0) !== 0x89504e47 ||
      header.getUint32(4) !== 0x0d0a1a0a
    )
      throw Error();
    area += header.getUint32(16) * header.getUint32(20);
    if (area > 60000000) throw Error();
    assets.push(await pixels(new Blob([bytes], { type: "image/png" })));
  }
  const ids = new Set();
  const layers = d.layers.map((raw) => {
    if (!types.includes(raw.kind)) throw Error();
    const l = layer(raw.kind);
    for (const k of Object.keys(l)) {
      if (
        typeof raw[k] !== typeof l[k] ||
        (typeof l[k] === "number" && !within(raw[k], -1000, 1000)) ||
        (typeof l[k] === "string" && raw[k].length > 1000)
      )
        throw Error();
      l[k] = raw[k];
    }
    if (
      !l.id ||
      ids.has(l.id) ||
      !color(l.color) ||
      !color(l.stroke) ||
      !Number.isInteger(l.font) ||
      !fonts[l.font] ||
      !["left", "right", "center"].includes(l.align) ||
      !["", "bg", "logo", "title", "sub", "qr", "mark"].includes(l.role) ||
      !within(l.w, 0.0000001, 5) ||
      !within(l.h, 0.0000001, 5) ||
      !within(l.size, 0.001, 1) ||
      !within(l.crop, 1, 6) ||
      !within(l.blur, 0, 40) ||
      !within(l.shadow, 0, 60) ||
      !within(l.radius, 0, 300)
    )
      throw Error();
    ids.add(l.id);
    if (l.kind === "image") {
      if (!Number.isInteger(raw.asset) || !assets[raw.asset]) throw Error();
      l.image = assets[raw.asset];
    }
    return l;
  });
  return {
    w: d.w,
    h: d.h,
    bg: d.bg,
    end: d.end,
    theme: d.theme,
    gradient: !!d.gradient,
    fade: ["start", "end"].includes(d.fade) ? d.fade : "",
    transparent: !!d.transparent,
    position: within(d.position, 0, 8) ? d.position : 4,
    layers,
  };
}
