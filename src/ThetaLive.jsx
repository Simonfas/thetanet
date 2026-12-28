import React, { useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpRight, Flag, TrendingUp } from "lucide-react";
import { changeSince, day, forecast, milestoneProgress, milestones, nextMilestone } from "./live-model.js";
import "./live.css";

const ranges = [
  ["day", 1, "24 t", "24 h"],
  ["week", 7, "7 d", "7 d"],
  ["month", 30, "30 d", "30 d"],
  ["year", 365, "1 år", "1 year"],
];

function useCountUp(value) {
  const [shown, setShown] = useState(0);
  const latest = useRef(0);
  useEffect(() => {
    if (value == null) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const start = latest.current;
    const begin = performance.now();
    let frame;
    const step = (now) => {
      const p = reduce ? 1 : Math.min(1, (now - begin) / 1200);
      const eased = 1 - (1 - p) ** 3;
      latest.current = Math.round(start + (value - start) * eased);
      setShown(latest.current);
      if (p < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return shown;
}

export default function ThetaLive({ t, english }) {
  const [live, setLive] = useState();
  const [range, setRange] = useState(ranges[1][1]);
  const locale = english ? "en-GB" : "da-DK";
  const number = (value) => value.toLocaleString(locale);
  const signed = (value) => (value > 0 ? "+" : value < 0 ? "−" : "") + Math.abs(value).toLocaleString(locale);
  const dateTime = (value) => new Date(value).toLocaleString(locale, { dateStyle: "medium", timeStyle: "short" });
  const dateOnly = (value) => new Date(value).toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" });

  useEffect(() => {
    const controller = new AbortController();
    const load = () => fetch("/api/live/groups", { signal: controller.signal, cache: "no-store" })
      .then((response) => {
        if (!response.ok) throw Error("Unavailable");
        return response.json();
      })
      .then((data) => {
        if (!Array.isArray(data.history)) throw Error("Invalid data");
        setLive(data);
      })
      .catch(() => { if (!controller.signal.aborted) setLive((previous) => previous ?? { unavailable: true, history: [] }); });
    load();
    const timer = setInterval(load, 60000);
    return () => {
      controller.abort();
      clearInterval(timer);
    };
  }, []);

  const groups = live?.groups ?? null;
  const shown = useCountUp(groups);
  const series = useMemo(() => {
    const history = live?.history ?? [];
    if (groups == null || !live?.updated) return history;
    return live.updated > (history.at(-1)?.time ?? 0) ? [...history, { time: live.updated, groups }] : history;
  }, [live, groups]);

  const now = live?.updated ?? Date.now();
  const points = series.filter((row) => row.time >= now - range * day);
  const changes = ranges.map(([key, days, da, en]) => ({
    key, label: t(da, en), change: changeSince(series, now - days * day, groups),
  }));
  const next = nextMilestone(groups ?? 0);
  const progress = groups == null ? 0 : milestoneProgress(groups);
  const estimate = forecast(series, groups, now);
  const first = series[0]?.time;

  const chart = (() => {
    if (points.length < 2) return null;
    const width = 640, height = 240, pad = 44;
    const [t0, t1] = [points[0].time, points.at(-1).time];
    const values = points.map((row) => row.groups);
    let [low, high] = [Math.min(...values), Math.max(...values)];
    if (low === high) { low -= 1; high += 1; }
    const x = (time) => pad + ((time - t0) / (t1 - t0 || 1)) * (width - pad * 2);
    const y = (value) => height - pad - ((value - low) / (high - low)) * (height - pad * 2);
    const line = points.map((row, i) => `${i ? "L" : "M"}${x(row.time).toFixed(1)} ${y(row.groups).toFixed(1)}`).join(" ");
    const area = `${line} L${x(t1).toFixed(1)} ${height - pad} L${x(t0).toFixed(1)} ${height - pad} Z`;
    return { width, height, pad, line, area, low, high, t0, t1, x, y };
  })();

  return (
    <div className="live">
      <section className="live-hero box" aria-labelledby="live-title">
        <p className="live-status">
          <span className="live-dot" aria-hidden="true" />
          {t("Live", "Live")}
        </p>
        <h2 id="live-title">{t("Grupper på Theta", "Groups on Theta")}</h2>
        {live === undefined ? (
          <p role="status">{t("Henter tal fra Theta …", "Loading numbers from Theta …")}</p>
        ) : groups == null ? (
          <p role="status">{t("Tallet kunne ikke hentes lige nu. Prøv igen om lidt.", "The number could not be loaded right now. Try again shortly.")}</p>
        ) : (
          <>
            <p className="live-number">{number(shown)}</p>
            {live.publicGroups != null && (
              <p className="live-public">
                {t("Heraf offentlige", "Of which public")}: <strong>{number(live.publicGroups)}</strong>
              </p>
            )}
            <p className="live-updated">
              {live.stale ? t("Viser sidst hentede tal.", "Showing the last loaded number.") : t("Opdateret", "Updated")}{" "}
              <time dateTime={new Date(live.updated).toISOString()}>{dateTime(live.updated)}</time>
            </p>
          </>
        )}
      </section>

      <div className="live-grid">
        <section className="live-card" aria-labelledby="live-changes">
          <h2 id="live-changes"><TrendingUp size={18} aria-hidden="true" /> {t("Vækst", "Growth")}</h2>
          <ul className="live-changes">
            {changes.map(({ key, label, change }) => (
              <li key={key}>
                <span>{label}</span>
                {change ? (
                  <strong>
                    {signed(change.diff)}
                    {change.percent != null && <small> ({signed(Number(change.percent.toFixed(1)))} %)</small>}
                  </strong>
                ) : (
                  <small>{t("Ingen data endnu", "No data yet")}</small>
                )}
              </li>
            ))}
          </ul>
          {first && <p className="live-note">{t("Målinger siden", "Measured since")} {dateOnly(first)}.</p>}
        </section>

        <section className="live-card" aria-labelledby="live-milestone">
          <h2 id="live-milestone"><Flag size={18} aria-hidden="true" /> {t("Milepæle", "Milestones")}</h2>
          {groups != null && next !== null ? (
            <>
              <p>
                {t("Næste milepæl", "Next milestone")}: <strong>{number(next)}</strong> {t("grupper", "groups")}
              </p>
              <div
                className="live-bar"
                role="progressbar"
                aria-label={t("Fremskridt mod næste milepæl", "Progress towards the next milestone")}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(progress * 100)}
              >
                <span style={{ width: `${Math.round(progress * 100)}%` }} />
              </div>
              <p className="live-note">{t("Mangler", "Remaining")} {number(next - groups)}.</p>
            </>
          ) : groups != null ? (
            <p>{t("Over den højeste milepæl.", "Above the highest milestone.")}</p>
          ) : null}
          <ul className="live-milestones">
            {milestones.map((value) => (
              <li key={value} data-reached={groups != null && groups >= value}>
                {number(value)}
              </li>
            ))}
          </ul>
        </section>

        <section className="live-card live-wide" aria-labelledby="live-forecast">
          <h2 id="live-forecast"><TrendingUp size={18} aria-hidden="true" /> {t("Prognose", "Forecast")}</h2>
          {!estimate.ready ? (
            <p>{t("Prognosen vises, når der er målinger over mindst tre dage.", "The forecast appears once there are measurements over at least three days.")}</p>
          ) : estimate.perDay <= 0 ? (
            <p>{t("Tallet er ikke steget de seneste 14 dage, så der er ingen prognose.", "The number has not grown in the last 14 days, so there is no forecast.")}</p>
          ) : (
            <>
              <p>
                {t("Ved samme takt vokser Theta med ca.", "At the same pace Theta grows by about")}{" "}
                <strong>{number(Math.round(estimate.perDay))}</strong> {t("grupper pr. dag.", "groups per day.")}
              </p>
              {estimate.date && (
                <p>
                  {t("Næste milepæl", "Next milestone")} <strong>{number(estimate.target)}</strong>{" "}
                  {t("nås ca.", "is reached around")} <strong>{dateOnly(estimate.date)}</strong>.
                </p>
              )}
              <p>{t("Om et år: ca.", "In a year: about")} <strong>{number(estimate.inYear)}</strong> {t("grupper.", "groups.")}</p>
            </>
          )}
          <p className="live-note">{t("Et skøn baseret på de seneste 14 dage, ikke en garanti.", "An estimate based on the last 14 days, not a guarantee.")}</p>
        </section>
      </div>

      <section className="live-card" aria-labelledby="live-graph">
        <h2 id="live-graph">{t("Udvikling", "Development")}</h2>
        <div className="live-range" role="group" aria-label={t("Vis periode", "Show period")}>
          {ranges.map(([key, days, da, en]) => (
            <button key={key} className="secondary" aria-pressed={range === days} onClick={() => setRange(days)}>
              {t(da, en)}
            </button>
          ))}
        </div>
        {chart ? (
          <figure className="live-chart">
            <svg viewBox={`0 0 ${chart.width} ${chart.height}`} role="img"
              aria-label={t(
                `Antal offentlige grupper fra ${dateOnly(chart.t0)} til ${dateOnly(chart.t1)}: fra ${number(points[0].groups)} til ${number(points.at(-1).groups)}.`,
                `Public groups from ${dateOnly(chart.t0)} to ${dateOnly(chart.t1)}: from ${number(points[0].groups)} to ${number(points.at(-1).groups)}.`,
              )}>
              <path className="area" d={chart.area} />
              <path className="line" d={chart.line} />
              <text x={4} y={chart.pad} >{number(chart.high)}</text>
              <text x={4} y={chart.height - chart.pad}>{number(chart.low)}</text>
              <text x={chart.pad} y={chart.height - 12}>{dateOnly(chart.t0)}</text>
              <text x={chart.width - chart.pad} y={chart.height - 12} textAnchor="end">{dateOnly(chart.t1)}</text>
            </svg>
          </figure>
        ) : (
          <p className="live-note">
            {t(
              "Grafen vises, når der er mindst to målinger i perioden. Målinger gemmes én gang i timen.",
              "The graph appears when there are at least two measurements in the period. Measurements are stored once an hour.",
            )}
          </p>
        )}
        <p className="live-note">{t("Kun samlede tal gemmes. Der gemmes ingen personer eller grupper.", "Only totals are stored. No people or groups are kept.")}</p>
      </section>

      <section className="box live-notes">
        <p>{t(
          "Tallet er det samme, som Thetas Grupper-side viser uden filter. Heraf offentlige svarer til filteret Kun offentlige grupper. Skjulte grupper er ikke med. ThetaNets server henter tallene højst én gang i timen. Din browser kontakter ikke Theta for at vise dem.",
          "The number matches Theta's Groups page without a filter. Of which public matches the Only public groups filter. Hidden groups are not included. ThetaNet's server fetches the counts at most once an hour. Your browser does not contact Theta to show them.",
        )}</p>
        <a href="https://app.theta.dk/grupper" target="_blank" rel="noreferrer">
          {t("Se grupperne på Theta", "See the groups on Theta")} <ArrowUpRight size={16} aria-hidden="true" />
        </a>
      </section>
    </div>
  );
}
