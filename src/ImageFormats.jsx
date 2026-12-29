import React from "react";
import { imageExtensions } from "./image-formats.js";

export default function ImageFormats({ t }) {
  return <details>
    <summary>{t("Billedformater og begrænsninger", "Image formats and limitations")}</summary>
    <p>{imageExtensions.map(ext => ext.toUpperCase()).join(", ")}</p>
    <p>{t(
      "PNG er standard ved eksport. Animationer og flersidede billeder åbnes som ét stillbillede (første billede/side). Photoshop-filer bruger det gemte samlede billede; lag importeres ikke som redigerbare lag. RAW-understøttelse afhænger af kameraet. ICNS kræver et indlejret PNG- eller JPEG 2000-billede.",
      "PNG is the default export. Animations and multipage images open as one still image (first frame/page). Photoshop files use the saved composite; layers are not imported as editable layers. RAW support depends on the camera. ICNS requires an embedded PNG or JPEG 2000 image.",
    )}</p>
    <p>{t(
      "EPS, PS, ODG, PUB og XPS understøttes endnu ikke. De kræver en separat lokal dokumentkonverter. Filer uploades aldrig.",
      "EPS, PS, ODG, PUB and XPS are not supported yet. They require a separate local document converter. Files are never uploaded.",
    )}</p>
    <p><a href="/licenses/image-decoder.txt" target="_blank" rel="noreferrer">
      {t("Licenser for den lokale billeddekoder", "Local image decoder licenses")}
    </a></p>
  </details>;
}
