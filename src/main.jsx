import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Map,
  Activity,
  History,
  Rss,
  Image as Picture,
  QrCode,
  ClipboardList,
  ScrollText,
  Palette,
  Paintbrush,
  TrendingUp,
  Blocks,
  Heart,
  Globe,
  Moon,
  Sun,
  ChevronDown,
  ArrowUpRight,
  ArrowDown,
  ArrowLeft,
  Menu,
  X,
} from "lucide-react";
import "@fontsource-variable/inter";
import "./style.css";
const loadTool = (name) => React.lazy(() => import("./tools").then(module => ({ default: module[name] })));
const QR = loadTool("QR");
const Rules = loadTool("Rules");
const Directory = loadTool("Directory");
const Status = loadTool("Status");
const Legal = loadTool("Legal");
const ThetaRSS = loadTool("ThetaRSS");
const Design = React.lazy(() => import("./design/Editor"));
const Photo = React.lazy(() => import("./Photo"));
const ThetaTema = React.lazy(() => import("./ThetaTema"));
const ThetaLive = React.lazy(() => import("./ThetaLive"));
const ThetaLog = React.lazy(() => import("./ThetaLog"));
const Forms = React.lazy(() => import("./forms"));
import SeoGuide from "./SeoGuide";
import SiteDialog from "./SiteDialog";
import { getPage, localHref } from "../seo-content.js";
import { updateSeo } from "./seo-client.js";

