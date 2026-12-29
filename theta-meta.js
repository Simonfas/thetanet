const hour = 3600000;
const metaUrl = "https://app.theta.dk/api/v1/meta";

// Only version, build and commit are kept. The rest of /meta (keys, upload limits) is ignored.
function observed(data) {
  const build = data?.build;
  const version = data?.version;
  if (typeof build !== "string" || !/^[\w.-]{1,64}$/.test(build)) throw Error("Invalid build");
  if (typeof version !== "string" || version.length > 32) throw Error("Invalid version");
  const release = data.release ?? {};
  const commit = typeof release.commit === "string" && /^[a-f0-9]{7,40}$/.test(release.commit) ? release.commit : null;
  const builtAt = Date.parse(release.builtAt);
  return {
    version,
    build,
    release: typeof release.version === "string" && release.version.length <= 32 ? release.version : null,
    commit,
    builtAt: Number.isFinite(builtAt) ? new Date(builtAt).toISOString() : null,
  };
}

async function download(request) {
  const response = await request(metaUrl, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(12000),
    redirect: "error",
  });
  if (!response.ok) {
    await response.body?.cancel();
    throw Error("Meta unavailable");
  }
  const chunks = [];
  let bytes = 0;
  for await (const chunk of response.body) {
    bytes += chunk.length;
    if (bytes > 64 * 1024) throw Error("Meta too large");
    chunks.push(chunk);
  }
  return observed(JSON.parse(Buffer.concat(chunks).toString("utf8"))?.data);
}

// A change is recorded when the build differs from the last stored build. The time
// is when ThetaNet saw it, not when Theta released it.
export function createMetaFeed({ request = fetch, store, now = Date.now } = {}) {
  let rows = store.read()
    .filter((row) => typeof row?.build === "string" && Number.isFinite(row.time))
    .map(({ time, version, build, release, commit, builtAt }) => ({ time, version, build, release: release ?? null, commit: commit ?? null, builtAt: builtAt ?? null }));
  let current, pending, failed = false, retryAt = 0;

  async function refresh() {
    try {
      const build = await download(request);
      const time = now();
      current = { ...build, observedAt: time };
      failed = false;
      if (rows.at(-1)?.build !== build.build) {
        rows = [...rows, { time, ...build }].slice(-365);
        try {
          store.write(rows);
        } catch {
          console.warn("ThetaMeta history could not be saved");
        }
      }
    } catch {
      failed = true;
    } finally {
      retryAt = now() + hour;
      pending = undefined;
    }
  }

  return async function load({ force = false } = {}) {
    const fresh = current && now() - current.observedAt < hour;
    if ((force || (!fresh && now() >= retryAt)) && !pending) pending = refresh();
    if (pending) await pending;
    const latest = rows.at(-1);
    const shown = current ?? (latest && { ...latest, observedAt: latest.time });
    return {
      current: shown
        ? { version: shown.version, build: shown.build, release: shown.release ?? null, commit: shown.commit ?? null, builtAt: shown.builtAt ?? null, observedAt: shown.observedAt }
        : null,
      changes: rows.map((row, index) => ({
        time: row.time,
        version: row.version,
        build: row.build,
        commit: row.commit ?? null,
        builtAt: row.builtAt ?? null,
        first: index === 0,
      })).reverse(),
      stale: Boolean(current && failed),
      unavailable: !shown,
    };
  };
}
