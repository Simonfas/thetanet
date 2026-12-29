import React, { useEffect, useState } from "react";
import { ArrowUpRight, GitCommitHorizontal } from "lucide-react";
import { thetanetLog } from "./thetanet-log.js";
import "./log.css";

export default function ThetaLog({ t, english }) {
  const [feed, setFeed] = useState();
  const [source, setSource] = useState("all");
  const [query, setQuery] = useState("");
  const [attempt, retry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setFeed(undefined);
    fetch("/api/log", { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw Error("Unavailable");
        return response.json();
      })
      .then((data) => {
        if (!Array.isArray(data.entries)) throw Error("Invalid feed");
        setFeed(data);
      })
      .catch(() => { if (!controller.signal.aborted) setFeed(null); });
    return () => controller.abort();
  }, [attempt]);
  const locale = english ? "en-GB" : "da-DK";
  const date = (value) => new Date(value).toLocaleDateString(locale, {
    day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
  });
  const production = (feed?.production?.changes ?? []).map((change) => ({
    id: `${change.build}-${change.time}`,
    source: "theta-prod",
    time: new Date(change.time).toISOString(),
    title: change.first
      ? t(`Theta ${change.version} observeret første gang`, `Theta ${change.version} first observed`)
      : t(`Ny Theta-version observeret: ${change.version}`, `New Theta version observed: ${change.version}`),
    changes: [
      t(`Build ${change.build}${change.commit ? " · commit " + change.commit : ""}`,
        `Build ${change.build}${change.commit ? " · commit " + change.commit : ""}`),
      change.builtAt
        ? t(`Bygget ${new Date(change.builtAt).toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })} · registreret af ThetaNet`,
          `Built ${new Date(change.builtAt).toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })} · recorded by ThetaNet`)
        : t("Registreret af ThetaNet. Byggedato ikke oplyst.", "Recorded by ThetaNet. Build date not stated."),
    ],
  }));
  const entries = [
    ...thetanetLog.map((entry) => ({
      ...entry, source: "thetanet", time: entry.date,
      title: t(...entry.title), changes: entry.changes.map((change) => t(...change)),
    })),
    ...(feed?.entries ?? []).map((entry) => ({ ...entry, source: "theta" })),
    ...production,
  ].sort((a, b) => b.time.slice(0, 10).localeCompare(a.time.slice(0, 10)));
  const filtered = entries.filter((entry) =>
    (source === "all" || entry.source === source || (source === "theta" && entry.source === "theta-prod")) &&
    [entry.title, ...(entry.changes ?? [])].join(" ").toLocaleLowerCase(locale)
      .includes(query.trim().toLocaleLowerCase(locale)));
  const unavailable = feed === null || feed?.unavailable;
  return (
    <div className="theta-log">
      <div className="box log-intro">
        <strong>{t("Uofficiel ændringshistorik", "Unofficial changelog")}</strong>
        <p>{t(
          "Følg de seneste 30 kodeændringer på standardgrenen i osogdata/theta og dokumenterede opdateringer til ThetaNet. En kodeændring er ikke en bekræftelse på, at funktionen er udgivet i Theta.",
          "Follow the latest 30 commits on the default branch of osogdata/theta and documented ThetaNet updates. A commit does not confirm that a feature has been released in Theta.",
        )}</p>
        <a className="primary" href="https://app.theta.dk/om/nyheder/changelog" target="_blank" rel="noreferrer">
          {t("Thetas officielle changelog", "Theta’s official changelog")} <ArrowUpRight size={18} />
        </a>
      </div>
      <div className="log-filters" role="group" aria-label={t("Vis opdateringer fra", "Show updates from")}>
        {[["all", t("Alle", "All")], ["theta", "Theta"], ["thetanet", "ThetaNet"]].map(([value, label]) => (
          <button key={value} className="secondary" aria-pressed={source === value} onClick={() => setSource(value)}>
            {label}
          </button>
        ))}
      </div>
      <label>
        {t("Søg i ændringer", "Search changes")}
        <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} />
      </label>
      {source !== "thetanet" && (
        <div className="log-status" role="status">
          {feed === undefined ? <p>{t("Henter kodeændringer fra Theta …", "Loading Theta commits …")}</p> :
            unavailable ? <>
              <p>{t("Thetas kodeændringer kunne ikke hentes. ThetaNets ændringshistorik er stadig tilgængelig.",
                "Theta commits could not be loaded. ThetaNet’s change history is still available.")}</p>
              <button className="secondary" onClick={() => retry(attempt + 1)}>{t("Prøv igen", "Try again")}</button>
            </> : <>
              {feed.stale && <p>{t("GitHub kunne ikke opdateres. Viser seneste gemte resultat.",
                "GitHub could not be refreshed. Showing the last cached result.")}</p>}
              <p>{t("GitHub senest hentet", "GitHub last fetched")}: {new Date(feed.updated).toLocaleString(locale)}.</p>
              {feed.production?.current && (
                <p>{t("Senest observeret på app.theta.dk", "Latest observed on app.theta.dk")}: Theta {feed.production.current.version} · build {feed.production.current.build} ({new Date(feed.production.current.observedAt).toLocaleString(locale)})</p>
              )}
              {!feed.entries.length && <p>{t("Ingen kodeændringer fundet hos GitHub.", "No commits found on GitHub.")}</p>}
            </>}
        </div>
      )}
      <p className="log-count" role="status">{filtered.length} {t("ændringer vist", "changes shown")}</p>
      <ol className="log-timeline">
        {filtered.map((entry) => (
          <li key={`${entry.source}-${entry.id}`}>
            <div className="log-meta">
              <span className={"log-source " + (entry.source === "thetanet" ? "mint" : "purple")}>
                {entry.source === "theta" ? "Theta · GitHub" : entry.source === "theta-prod" ? t("Theta · produktion", "Theta · production") : "ThetaNet"}
              </span>
              <time dateTime={entry.time}>{date(entry.time)}</time>
            </div>
            <h2>{entry.title}</h2>
            {entry.changes && <ul>{entry.changes.map((change) => <li key={change}>{change}</li>)}</ul>}
            {entry.source === "theta" && <a className="log-commit" href={entry.url} target="_blank" rel="noreferrer">
              <GitCommitHorizontal size={17} aria-hidden="true" />
              {t("Se kodeændring", "View commit")} <code>{entry.id.slice(0, 7)}</code> <ArrowUpRight size={16} aria-hidden="true" />
            </a>}
          </li>
        ))}
      </ol>
      {!filtered.length && <p>{t("Ingen ændringer matcher dit valg.", "No changes match your selection.")}</p>}
      <div className="box log-notes">
        <p>{t("GitHub-titler vises på originalsproget. ThetaNets historik føres manuelt fra 28. december 2026 og beskriver ændringer i projektet, ikke en bekræftet udgivelse på alle installationer.",
          "GitHub titles are shown in their original language. ThetaNet’s history is maintained manually from 28 December 2026 and describes project changes, not a confirmed release on every installation.")}</p>
        <p>{t("GitHub hentes via ThetaNets server højst én gang i timen. Kun titel, dato, commit-id og link gemmes i hukommelsen i op til 24 timer. Produktionsversioner hentes fra Thetas meta-adresse én gang i timen, og kun version, build, commit og byggedato gemmes. Datoen for en produktionsversion er tidspunktet, ThetaNet første gang så den, ikke Thetas udgivelsesdato. Din søgning bliver i browseren. Eksterne links kontakter først GitHub eller Theta, når du åbner dem.",
          "ThetaNet’s server fetches GitHub at most once an hour. Only the title, date, commit ID and link are kept in memory for up to 24 hours. Production versions are fetched from Theta’s meta address once an hour, and only version, build, commit and build date are stored. A production version’s date is when ThetaNet first saw it, not Theta’s release date. Your search stays in your browser. External links contact GitHub or Theta only when you open them.")}</p>
        <a href="https://github.com/osogdata/theta/commits" target="_blank" rel="noreferrer">{t("Kilde: osogdata/theta på GitHub", "Source: osogdata/theta on GitHub")} ↗</a>
        {" · "}<a href="/rss">{t("Følg Theta med RSS", "Follow Theta with RSS")}</a>
      </div>
    </div>
  );
}
