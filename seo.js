import { createHash } from "node:crypto";
import { getPage, language, languages, localHref, siteOrigin, sitePages, structuredData, translate } from "./seo-content.js";
import { thetanetLog } from "./src/thetanet-log.js";

export const escapeHtml = (value) => String(value).replace(/[&<>"']/g, c =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const text = (pair, lang) => escapeHtml(translate(pair, lang));
const link = (path, label, lang) => `<a href="${escapeHtml(localHref(path, lang))}">${escapeHtml(label)}</a>`;

export function renderHead(page) {
  const e = escapeHtml;
  const tags = [
    `<title>${e(page.title)}</title>`,
    `<meta name="description" content="${e(page.description)}">`,
    `<meta name="robots" content="${page.index ? "index, follow, max-image-preview:large" : "noindex, nofollow"}">`,
    `<meta name="theme-color" content="#f8f9fc" media="(prefers-color-scheme: light)">`,
    `<meta name="theme-color" content="#11111b" media="(prefers-color-scheme: dark)">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:site_name" content="ThetaNet">`,
    `<meta property="og:title" content="${e(page.title)}">`,
    `<meta property="og:description" content="${e(page.description)}">`,
    `<meta property="og:url" content="${e(page.url)}">`,
    `<meta property="og:locale" content="${page.lang === "en" ? "en_GB" : "da_DK"}">`,
    `<meta property="og:locale:alternate" content="${page.lang === "en" ? "da_DK" : "en_GB"}">`,
    `<meta property="og:image" content="${e(page.image)}">`,
    `<meta property="og:image:secure_url" content="${e(page.image)}">`,
    `<meta property="og:image:type" content="image/jpeg">`,
    `<meta property="og:image:width" content="1200">`,
    `<meta property="og:image:height" content="630">`,
    `<meta property="og:image:alt" content="${e(page.imageAlt)}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${e(page.title)}">`,
    `<meta name="twitter:description" content="${e(page.description)}">`,
    `<meta name="twitter:image" content="${e(page.image)}">`,
    `<meta name="twitter:image:alt" content="${e(page.imageAlt)}">`,
  ];
  if (!page.shared) {
    tags.push(`<link rel="canonical" href="${e(page.url)}">`);
    for (const lang of languages)
      tags.push(`<link rel="alternate" hreflang="${lang}" href="${e(siteOrigin + localHref(page.path, lang))}">`);
    tags.push(`<link rel="alternate" hreflang="x-default" href="${e(siteOrigin + page.path)}">`);
  }
  if (page.path === "/rss" || page.path === "/status")
    tags.push(`<link rel="alternate" type="application/rss+xml" title="ThetaStatus" href="/api/status/rss${page.lang === "en" ? "?lang=en" : ""}">`);
  tags.push(`<link rel="alternate" type="text/plain" title="ThetaNet · LLM" href="/llms${page.lang === "en" ? ".en" : ""}.txt">`);
  const schema = structuredData(page);
  if (schema) tags.push(`<script type="application/ld+json" id="site-schema">${schema}</script>`);
  return tags.join("\n    ");
}

function renderGuide(page) {
  return `<section class="seo-guide" aria-label="${text(["Om værktøjet og brugen", "About the tool and its use"], page.lang)}">
    ${page.guide.map(s => `<h2>${escapeHtml(s.heading)}</h2><p>${escapeHtml(s.text)}</p>`).join("\n")}
  </section>`;
}

export function renderShell(page) {
  const { lang } = page;
  const home = page.path === "/";
  const toolLinks = Object.entries(sitePages).filter(([, p]) => p.tool).map(([path]) => {
    const tool = getPage(path, lang);
    return `<a class="card" href="${localHref(path, lang)}"><h3>${escapeHtml(tool.name)}</h3><p>${escapeHtml(tool.description)}</p></a>`;
  }).join("\n");
  const localChanges = page.path === "/log" ? `<section><h2>${text(["Seneste nyt fra ThetaNet", "Latest ThetaNet updates"], lang)}</h2>
    ${thetanetLog.map(entry => `<h3>${text(entry.title, lang)}</h3><time datetime="${entry.date}">${entry.date}</time><ul>${entry.changes.map(c => `<li>${text(c, lang)}</li>`).join("")}</ul>`).join("")}
    <p><a href="https://app.theta.dk/om/nyheder/changelog" rel="noreferrer">${text(["Thetas officielle changelog", "Theta’s official changelog"], lang)}</a></p></section>` : "";
  return `<header><div class="wrap bar">
    <a class="logo" href="${localHref("/", lang)}"><img src="/mark.svg" width="39" height="39" alt="">ThetaNet</a>
    <div class="seo-nav">${link("/#vaerktoejer", translate(["Værktøjer", "Tools"], lang), lang)} ${link("/om", translate(["Om", "About"], lang), lang)}
    ${page.shared ? "" : link(page.path, lang === "en" ? "Dansk" : "English", lang === "en" ? "da" : "en")}</div>
  </div></header>
  <main class="wrap" id="main-content">
    ${home ? `<section class="hero"><h1>ThetaNet</h1><p>${escapeHtml(page.description)}</p><a class="primary" href="#vaerktoejer">${text(["Udforsk værktøjer", "Explore tools"], lang)}</a></section>
      <section id="vaerktoejer"><h2>${text(["Værktøjer", "Tools"], lang)}</h2><div class="grid">${toolLinks}</div></section>
      ${renderGuide(page)}` :
      `<article><a class="back" href="${localHref("/#vaerktoejer", lang)}">${text(["Alle værktøjer", "All tools"], lang)}</a>
      <h1>${escapeHtml(page.name)}</h1><p>${escapeHtml(page.description)}</p>${renderGuide(page)}${localChanges}
      <noscript><p>${text(["Værktøjets interaktive funktioner kræver JavaScript. Beskrivelser og links kan læses uden.", "The tool’s interactive features require JavaScript. Descriptions and links can be read without it."], lang)}</p></noscript></article>`}
  </main>
  <footer><div class="wrap"><span>${text(["ThetaNet · Uofficielt fællesskabsprojekt", "ThetaNet · Unofficial community project"], lang)}</span>
    ${link("/privatliv", translate(["Privatlivspolitik", "Privacy policy"], lang), lang)}
    ${link("/vilkaar", translate(["Vilkår", "Terms"], lang), lang)}</div></footer>`;
}

export function renderDocument(template, path = "/", lang = "da") {
  const page = getPage(path, language(lang));
  if (!page) throw Error("Unknown SEO page");
  if (!template.includes("<!--seo:start-->") || !template.includes("<!--shell:start-->"))
    throw Error("Missing HTML markers; rebuild ThetaNet");
  const html = template
    .replace(/<html lang="[^"]*"/, `<html lang="${page.lang}"`)
    .replace(/<!--seo:start-->[\s\S]*?<!--seo:end-->/, () => `<!--seo:start-->\n    ${renderHead(page)}\n    <!--seo:end-->`)
    .replace(/<!--shell:start-->[\s\S]*?<!--shell:end-->/, () => `<!--shell:start--><div id="root">${renderShell(page)}</div><!--shell:end-->`);
  const schema = structuredData(page);
  return { html, page, hash: schema ? "'sha256-" + createHash("sha256").update(schema).digest("base64") + "'" : null };
}

export function sitemap() {
  const pages = Object.entries(sitePages).filter(([, page]) => page.index !== false);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${pages.flatMap(([path]) => languages.map(lang => `<url><loc>${escapeHtml(siteOrigin + localHref(path, lang))}</loc>${[...languages, "x-default"].map(l =>
    `<xhtml:link rel="alternate" hreflang="${l}" href="${escapeHtml(siteOrigin + localHref(path, l === "x-default" ? "da" : l))}"/>`).join("")}</url>`)).join("\n")}
</urlset>\n`;
}

export function llms(lang = "da", full = false) {
  const t = pair => translate(pair, lang);
  const pages = Object.entries(sitePages).filter(([, page]) => page.index !== false);
  return `# ThetaNet

> ${t(sitePages["/"].description)}

${t(sitePages["/"].guide[0].text)}

## ${t(["Vigtige skel", "Important distinctions"])}

- ${t(["ThetaNet er ikke den officielle Theta-tjeneste. Theta ejes af Os & Data FMBA.", "ThetaNet is not the official Theta service. Theta is owned by Os & Data FMBA."])}
- ${t(["ThetaStatus måler kun forsiden cirka hvert 30. minut. Historiske målinger er ikke en garanti for aktuel drift.", "ThetaStatus checks only the homepage about every 30 minutes. Historical checks do not guarantee current availability."])}
- ${t(["ThetaLog viser kodeændringer, ikke bekræftede udgivelser. GitHub-titler er på originalsproget.", "ThetaLog shows commits, not confirmed releases. GitHub titles are in their original language."])}
- ${t(["Brug de offentlige sider som kilder. Formularer, svar, private links og rå API-data er ikke en del af denne oversigt.", "Use public pages as sources. Forms, responses, private links and raw API data are not part of this overview."])}
- ${t(["Sprog: dansk og engelsk. Danske stinavne bevares; ?lang=en viser engelsk.", "Languages: Danish and English. Danish route names are retained; ?lang=en selects English."])}

## ${t(["Offentlige sider", "Public pages"])}

${pages.map(([path]) => {
    const p = getPage(path, lang);
    return `- [${p.name}](${p.url}): ${p.description}`;
  }).join("\n")}

## ${t(["Officielle eksterne kilder", "Official external sources"])}

- [Theta](https://app.theta.dk/)
- [${t(["Thetas officielle changelog", "Theta’s official changelog"])}](https://app.theta.dk/om/nyheder/changelog)
- [Theta · GitHub](https://github.com/osogdata/theta)

## ${t(["Andre formater", "Other formats"])}

- [Sitemap](${siteOrigin}/sitemap.xml)
- [Dansk](${siteOrigin}/llms.txt)
- [English](${siteOrigin}/llms.en.txt)
- [${t(["Udvidet oversigt", "Extended overview"])}](${siteOrigin}/llms-full${lang === "en" ? ".en" : ""}.txt)
${full ? "\n" + pages.map(([path]) => {
    const p = getPage(path, lang);
    return `## ${p.name}\n\n${p.url}\n\n${p.description}\n\n${p.guide.map(s => `### ${s.heading}\n\n${s.text}`).join("\n\n")}`;
  }).join("\n\n") + "\n" : ""}`;
}
