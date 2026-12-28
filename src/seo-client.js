import { getPage, localHref, structuredData } from "../seo-content.js";

export function updateSeo(path, lang) {
  const page = getPage(path, lang);
  if (!page) return;
  document.documentElement.lang = lang;
  document.title = page.title;
  const meta = (attribute, name, content) => {
    let node = document.head.querySelector(`meta[${attribute}="${name}"]`);
    if (!node) {
      node = document.createElement("meta");
      node.setAttribute(attribute, name);
      document.head.append(node);
    }
    node.content = content;
  };
  meta("name", "description", page.description);
  for (const [name, value] of Object.entries({
    title: page.title, description: page.description, url: page.url,
    locale: lang === "en" ? "en_GB" : "da_DK",
    "locale:alternate": lang === "en" ? "da_DK" : "en_GB",
    image: page.image, "image:secure_url": page.image, "image:alt": page.imageAlt,
  })) meta("property", "og:" + name, value);
  for (const [name, value] of Object.entries({
    title: page.title, description: page.description, image: page.image, "image:alt": page.imageAlt,
  })) meta("name", "twitter:" + name, value);
  const canonical = document.head.querySelector('link[rel="canonical"]');
  if (canonical && !page.shared) canonical.href = page.url;
  const schema = document.querySelector("#site-schema");
  if (schema) schema.textContent = structuredData(page);
  const llm = document.head.querySelector('link[rel="alternate"][type="text/plain"]');
  if (llm) llm.href = `/llms${lang === "en" ? ".en" : ""}.txt`;
  const rss = document.head.querySelector('link[rel="alternate"][type="application/rss+xml"]');
  if (rss) rss.href = localHref("/api/status/rss", lang);
}
