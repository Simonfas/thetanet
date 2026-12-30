import React, { useState } from "react";
import { CircleCheck, Download, Send, TriangleAlert } from "lucide-react";
import { checks, colourKeys, contrast, details, palette, presets, readTheme, themeFile } from "./tema-model.js";
import "./tema.css";

const colourLabels = {
  logo: ["Theta-logo", "Theta logo"],
  background: ["Baggrund", "Background"],
  surface: ["Kort og paneler", "Cards and panels"],
  foreground: ["Tekst i opslag og kommentarer", "Post and comment text"],
  mention: ["@Navn", "@Name"],
  verified: ["Bekræftelsessymbol", "Verification badge"],
  "highlight-muted": ["Nye kommentarer", "New comments"],
  primary: ["Primær farve til knapper og links", "Primary colour for buttons and links"],
  accent: ["Accent til fremhævninger", "Accent for highlights"],
  border: ["Kanter", "Borders"],
};
const checkLabels = {
  logo: colourLabels.logo,
  mention: colourLabels.mention,
  verified: colourLabels.verified,
  highlight: ["Tekst i nye kommentarer", "Text in new comments"],
  text: ["Tekst på baggrund", "Text on background"],
  cardText: ["Tekst på kort", "Text on cards"],
  link: ["Links på kort", "Links on cards"],
  accent: ["Accent på kort", "Accent on cards"],
  button: ["Tekst på knapper", "Text on buttons"],
  border: ["Kanter på kort", "Borders on cards"],
};
const modeLabels = {
  light: ["Lyst tema", "Light theme"],
  dark: ["Mørkt tema", "Dark theme"],
};
const defaultName = ["Min Theta-tema", "My Theta theme"];

function contrastAdvice(row, t) {
  const field = {
    text: "foreground", cardText: "foreground", highlight: "highlight-muted",
    link: "primary", button: "primary",
  }[row.id] ?? row.id;
  const against = ["highlight", "button"].includes(row.id) ? row.a : row.b;
  const darker = contrast("#000000", against) > contrast("#ffffff", against);
  const label = t(...colourLabels[field]);
  const subject = t(...checkLabels[row.id]);
  return t(
    `Lav kontrast: ${subject}. Prøv en ${darker ? "mørkere" : "lysere"} farve under »${label}«.`,
    `Low contrast: ${subject}. Try a ${darker ? "darker" : "lighter"} colour for “${label}”.`,
  );
}

function fileName(title) {
  const slug = title.toLowerCase().replace(/[^a-z0-9æøå]+/g, "-").replace(/^-|-$/g, "");
  return (slug || "tema") + ".thetatema.json";
}

