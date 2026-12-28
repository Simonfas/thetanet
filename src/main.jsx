import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Map,
  Activity,
  Rss,
  Image as Picture,
  QrCode,
  ClipboardList,
  ScrollText,
  Palette,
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
import { QR, Rules, Directory, Status, Legal, ThetaRSS } from "./tools";
const Design = React.lazy(() => import("./design/Editor"));
const Photo = React.lazy(() => import("./Photo"));
import Forms from "./forms";

const path = location.pathname.slice(1);
function App() {
  const [english, change] = useState(() => {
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
    ["rss", "ThetaRSS", Rss, "orange",
      t("Følg drift, værktøjer og udviklingen af Theta i din RSS-læser.",
        "Follow Theta service status, tools and development in your feed reader."),
      ThetaRSS],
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
    document.addEventListener("click", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("click", close);
      document.removeEventListener("keydown", close);
    };
  }, []);
  useEffect(() => {
    document.documentElement.lang = english ? "en" : "da";
    document.title = title
      ? title + " · ThetaNet"
      : "ThetaNet – " +
        t(
          "En verden af muligheder omkring Theta.",
          "A world of possibilities around Theta.",
        );
  }, [english, title]);
  const toggle = (k) => () => open(menu === k ? "" : k);
  const icon = (I, c) => (
    <span className={"icon " + c}>
      <I size={27} strokeWidth={2} />
    </span>
  );
  return (
    <>
      <header>
        <div className="wrap bar">
          <a className="logo" href="/">
            <img src="/mark.svg" width="39" alt="" />
            ThetaNet
          </a>
          <nav className={menu === "mobile" ? "mobile" : ""}>
            <a className={!path ? "active" : ""} href="/">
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
                  {toolPages.map(([k, name, I]) => (
                    <a href={"/" + k} key={k}>
                      <I size={18} />
                      {name}
                    </a>
                  ))}
                </div>
              )}
            </div>
            <a className="smalltools" href="/#vaerktoejer" onClick={() => open("")}>
              {tools}
            </a>
            <a className={path === "om" ? "active" : ""} href="/om">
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
              onClick={toggle("mobile")}
            >
              {menu === "mobile" ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>
      <main className="wrap">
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
                {toolPages.map(([slug, name, I, c, d]) => (
                  <a className={"card " + slug} href={"/" + slug} key={slug}>
                    <ArrowUpRight className="arrow" size={21} />
                    {icon(I, c)}
                    <h3>{name}</h3>
                    <p>{d}</p>
                  </a>
                ))}
              </div>
            </section>
          </>
        ) : (
          <article className={id === "design" ? "studio" : ""}>
            <a href="/#vaerktoejer" className="back">
              <ArrowLeft size={17} />
              {tools}
            </a>
            <div className="row">
              {Icon && icon(Icon, color)}
              <h1>{title}</h1>
            </div>
            {desc && !["om", "formularer", "design"].includes(id) && <p>{desc}</p>}
            <React.Suspense fallback={<p>{t("Indlæser …", "Loading …")}</p>}>
              <Page {...{ t, id, english, info }} />
            </React.Suspense>
          </article>
        )}
      </main>
      <footer>
        <div className="wrap">
          <span>
            © 2026 ThetaNet ·{" "}
            {t("Uofficielt fællesskabsprojekt", "Unofficial community project")}
          </span>
          <a href="/vilkaar">{terms}</a>
          <a href="/privatliv">{privacy}</a>
        </div>
      </footer>
    </>
  );
}
createRoot(document.querySelector("#root")).render(<App />);
