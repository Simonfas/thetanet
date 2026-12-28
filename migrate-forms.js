import { randomBytes } from "node:crypto";
import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { formStore, protect, readKey, atomic, inside, checkKeyPath } from "./form-store.js";

// Offline only. Never change the source or merge into an existing destination.
export function migrate(source, dest, keyPath, previousKey) {
  if (inside(source, dest) || existsSync(join(source,".incomplete"))) throw Error("Use complete source and separate destination");
  checkKeyPath(keyPath,source);
  const key = readKey(keyPath, dest);
  const old = previousKey && formStore(source, readKey(previousKey, source));
  const folder = join(source, "forms");
  if (!lstatSync(folder).isDirectory()) throw Error("Missing forms directory");
  const names = readdirSync(folder);
  mkdirSync(dest, { mode: 0o700 });
  const pending = join(dest, ".incomplete");
  writeFileSync(pending, "", {flag:"wx", mode:0o600});
  mkdirSync(join(dest, "forms"), { mode: 0o700 });
  const next = formStore(dest, key);
  for (const name of names) {
    const file = join(folder, name);
    if (!/^[a-f0-9]{48}\.json$/.test(name) || !lstatSync(file).isFile()) throw Error("Unexpected form entry");
    const form = old ? old.read(name) : protect(JSON.parse(readFileSync(file, "utf8")));
    next.save(name, form);
    if (!isDeepStrictEqual(next.read(name), form)) throw Error("Copy verification failed");
  }
  for (const name of ["apps.json", "communities.json", "status.json"]) {
    const path = join(source, name);
    if (!existsSync(path)) continue;
    if (!lstatSync(path).isFile()) throw Error("Unexpected data entry");
    const bytes = readFileSync(path);
    if (!Array.isArray(JSON.parse(bytes.toString()))) throw Error("Invalid data");
    atomic(join(dest, name), bytes);
    if (!bytes.equals(readFileSync(join(dest, name)))) throw Error("Copy verification failed");
  }
  unlinkSync(pending);
  return names.length;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const { FORM_KEY_FILE: key, DATA_DIR: dir, PREVIOUS_FORM_KEY_FILE: previous } = process.env;
    checkKeyPath(key,dir);
    if (process.argv[2] === "keygen") {
      writeFileSync(key, randomBytes(32), {flag:"wx", mode:0o600, flush:true});
      console.log("Created private key file");
    } else if (process.argv[2] === "copy" && dir && process.argv[3]) {
      console.log("Verified forms:", migrate(resolve(dir), resolve(process.argv[3]), key, previous));
    } else throw Error();
  } catch {
    console.error("Operation failed. Check paths, permissions, source format and keys. Do not use partial copies.");
    process.exitCode = 1;
  }
}
