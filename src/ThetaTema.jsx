import React, { useState } from "react";
import { Download, Send } from "lucide-react";
import { checks, colourKeys, palette, presets, readTheme, themeFile } from "./tema-model.js";
import "./tema.css";

const colourLabels = {
  background: ["Baggrund", "Background"],
  surface: ["Kort og paneler", "Cards and panels"],
  foreground: ["Tekst", "Text"],
  primary: ["Primær farve til knapper og links", "Primary colour for buttons and links"],
  accent: ["Accent til fremhævninger", "Accent for highlights"],
  border: ["Kanter", "Borders"],
};
const checkLabels = {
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
      "Udvidelsen svarede ikke. Installér den lokalt, eller hent tema-filen og åbn den i udvidelsen.",
      "The extension did not respond. Install it locally, or download the theme file and open it in the extension.",
    ),
  }[sending] ?? "";

  return (
    <>
      <p>
        {t(
          "Lav et tema til Theta med seks farver for lys og mørk tilstand. ThetaTema kontrollerer læsbarheden og laver de øvrige farver automatisk.",
          "Create a Theta theme with six colours for light and dark mode. ThetaTema checks readability and creates the other colours automatically.",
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
            {colourKeys.map(key => (
              <label key={key}>
                <span>{t(...colourLabels[key])}</span>
                <input
                  type="color"
                  value={colours[modeKey][key]}
                  onChange={event => setColour(modeKey, key, event.target.value)}
                />
                <span className="tema-hex">{colours[modeKey][key]}</span>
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
          <strong>Theta</strong>
          <span className="tt-chip">{t("Gruppe", "Group")}</span>
        </div>
        <div className="tt-card">
          <h3>{t("Velkommen til gruppen", "Welcome to the group")}</h3>
          <p>{t("Her ser du tekst, links og knapper i dit tema.", "Here you see text, links and buttons in your theme.")}</p>
          <p className="tt-link">{t("Læs gruppens regler", "Read the group rules")}</p>
          <span className="tt-button">{t("Deltag", "Join")}</span>{" "}
          <span className="tt-accent">{t("Nyt", "New")}</span>
        </div>
      </div>

      <h2>{t("Læsbarhed", "Readability")}</h2>
      <p>
        {t(
          "Grænserne følger WCAG AA: 4,5:1 for tekst og 3:1 for kanter. Et tema kan gemmes, selv når en kontrol fejler, men det bør rettes.",
          "The limits follow WCAG AA: 4.5:1 for text and 3:1 for borders. A theme can be saved even when a check fails, but it should be fixed.",
        )}
      </p>
      {["light", "dark"].map(modeKey => (
        <div key={modeKey}>
          <h3>{t(...modeLabels[modeKey])}</h3>
          <ul className="tema-checks">
            {checks(colours[modeKey]).map(row => (
              <li key={row.id}>
                <span>{t(...checkLabels[row.id])}</span>
                <strong>{decimal(row.ratio)}:1</strong>
                <span>{row.ok ? t("Godkendt", "Passes") : t(`Under ${decimal(row.min)}:1`, `Below ${decimal(row.min)}:1`)}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}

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
        <p>
          {t(
            "Med ThetaNet Chrome Extension kan temaet overføres til app.theta.dk. Udvidelsen er ikke i Chrome Web Store endnu, og installeres lokalt under chrome://extensions med udviklertilstand.",
            "With the ThetaNet Chrome Extension the theme can be transferred to app.theta.dk. The extension is not in the Chrome Web Store yet and is installed locally from chrome://extensions in developer mode.",
          )}
        </p>
        <button className="primary" onClick={send} disabled={sending === "waiting"}>
          <Send size={18} />
          {t("Send til udvidelsen", "Send to the extension")}
        </button>
        <p role="status">{sendStatus}</p>
      </div>
    </>
  );
}
