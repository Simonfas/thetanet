import { createCipheriv, createDecipheriv, createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { chmodSync, existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, realpathSync, renameSync, unlinkSync, writeFileSync } from "node:fs";
import { isAbsolute, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const namePattern = /^[a-f0-9]{48}\.json$/;
const tokenPattern = /^[a-f0-9]{48}$/;
const digest = key => createHash("sha256").update(key).digest("hex");
export function authorized(header, form) {
  const key = /^Bearer ([a-f0-9]{48})$/.exec(header || "")?.[1];
  return !!key && timingSafeEqual(Buffer.from(digest(key)), Buffer.from(form.keyHash));
}
export function protect(form) {
  const { key, ...rest } = form;
  if (!tokenPattern.test(key)) throw Error("Invalid form key");
  return { ...rest, keyHash: digest(key) };
}
export function inside(dir, path) {
  const rel = relative(dir,path);
  return !isAbsolute(rel) && rel !== ".." && !rel.startsWith(".." + sep);
}
export function checkKeyPath(path, dir) {
  const root = fileURLToPath(new URL(".", import.meta.url));
  if (!path || !isAbsolute(path) || inside(root, path) || (dir && inside(dir, path)))
    throw Error("Use an absolute FORM_KEY_FILE outside project and data");
}
export function readKey(path, dir) {
  checkKeyPath(path, dir);
  checkKeyPath(realpathSync(path), existsSync(dir) ? realpathSync(dir) : dir);
  const stat = lstatSync(path);
  if (!stat.isFile() || (process.platform !== "win32" && (stat.mode & 0o077)))
    throw Error("Use a private key file (0600)");
  const key = readFileSync(path);
  if (key.length !== 32) throw Error("Expected a 32-byte key file");
  return key;
}
export function privateDir(dir) {
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  if (!lstatSync(dir).isDirectory()) throw Error("Expected a private directory");
  if (process.platform !== "win32") chmodSync(dir, 0o700);
}
export function atomic(path, bytes) {
  const tmp = `${path}.${randomBytes(12).toString("hex")}.tmp`;
  writeFileSync(tmp, bytes, { flag: "wx", mode: 0o600, flush: true });
  try { renameSync(tmp, path); }
  catch (error) { unlinkSync(tmp); throw error; }
}
export function formStore(dir, key) {
  const folder = join(dir, "forms");
  const path = name => {
    if (!namePattern.test(name)) throw Error("Invalid form name");
    return join(folder, name);
  };
  const names = () => readdirSync(folder).filter(name => namePattern.test(name));
  function save(name, form) {
    const iv = randomBytes(12);
    const cipher = createCipheriv("aes-256-gcm", key, iv);
    cipher.setAAD(Buffer.from("ThetaNet:v1:" + name));
    const data = Buffer.concat([cipher.update(JSON.stringify(form)), cipher.final()]);
    atomic(path(name), JSON.stringify({
      version: 1, iv: iv.toString("base64"), tag: cipher.getAuthTag().toString("base64"),
      data: data.toString("base64"),
    }));
  }
  function read(name) {
    if (!lstatSync(path(name)).isFile()) throw Error("Expected form file");
    const record = JSON.parse(readFileSync(path(name), "utf8"));
    if (record.version !== 1) throw Error("Offline migration required");
    const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(record.iv, "base64"), { authTagLength: 16 });
    decipher.setAAD(Buffer.from("ThetaNet:v1:" + name));
    decipher.setAuthTag(Buffer.from(record.tag, "base64"));
    const bytes = Buffer.concat([decipher.update(record.data, "base64"), decipher.final()]);
    const f = JSON.parse(bytes.toString("utf8"));
    if (!Number.isSafeInteger(f.expires) || !Array.isArray(f.answers) || !/^[a-f0-9]{64}$/.test(f.keyHash))
      throw Error("Invalid form record");
    return f;
  }
  function cleanup(now = Date.now()) {
    for (const name of names()) {
      try {
        if (read(name).expires <= now) unlinkSync(path(name));
      } catch { console.warn("Form maintenance failed; check storage and key"); }
    }
  }
  return { read, save, names, cleanup, exists: name => existsSync(path(name)), remove: name => unlinkSync(path(name)) };
}
