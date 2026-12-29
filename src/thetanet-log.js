// Newest first. Record verified changes with their actual development date.
// Titles and each change contain Danish followed by English.
export const thetanetLog = [
  {
    id: "2026-12-29-thetalog-produktion",
    date: "2026-12-29",
    title: ["ThetaLog viser produktionsversioner, og ThetaRSS får Theta-nyheder", "ThetaLog shows production versions, and ThetaRSS gets Theta news"],
    changes: [
      ["ThetaLog registrerer nye Theta-builds fra app.theta.dk/api/v1/meta. Datoen er, hvornår ThetaNet så dem, ikke Thetas udgivelsesdato.",
        "ThetaLog records new Theta builds from app.theta.dk/api/v1/meta. The date is when ThetaNet saw them, not Theta’s release date."],
      ["Ny ThetaRSS-feed med officielle Theta-nyheder. Feedet viser titel, dato, uddrag og link, men ikke forfatternavne.",
        "New ThetaRSS feed with official Theta news. It shows title, date, excerpt and link, but not author names."],
    ],
  },
  {
    id: "2026-12-28-thetatema",
    date: "2026-12-28",
    title: ["ThetaTema laver temaer til Theta", "ThetaTheme makes themes for Theta"],
    changes: [
      ["Ny side til at lave et tema i seks farver for lys og mørk tilstand, med forhåndsvisning og læsbarhedskontrol. Temaet hentes som fil eller sendes til ThetaNet Extension.",
        "New page for making a theme in six colours for light and dark mode, with a preview and readability check. Download the theme as a file or send it to the ThetaNet Extension."],
      ["ThetaNet Extension viser temaet på app.theta.dk. Udvidelsen er uofficiel og installeres lokalt.",
        "The ThetaNet Extension shows the theme on app.theta.dk. The extension is unofficial and is installed locally."],
    ],
  },
  {
    id: "2026-12-28-thetadesign-gem",
    date: "2026-12-28",
    title: ["Gem og hent ThetaDesign-designs i browseren", "Save and reopen ThetaDesign designs in the browser"],
    changes: [
      ["Gem, åbn, omdøb, overskriv og slet egne designs i Mine kreationer. Gemmes kun når du vælger Gem, og forbliver i din browser.",
        "Save, open, rename, overwrite and delete your own designs in My designs. Saved only when you choose Save, and kept in your browser."],
    ],
  },
  {
    id: "2026-12-28-seo",
    date: "2026-12-28",
    title: ["Bedre søgning og linkforhåndsvisninger", "Improved search and link previews"],
    changes: [
      ["Sidetilpasset HTML, beskrivelser, strukturerede data og danske/engelske søgeversioner.",
        "Page-specific HTML, descriptions, structured data and Danish/English search editions."],
      ["Nye delingsbilleder, sitemap og LLM-læsevenlige oversigter over ThetaNet.",
        "New social images, a sitemap and LLM-readable overviews of ThetaNet."],
    ],
  },
  {
    id: "2026-12-28-thetalog",
    date: "2026-12-28",
    title: ["ThetaLog samler opdateringerne", "ThetaLog brings updates together"],
    changes: [
      ["Ny uofficiel changelog med de seneste kodeændringer fra Thetas offentlige GitHub.",
        "New unofficial changelog with recent commits from Theta’s public GitHub repository."],
      ["ThetaNets egen ændringshistorik, kildefilter og link til Thetas officielle changelog.",
        "ThetaNet’s own change history, source filter and a link to Theta’s official changelog."],
    ],
  },
  {
    id: "2026-12-28-kort-menu",
    date: "2026-12-28",
    title: ["Rettelser til kort og mobilmenu", "Map and mobile menu fixes"],
    changes: [
      ["Kortcirkler er kun stiplede, når alle grupper i cirklen mangler præcis placering.",
        "Map circles are dashed only when every group in the circle lacks a precise location."],
      ["Mobilmenuen lukker ikke længere straks efter tryk på menuikonet.",
        "The mobile menu no longer closes immediately after pressing the menu icon."],
    ],
  },
];
