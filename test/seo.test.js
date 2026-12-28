import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import sharp from "sharp";
import { getPage, languages, localHref, siteOrigin, sitePages } from "../seo-content.js";
import { llms, renderDocument, sitemap } from "../seo.js";

const template = readFileSync(new URL("../dist/index.html", import.meta.url), "utf8");

test("Every page has bilingual HTML, unique metadata and matching structured data", () => {
  for (const lang of languages) {
    const titles = new Set(), descriptions = new Set();
    for (const path of Object.keys(sitePages)) {
      const { html, hash, page } = renderDocument(template, path, lang);
      assert.equal((html.match(/<title>/g) ?? []).length, 1);
      assert.equal((html.match(/<h1>/g) ?? []).length, 1);
      assert.equal((html.match(/rel="canonical"/g) ?? []).length, 1);
      assert.ok(html.includes(`<html lang="${lang}">`));
      assert.ok(html.includes(`href="${page.url}"`));
      assert.ok(page.description.length >= 90 && page.description.length <= 180, path);
      assert.ok(html.includes(page.guide[0].heading));
      assert.ok(html.includes('hreflang="da"'));
      assert.ok(html.includes('hreflang="en"'));
      assert.ok(html.includes('hreflang="x-default"'));
      assert.ok(html.includes(page.image));
      assert.ok(html.includes('content="summary_large_image"'));
      assert.ok(html.includes('type="module"'), "Keep the application entry");
      titles.add(page.title);
      descriptions.add(page.description);
      const script = html.match(/<script type="application\/ld\+json" id="site-schema">([\s\S]*?)<\/script>/)?.[1];
      if (page.index) {
        const schema = JSON.parse(script);
        const item = schema["@graph"].find(item => ["WebPage", "AboutPage"].includes(item["@type"]));
        assert.equal(item.url, page.url);
        assert.equal(item.inLanguage, lang);
        assert.equal(item.description, page.description);
        assert.equal(hash, "'sha256-" + createHash("sha256").update(script).digest("base64") + "'");
      } else {
        assert.equal(script, undefined);
        assert.equal(hash, null);
        assert.match(html, /name="robots" content="noindex, nofollow"/);
      }
    }
    assert.equal(titles.size, Object.keys(sitePages).length);
    assert.equal(descriptions.size, Object.keys(sitePages).length);
  }
});

test("Sitemap and LLM files include only public indexable editions", () => {
  const xml = sitemap();
  const paths = Object.keys(sitePages).filter(path => sitePages[path].index !== false);
  assert.equal((xml.match(/<loc>/g) ?? []).length, paths.length * 2);
  for (const lang of languages) {
    const short = llms(lang), full = llms(lang, true);
    for (const path of paths) {
      const page = getPage(path, lang);
      assert.ok(xml.includes("<loc>" + page.url + "</loc>"));
      assert.ok(short.includes(page.url));
      assert.ok(full.includes(page.guide[0].text));
    }
    for (const path of ["/kort", "/katalog", "/formularer"])
      assert.ok(!short.includes(siteOrigin + path));
    assert.ok(!full.includes("/api/"));
    assert.ok(short.includes("https://app.theta.dk/om/nyheder/changelog"));
  }
  assert.doesNotMatch(xml, /<lastmod>|\/api\/|\/formularer|\/kort|\/katalog/);
  assert.equal(localHref("/#vaerktoejer", "en"), "/?lang=en#vaerktoejer");
  assert.equal(getPage("/not-a-page"), null);
});

test("Shared forms never place identifiers or content in metadata or HTML", () => {
  const id = "b".repeat(48);
  for (const lang of languages) {
    const result = renderDocument(template, "/formularer/" + id, lang);
    assert.ok(!result.html.includes(id));
    assert.doesNotMatch(result.html, /rel="canonical"|hreflang=|application\/ld\+json/);
    assert.match(result.html, /name="robots" content="noindex, nofollow"/);
    assert.equal(result.hash, null);
  }
  assert.throws(() => renderDocument(template, "/unknown"), /Unknown SEO page/);
  assert.throws(() => renderDocument("<html></html>"), /Missing HTML markers/);
});

test("Social images exist at declared dimensions and contain no embedded metadata", async () => {
  const assets = JSON.parse(readFileSync(new URL("../public/social/images.json", import.meta.url), "utf8"));
  assert.equal(assets.length, Object.keys(sitePages).length * 2 + 4);
  for (const asset of assets) {
    const path = new URL("../public" + asset.path, import.meta.url);
    const metadata = await sharp(readFileSync(path)).metadata();
    assert.equal(metadata.format, "jpeg");
    assert.equal(metadata.width, asset.width);
    assert.equal(metadata.height, asset.height);
    assert.equal(metadata.exif, undefined);
    assert.equal(metadata.xmp, undefined);
    assert.ok(statSync(path).size < 300000, asset.path);
  }
  for (const path of Object.keys(sitePages))
    for (const lang of languages)
      assert.ok(assets.some(asset => siteOrigin + asset.path === getPage(path, lang).image));
});
