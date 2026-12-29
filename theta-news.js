const hour = 3600000;
const day = 86400000;
const siteOrigin = "https://app.theta.dk";
const newsUrl = siteOrigin + "/api/v1/theta-news?limit=20";
const maxItems = 20;

// Only published, visible news with safe identifiers. Authors are left out on purpose.
function entries(rows) {
  if (!Array.isArray(rows) || rows.length > maxItems) throw Error("Invalid news");
  return rows
    .filter((row) => row?.thetaNews?.published === true && row.isHidden !== true &&
      /^\d{1,20}$/.test(String(row.id)) && typeof row.thetaNews.headline === "string" && row.thetaNews.headline.trim())
    .map((row) => {
      const time = Date.parse(row.thetaNews.publishAt);
      const path = typeof row.permalink === "string" && /^\/om\/nyheder\/\d{1,20}$/.test(row.permalink) ? row.permalink : null;
      return {
        id: String(row.id),
        title: row.thetaNews.headline.trim().slice(0, 300),
        time: Number.isFinite(time) ? new Date(time).toISOString() : null,
        url: siteOrigin + (path ?? "/om/nyheder"),
        summary: typeof row.excerpt === "string" ? row.excerpt.trim().slice(0, 400) : "",
      };
    })
    .filter((entry) => entry.time)
    .sort((a, b) => b.time.localeCompare(a.time));
}

async function download(request) {
  const response = await request(newsUrl, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(12000),
    redirect: "error",
  });
  if (!response.ok) {
    await response.body?.cancel();
    throw Error("News unavailable");
  }
  const chunks = [];
  let bytes = 0;
  for await (const chunk of response.body) {
    bytes += chunk.length;
    if (bytes > 1024 * 1024) throw Error("News too large");
    chunks.push(chunk);
  }
  return entries(JSON.parse(Buffer.concat(chunks).toString("utf8"))?.data);
}

// Cached like ThetaLog: at most one upstream request an hour, kept for a day.
export function createNewsFeed(request = fetch, now = Date.now) {
  let cached, pending, expiry, retryAt = 0, failed = false;
  return async function load({ force = false } = {}) {
    if (cached && now() - cached.updated >= 24 * hour) cached = undefined;
    if ((force || now() >= retryAt) && !pending) {
      pending = download(request)
        .then((items) => {
          cached = { entries: items, updated: now() };
          failed = false;
          clearTimeout(expiry);
          expiry = setTimeout(() => { cached = undefined; }, 24 * hour);
          expiry.unref();
        })
        .catch(() => { failed = true; })
        .finally(() => { retryAt = now() + hour; pending = undefined; });
    }
    if (pending) await pending;
    return {
      entries: cached?.entries ?? [],
      updated: cached?.updated ?? null,
      stale: Boolean(cached && (failed || now() - cached.updated >= hour)),
      unavailable: !cached,
    };
  };
}
