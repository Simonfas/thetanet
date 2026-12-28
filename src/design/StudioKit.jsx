import React, { useEffect, useRef, useState } from "react";
import { zipSync, strToU8 } from "fflate";
import { formats, fonts, saveFile } from "./model";
import { paint } from "./draw";
import { identity, csvScenes, adapt } from "./kit";
import { stamp } from "../stamp.js";

// Machado et al., full severity, linear RGB.
const matrices = [
  ".152286 1.052583 -.204868 0 0 .114503 .786281 .099216 0 0 -.003882 -.048116 1.051998 0 0 0 0 0 1 0",
  ".367322 .860646 -.227968 0 0 .280085 .672501 .047413 0 0 -.01182 .04294 .968881 0 0 0 0 0 1 0",
  "1.255528 -.076749 -.178779 0 0 -.078411 .930809 .147602 0 0 .004733 .691367 .3039 0 0 0 0 0 1 0",
];
export default function StudioKit({ d, t, apply, revision }) {
  const dialog = useRef(),
    canvas = useRef();
  const [open, setOpen] = useState(false),
    [mobile, device] = useState(true),
    [filter, vision] = useState(0);
  const [name, brand] = useState(""),
    [tag, line] = useState(""),
    [variant, cycle] = useState(0);
  const [busy, wait] = useState(false),
    [message, notify] = useState("");
  useEffect(() => {
    if (open) paint(canvas.current, d, Math.min(1, 1440 / d.w));
  }, [open, d, revision]);
  async function pack(file) {
    wait(true);
    try {
      if (file?.size > 1048576) throw Error();
      const scenes = file
        ? csvScenes(await file.text(), d)
        : formats.map((size) => adapt(d, ...size));
      const files = {};
      const c = document.createElement("canvas");
      if (!file) {
        const text = d.layers.filter((l) => l.kind === "text" && !l.hidden);
        files["style.txt"] = strToU8(
          [
            ...new Set([
              d.bg,
              d.end,
              ...text.flatMap((l) => [l.color, fonts[l.font]]),
            ]),
          ].join("\n"),
        );
      }
      await document.fonts.ready;
      let total = 0;
      for (const [i, s] of scenes.entries()) {
        notify(`${i + 1} / ${scenes.length}`);
        paint(c, s);
        const blob = await stamp(await new Promise((resolve) => c.toBlob(resolve)));
        total += blob.size;
        if (total > 128 * 1024 * 1024) throw Error();
        files[`${String(i + 1).padStart(3, "0")}-${s.w}x${s.h}.png`] =
          new Uint8Array(await blob.arrayBuffer());
      }
      saveFile(
        new Blob([zipSync(files, { level: 0 })], { type: "application/zip" }),
        "ThetaDesign.zip",
      );
      notify(t("ZIP klar", "ZIP ready"));
    } catch {
      notify(
        t(
          "Kontrollér CSV-felter og størrelse. Maks. 128 MiB billeder.",
          "Check CSV fields and size. Maximum 128 MiB of images.",
        ),
      );
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <button
        onClick={() => {
          notify("");
          setOpen(true);
          dialog.current.showModal();
        }}
      >
        {t("Designpakke", "Design kit")}
      </button>
      <dialog
        ref={dialog}
        style={{
          width: "min(94%,820px)",
          maxHeight: "90dvh",
          overflow: "auto",
          whiteSpace: "normal",
        }}
        onCancel={(e) => busy && e.preventDefault()}
        onClose={() => setOpen(false)}
      >
        <fieldset
          disabled={busy}
          style={{
            display: "grid",
            gap: 12,
            minWidth: 0,
            border: 0,
            padding: 0,
          }}
        >
          <button
            style={{ justifySelf: "end" }}
            onClick={() => dialog.current.close()}
          >
            {t("Luk", "Close")}
          </button>
          <h3>{t("Forhåndsvisning", "Preview")}</h3>
          <label>
            {t("Enhed", "Device")}{" "}
            <select value={+mobile} onChange={(e) => device(!!+e.target.value)}>
              <option value="1">{t("Mobil", "Mobile")} · 390 px</option>
              <option value="0">Computer · 1440 px</option>
            </select>
          </label>
          <label>
            {t("Farvesyn · kun visning", "Colour vision · preview only")}{" "}
            <select value={filter} onChange={(e) => vision(+e.target.value)}>
              {[
                t("Original", "Original"),
                t("Protanopi", "Protanopia"),
                t("Deuteranopi", "Deuteranopia"),
                t("Tritanopi", "Tritanopia"),
              ].map((s, i) => (
                <option key={i} value={i}>
                  {s}
                </option>
              ))}
            </select>
          </label>
          <svg width="0" height="0" style={{ position: "absolute" }}>
            <defs>
              {matrices.map((values, i) => (
                <filter key={i} id={"vision" + (i + 1)}>
                  <feColorMatrix values={values} />
                </filter>
              ))}
            </defs>
          </svg>
          <div
            style={{
              width: mobile ? "min(100%,230px)" : "100%",
              aspectRatio: mobile ? "390/844" : "1440/900",
              margin: "auto",
              border: "5px solid currentColor",
              borderRadius: mobile ? 24 : 8,
              overflow: "auto",
              maxHeight: 420,
            }}
          >
            <div
              style={{ height: 24, background: "currentColor", opacity: 0.18 }}
            />
            <canvas
              ref={canvas}
              style={{
                display: "block",
                width: "100%",
                height: "auto",
                filter: filter ? `url(#vision${filter})` : "none",
              }}
            />
          </div>
          <details>
            <summary>
              {t("Generér grafisk identitet", "Generate visual identity")}
            </summary>
            <p>
              {t(
                "Erstatter motivet med monogram, farver og typografi. Kan fortrydes.",
                "Replaces the artwork with a monogram, colours and typography. You can undo this.",
              )}
            </p>
            <label>
              {t("Navn", "Name")}
              <input
                maxLength={70}
                value={name}
                onChange={(e) => brand(e.target.value)}
              />
            </label>
            <label>
              {t("Slogan", "Tagline")}
              <input
                maxLength={100}
                value={tag}
                onChange={(e) => line(e.target.value)}
              />
            </label>
            <button
              disabled={!name.trim()}
              onClick={() => {
                apply(identity(name.trim(), tag, t, variant));
                cycle(variant + 1);
              }}
            >
              {t("Generér ny variant", "Generate new variant")}
            </button>
          </details>
          <button className="primary" onClick={() => pack()}>
            {t(
              "Hent alle 7 formater og stilguide",
              "Download all 7 formats and style guide",
            )}{" "}
            · ZIP
          </button>
          <details>
            <summary>
              {t("Masseproduktion fra CSV", "Batch export from CSV")}
            </summary>
            <p>
              {t(
                "Brug kolonnerne title og sub eller skriv fx {{navn}} i et tekstlag for kolonnen navn. Ét PNG pr. række i det aktuelle format. Lokal behandling.",
                "Use title and sub columns or enter e.g. {{name}} in a text layer for the name column. One PNG per row in the current format. Processed locally.",
              )}
            </p>
            <label>
              CSV · UTF-8 · 1 MiB · {t("maks. 100 rækker", "up to 100 rows")}
              <input
                style={{ maxWidth: "100%" }}
                type="file"
                accept=".csv"
                onChange={(e) => {
                  const f = e.target.files[0];
                  e.target.value = "";
                  if (f) pack(f);
                }}
              />
            </label>
          </details>
        </fieldset>
        <p role="status">{message}</p>
      </dialog>
    </>
  );
}
