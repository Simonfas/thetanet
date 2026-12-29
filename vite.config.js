import { defineConfig } from "vite";
import { readFileSync } from "node:fs";
import { getPage, siteOrigin } from "./seo-content.js";
import { renderDocument } from "./seo.js";

export default defineConfig({
  plugins: [{
    name: "image-decoder-notices",
    generateBundle() {
      const base = "./node_modules/@imagemagick/magick-wasm/";
      const read = path => readFileSync(new URL(base + path, import.meta.url), "utf8");
      this.emitFile({
        type: "asset",
        fileName: "licenses/image-decoder.txt",
        source: [
          "ThetaNet uses unmodified @imagemagick/magick-wasm " + JSON.parse(read("package.json")).version,
          "Copyright Dirk Lemstra. ImageMagick copyright ImageMagick Studio LLC.",
          "Source and build instructions: https://github.com/dlemstra/magick-wasm",
          "Native libraries and corresponding source: https://github.com/dlemstra/magick-native",
          "The application source includes image-worker.js and image-convert.js; npm ci and npm run build rebuild the worker.",
          read("LICENSE"), read("NOTICE"),
        ].join("\n\n"),
      });
    },
  }, {
    name: "thetanet-html",
    transformIndexHtml: {
      order: "pre",
      handler(html, context) {
        const url = new URL(context.originalUrl || context.path, siteOrigin);
        const path = getPage(url.pathname) ? url.pathname : "/";
        return renderDocument(html, path, url.searchParams.get("lang")).html;
      },
    },
  }],
});
