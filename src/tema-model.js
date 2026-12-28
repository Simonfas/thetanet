// ThetaTema: six colours per mode are expanded into the design tokens Theta reads
// (app.theta.dk, globals.css). The file format is shared with the Chrome extension.
export const formatName = "thetatema";
export const formatVersion = 1;
export const colourKeys = ["background", "surface", "foreground", "primary", "accent", "border"];

export const presets = [
  {
    id: "havfrue",
    name: ["Havfrue", "Mermaid"],
    light: { background: "#e9fbf7", surface: "#ffffff", foreground: "#0b3b3c", primary: "#0e7c7b", accent: "#c2185b", border: "#679c99" },
    dark: { background: "#071d1e", surface: "#0d2b2c", foreground: "#e6fffb", primary: "#5fe3d6", accent: "#ff8fab", border: "#477b79" },
  },
  {
    id: "rumrejse",
    name: ["Rumrejse", "Space trip"],
    light: { background: "#f4f1ff", surface: "#ffffff", foreground: "#1b1040", primary: "#5b21b6", accent: "#b45309", border: "#988acc" },
    dark: { background: "#0b0820", surface: "#161133", foreground: "#efeaff", primary: "#c4b5fd", accent: "#fbbf24", border: "#665c8f" },
  },
  {
    id: "retro",
    name: ["Retro 70’erne", "Retro 70s"],
    light: { background: "#fff4e0", surface: "#fffaf0", foreground: "#3b2314", primary: "#b5470f", accent: "#2f6b4f", border: "#b68958" },
    dark: { background: "#2a1a10", surface: "#3a2517", foreground: "#ffe9c7", primary: "#ffb36b", accent: "#9fe0b8", border: "#926b48" },
  },
  {
    id: "skovtur",
    name: ["Skovtur", "Forest walk"],
    light: { background: "#eef6ea", surface: "#ffffff", foreground: "#1d3316", primary: "#2e7d32", accent: "#7c4a1e", border: "#809c73" },
    dark: { background: "#0e1a0c", surface: "#172a14", foreground: "#e3f3dc", primary: "#8fd98a", accent: "#e0b070", border: "#5b7855" },
  },
  {
    id: "solnedgang",
    name: ["Solnedgang", "Sunset"],
    light: { background: "#fff1ec", surface: "#ffffff", foreground: "#3a1020", primary: "#c2410c", accent: "#7e22ce", border: "#bd867c" },
    dark: { background: "#1f0b14", surface: "#2f1321", foreground: "#ffe4dc", primary: "#ff9466", accent: "#d8b4fe", border: "#8a5e6a" },
  },
  {
    id: "lilla",
    name: ["Lilla drøm", "Lilac dream"],
    light: { background: "#fbf3ff", surface: "#ffffff", foreground: "#2d1b3d", primary: "#7e3ab8", accent: "#0f766e", border: "#a38ab6" },
    dark: { background: "#180d25", surface: "#241538", foreground: "#f5e9ff", primary: "#d7a6ff", accent: "#7de3d4", border: "#765e8e" },
  },
];

const channels = (colour) => {
  const value = parseInt(colour.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
};
const hex = (values) => "#" + values.map(v => Math.round(v).toString(16).padStart(2, "0")).join("");
const isColour = (value) => typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value);

export function mix(a, b, amount) {
  const from = channels(a), to = channels(b);
  return hex(from.map((v, i) => v + (to[i] - v) * amount));
}

function luminance(colour) {
  const [r, g, b] = channels(colour).map(v => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a, b) {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

export function onColour(colour) {
  return contrast(colour, "#ffffff") >= contrast(colour, "#000000") ? "#ffffff" : "#000000";
}

export const details = ["logo", "mention", "verified", "highlight-muted"];
export function palette({ background, surface, foreground, primary, accent, border,
  logo = foreground, mention = primary, verified = primary, "highlight-muted": highlight = mix(surface, primary, 0.14) }) {
  return {
    logo, mention, verified, "highlight-muted": highlight,
    background,
    ground: background,
    surface,
    "surface-2": mix(surface, foreground, 0.04),
    muted: mix(surface, foreground, 0.07),
    border,
    "border-strong": mix(border, foreground, 0.3),
    foreground,
    "muted-foreground": mix(foreground, background, 0.2),
    "subtle-foreground": mix(foreground, background, 0.2),
    primary,
    "primary-hover": mix(primary, foreground, 0.15),
    "primary-foreground": onColour(primary),
    "primary-muted": mix(primary, surface, 0.88),
    "primary-muted-foreground": primary,
    "primary-solid": primary,
    "primary-solid-hover": mix(primary, foreground, 0.15),
    "primary-solid-foreground": onColour(primary),
    "primary-strong": primary,
    "primary-strong-foreground": onColour(primary),
    accent,
    ring: primary,
  };
}

export function checks(colours) {
  const p = palette(colours);
  return [
    { id: "text", a: p.foreground, b: p.background, min: 4.5 },
    { id: "mention", a: p.mention, b: p.surface, min: 4.5 },
    { id: "logo", a: p.logo, b: p.surface, min: 3 },
    { id: "verified", a: p.verified, b: p.surface, min: 4.5 },
    { id: "highlight", a: p.foreground, b: p["highlight-muted"], min: 4.5 },
    { id: "cardText", a: p.foreground, b: p.surface, min: 4.5 },
    { id: "link", a: p.primary, b: p.surface, min: 4.5 },
    { id: "accent", a: p.accent, b: p.surface, min: 4.5 },
    { id: "button", a: p["primary-solid-foreground"], b: p["primary-solid"], min: 4.5 },
    { id: "border", a: p.border, b: p.surface, min: 3 },
  ].map(row => ({ ...row, ratio: contrast(row.a, row.b), ok: contrast(row.a, row.b) >= row.min }));
}

export function themeFile({ name, light, dark }) {
  return {
    format: formatName,
    version: formatVersion,
    name,
    tokens: { light: palette(light), dark: palette(dark) },
  };
}

// Older themes only contain the base colours.
export function readTheme(data) {
  if (!data || data.format !== formatName || data.version !== formatVersion) throw Error("format");
  if (typeof data.name !== "string" || data.name.length > 60) throw Error("name");
  const pick = (mode) => {
    const tokens = data.tokens?.[mode];
    if (!tokens) throw Error("tokens");
    const colours = {};
    for (const key of [...colourKeys, ...details]) {
      if (details.includes(key) && !Object.hasOwn(tokens, key)) continue;
      if (!isColour(tokens[key])) throw Error("colour");
      colours[key] = tokens[key].toLowerCase();
    }
    return colours;
  };
  return { name: data.name, light: pick("light"), dark: pick("dark") };
}
