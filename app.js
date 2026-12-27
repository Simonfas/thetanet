import express from "express";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import { randomBytes } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
  renameSync,
  readdirSync,
  unlinkSync,
} from "node:fs";
import { resolve, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL(".", import.meta.url));
const dir = resolve(process.env.DATA_DIR || join(root, "data"));
const forms = join(dir, "forms");
mkdirSync(forms, { recursive: true, mode: 0o700 });
const file = (name) => join(dir, name + ".json");
const read = (path) => JSON.parse(readFileSync(path, "utf8"));
function save(path, data) {
  writeFileSync(path + ".tmp", JSON.stringify(data), { mode: 0o600 });
  renameSync(path + ".tmp", path);
}
for (const name of ["communities", "apps", "status"])
  if (!existsSync(file(name))) save(file(name), []);

const app = express();
if (process.env.TRUST_PROXY === "1") app.set("trust proxy", "loopback");
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        "img-src": [
          "'self'",
          "data:",
          "blob:",
          "https://tile.openstreetmap.org",
        ],
        "frame-ancestors": ["'none'"],
      },
    },
    referrerPolicy: { policy: "strict-origin-when-cross-origin" },
  }),
);
app.use(
  "/api",
  (req, res, next) => {
    res.set({
      "X-Robots-Tag": "noindex, nofollow",
      "Cache-Control": "no-store",
    });
    if (req.method === "POST" && !req.is("application/json"))
      return res.sendStatus(415);
    next();
  },
  express.json({ limit: "64kb" }),
);
app.get("/api/info", (_, res) =>
  res.json({
    contact: process.env.CONTACT || "",
    owner: process.env.OWNER || "",
    repo: process.env.REPO_URL || "",
  }),
);
app.get("/api/status", (_, res) => res.json(read(file("status"))));
for (const name of ["communities", "apps"]) {
  app.get("/api/" + name, (_, res) =>
    res.json(
      read(file(name)).map(
        ({ title, url, description, en, lat, lng, category }) => {
          const pending = name === "communities" && url === "";
          if (!pending && !/^https:\/\//i.test(url)) throw Error("Invalid URL");
          return { title, url, description, en, lat, lng, category };
        },
      ),
    ),
  );
}
const token = () => randomBytes(24).toString("hex");
const valid = (s, n) => typeof s === "string" && s.trim() && s.length <= n;
const limit = (n) => rateLimit({ windowMs: 600000, limit: n });
app.post("/api/forms", limit(15), (req, res) => {
  const { title, questions } = req.body || {};
  if (
    !valid(title, 120) ||
    !Array.isArray(questions) ||
    !questions.length ||
    questions.length > 15 ||
    !questions.every(
      (q) =>
        valid(q?.label, 200) &&
        Array.isArray(q.options) &&
        q.options.length !== 1 &&
        q.options.length <= 10 &&
        q.options.every((o) => valid(o, 100)),
    )
  )
    return res.sendStatus(400);
  const id = token(),
    key = token();
  save(join(forms, id + ".json"), {
    title,
    questions: questions.map(({ label, options }) => ({ label, options })),
    key,
    answers: [],
    expires: Date.now() + 90 * 86400000,
  });
  res.json({ id, key });
});
app.use("/api/forms/:id", limit(120), (req, res, next) => {
  const { id } = req.params;
  const path = join(forms, id + ".json");
  if (!/^[a-f0-9]{48}$/.test(id) || !existsSync(path))
    return res.sendStatus(404);
  const f = read(path);
  if (f.expires <= Date.now()) return res.sendStatus(404);
  const admin = req.get("Authorization") === "Bearer " + f.key;
  if (req.method === "GET") {
    if (req.get("Authorization") && !admin) return res.sendStatus(403);
    return res.json({
      title: f.title,
      questions: f.questions,
      expires: f.expires,
      answers: admin ? f.answers : undefined,
    });
  }
  if (req.method === "DELETE" && admin) {
    unlinkSync(path);
    return res.sendStatus(204);
  }
  if (req.method !== "POST") return res.sendStatus(403);
  const a = req.body?.answers;
  if (
    !Array.isArray(a) ||
    a.length !== f.questions.length ||
    !a.every(
      (s, i) =>
        valid(s, 1000) &&
        (!f.questions[i].options.length || f.questions[i].options.includes(s)),
    )
  )
    return res.sendStatus(400);
  if (f.answers.length >= 500 || JSON.stringify(f.answers).length > 4000000)
    return res.sendStatus(409);
  f.answers.push(a);
  save(path, f);
  res.sendStatus(204);
});
app.use("/api", (_, res) => res.sendStatus(404));
const oldPaths = new Map([
  ["/forms", "/formularer"],
  ["/rules", "/regler"],
  ["/apps", "/katalog"],
]);
app.get(/^\/(?:forms|rules|apps|f\/[a-f0-9]{48})\/?$/, (req, res) => {
  const path = req.path.replace(/\/$/, "");
  const target = oldPaths.get(path) ?? "/formularer/" + path.slice(3);
  res.redirect(308, target + req.url.slice(req.path.length));
});
app.use(express.static(join(root, "dist"), { index: false }));
app.get(
  /^\/(?:kort|status|qr|formularer(?:\/[a-f0-9]{48})?|regler|design|katalog|om|vilkaar|privatliv)\/?$|^\/$/,
  (req, res) => {
    if (req.path !== "/" && req.path.endsWith("/")) {
      return res.redirect(308, req.path.slice(0, -1) + req.url.slice(req.path.length));
    }
    if (req.path === "/design") {
      res.append(
        "Content-Security-Policy",
        "connect-src 'none'; form-action 'none'; img-src 'self' data: blob:; font-src 'self' data:; style-src 'self' 'unsafe-inline'; object-src 'none'; frame-src 'none'",
      );
    }
    if (["/kort", "/katalog"].includes(req.path) || req.path.startsWith("/formularer/"))
      res.set("X-Robots-Tag", "noindex, nofollow");
    res.sendFile(join(root, "dist/index.html"));
  },
);
app.use((err, req, res, next) => res.sendStatus(err.status || 500));
function cleanup() {
  for (const name of readdirSync(forms))
    if (/^[a-f0-9]{48}\.json$/.test(name)) {
      const path = join(forms, name);
      if (read(path).expires <= Date.now()) unlinkSync(path);
    }
}
async function check() {
  const time = Date.now();
  const history = read(file("status"));
  if (time - (history.at(-1)?.time || 0) < 1800000) return;
  let code = 0;
  try {
    const r = await fetch("https://app.theta.dk/", {
      signal: AbortSignal.timeout(15000),
    });
    code = r.status;
    await r.body?.cancel();
  } catch {}
  save(
    file("status"),
    [...history, { time, code, ms: Date.now() - time }].slice(-1440),
  );
}
export function start() {
  cleanup();
  setInterval(cleanup, 3600000);
  check();
  setInterval(check, 60000);
  const port = Number(process.env.PORT || 3050);
  app.listen(port, "127.0.0.1", () =>
    console.log("ThetaNet: http://127.0.0.1:" + port),
  );
}
export default app;
