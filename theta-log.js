const hour = 3600000;
const repository = "https://github.com/osogdata/theta";

async function download(request) {
  const response = await request("https://api.github.com/repos/osogdata/theta/commits?per_page=30", {
    headers: {
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "ThetaNet-ThetaLog",
    },
    signal: AbortSignal.timeout(12000),
    redirect: "error",
  });
  if (!response.ok) {
    await response.body?.cancel();
    throw Error("Changelog unavailable");
  }
  const chunks = [];
  let bytes = 0;
  for await (const chunk of response.body) {
    bytes += chunk.length;
    if (bytes > 1024 * 1024) throw Error("Changelog too large");
    chunks.push(chunk);
  }
  const rows = JSON.parse(Buffer.concat(chunks).toString("utf8"));
  if (!Array.isArray(rows) || rows.length > 30) throw Error("Invalid changelog");
  const entries = new Map();
  for (const row of rows) {
    const sha = row?.sha;
    const message = row?.commit?.message;
    const date = row?.commit?.committer?.date;
    if (typeof sha !== "string" || !/^[a-f0-9]{40}$/.test(sha) ||
        typeof message !== "string" || !message.trim() ||
        typeof date !== "string" || !Number.isFinite(Date.parse(date)))
      throw Error("Invalid commit");
    entries.set(sha, {
      id: sha,
      title: message.trim().split(/\r?\n/, 1)[0].slice(0, 300),
      time: new Date(date).toISOString(),
      url: `${repository}/commit/${sha}`,
    });
  }
  return [...entries.values()].sort((a, b) => b.time.localeCompare(a.time));
}

// Only retain the fields displayed in ThetaLog; never forward visitor headers.
export function createLogFeed(request = fetch, now = Date.now) {
  let cached, pending, expiry, retryAt = 0, failed = false;
  return async function load({ force = false } = {}) {
    if (cached && now() - cached.updated >= 24 * hour) cached = undefined;
    if ((force || now() >= retryAt) && !pending) {
      pending = download(request)
        .then((entries) => {
          cached = { entries, updated: now() };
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
