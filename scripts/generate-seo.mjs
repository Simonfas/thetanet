import { mkdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { getPage, languages, siteOrigin, sitePages, socialVersion } from "../seo-content.js";
import { escapeHtml, llms, sitemap } from "../seo.js";

const root = new URL("../public/", import.meta.url);
await mkdir(new URL("social/", root), { recursive: true });
await mkdir(new URL("icons/", root), { recursive: true });
const mark = await readFile(new URL("mark.svg", root));
const markUri = "data:image/svg+xml;base64," + mark.toString("base64");
const e = escapeHtml;

function lines(text, max) {
  const rows = [];
  let row = "";
  for (const word of text.split(" ")) {
    if (row && (row + " " + word).length > max) {
      rows.push(row);
      row = word;
    } else row += (row ? " " : "") + word;
  }
  if (row) rows.push(row);
  return rows;
}
function image(page, width, height) {
  const wide = width > height;
  const story = height > width;
  const x = wide ? 64 : 80;
  const titleY = wide ? 244 : story ? 640 : 370;
  const font = wide ? 66 : 82;
  const title = page.path === "/" ? (page.lang === "en" ? "Tools for Theta" : "Værktøjer til Theta") : page.name;
  const description = lines(page.description, wide ? 49 : 44);
  const footer = page.lang === "en" ? "Unofficial · Free · No sign-in" : "Uofficielt · Gratis · Uden login";
  const artX = wide ? 1020 : 930;
  const artY = wide ? 310 : story ? 1320 : 790;
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <defs><linearGradient id="bg" x2="1" y2="1"><stop stop-color="#faf9ff"/><stop offset="1" stop-color="#eae2ff"/></linearGradient></defs>
    <rect width="100%" height="100%" fill="url(#bg)"/>
    <circle cx="${artX}" cy="${artY}" r="${wide ? 185 : 265}" fill="#ded0ff"/>
    <g transform="translate(${artX} ${artY}) rotate(-25)" fill="none" stroke="#6e31ff">
      <circle r="${wide ? 118 : 175}" stroke-width="14"/>
      <ellipse rx="${wide ? 164 : 240}" ry="${wide ? 42 : 65}" stroke-width="10"/>
    </g>
    <circle cx="${artX + 82}" cy="${artY - 113}" r="29" fill="#66cbad" stroke="#fff" stroke-width="6"/>
    <image href="${markUri}" x="${x}" y="${story ? 240 : 58}" width="72" height="72"/>
    <g font-family="Arial, Helvetica, sans-serif" fill="#19172e">
      <text x="${x + 92}" y="${story ? 291 : 109}" font-size="41" font-weight="700">ThetaNet</text>
      <text x="${x}" y="${titleY}" font-size="${font}" font-weight="700" letter-spacing="-2">${e(title)}</text>
      ${description.map((line, i) => `<text x="${x}" y="${titleY + 68 + i * (wide ? 38 : 49)}" font-size="${wide ? 27 : 35}" fill="#49415f">${e(line)}</text>`).join("")}
      <rect x="${x}" y="${height - (story ? 350 : 116)}" width="${wide ? 485 : 620}" height="48" rx="24" fill="#6e31ff"/>
      <text x="${x + 24}" y="${height - (story ? 318 : 84)}" font-size="${wide ? 23 : 26}" font-weight="700" fill="#fff">${e(footer)}</text>
      <text x="${x}" y="${height - (story ? 230 : 30)}" font-size="25" fill="#49415f">thetanet.dk</text>
    </g>
  </svg>`);
}

const assets = [];
for (const path of Object.keys(sitePages)) {
  for (const lang of languages) {
    const page = getPage(path, lang);
    const name = new URL(page.image).pathname.split("/").at(-1);
    await sharp(image(page, 1200, 630)).jpeg({ quality: 88, mozjpeg: true }).toFile(fileURLToPath(new URL("social/" + name, root)));
    assets.push({ path: "/social/" + name, width: 1200, height: 630, language: lang, page: path, alt: page.imageAlt });
  }
}
for (const lang of languages) {
  for (const [label, width, height] of [["square", 1080, 1080], ["story", 1080, 1920]]) {
    const page = getPage("/", lang);
    const name = `thetanet-${label}-${lang}-${socialVersion}.jpg`;
    await sharp(image(page, width, height)).jpeg({ quality: 88, mozjpeg: true }).toFile(fileURLToPath(new URL("social/" + name, root)));
    assets.push({ path: "/social/" + name, width, height, language: lang, page: "/", alt: page.imageAlt });
  }
}
for (const [name, size, padding] of [["favicon-32.png", 32, 2], ["apple-touch-icon.png", 180, 22], ["icon-192.png", 192, 24], ["logo-512.png", 512, 64]]) {
  await sharp(mark).resize(size - 2 * padding, size - 2 * padding)
    .extend({ top: padding, bottom: padding, left: padding, right: padding, background: "#f8f6ff" })
    .png().toFile(fileURLToPath(new URL("icons/" + name, root)));
}
await writeFile(new URL("social/images.json", root), JSON.stringify(assets, null, 2) + "\n");
await writeFile(new URL("sitemap.xml", root), sitemap());
await writeFile(new URL("robots.txt", root), `User-agent: *
Allow: /
Disallow: /api/
Disallow: /formularer/
Disallow: /f/

Sitemap: ${siteOrigin}/sitemap.xml
`);
for (const lang of languages) {
  await writeFile(new URL(`llms${lang === "en" ? ".en" : ""}.txt`, root), llms(lang));
  await writeFile(new URL(`llms-full${lang === "en" ? ".en" : ""}.txt`, root), llms(lang, true));
}
await writeFile(new URL("site.webmanifest", root), JSON.stringify({
  name: "ThetaNet", short_name: "ThetaNet", start_url: "/", display: "browser",
  background_color: "#f8f9fc", theme_color: "#6e31ff",
  icons: [
    { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    { src: "/icons/logo-512.png", sizes: "512x512", type: "image/png" },
  ],
}, null, 2) + "\n");
console.log(`SEO: ${assets.length} social images, icons, sitemap, robots and bilingual LLM files generated locally.`);
