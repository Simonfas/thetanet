const hour = 3600000;
const day = 86400000;
const keepDays = 730;
const detailedDays = 35;
const eventHorizon = 30 * day;
const eventPageLimit = 100;
const eventMaxPages = 10;
// The same counts the Grupper page uses: all visible groups, and the "Kun offentlige" filter.
export const liveUrls = {
  groups: "https://app.theta.dk/api/v1/group-count",
  publicGroups: "https://app.theta.dk/api/v1/group-count?public=true",
  events: "https://app.theta.dk/api/v1/events",
};

async function fetchJson(request, url, limit, signal) {
  const response = await request(url, {
    headers: { Accept: "application/json" },
    signal,
    redirect: "error",
  });
  if (!response.ok) {
    await response.body?.cancel();
    throw Error("Live data unavailable");
  }
  const chunks = [];
  let bytes = 0;
  for await (const chunk of response.body) {
    bytes += chunk.length;
    if (bytes > limit) throw Error("Live data too large");
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

const optionalCount = (value) => (Number.isSafeInteger(value) && value >= 0 ? value : null);

async function groupCount(request, url) {
  const json = await fetchJson(request, url, 16 * 1024, AbortSignal.timeout(12000));
  const total = json?.data?.total;
  if (!Number.isSafeInteger(total) || total < 0) throw Error("Invalid live count");
  const withoutLocation = optionalCount(json.data.withoutLocation);
  return { total, withoutLocation: withoutLocation !== null && withoutLocation <= total ? withoutLocation : null };
}

// Counts events visible to an anonymous reader that start in the next 30 days.
// Stops after eventMaxPages; a capped result is a minimum, never a total.
async function upcomingEvents(request, now) {
  const url = new URL(liveUrls.events);
  url.searchParams.set("from", new Date(now).toISOString());
  url.searchParams.set("to", new Date(now + eventHorizon).toISOString());
  url.searchParams.set("limit", String(eventPageLimit));
  const signal = AbortSignal.timeout(20000);
  const starts = [];
  const cursors = new Set();
  for (let page = 0; page < eventMaxPages; page++) {
    const json = await fetchJson(request, url.href, 2 * 1024 * 1024, signal);
    const data = json?.data;
    const meta = json?.page;
    if (!Array.isArray(data) || data.length > eventPageLimit || typeof meta?.hasMore !== "boolean")
      throw Error("Invalid events");
    for (const event of data) {
      const start = Date.parse(event?.startsAt);
      if (Number.isFinite(start)) starts.push(start);
    }
    if (!meta.hasMore) return { starts, capped: false };
    const cursor = meta.nextCursor;
    if (typeof cursor !== "string" || !cursor || cursor.length > 4096 || cursors.has(cursor))
      throw Error("Incomplete events");
    cursors.add(cursor);
    url.searchParams.set("cursor", cursor);
  }
  return { starts, capped: true };
}

function eventSummary({ starts, capped }, now) {
  return {
    next7: starts.filter((start) => start >= now && start < now + 7 * day).length,
    next30: starts.filter((start) => start >= now && start < now + eventHorizon).length,
    capped,
  };
}

async function sample(request, now) {
  const [groups, publicGroups, events] = await Promise.all([
    groupCount(request, liveUrls.groups),
    groupCount(request, liveUrls.publicGroups),
    upcomingEvents(request, now).then((found) => eventSummary(found, now)).catch(() => null),
  ]);
  return {
    groups: groups.total,
    withoutLocation: groups.withoutLocation,
    publicGroups: publicGroups.total,
    publicWithoutLocation: publicGroups.withoutLocation,
    events,
  };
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

function restore(row) {
  const events = row.events;
  const valid = events && Number.isSafeInteger(events.next7) && Number.isSafeInteger(events.next30);
  return {
    time: row.time,
    groups: row.groups,
    publicGroups: optionalCount(row.publicGroups),
    withoutLocation: optionalCount(row.withoutLocation),
    publicWithoutLocation: optionalCount(row.publicWithoutLocation),
    events: valid ? { next7: events.next7, next30: events.next30, capped: events.capped === true } : null,
  };
}

// Only totals and a timestamp are stored, never visitor data or IP addresses.
export function createLiveFeed({ request = fetch, store, now = Date.now } = {}) {
  let history = compact(
    store.read()
      .filter((row) => Number.isSafeInteger(row.groups) && Number.isFinite(row.time))
      .map(restore),
    now(),
  );
  let current, pending, failed = false, retryAt = 0;

  async function refresh() {
    try {
      const start = now();
      const counts = await sample(request, start);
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
      retryAt = now() + hour;
      pending = undefined;
    }
  }

  return async function load({ force = false } = {}) {
    const fresh = current && now() - current.updated < hour;
    if ((force || (!fresh && now() >= retryAt)) && !pending) pending = refresh();
    if (pending) await pending;
    return {
      groups: current?.groups ?? null,
      publicGroups: current?.publicGroups ?? null,
      withoutLocation: current?.withoutLocation ?? null,
      publicWithoutLocation: current?.publicWithoutLocation ?? null,
      events: current?.events ?? null,
      updated: current?.updated ?? null,
      stale: Boolean(current && failed),
      unavailable: !current,
      history: history.map(({ time, groups, publicGroups, withoutLocation, publicWithoutLocation, events }) => ({
        time, groups, publicGroups, withoutLocation, publicWithoutLocation, events,
      })),
    };
  };
}
