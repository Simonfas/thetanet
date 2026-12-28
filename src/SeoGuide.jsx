import React from "react";
import { getPage, localHref } from "../seo-content.js";

export default function SeoGuide({ path, english }) {
  const lang = english ? "en" : "da";
  const page = getPage(path, lang);
  if (!page || page.shared) return null;
  return (
    <section className="seo-guide" aria-label={english ? "About this page" : "Om denne side"}>
      {page.guide.map(({ heading, text }) => <React.Fragment key={heading}>
        <h2>{heading}</h2><p>{text}</p>
      </React.Fragment>)}
      <p className="seo-related">
        <a href={localHref("/om", lang)}>{english ? "About ThetaNet" : "Om ThetaNet"}</a>
        {" · "}<a href={localHref("/privatliv", lang)}>{english ? "Privacy policy" : "Privatlivspolitik"}</a>
      </p>
    </section>
  );
}
