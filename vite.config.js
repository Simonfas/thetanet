import { defineConfig } from "vite";
import { getPage, siteOrigin } from "./seo-content.js";
import { renderDocument } from "./seo.js";

export default defineConfig({
  plugins: [{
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
