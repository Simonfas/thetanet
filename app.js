import express from "express";
import { createMapFeed } from "./theta-map.js";
import { createLogFeed } from "./theta-log.js";
import { createNewsFeed } from "./theta-news.js";
import { createMetaFeed } from "./theta-meta.js";
import { createLiveFeed } from "./theta-live.js";
import { renderDocument } from "./seo.js";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import { randomBytes } from "node:crypto";
import { atomic, authorized, formStore, inside, privateDir, protect, readKey } from "./form-store.js";
import {
  existsSync,
  readFileSync,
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
if (existsSync(join(dir, ".incomplete"))) throw Error("Incomplete migration");
const keyFile = process.env.FORM_KEY_FILE;
if (["dist","public"].some(d => inside(join(root,d), dir)))
  throw Error("Private files must be outside public folders");
const storageKey = readKey(keyFile, dir);
privateDir(join(dir, "forms"));
const forms = formStore(dir, storageKey);
for (const name of forms.names()) forms.read(name);
const file = (name) => join(dir, name + ".json");
const read = (path) => JSON.parse(readFileSync(path, "utf8"));
function save(path, data) {
  atomic(path, JSON.stringify(data));
}
for (const name of ["communities", "apps", "status"])
  if (!existsSync(file(name))) save(file(name), []);

const app = express();
if (process.env.TRUST_PROXY === "1")
  app.set("trust proxy", (ip, hop) => hop === 0 && ["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(ip));
app.disable("etag");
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
        "connect-src": ["'self'"],
        "style-src": ["'self'", "'unsafe-inline'"],
        "font-src": ["'self'", "data:"],
        "object-src": ["'none'"],
        "base-uri": ["'none'"],
        "frame-src": ["'none'"],
      },
    },
    referrerPolicy: { policy: "strict-origin-when-cross-origin" },
  }),
);
app.use((req, res, next) => {
  res.set("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=()");
  if (req.path !== "/kort") {
    res.set("Referrer-Policy", "no-referrer");
    res.append("Content-Security-Policy", "img-src 'self' data: blob:");
  }
  if (/^\/assets\/image-worker-[\w-]+\.js$/.test(req.path)) {
    // The converter has no network access. Its WASM bytes are in the script.
    res.set("Content-Security-Policy", "default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'none'; worker-src 'none'");
  }
  if (/^\/(?:formularer|f)(?:\/|$)/.test(req.path)) {
    res.set("Cache-Control", "private, no-store");
    res.set("X-Robots-Tag", "noindex, nofollow");
  }
  next();
});
const limit = (n) => rateLimit({
  windowMs: 600000, limit: n, legacyHeaders: false,
  standardHeaders: "draft-7", handler: (_, res) => res.sendStatus(429),
});
app.use(
  "/api",
  (req, res, next) => {
    res.set({
      "X-Robots-Tag": "noindex, nofollow",
      "Cache-Control": "no-store",
    });
    if (["POST", "DELETE"].includes(req.method) && req.get("Sec-Fetch-Site") === "cross-site")
      return res.sendStatus(403);
    if (req.method === "POST" && !req.is("application/json"))
      return res.sendStatus(415);
    next();
  },
  limit(600),
  express.json({ limit: "256kb", inflate: false }),
);
app.get("/api/info", (_, res) =>
  res.json({
    contact: process.env.CONTACT || "",
    owner: process.env.OWNER || "",
    repo: safeLink(process.env.REPO_URL) ? process.env.REPO_URL : "",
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
// Browsers may download application/rss+xml instead of displaying the XML.
function feedType(req) {
  return req.get("Sec-Fetch-Dest") === "document" ? "application/xml" : "application/rss+xml";
}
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
    .type(feedType(req))
    .send(
      `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>ThetaStatus</title><link>https://thetanet.dk/status</link><description>${title}</description>${items.join("")}</channel></rss>`,
    );
});
function safeLink(value) {
  if (typeof value !== "string" || !/^https:\/\//i.test(value) || !URL.canParse(value)) return false;
  const url = new URL(value);
  return !url.username && !url.password;
}
const xml = (value) => String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
app.get("/api/rss/:feed", async (req, res) => {
  const { feed } = req.params;
  const t = (da, en) => req.query.lang === "en" ? en : da;
  const titles = {
    nedbrud: t("Nye driftsforstyrrelser", "Disruption starts"),
    genoprettet: t("Genoprettet drift", "Recoveries"),
    langsom: t("Svartid på mindst 3 sekunder", "Responses taking at least 3 seconds"),
    maalinger: t("Alle målinger", "All checks"),
    katalog: t("ThetaKatalog", "ThetaApps"),
    nyheder: t("Nyheder fra Theta", "News from Theta"),
  };
  if (!Object.hasOwn(titles, feed)) return res.sendStatus(404);
  const link = feed === "nyheder"
    ? "https://app.theta.dk/om/nyheder"
    : "https://thetanet.dk/" + (feed === "katalog" ? "katalog" : "status");
  let items;
  if (feed === "nyheder") {
    items = (await newsFeed()).entries.map(e => ({
      title: e.title, url: e.url, id: "news-" + e.id, time: e.time, description: e.summary,
    }));
  } else if (feed === "katalog") {
    items = read(file("apps")).filter(a => safeLink(a.url))
      .map(a => ({ title: a.title, url: a.url, id: a.url }));
  } else {
    const rows = measurements();
    const recovery = feed === "genoprettet";
    if (recovery || feed === "nedbrud") {
      items = incidents(rows).filter(e => !recovery || e.end).slice(0, 50)
        .map(e => ({
          title: "app.theta.dk: " + (recovery ? t("Genoprettet", "Recovered") : t("Fejl registreret", "Failure detected")),
          time: recovery ? e.end : e.start,
          id: `${feed}-${e.start}`,
        }));
    } else {
      items = rows.filter(r => feed === "maalinger" || (r.code && r.ms >= 3000))
        .slice(-50).reverse().map(r => ({
          title: `app.theta.dk: ${r.code ? "HTTP " + Number(r.code) : t("Intet svar", "No response")} · ${Number(r.ms)} ms`,
          time: r.time, id: `${feed}-${r.time}`,
        }));
    }
  }
  const entries = items.map(i => `<item><title>${xml(i.title)}</title><link>${xml(i.url || link)}</link><guid isPermaLink="false">${xml(i.id)}</guid>${i.time ? `<pubDate>${new Date(i.time).toUTCString()}</pubDate>` : ""}${i.description ? `<description>${xml(i.description)}</description>` : ""}</item>`);
  res.type(feedType(req)).send(`<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>ThetaRSS · ${titles[feed]}</title><link>${link}</link><description>${titles[feed]}</description>${entries.join("")}</channel></rss>`);
});
const mapFeed = createMapFeed();
const logFeed = createLogFeed();
const newsFeed = createNewsFeed();
const metaFeed = createMetaFeed({
  store: {
    read: () => (existsSync(file("theta-meta")) ? read(file("theta-meta")) : []),
    write: (rows) => save(file("theta-meta"), rows),
  },
});
app.get("/api/log", async (_, res) => {
  const [log, production] = await Promise.all([logFeed(), metaFeed()]);
  res.json({ ...log, production });
});
const liveFeed = createLiveFeed({
  store: {
    read: () => (existsSync(file("live")) ? read(file("live")) : []),
    write: (rows) => save(file("live"), rows),
  },
});
app.get("/api/live/groups", async (_, res) => res.json(await liveFeed()));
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
          if (!pending && !safeLink(url)) throw Error("Invalid URL");
          return { title, url, description, en, lat, lng, category };
        }),
    ),
  );
}
const token = () => randomBytes(24).toString("hex");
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
  forms.save(id + ".json", protect({
    ...spec,
    settings,
    key,
    answers: [],
    expires,
  }));
  res.json({ id, key });
});
app.use("/api/forms/:id", limit(120), (req, res, next) => {
  const { id } = req.params;
  const path = id + ".json";
  if (req.path !== "/" || !/^[a-f0-9]{48}$/.test(id) || !forms.exists(path))
    return res.sendStatus(404);
  const f = forms.read(path);
  if (f.expires <= Date.now()) return res.sendStatus(404);
  const admin = authorized(req.get("Authorization"), f);
  if (req.get("Authorization") !== undefined && !admin) return res.sendStatus(403);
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
    let replacement;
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
        replacement = token();
        f.keyHash = protect({key: replacement}).keyHash;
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
    forms.save(path, f);
    return res.json(replacement ? { key: replacement } : {});
  }
  if (req.method === "GET") {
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
    forms.remove(path);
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
  forms.save(path, f);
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
app.get("/index.html", (req, res) => res.redirect(308, "/" + req.url.slice(req.path.length)));
app.use(express.static(join(root, "dist"), {
  index: false,
  setHeaders(res, path) {
    if (/[\\/](?:social|icons)[\\/]/.test(path) && /\.(?:jpg|png)$/.test(path)) {
      res.set("Cache-Control", "public, max-age=86400");
      res.set("Cross-Origin-Resource-Policy", "cross-origin");
    }
  },
}));
let htmlTemplate;
app.get(
  /^\/(?:kort|status|log|rss|qr|formularer(?:\/[a-f0-9]{48})?|regler|design|billede|tema|live|katalog|om|vilkaar|privatliv)\/?$|^\/$/,
  (req, res) => {
    if (req.path !== "/" && req.path.endsWith("/")) {
      return res.redirect(
        308,
        req.path.slice(0, -1) + req.url.slice(req.path.length),
      );
    }
    htmlTemplate ??= readFileSync(join(root, "dist/index.html"), "utf8");
    const rendered = renderDocument(htmlTemplate, req.path, req.query.lang);
    res.set("Content-Language", rendered.page.lang);
    if (rendered.hash) {
      const policy = res.get("Content-Security-Policy");
      const policies = Array.isArray(policy) ? [...policy] : [policy];
      policies[0] = policies[0].replace(/script-src[^;]*/, directive => directive + " " + rendered.hash);
      res.set("Content-Security-Policy", policies);
    }
    if (["/design", "/billede"].includes(req.path)) {
      res.append(
        "Content-Security-Policy",
        "connect-src 'none'; form-action 'none'; img-src 'self' data: blob:; font-src 'self' data:; style-src 'self' 'unsafe-inline'; object-src 'none'; frame-src 'none'",
      );
    }
    if (
      ["/kort", "/katalog", "/tema"].includes(req.path) ||
      req.path.startsWith("/formularer/")
    )
      res.set("X-Robots-Tag", "noindex, nofollow");
    res.type("html").send(rendered.html);
  },
);
app.use((req, res, next) => {
  res.set("X-Robots-Tag", "noindex, nofollow");
  next();
});
app.use((err, req, res, next) => {
  if (res.headersSent) return res.destroy();
  res.set("Cache-Control", "no-store");
  res.set("X-Robots-Tag", "noindex, nofollow");
  res.sendStatus([400, 403, 404, 413, 415].includes(err.status) ? err.status : 500);
});
async function check() {
  const time = Date.now();
  const history = read(file("status"));
  if (time - (history.at(-1)?.time || 0) < 1800000) return;
  let code = 0;
  try {
    const signal = AbortSignal.timeout(15000);
    let url = new URL("https://app.theta.dk/");
    for (let hop = 0; hop <= 5; hop++) {
      const r = await fetch(url, { signal, redirect: "manual" });
      await r.body?.cancel();
      const target = r.headers.get("location");
      if (!target || ![301,302,303,307,308].includes(r.status)) {
        code = r.status;
        break;
      }
      url = new URL(target, url);
      if (!["https://app.theta.dk", "https://theta.dk"].includes(url.origin) || url.username || url.password)
        break;
    }
  } catch {}
  save(file("status"), [
    ...history.filter((r) => r.time > time - 365 * day),
    { time, code, ms: Date.now() - time },
  ]);
}
export function start() {
  forms.cleanup();
  setInterval(forms.cleanup, 3600000);
  const update = () => check().catch(() => console.warn("Status update failed"));
  update();
  setInterval(update, 60000);
  const refreshTheta = () => {
    liveFeed({ force: true }).catch(() => console.warn("ThetaLive refresh failed"));
    if (process.env.MAP_SOURCE !== "local")
      mapFeed({ force: true }).catch(() => console.warn("Theta map refresh failed"));
    logFeed({ force: true }).catch(() => console.warn("ThetaLog refresh failed"));
    newsFeed({ force: true }).catch(() => console.warn("ThetaRSS news refresh failed"));
    metaFeed({ force: true }).catch(() => console.warn("Theta version refresh failed"));
  };
  refreshTheta();
  setInterval(refreshTheta, 3600000);
  const port = Number(process.env.PORT || 3050);
  const server = app.listen(port, "127.0.0.1", () =>
    console.log("ThetaNet: http://127.0.0.1:" + port),
  );
  server.headersTimeout = 15000;
  server.requestTimeout = 30000;
}
export default app;
