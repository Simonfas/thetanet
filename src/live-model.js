export const day = 86400000;
const hour = 3600000;
export const milestones = [1000, 2500, 5000, 10000, 15000, 20000, 25000, 50000, 100000];

export function nextMilestone(count) {
  return milestones.find((value) => value > count) ?? null;
}

export function milestoneProgress(count) {
  const next = nextMilestone(count);
  if (next === null) return 1;
  const previous = milestones.findLast((value) => value <= count) ?? 0;
  return (count - previous) / (next - previous);
}

// Share of groups with a map location. Null when a count is missing or inconsistent.
export function coverage(total, withoutLocation) {
  if (total == null || withoutLocation == null || withoutLocation > total) return null;
  const withLocation = total - withoutLocation;
  return { withLocation, withoutLocation, share: total ? withLocation / total : 0 };
}

// Compares with the first sample within two hours of the window start, so a
// short history never pretends to cover a longer period.
export function changeSince(series, start, groups) {
  if (groups == null) return null;
  const past = series.find((row) => row.time >= start && row.time <= start + 2 * hour);
  if (!past) return null;
  return {
    from: past.groups,
    diff: groups - past.groups,
    percent: past.groups ? ((groups - past.groups) / past.groups) * 100 : null,
  };
}

// Least-squares growth over the last 14 days, in groups per day.
export function forecast(series, groups, now) {
  const recent = series.filter((row) => row.time >= now - 14 * day && row.time <= now);
  if (recent.length < 2 || groups == null) return { ready: false };
  const span = recent.at(-1).time - recent[0].time;
  if (span < 3 * day) return { ready: false };
  const x = recent.map((row) => (row.time - recent[0].time) / day);
  const y = recent.map((row) => row.groups);
  const mx = x.reduce((sum, v) => sum + v, 0) / x.length;
  const my = y.reduce((sum, v) => sum + v, 0) / y.length;
  const variance = x.reduce((sum, v) => sum + (v - mx) ** 2, 0);
  const perDay = variance ? x.reduce((sum, v, i) => sum + (v - mx) * (y[i] - my), 0) / variance : 0;
  const result = {
    ready: true,
    perDay,
    inYear: Math.max(0, Math.round(groups + perDay * 365)),
    target: null,
    date: null,
    days: null,
  };
  const target = nextMilestone(groups);
  if (perDay > 0 && target !== null) {
    const days = (target - groups) / perDay;
    result.target = target;
    result.days = days;
    result.date = new Date(now + days * day).toISOString();
  }
  return result;
}
