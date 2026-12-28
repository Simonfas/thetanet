const minute = 60000;
const hour = 3600000;
const day = 86400000;
const keepDays = 730;
const detailedDays = 35;
// The same counts the Grupper page uses: all visible groups, and the "Kun offentlige" filter.
export const liveUrls = {
  groups: "https://app.theta.dk/api/v1/group-count",
  publicGroups: "https://app.theta.dk/api/v1/group-count?public=true",
};

async function download(request, url) {
  const response = await request(url, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(12000),
    redirect: "error",
  });
  if (!response.ok) {
    await response.body?.cancel();
    throw Error("Live count unavailable");
  }
  const chunks = [];
  let bytes = 0;
  for await (const chunk of response.body) {
    bytes += chunk.length;
    if (bytes > 16 * 1024) throw Error("Live count too large");
    chunks.push(chunk);
  }
  const total = JSON.parse(Buffer.concat(chunks).toString("utf8"))?.data?.total;
  if (!Number.isSafeInteger(total) || total < 0) throw Error("Invalid live count");
  return total;
}

async function sample(request) {
  const [groups, publicGroups] = await Promise.all([
    download(request, liveUrls.groups),
    download(request, liveUrls.publicGroups),
  ]);
  return { groups, publicGroups };
}

// Hourly samples for 35 days, then one sample per day up to two years.
function compact(rows, time) {
  const daily = new Map();
  for (const row of rows) {
    if (row.time < time - detailedDays * day && row.time >= time - keepDays * day)
      daily.set(Math.floor(row.time / day), row);
  }
  return [...daily.values(), ...rows.filter((row) => row.time >= time - detailedDays * day)]
    .sort((a, b) => a.time - b.time);
}

// Only two totals and a timestamp are stored, never visitor data or IP addresses.
export function createLiveFeed({ request = fetch, store, now = Date.now } = {}) {
  let history = compact(
    store.read()
      .filter((row) => Number.isSafeInteger(row.groups) && Number.isFinite(row.time))
      .map((row) => ({
        time: row.time,
        groups: row.groups,
        publicGroups: Number.isSafeInteger(row.publicGroups) ? row.publicGroups : null,
      })),
    now(),
  );
  let current, pending, failed = false, retryAt = 0;

  async function refresh() {
    try {
      const counts = await sample(request);
      const time = now();
      current = { ...counts, updated: time };
      failed = false;
      if (time - (history.at(-1)?.time ?? 0) >= hour) {
        history = compact([...history, { time, ...counts }], time);
        try {
          store.write(history);
        } catch {
          console.warn("ThetaLive history could not be saved");
        }
      }
    } catch {
      failed = true;
    } finally {
      retryAt = now() + minute;
      pending = undefined;
    }
  }

  return async function load() {
    const fresh = current && now() - current.updated < minute;
    if (!fresh && now() >= retryAt && !pending) pending = refresh();
    if (pending) await pending;
    return {
      groups: current?.groups ?? null,
      publicGroups: current?.publicGroups ?? null,
      updated: current?.updated ?? null,
      stale: Boolean(current && failed),
      unavailable: !current,
      history: history.map(({ time, groups, publicGroups }) => ({ time, groups, publicGroups })),
    };
  };
}
