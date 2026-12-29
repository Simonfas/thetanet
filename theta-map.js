import { readFileSync } from "node:fs";

const locations = JSON.parse(readFileSync(new URL("./theta-locations.json", import.meta.url), "utf8"));
const hour = 3600000;

async function pageData(response) {
  const chunks = [];
  let bytes = 0;
  for await (const chunk of response.body) {
    bytes += chunk.length;
    if (bytes > 4 * 1024 * 1024) throw Error("Map response too large");
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

async function download(request, areas = false) {
  const signal = AbortSignal.timeout(60000);
  const groups = new Map();
  const cursors = new Set();
  const url = new URL(areas
    ? "https://app.theta.dk/api/v1/groups?hasLocation=true&hasPoint=false&limit=100"
    : "https://app.theta.dk/api/v1/group-points?limit=100");
  while (cursors.size < 100) {
    const response = await request(url.href, { signal, redirect: "error" });
    if (!response.ok) throw Error("Map unavailable");
    const { data, page } = await pageData(response);
    if (!Array.isArray(data) || data.length > 100 || typeof page?.hasMore !== "boolean")
      throw Error("Invalid page");
    for (const { name, slug, point, baseLocation } of data) {
      const area = areas && !point && typeof baseLocation === "string" && Object.hasOwn(locations,baseLocation) && locations[baseLocation];
      if (areas && !area) continue;
      const lat = area ? area.lat : point?.lat;
      const lng = area ? area.lon : point?.lng;
      if (typeof name !== "string" || !name.trim() || name.length > 512 ||
          typeof slug !== "string" || !slug || slug.length > 512 || /[/.?#\\]/.test(slug) ||
          !Number.isFinite(lat) || Math.abs(lat) > 90 ||
          !Number.isFinite(lng) || Math.abs(lng) > 180) continue;
      groups.set(slug, {
        title: name, lat, lng,
        ...(area && {
          area: area.type === "postnummer" ? `${baseLocation.slice(11)} ${area.navn}` : area.navn,
          areaType: area.type,
        }),
        url: `https://app.theta.dk/grupper/${encodeURIComponent(slug)}`,
      });
    }
    if (!page.hasMore && (groups.size || (areas && !data.length))) return groups;
    const cursor = page.nextCursor;
    if (!page.hasMore || typeof cursor !== "string" || !cursor || cursor.length > 4096 || cursors.has(cursor))
      throw Error("Incomplete map");
    cursors.add(cursor);
    url.searchParams.set("cursor", cursor);
  }
  throw Error("Page limit exceeded");
}

export async function combinedGroups(request) {
  const [points, areas] = await Promise.allSettled([download(request), download(request, true)]);
  if (points.status === "rejected") throw points.reason;
  const groups = points.value;
  if (areas.status === "fulfilled") {
    for (const [slug, group] of areas.value)
      if (!groups.has(slug)) groups.set(slug, group);
  } else console.warn("Theta area refresh failed");
  return [...groups.values()];
}

export function createMapFeed(request = fetch, now = Date.now) {
  let cached, pending, expiry, retryAt = 0;
  return async function load({ force = false } = {}) {
    if (cached && now() - cached.updated >= 24 * hour) cached = undefined;
    if ((force || now() >= retryAt) && !pending) {
      pending = combinedGroups(request)
        .then((groups) => {
          cached = { groups, updated: now() };
          clearTimeout(expiry);
          expiry = setTimeout(() => { cached = undefined; }, 24 * hour);
          expiry.unref();
        })
        .catch(() => { console.warn("Theta map refresh failed"); })
        .finally(() => { retryAt = now() + hour; pending = undefined; });
    }
    if (!cached) await pending;
    return cached ?? { local: true };
  };
}
