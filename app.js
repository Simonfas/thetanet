import express from "express";
import { createMapFeed } from "./theta-map.js";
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
import {
  definition,
  days,
  schedule,
  validSchedule,
  accepts,
} from "./form-model.js";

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
  express.json({ limit: "256kb" }),
);
app.get("/api/info", (_, res) =>
  res.json({
    contact: process.env.CONTACT || "",
    owner: process.env.OWNER || "",
    repo: process.env.REPO_URL || "",
  }),
);
import { day, incidents, ok } from "./src/status.js";
const measurements = () =>
  read(file("status")).filter((r) => r.time > Date.now() - 365 * day);
app.get("/api/status", (_, res) => res.json(measurements()));
app.get("/api/status/badge.svg", (req, res) => {
  const r = measurements().at(-1);
  const en = req.query.lang === "en";
  const [color, label] =
    !r || Date.now() - r.time > 35 * 60000
      ? ["#475569", en ? "Unknown" : "Ukendt"]
      : ok(r)
        ? ["#086452", en ? "Operational" : "Normal drift"]
        : ["#a62040", en ? "Disruption" : "Driftsfejl"];
  res
    .set("Cross-Origin-Resource-Policy", "cross-origin")
    .type("image/svg+xml")
    .send(
      `<svg xmlns="http://www.w3.org/2000/svg" width="220" height="28"><rect width="220" height="28" rx="6" fill="${color}"/><path fill="#252338" d="M0 0h110v28H0z"/><g fill="white" font-family="sans-serif" font-size="13" text-anchor="middle"><text x="55" y="19">app.theta.dk</text><text x="165" y="19">${label}</text></g></svg>`,
    );
});
app.get("/api/status/rss", (req, res) => {
  const en = req.query.lang === "en";
  const title = en ? "Homepage disruptions" : "Driftsforstyrrelser på forsiden";
  const items = incidents(measurements())
    .slice(0, 50)
    .map((e) => {
      const state = e.end
        ? en
          ? "Recovered"
          : "Genoprettet"
        : e.current
          ? en
            ? "Ongoing"
            : "I gang"
          : en
            ? "Unknown end"
            : "Ukendt afslutning";
      const date = new Date(e.end || e.start).toUTCString();
      return `<item><title>app.theta.dk: ${state}</title><guid isPermaLink="false">theta-${e.start}-${e.end || 0}</guid><pubDate>${date}</pubDate><description>${new Date(e.start).toUTCString()} – ${e.end ? date : state} · ${e.code ? "HTTP " + Number(e.code) : en ? "No response" : "Intet svar"}</description></item>`;
    });
  res
    .type("application/rss+xml")
    .send(
      `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>ThetaStatus</title><link>https://thetanet.dk/status</link><description>${title}</description>${items.join("")}</channel></rss>`,
    );
});
const mapFeed = createMapFeed();
app.get("/api/map", async (_, res) => {
  res.json(
    process.env.MAP_SOURCE === "local" ? { local: true } : await mapFeed(),
  );
});
for (const name of ["communities", "apps"]) {
  app.get("/api/" + name, (_, res) =>
    res.json(
      read(file(name))
        .flatMap((entry) =>
          name === "communities" && Array.isArray(entry.groups)
            ? entry.groups.map((group) => ({
                ...group,
                lat: entry.lat,
                lng: entry.lng,
              }))
            : [entry],
        )
        .map(({ title, url, description, en, lat, lng, category }) => {
          const pending = name === "communities" && url === "";
          if (!pending && !/^https:\/\//i.test(url)) throw Error("Invalid URL");
          return { title, url, description, en, lat, lng, category };
        }),
    ),
  );
}
const token = () => randomBytes(24).toString("hex");
const limit = (n) => rateLimit({ windowMs: 600000, limit: n });
app.post("/api/forms", limit(15), (req, res) => {
  const spec = definition(req.body);
  const retention = req.body?.days ?? 90;
  if (!days.includes(retention)) return res.sendStatus(400);
  const settings = { ...schedule, ...req.body?.settings };
  const expires = Date.now() + retention * 86400000;
  if (
    !spec ||
    !validSchedule(settings, expires) ||
    Object.keys(settings).some((k) => !Object.hasOwn(schedule, k))
  )
    return res.sendStatus(400);
  const id = token(),
    key = token();
  save(join(forms, id + ".json"), {
    ...spec,
    settings,
    key,
    answers: [],
    expires,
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
  f.settings ??= { ...schedule };
  f.revision ??= 0;
  const { closed, start, end, cap } = f.settings;
  const available =
    !closed &&
    Date.now() >= start &&
    (!end || Date.now() < end) &&
    f.answers.length < cap &&
    JSON.stringify(f.answers).length < 4000000;
  if (req.method === "POST" && req.body?.action) {
    if (!admin) return res.sendStatus(403);
    const { action, index, revision, settings } = req.body;
    if (revision !== f.revision) return res.sendStatus(409);
    switch (action) {
      case "settings":
        if (
          !validSchedule(settings, f.expires) ||
          Object.keys(settings).some((k) => !Object.hasOwn(schedule, k))
        )
          return res.sendStatus(400);
        f.settings = settings;
        break;
      case "rotate":
        f.key = token();
        break;
      case "clear":
        f.answers = [];
        break;
      case "remove":
        if (!Number.isInteger(index) || index < 0 || index >= f.answers.length)
          return res.sendStatus(400);
        f.answers.splice(index, 1);
        break;
      default:
        return res.sendStatus(400);
    }
    f.revision++;
    save(path, f);
    return res.json(action === "rotate" ? { key: f.key } : {});
  }
  if (req.method === "GET") {
    if (req.get("Authorization") && !admin) return res.sendStatus(403);
    return res.json({
      title: f.title,
      questions: f.questions,
      design: f.design,
      available,
      settings: admin ? f.settings : undefined,
      revision: admin ? f.revision : undefined,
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
    !a.every((s, i) => accepts(f.questions[i], s))
  )
    return res.sendStatus(400);
  if (!available || JSON.stringify([...f.answers, a]).length > 4000000)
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
      return res.redirect(
        308,
        req.path.slice(0, -1) + req.url.slice(req.path.length),
      );
    }
    if (req.path === "/design") {
      res.append(
        "Content-Security-Policy",
        "connect-src 'none'; form-action 'none'; img-src 'self' data: blob:; font-src 'self' data:; style-src 'self' 'unsafe-inline'; object-src 'none'; frame-src 'none'",
      );
    }
    if (
      ["/kort", "/katalog"].includes(req.path) ||
      req.path.startsWith("/formularer/")
    )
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
  save(file("status"), [
    ...history.filter((r) => r.time > time - 365 * day),
    { time, code, ms: Date.now() - time },
  ]);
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