export default function ThetaTema({ t, english }) {
  const [name, setName] = useState(t(...defaultName));
  const [colours, setColours] = useState({ light: presets[0].light, dark: presets[0].dark });
  const [mode, setMode] = useState("light");
  const [status, setStatus] = useState("");
  const [sending, setSending] = useState("");
  const title = name.trim() || t(...defaultName);
  const file = themeFile({ name: title, light: colours.light, dark: colours.dark });
  const decimal = (value) => value.toFixed(1).replace(".", english ? "." : ",");
  const reports = Object.keys(modeLabels).map(key => {
    const rows = checks(colours[key]);
    return { key, rows, issue: rows.find(row => !row.ok) };
  });
  const vars = Object.fromEntries(
    Object.entries(palette(colours[mode])).map(([key, value]) => ["--tt-" + key, value]),
  );

  function setColour(modeKey, key, value) {
    setColours(current => ({ ...current, [modeKey]: { ...current[modeKey], [key]: value } }));
    setSending("");
  }

  function choose(preset) {
    setColours({ light: preset.light, dark: preset.dark });
    setName(t(...preset.name));
    setSending("");
    setStatus("");
  }

  function download() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(file, null, 2)], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName(title);
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setStatus(t("Temaet er hentet. Filen ligger i din downloadmappe.", "The theme is downloaded. The file is in your downloads folder."));
  }

  async function open(event) {
    const input = event.target;
    const selected = input.files?.[0];
    input.value = "";
    if (!selected) return;
    try {
      if (selected.size > 20 * 1024) throw Error("size");
      const theme = readTheme(JSON.parse(await selected.text()));
      setName(theme.name);
      setColours({ light: theme.light, dark: theme.dark });
      setSending("");
      setStatus(t("Temaet er åbnet, og du kan redigere det.", "The theme is open, and you can edit it."));
    } catch {
      setStatus(t("Filen er ikke et gyldigt ThetaTema.", "The file is not a valid ThetaTema."));
    }
  }

  function send() {
    setSending("waiting");
    let timer;
    const acknowledged = (event) => {
      if (event.source !== window || event.origin !== location.origin) return;
      if (event.data?.source !== "thetanet-extension" || event.data.type !== "thetatema:saved") return;
      clearTimeout(timer);
      window.removeEventListener("message", acknowledged);
      setSending("saved");
    };
    window.addEventListener("message", acknowledged);
    timer = setTimeout(() => {
      window.removeEventListener("message", acknowledged);
      setSending("missing");
    }, 1500);
    window.postMessage({ source: "thetanet", type: "thetatema:apply", theme: file }, location.origin);
  }

  const sendStatus = {
    waiting: t("Sender temaet til udvidelsen …", "Sending the theme to the extension …"),
    saved: t("Temaet er gemt i udvidelsen. Åbn Theta for at se det.", "The theme is saved in the extension. Open Theta to see it."),
    missing: t(
      "Udvidelsen svarede ikke. Tjek, at ThetaNet Extension er installeret og aktiveret. Genindlæs siden efter installation.",
      "The extension did not respond. Check that ThetaNet Extension is installed and enabled. Reload this page after installation.",
    ),
  }[sending] ?? "";

  const storeLink = (
    <a href="https://chromewebstore.google.com/detail/thetanet-extension/lfmnmjbdkcndidadlkekafglkpjbpldm" target="_blank" rel="noopener noreferrer">
      {t("Hent ThetaNet Extension i Chrome Web Store", "Get ThetaNet Extension from the Chrome Web Store")}
    </a>
  );
  return (
    <>
      <p className="box">
        <strong>{t("Du skal have ThetaNet Extension for at bruge dit tema på app.theta.dk.", "You need ThetaNet Extension to use your theme on app.theta.dk.")}</strong>{" "}
        {storeLink}
      </p>
      <p>
        {t(
          "Vælg farver til lys og mørk tilstand. ThetaTema foreslår farver til @navne, bekræftelsessymboler og nye kommentarer, som du selv kan justere.",
          "Choose colours for light and dark mode. Adjust the suggested colours for @mentions, verification badges and new comments.",
        )}
      </p>

      <h2>{t("Start med et tema", "Start with a theme")}</h2>
      <div className="row tema-presets">
        {presets.map(preset => (
          <button className="secondary" key={preset.id} onClick={() => choose(preset)}>
            {t(...preset.name)}
          </button>
        ))}
      </div>

      <h2>{t("Farver", "Colours")}</h2>
      <label>
        {t("Navn på tema", "Theme name")}
        <input value={name} maxLength={60} onChange={event => { setName(event.target.value); setSending(""); }} />
      </label>
      <div className="tema-colours">
        {["light", "dark"].map(modeKey => (
          <fieldset className="tema-mode" key={modeKey}>
            <legend>{t(...modeLabels[modeKey])}</legend>
            {[...colourKeys, ...details].map(key => (
              <label key={key}>
                <span>{t(...colourLabels[key])}</span>
                <input
                  type="color"
                  value={file.tokens[modeKey][key]}
                  onChange={event => setColour(modeKey, key, event.target.value)}
                />
                <span className="tema-hex">{file.tokens[modeKey][key]}</span>
              </label>
            ))}
          </fieldset>
        ))}
      </div>

      <h2>{t("Forhåndsvisning", "Preview")}</h2>
      <div className="row" role="group" aria-label={t("Vis tema", "Show theme")}>
        {["light", "dark"].map(modeKey => (
          <button
            className={modeKey === mode ? "primary" : "secondary"}
            key={modeKey}
            aria-pressed={modeKey === mode}
            onClick={() => setMode(modeKey)}
          >
            {t(...modeLabels[modeKey])}
          </button>
        ))}
      </div>
      <div className="tema-preview" style={vars}>
        <div className="tt-bar">
          <strong style={{color:"var(--tt-logo)"}}>θ Theta</strong>
          <span className="tt-chip">{t("Gruppe", "Group")}</span>
        </div>
        <div className="tt-card">
          <strong>Alex</strong>
          <div style={{display:"flex",flexWrap:"wrap",gap:6,marginBlock:8,color:"var(--tt-verified)"}}>
            {[t("Bekræftet person","Verified person"),t("Navn bekræftet","Name verified")].map(label =>
              <span key={label} style={{border:"1px solid currentColor",borderRadius:24,padding:"3px 10px",fontSize:13}}>✓ {label}</span>
            )}
          </div>
          <p style={{background:"var(--tt-highlight-muted)",color:"var(--tt-foreground)",padding:10,borderRadius:8}}>
            <b>{t("Ny kommentar", "New comment")}</b><br/>
            <strong style={{color:"var(--tt-mention)"}}>@Alex</strong> {t("Tak for opslaget!", "Thanks for sharing!")}
          </p>
          <h3>{t("Velkommen til gruppen", "Welcome to the group")}</h3>
          <p>{t("Her ser du tekst, links og knapper i dit tema.", "Here you see text, links and buttons in your theme.")}</p>
          <p className="tt-link">{t("Læs gruppens regler", "Read the group rules")}</p>
          <span className="tt-button">{t("Deltag", "Join")}</span>{" "}
          <span className="tt-accent">{t("Nyt", "New")}</span>
        </div>
      </div>

      <h2>{t("Læsbarhed", "Readability")}</h2>
      <div aria-live="polite">
        {reports.map(({ key, issue }) => (
          <p className="tema-result" key={key}>
            {issue ? <TriangleAlert aria-hidden="true" /> : <CircleCheck aria-hidden="true" />}
            <span><b>{t(...modeLabels[key])}:</b>{" "}
              {issue ? contrastAdvice(issue, t) : t("Tekst og detaljer har god kontrast.", "Text and details have good contrast.")}
            </span>
          </p>
        ))}
      </div>
      <details className="tema-details">
        <summary>{t("Vis tekniske detaljer", "Show technical details")}</summary>
        <p>{t(
          "Vi kontrollerer kontrasten efter WCAG AA: 4,5:1 for tekst og 3:1 for logo og kanter. Du kan altid gemme temaet.",
          "We check contrast against WCAG AA: 4.5:1 for text and 3:1 for the logo and borders. You can always save your theme.",
        )}</p>
        {reports.map(({ key, rows }) => (
          <div key={key}>
            <h3>{t(...modeLabels[key])}</h3>
            <ul className="tema-checks">
              {rows.map(row => (
                <li key={row.id}>
                  <span>{t(...checkLabels[row.id])}</span>
                  <strong>{decimal(row.ratio)}:1</strong>
                  <span>{row.ok ? t("Godkendt", "Passes") : t(`Under ${decimal(row.min)}:1`, `Below ${decimal(row.min)}:1`)}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </details>

      <h2>{t("Hent eller send", "Download or send")}</h2>
      <p>
        {t(
          "Temaet laves og gemmes kun i din browser. Der sendes intet til ThetaNets server. Filen indeholder kun farver og navn.",
          "The theme is made and kept only in your browser. Nothing is sent to ThetaNet’s server. The file contains only colours and a name.",
        )}
      </p>
      <div className="row">
        <button className="secondary" onClick={download}>
          <Download size={18} />
          {t("Hent tema-fil", "Download theme file")}
        </button>
        <label className="tema-file">
          {t("Åbn tema-fil", "Open theme file")}
          <input type="file" accept=".json,application/json" onChange={open} />
        </label>
      </div>
      <p role="status">{status}</p>

      <div className="box">
        <h3>{t("Send til Theta", "Send to Theta")}</h3>
        <p>{storeLink}</p>
        <button className="primary" onClick={send} disabled={sending === "waiting"}>
          <Send size={18} />
          {t("Send til udvidelsen", "Send to the extension")}
        </button>
        <p role="status">{sendStatus}</p>
      </div>
    </>
  );
}
