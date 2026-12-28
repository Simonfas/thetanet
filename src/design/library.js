import { project, uid } from "./model.js";

// Saved only when the user presses Save. Stored per browser and never sent to the server.
const key = "thetadesign-projects";
const limit = 50;
const nameLimit = 80;

const valid = (e) =>
  e &&
  typeof e.id === "string" &&
  typeof e.name === "string" &&
  typeof e.data === "string" &&
  typeof e.updated === "string";

function read() {
  try {
    const entries = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(entries) ? entries.filter(valid) : [];
  } catch {
    return [];
  }
}

function write(entries) {
  try {
    localStorage.setItem(key, JSON.stringify(entries));
  } catch {
    throw Error("full");
  }
}

export function cleanName(value, fallback = "ThetaDesign") {
  return String(value ?? "").trim().slice(0, nameLimit) || fallback;
}

export function list() {
  return read()
    .map(({ id, name, updated }) => ({ id, name, updated }))
    .sort((a, b) => b.updated.localeCompare(a.updated));
}

export async function store(scene, name, id) {
  const entries = read();
  const exists = entries.some((e) => e.id === id);
  if (!exists && entries.length >= limit) throw Error("limit");
  const entry = {
    id: id ?? uid(),
    name: cleanName(name),
    updated: new Date().toISOString(),
    data: await project(scene).text(),
  };
  write(
    exists
      ? entries.map((e) => (e.id === entry.id ? entry : e))
      : [...entries, entry],
  );
  return entry.id;
}

export function open(id) {
  const entry = read().find((e) => e.id === id);
  return entry && new Blob([entry.data], { type: "application/json" });
}

export function rename(id, name) {
  write(
    read().map((e) => (e.id === id ? { ...e, name: cleanName(name) } : e)),
  );
}

export function remove(id) {
  write(read().filter((e) => e.id !== id));
}