const path = location.pathname.slice(1);
function App() {
  const [english, change] = useState(() => {
    const lang = new URLSearchParams(location.search).get("lang");
    if (lang === "en" || lang === "da") return lang === "en";
    try { return localStorage.getItem("language") === "en"; }
    catch { return false; }
  });
  const [dark, setDark] = useState(document.documentElement.dataset.theme === "dark");
  function applyTheme(value) {
    const theme = value ? "dark" : "light";
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    setDark(value);
  }
  useEffect(() => {
    const sync = (e) => {
      if (e.key === "theme" || e.key === null) applyTheme(e.newValue === "dark");
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  const [menu, open] = useState("");
  const [info, setInfo] = useState({});
  const t = (da, en) => (english ? en : da);
  const themeLabel = dark ? t("Skift til lyst tema", "Switch to light mode") : t("Skift til mørkt tema", "Switch to dark mode");
  const about = t("Om ThetaNet", "About ThetaNet");
  const tools = t("Værktøjer", "Tools");
  const href = (path) => localHref(path, english ? "en" : "da");
  const privacy = t("Privatlivspolitik", "Privacy policy");
  const terms = t("Vilkår", "Terms");
  const pages = [
    [
      "kort",
      t("ThetaKort", "ThetaMap"),
      Map,
      "purple",
      t(
        "Find lokale Theta-fællesskaber på Danmarkskortet.",
        "Find local Theta communities on a map of Denmark.",
      ),
      Directory,
    ],
    [
      "status",
      "ThetaStatus",
      Activity,
      "mint",
      t(
        "Følg Thetas oppetid og aktuelle driftsproblemer.",
        "Track Theta uptime and current service issues.",
      ),
      Status,
    ],
    [
      "qr",
      "ThetaQR",
      QrCode,
      "blue",
      t(
        "Lav QR-koder til grupper og arrangementer.",
        "Create QR codes for groups and events.",
      ),
      QR,
    ],
    [
      "formularer",
      t("ThetaFormularer", "ThetaForms"),
      ClipboardList,
      "orange",
      t(
        "Opret anonyme formularer og spørgeskemaer.",
        "Create anonymous forms and surveys.",
      ),
      Forms,
    ],
    [
      "regler",
      t("ThetaRegler", "ThetaRules"),
      ScrollText,
      "pink",
      t(
        "Lav tydelige regler til din Theta-gruppe.",
        "Write clear rules for your Theta group.",
      ),
      Rules,
    ],
    [
      "design",
      "ThetaDesign",
      Palette,
      "violet",
      t(
        "Design bannere, opslag og begivenhedsbilleder.",
        "Design banners, posts and event images.",
      ),
      Design,
    ],
    [
      "katalog",
      t("ThetaKatalog", "ThetaApps"),
      Blocks,
      "teal",
      t(
        "Udforsk robotter, integrationer og hjemmesider til Theta.",
        "Discover bots, integrations and websites for Theta.",
      ),
      Directory,
    ],
    ["billede", "ThetaBillede", Picture, "mint",
      t("Beskær, slør og komprimér billeder, eller lav en collage.",
        "Crop, blur and compress images or make a collage."), Photo],
    ["tema", "ThetaTema", Paintbrush, "pink",
      t("Lav et sjovt tema til Theta med farver til lys og mørk tilstand.",
        "Make a fun Theta theme with colours for light and dark mode."), ThetaTema],
    ["live", "ThetaLive", TrendingUp, "teal",
      t("Se hvor mange grupper der er på Theta, med vækst og milepæle.",
        "See how many groups Theta has, with growth and milestones."), ThetaLive],
    ["rss", "ThetaRSS", Rss, "orange",
      t("Følg drift, værktøjer og udviklingen af Theta i din RSS-læser.",
        "Follow Theta service status, tools and development in your feed reader."),
      ThetaRSS],
    ["log", "ThetaLog", History, "blue",
      t("Følg ændringer i Theta og ThetaNet i en uofficiel changelog.",
        "Follow Theta and ThetaNet updates in an unofficial changelog."),
      ThetaLog],
    [
      "om",
      about,
      Heart,
      "purple",
      t(
        "Læs om projektet, og hvordan du kan bidrage.",
        "Learn about the project and how to contribute.",
      ),
      Legal,
    ],
    ["vilkaar", terms, null, null, "", Legal],
    ["privatliv", privacy, null, null, "", Legal],
  ];
  const toolPages = pages.slice(0, pages.findIndex(([slug]) => slug === "om"));
  const soon = ["tema"];
  const [id, title, Icon, color, desc, Page] =
    pages.find(([slug]) => slug === path.split("/")[0]) ||
    [];
  useEffect(() => {
    if (path === "om" && location.hash === "#rss") {
      location.replace("/rss#rss");
    }
    if (path === "rss" && location.hash === "#rss") {
      document.getElementById("rss")?.scrollIntoView();
    }
    if (!path && ["#tools", "#vaerktoejer"].includes(location.hash)) {
      if (location.hash === "#tools") {
        history.replaceState(null, "", location.pathname + location.search + "#vaerktoejer");
      }
      document.getElementById("vaerktoejer")?.scrollIntoView();
    }
    if (!["design", "billede"].includes(path))
      fetch("/api/info")
        .then((r) => r.json())
        .then(setInfo)
        .catch(() => {});
    const close = (e) => {
      if (!e.target.closest?.("header") || e.key === "Escape") open("");
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, []);
  useEffect(() => {
    const lang = english ? "en" : "da";
    try { localStorage.setItem("language", lang); }
    catch { /* The URL still selects the language when storage is unavailable. */ }
    updateSeo(location.pathname, lang);
    const page = getPage(location.pathname, lang);
    if (page && !page.shared) {
      const url = new URL(location.href);
      if (english) url.searchParams.set("lang", "en");
      else url.searchParams.delete("lang");
      history.replaceState(history.state, "", url.pathname + url.search + url.hash);
    }
  }, [english, title]);
  const toggle = (k) => () => open(menu === k ? "" : k);
  const icon = (I, c) => (
    <span className={"icon " + c}>
      <I size={27} strokeWidth={2} />
    </span>
  );
  return (
    <>
      <SiteDialog />
      <header>
        <div className="wrap bar">
          <a className="logo" href={href("/")}>
            <img src="/mark.svg" width="39" height="39" alt="" />
            ThetaNet
          </a>
          <nav id="main-navigation" className={menu === "mobile" ? "mobile" : ""}>
            <a className={!path ? "active" : ""} href={href("/")}>
              {t("Forside", "Home")}
            </a>
            <div className="dropdown">
              <button
                className={
                  id && toolPages.some((p) => p[0] === id)
                    ? "active"
                    : ""
                }
                onClick={toggle("tools")}
                aria-expanded={menu === "tools"}
              >
                {tools}
                <ChevronDown size={16} />
              </button>
              {menu === "tools" && (
                <div className="popup">
                  {toolPages.filter(([k]) => !soon.includes(k)).map(([k, name, I]) => (
                    <a href={href("/" + k)} key={k}>
                      <I size={18} />
                      {name}
                    </a>
                  ))}
                </div>
              )}
            </div>
            <a className="smalltools" href={href("/#vaerktoejer")} onClick={() => open("")}>
              {tools}
            </a>
            <a className={path === "om" ? "active" : ""} href={href("/om")}>
              {about}
            </a>
          </nav>
          <div className="actions">
            <button className="theme-toggle" title={themeLabel} aria-label={themeLabel}
              onClick={() => {
                open("");
                applyTheme(!dark);
                try { localStorage.setItem("theme", dark ? "light" : "dark"); }
                catch { /* Keep the theme active for this page. */ }
              }}>
              {dark ? <Sun size={20}/> : <Moon size={19}/>}
            </button>
            <div className="dropdown">
              <button onClick={toggle("lang")} aria-expanded={menu === "lang"}>
                <Globe size={18} />
                {t("Dansk", "English")}
                <ChevronDown size={15} />
              </button>
              {menu === "lang" && (
                <div className="popup">
                  {["Dansk", "English"].map((name, i) => (
                    <button
                      key={i}
                      onClick={() => {
                        try { localStorage.setItem("language", i ? "en" : "da"); }
                        catch { /* Keep the language active for this page. */ }
                        change(!!i);
                        open("");
                      }}
                    >
                      {name}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <a
              className="external"
              href="https://app.theta.dk/"
              target="_blank"
              rel="noreferrer"
            >
              {t("Gå til Theta", "Visit Theta")}
              <ArrowUpRight size={17} />
            </a>
            <button
              className="hamburger"
              aria-label="Menu"
              aria-expanded={menu === "mobile"}
              aria-controls="main-navigation"
              onClick={toggle("mobile")}
            >
              {menu === "mobile" ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>
      <main className="wrap" id="main-content">
        {!Page ? (
          <>
            <section className="hero">
              <h1>
                {t("Velkommen til", "Welcome to")} <strong>ThetaNet</strong>
              </h1>
              <p>
                {t(
                  "En verden af muligheder omkring Theta.",
                  "A world of possibilities around Theta.",
                )}
              </p>
                <a className="primary" href="#vaerktoejer">
                {t("Udforsk værktøjer", "Explore tools")}
                <ArrowDown size={18} />
              </a>
            </section>
            <section id="vaerktoejer">
              <h2>{tools}</h2>
              <div className="grid">
                {toolPages.map(([slug, name, I, c, d]) => soon.includes(slug) ? (
                  <div className={"card pending " + slug} key={slug} aria-disabled="true">
                    <span className="soon-overlay"><strong>{t("Kommer snart", "Coming soon")}</strong></span>
                    {icon(I, c)}
                    <h3>{name}</h3>
                    <p>{d}</p>
                  </div>
                ) : (
                  <a className={"card " + slug} href={href("/" + slug)} key={slug}>
                    <ArrowUpRight className="arrow" size={21} />
                    {icon(I, c)}
                    <h3>{name}</h3>
                    <p>{d}</p>
                  </a>
                ))}
              </div>
            </section>
            <SeoGuide path="/" english={english} />
          </>
        ) : (
          <article className={id === "design" ? "studio" : ""}>
            <a href={href("/#vaerktoejer")} className="back">
              <ArrowLeft size={17} />
              {tools}
            </a>
            <div className="row">
              {Icon && icon(Icon, color)}
              <h1>{title}</h1>
            </div>
            {desc && !["om", "formularer", "design"].includes(id) && <p>{desc}</p>}
            {soon.includes(id) ? (
              <p><strong>{t("Kommer snart", "Coming soon")}</strong>. {t(
                "ThetaTema er under udvikling. Kom tilbage senere.",
                "ThetaTheme is under development. Please check back later.",
              )}</p>
            ) : (
              <React.Suspense fallback={<p>{t("Indlæser …", "Loading …")}</p>}>
                <Page {...{ t, id, english, info }} />
              </React.Suspense>
            )}
            {!["om", "vilkaar", "privatliv"].includes(id) && <SeoGuide path={location.pathname} english={english} />}
          </article>
        )}
      </main>
      <footer>
        <div className="wrap">
          <span>
            © 2026 ThetaNet ·{" "}
            {t("Uofficielt fællesskabsprojekt", "Unofficial community project")}
          </span>
          <a href={href("/vilkaar")}>{terms}</a>
          <a href={href("/privatliv")}>{privacy}</a>
        </div>
      </footer>
    </>
  );
}
createRoot(document.querySelector("#root")).render(<App />);
