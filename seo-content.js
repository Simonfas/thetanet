// Shared by the HTML renderer, React, search indexes and social image generator.
// Public routes keep their Danish names; ?lang=en selects the English edition.
export const siteOrigin = "https://thetanet.dk";
export const socialVersion = "v2";
const section = (heading, text) => ({ heading, text });
export const extensionTerms = [
  section(["ThetaNet Extension og ThetaAssistent", "ThetaNet Extension and ThetaAssistent"], [
    "Udvidelsen er et uofficielt supplement til Theta. Den ændrer visningen i din browser. Thetas egne vilkår gælder fortsat på Theta. Ændringer på platformen kan påvirke udvidelsens funktioner.",
    "The extension is an unofficial add-on for Theta. It changes how Theta appears in your browser. Theta’s own terms still apply on its platform. Changes to Theta may affect extension features.",
  ]),
  section(["Brug af AI-chatten", "Using the AI chat"], [
    "Du kan bruge udvidelsen uden chatten. ThetaAssistent viser uddrag eller genererer svar ud fra offentlige Theta-kilder. Svar kan være forkerte eller forældede. Tjek kilderne, især før du ændrer din konto eller dine privatlivsindstillinger. Assistenten kan ikke tilgå din konto eller handle på dine vegne.",
    "You can use the extension without the chat. ThetaAssistent shows excerpts or generates answers from public Theta sources. Answers may be inaccurate or outdated. Check the sources, especially before changing your account or privacy settings. The assistant cannot access your account or act on your behalf.",
  ]),
  section(["Hvad må du sende?", "What can you send?"], [
    "Stil generelle spørgsmål. Send aldrig adgangskoder, MitID-oplysninger, personoplysninger eller private beskeder. Respektér grænserne for antal spørgsmål. Ved høj belastning kan du blive bedt om at prøve igen senere.",
    "Ask general questions. Never send passwords, MitID details, personal information or private messages. Respect request limits. When the service is busy, you may be asked to try again later.",
  ]),
];
export const extensionPrivacy = [
  section(["ThetaNet Extension i browseren", "ThetaNet Extension in your browser"], [
    "Udvidelsen gemmer tema, sprog og indstillinger lokalt i Chrome, indtil du ændrer dem, fjerner temaet eller afinstallerer udvidelsen. På thetanet.dk kan du selv overføre et tema til udvidelsen. Hjemmesidens dataeksport omfatter ikke udvidelsens lager.",
    "The extension stores your theme, language and settings locally in Chrome until you change them, remove the theme or uninstall the extension. You can transfer a theme from thetanet.dk to the extension. The website’s data export excludes extension storage.",
  ]),
  section(["Klik og indhold på Theta", "Clicks and content on Theta"], [
    "På app.theta.dk behandler udvidelsen sideelementer, tekst, links og klik lokalt for at tilpasse udseendet, skjule elementer, åbne samtaler i fuld visning og vise domænet ved eksterne links. Den gemmer ingen klik- eller linkhistorik. Den sender ikke automatisk sideindhold, profiler eller beskeder fra Theta til assistenten.",
    "On app.theta.dk, the extension processes page elements, text, links and clicks locally to apply themes, hide elements, open conversations in full view and display external link domains. It keeps no click or link history. It does not automatically send page content, profiles or Theta messages to the assistant.",
  ]),
  section(["Når du sender et spørgsmål til ThetaAssistent", "When you send a question to ThetaAssistent"], [
    "Når du trykker på Send eller Enter, sender udvidelsen dit aktuelle spørgsmål og sprogvalg via HTTPS til assistant.thetanet.dk uden cookies eller tidligere beskeder. ThetaNets server søger i offentlige Theta-vejledninger og bruger selvhostede modeller til at besvare spørgsmålet. Vi sender ikke spørgsmål til eksterne AI-udbydere og bruger dem ikke til modeltræning.",
    "When you press Send or Enter, the extension sends your current question and language choice over HTTPS to assistant.thetanet.dk without cookies or earlier messages. ThetaNet’s server searches public Theta guides and uses self-hosted models to answer. We do not send questions to external AI providers or use them for model training.",
  ]),
  section(["Opbevaring og sikkerhed i chatten", "Chat retention and security"], [
    "Spørgsmål og svar behandles i hukommelsen. Vi gemmer ingen permanent chathistorik. Vælg Ryd eller luk chatten for at fjerne samtalen fra browserens chatvindue. Det stopper ikke en forespørgsel, du allerede har sendt. Serveren bruger din IP-adresse til at levere svaret og begrænse misbrug med midlertidige tællere i hukommelsen. Vi bruger ikke IP-adressen til at bestemme din placering. Undlad personoplysninger, private beskeder, adgangskoder og MitID-oplysninger.",
    "Questions and answers are processed in memory. We keep no permanent chat history. Select Clear or close the chat to remove the conversation from the browser’s chat window. This does not cancel a request already sent. The server uses your IP address to deliver the response and prevent abuse using temporary in-memory counters. We do not use the address to determine your location. Leave out personal information, private messages, passwords and MitID details.",
  ]),
];
export const sitePages = {
  "/": {
    name: ["ThetaNet", "ThetaNet"],
    title: ["ThetaNet – gratis værktøjer til Theta", "ThetaNet – free tools for Theta"],
    description: [
      "Gratis værktøjer til Theta: lav QR-koder, formularer, bannere og billeder, og følg driftsstatus og kodeændringer. Uofficielt projekt uden login.",
      "Free tools for Theta: create QR codes, forms, banners and images, and follow service status and code updates. An unofficial project with no sign-in.",
    ],
    guide: [
      section(["Hvad er ThetaNet?", "What is ThetaNet?"], [
        "ThetaNet er et uofficielt, uafhængigt fællesskabsprojekt for dig, der bruger Theta. Her finder du elleve gratis værktøjer på dansk og engelsk. ThetaNet drives ikke af Os & Data FMBA, som ejer Theta.",
        "ThetaNet is an unofficial, independent community project for people who use Theta. It brings together eleven free tools in Danish and English. ThetaNet is not operated by Os & Data FMBA, the owner of Theta.",
      ]),
      section(["Hvilke værktøjer kan jeg bruge?", "Which tools can I use?"], [
        "Find fællesskaber med ThetaKort, følg oppetid med ThetaStatus, og lav QR-koder, formularer og grupperegler. ThetaDesign laver grafik, ThetaBillede beskærer, slører og komprimerer billeder, og ThetaTema laver farvetemaer til Theta. ThetaKatalog, ThetaRSS og ThetaLog samler værktøjer, feeds og opdateringer.",
        "Find communities with ThetaMap, follow uptime with ThetaStatus, and create QR codes, forms and group rules. ThetaDesign creates graphics, ThetaBillede crops, blurs and compresses images, and ThetaTheme makes colour themes for Theta. ThetaApps, ThetaRSS and ThetaLog bring together tools, feeds and updates.",
      ]),
      section(["Skal jeg oprette en konto?", "Do I need an account?"], [
        "Nej. ThetaNets værktøjer kan bruges uden login. Vi bruger ingen annoncer eller analyseværktøjer. Billeder og design behandles lokalt i din browser; delte formularer og svar gemmes krypteret på serveren. Læs privatlivspolitikken for de enkelte datastrømme.",
        "No. ThetaNet’s tools work without sign-in. We use no advertising or analytics. Images and designs are processed locally in your browser; shared forms and responses are stored encrypted on the server. The privacy policy explains the individual data flows.",
      ]),
    ],
  },
  "/kort": {
    tool: true, index: false,
    name: ["ThetaKort", "ThetaMap"],
    title: ["ThetaKort – find lokale Theta-fællesskaber", "ThetaMap – find local Theta communities"],
    description: [
      "Find lokale Theta-grupper på et Danmarkskort eller i en søgbar liste. Kortet indlæses først, når du vælger det. Et uofficielt værktøj fra ThetaNet.",
      "Find local Theta groups on a map of Denmark or in a searchable list. The map loads only when you choose. An unofficial tool from ThetaNet.",
    ],
    guide: [
      section(["Find grupper i dit område", "Find groups in your area"], [
        "Søg i gruppelisten uden at indlæse et kort. Grupper med præcis placering vises med hel kant, mens en stiplet cirkel kun indeholder grupper med omtrentlige områder. Zoom ind for at adskille nærliggende placeringer.",
        "Search the group list without loading a map. Groups with precise locations have a solid border; a dashed circle contains only groups with approximate areas. Zoom in to separate nearby locations.",
      ]),
      section(["Hvor kommer kortet fra?", "Where does the map come from?"], [
        "Gruppedata hentes af ThetaNets server fra Thetas offentlige API eller en lokal liste. Kortfelter fra OpenStreetMap hentes først efter dit tilvalg. Områdepunkter er omtrentlige og er ikke nødvendigvis mødeadresser.",
        "ThetaNet’s server obtains group data from Theta’s public API or a local list. OpenStreetMap tiles load only after you opt in. Area markers are approximate and do not necessarily indicate meeting addresses.",
      ]),
    ],
  },
  "/status": {
    tool: true,
    name: ["ThetaStatus", "ThetaStatus"],
    title: ["ThetaStatus – er Theta nede? Se driftsstatus", "ThetaStatus – is Theta down? Service status"],
    description: [
      "Se uofficiel driftsstatus for app.theta.dk med oppetid, svartider og registrerede fejl. Følg driftsmeldinger via RSS. Målinger cirka hvert 30. minut.",
      "Check unofficial app.theta.dk service status, uptime, response times and recorded failures. Follow updates with RSS. Checks run about every 30 minutes.",
    ],
    guide: [
      section(["Hvordan måles Thetas driftsstatus?", "How is Theta’s service status measured?"], [
        "ThetaNets server henter forsiden på app.theta.dk cirka hvert 30. minut. HTTP-svar i 200-serien regnes som vellykkede. Oversigten viser historik, svartider og registrerede fejl; den tester ikke login, opslag eller alle funktioner i Theta.",
        "ThetaNet’s server requests the app.theta.dk homepage about every 30 minutes. HTTP responses in the 200 range count as successful. The overview shows history, response times and recorded failures; it does not test sign-in, posts or every Theta feature.",
      ]),
      section(["Uofficielle målinger og RSS", "Unofficial checks and RSS"], [
        "ThetaStatus er ikke Thetas officielle driftsovervågning. Huller i målingerne kan give ukendt status. Med ThetaRSS kan du følge fejl, genoprettelser, langsomme svar eller alle målinger i din egen feedlæser.",
        "ThetaStatus is not Theta’s official monitoring service. Gaps in measurements can result in an unknown status. ThetaRSS lets you follow failures, recoveries, slow responses or all checks in your own feed reader.",
      ]),
    ],
  },
  "/qr": {
    tool: true,
    name: ["ThetaQR", "ThetaQR"],
    title: ["ThetaQR – lav QR-koder til Theta-links", "ThetaQR – create QR codes for Theta links"],
    description: [
      "Lav en gratis QR-kode til en Theta-gruppe eller begivenhed. Indsæt et HTTPS-link fra theta.dk, og hent koden som PNG. Behandles lokalt uden login.",
      "Create a free QR code for a Theta group or event. Paste an HTTPS link from theta.dk and download a PNG. Processed locally with no sign-in.",
    ],
    guide: [
      section(["Sådan laver du en QR-kode", "How to create a QR code"], [
        "Kopiér et delingslink fra Theta, indsæt det i ThetaQR, og hent den færdige QR-kode som PNG. Værktøjet accepterer HTTPS-links til theta.dk og underdomæner som app.theta.dk.",
        "Copy a sharing link from Theta, paste it into ThetaQR and download the finished QR code as a PNG. The tool accepts HTTPS links to theta.dk and subdomains such as app.theta.dk.",
      ]),
      section(["Del gruppen på tryk og skærm", "Share a group in print and on screen"], [
        "Brug QR-koden på en plakat, invitation eller skærm. Koden dannes i browseren, uden at linket sendes til en ekstern QR-tjeneste. Kontrollér selv, at linket virker, inden du deler eller trykker materialet.",
        "Use the QR code on a poster, invitation or screen. It is generated in your browser without sending the link to an external QR service. Check that the link works before sharing or printing the material.",
      ]),
    ],
  },
  "/formularer": {
    tool: true, index: false,
    name: ["ThetaFormularer", "ThetaForms"],
    title: ["ThetaFormularer – formularer og spørgeskemaer", "ThetaForms – forms and surveys"],
    description: [
      "Opret og del formularer og spørgeskemaer uden login. Tilpas spørgsmål, se svar og vælg udløb. Formularer og svar gemmes krypteret hos ThetaNet.",
      "Create and share forms and surveys without sign-in. Customise questions, review responses and choose an expiry. Forms are stored encrypted by ThetaNet.",
    ],
    guide: [
      section(["Opret, del og læs svar", "Create, share and review responses"], [
        "Lav en formular med forskellige spørgsmålstyper, og del deltagerlinket. Dit separate administrationslink giver adgang til svar og indstillinger. Formularer udløber efter den valgte periode på 1–90 dage.",
        "Build a form with different question types and share the participant link. Your separate administration link provides access to responses and settings. Forms expire after the selected period of 1–90 days.",
      ]),
      section(["Beskyt administrationslinket", "Protect the administration link"], [
        "Formularer og svar gemmes krypteret på serveren. Der knyttes ikke automatisk navn eller IP-adresse til svar, men fritekst kan identificere en person. Gem administrationslinket privat, og indsaml kun de oplysninger, du har brug for.",
        "Forms and responses are stored encrypted on the server. Names and IP addresses are not automatically attached to responses, but free text may identify someone. Keep the administration link private and collect only the information you need.",
      ]),
    ],
  },
  "/regler": {
    tool: true,
    name: ["ThetaRegler", "ThetaRules"],
    title: ["ThetaRegler – lav regler til din Theta-gruppe", "ThetaRules – write rules for your Theta group"],
    description: [
      "Lav tydelige grupperegler til Theta. Vælg forslag om respekt, privatliv og spam, tilpas teksten, og kopiér reglerne. Gratis og lokalt i browseren.",
      "Create clear rules for a Theta group. Choose suggestions about respect, privacy and spam, edit the text and copy your rules. Free and browser-based.",
    ],
    guide: [
      section(["En start på gruppens fælles regler", "A starting point for community rules"], [
        "Indtast gruppens navn, vælg relevante forslag, og generér en samlet tekst. Forslagene handler blandt andet om respektfuld debat, relevante opslag, privatliv og kontakt til administratorer.",
        "Enter the group name, select relevant suggestions and generate a combined text. Suggestions cover respectful discussion, relevant posts, privacy and contacting administrators.",
      ]),
      section(["Tilpas reglerne til fællesskabet", "Adapt the rules to your community"], [
        "Redigér den genererede tekst, før du kopierer den til Theta. Gruppereglerne er forslag, ikke officiel politik fra Theta eller juridisk rådgivning. Navn og tekst behandles i din browser.",
        "Edit the generated text before copying it to Theta. The rules are suggestions, not official Theta policy or legal advice. The name and text are processed in your browser.",
      ]),
    ],
  },
  "/design": {
    tool: true,
    name: ["ThetaDesign", "ThetaDesign"],
    title: ["ThetaDesign – bannere og grafik til Theta", "ThetaDesign – banners and graphics for Theta"],
    description: [
      "Design bannere, opslag og begivenhedsbilleder til Theta. Brug skabeloner, tekst, logo og lag, og hent din grafik. Billeder behandles lokalt uden upload.",
      "Design banners, posts and event images for Theta. Use templates, text, logos and layers, then download your graphics. Images stay in your browser.",
    ],
    guide: [
      section(["Grafik i formater til Theta", "Graphics in formats for Theta"], [
        "Start med en skabelon i simpel tilstand, eller brug lag og egne mål i avanceret tilstand. Formaterne omfatter gruppebanner i 3:1, begivenhedsbillede i 2:1, profilbanner i 16:5 og profilbillede i 1:1.",
        "Start with a template in simple mode or use layers and custom dimensions in advanced mode. Formats include a 3:1 group banner, 2:1 event image, 16:5 profile banner and 1:1 profile image.",
      ]),
      section(["Eksport og lokale projektfiler", "Exports and local project files"], [
        "Importér bl.a. HEIC, TIFF, PSD og kamera-RAW lokalt. Hent grafikken som PNG (standard) eller JPG, eller gem en .thetadesign-projektfil til senere redigering. Avanceret tilstand tilbyder også WebP i understøttede browsere. En projektfil indeholder også skjulte lag og ubeskårne billeddele. Se formatbegrænsningerne i værktøjet.",
        "Import formats including HEIC, TIFF, PSD and camera RAW locally. Download graphics as PNG (default) or JPG, or save a .thetadesign project for later editing. Advanced mode also offers WebP in supported browsers. A project file also includes hidden layers and uncropped image areas. See format limitations in the tool.",
      ]),
    ],
  },
  "/billede": {
    tool: true,
    name: ["ThetaBillede", "ThetaBillede"],
    title: ["ThetaBillede – beskær, slør og komprimér billeder", "ThetaBillede – crop, blur and compress images"],
    description: [
      "Beskær, slør og konvertér billeder, bl.a. HEIC, TIFF og kamera-RAW, eller lav en collage. Lokal behandling uden upload. PNG er standardoutput.",
      "Crop, blur and convert images, including HEIC, TIFF and camera RAW, or create a collage. Local processing with no uploads. PNG is the default output.",
    ],
    guide: [
      section(["Gør billeder klar til deling", "Prepare images for sharing"], [
        "Vælg et billede for at beskære, ændre størrelse, sløre og konvertére det. Ud over JPG, PNG og WebP kan du importere bl.a. HEIC, TIFF, PSD og kamera-RAW. Du kan også samle 2–12 billeder i en collage. PNG er standardoutput; se formatbegrænsningerne i værktøjet.",
        "Choose an image to crop, resize, blur and convert it. Alongside JPG, PNG and WebP, you can import formats including HEIC, TIFF, PSD and camera RAW. You can also combine 2–12 images into a collage. PNG is the default output; see format limitations in the tool.",
      ]),
      section(["Billedredigering uden upload", "Image editing without uploads"], [
        "Billeder behandles i browserens hukommelse. Hverken billeder, filnavne eller metadata sendes til serveren. Eksport genkoder billedet uden originalens metadata; kontrollér stadig, at selve billedet kun viser det, du ønsker at dele.",
        "Images are processed in browser memory. Images, filenames and metadata are not sent to the server. Export re-encodes the image without its original metadata; still check that the visible image contains only what you want to share.",
      ]),
    ],
  },
  "/live": {
    tool: true,
    name: ["ThetaLive", "ThetaLive"],
    title: ["ThetaLive - grupper på Theta", "ThetaLive - groups on Theta"],
    description: [
      "Se hvor mange grupper der er på Theta, heraf offentlige, med vækst over tid, milepæle og et estimat over udviklingen. Et uofficielt værktøj fra ThetaNet.",
      "See how many groups Theta has, including public ones, with growth over time, milestones and an estimate of the trend. An unofficial tool from ThetaNet.",
    ],
    guide: [
      section(["Tallene og hvor de kommer fra", "The numbers and where they come from"], [
        "ThetaLive viser antallet af synlige grupper, offentlige grupper og grupper med og uden kortlokation fra Thetas API, samme tal som Grupper-siden bruger. Derudover vises antallet af begivenheder, som alle kan se på Theta, de næste 7 og 30 dage. Serveren henter tallene højst én gang i timen og gemmer de samlede antal én gang i timen. Der gemmes ingen personer, grupper, begivenheder eller indhold.",
        "ThetaLive shows the number of visible groups, public groups and groups with and without a map location from Theta's API, the same figures the Groups page uses. It also shows the number of events everyone can see on Theta over the next 7 and 30 days. The server fetches the counts at most once an hour and stores the totals once an hour. No people, groups, events or content are stored.",
      ]),
      section(["Vækst, milepæle og prognoser", "Growth, milestones and forecasts"], [
        "Historikken starter, når ThetaLive tages i brug, så grafen og væksttallene kun dækker den tid, der er målt. Prognoser bygges på de seneste 14 dage og er et skøn, ikke en garanti.",
        "History starts when ThetaLive goes live, so the graph and growth figures only cover the time measured. Forecasts use the last 14 days and are estimates, not guarantees.",
      ]),
    ],
  },
  "/tema": {
    tool: true, index: false,
    name: ["ThetaTema", "ThetaTheme"],
    title: ["ThetaTema – lav temaer til Theta", "ThetaTheme – make themes for Theta"],
    description: [
      "Lav et sjovt tema til Theta med farver til lys og mørk tilstand. Kontrollér læsbarheden, og hent filen eller send temaet til ThetaNet Extension. Gratis uden login.",
      "Make a fun Theta theme with colours for light and dark mode. Check readability, then download the file or send the theme to the ThetaNet Extension. Free, with no sign-in.",
    ],
    guide: [
      section(["Lav et tema i seks farver", "Make a theme in six colours"], [
        "Vælg et udgangspunkt, eller justér farverne for lys og mørk tilstand. ThetaTema laver knapper, kanter og tonede flader ud fra de seks valg og viser en forhåndsvisning. Kontrollen viser, om tekst og kanter opfylder WCAG AA.",
        "Choose a starting point, or adjust the colours for light and dark mode. ThetaTema creates buttons, borders and tinted surfaces from the six choices and shows a preview. The check shows whether text and borders meet WCAG AA.",
      ]),
      section(["Brug temaet i Theta", "Use the theme in Theta"], [
        "Hent tema-filen som .thetatema.json, eller send temaet til ThetaNet Extension, når den er installeret. Udvidelsen gemmer temaet i din browser og bruger det kun på app.theta.dk. Den er uofficiel og ikke en del af Theta.",
        "Download the theme file as .thetatema.json, or send the theme to the ThetaNet Extension once it is installed. The extension keeps the theme in your browser and uses it only on app.theta.dk. It is unofficial and not part of Theta.",
      ]),
    ],
  },
  "/katalog": {
    tool: true, index: false,
    name: ["ThetaKatalog", "ThetaApps"],
    title: ["ThetaKatalog – værktøjer og integrationer til Theta", "ThetaApps – tools and integrations for Theta"],
    description: [
      "Udforsk robotter, integrationer og hjemmesider til Theta. Søg i ThetaNets uofficielle katalog, og find links til værktøjer fra fællesskabet.",
      "Explore bots, integrations and websites for Theta. Search ThetaNet’s unofficial directory and find links to community tools.",
    ],
    guide: [
      section(["Find værktøjer fra fællesskabet", "Find community tools"], [
        "ThetaKatalog samler links til robotter, integrationer og hjemmesider med relation til Theta. Brug søgning og kategorier til at finde et værktøj, der passer til dit behov.",
        "ThetaApps collects links to bots, integrations and websites related to Theta. Use search and categories to find a tool that fits your needs.",
      ]),
      section(["Eksterne værktøjer har egne vilkår", "External tools have their own terms"], [
        "Kataloget er uofficielt. Når du åbner et eksternt link, besøger du den pågældende udbyders hjemmeside. Læs deres vilkår og privatlivspolitik, inden du deler oplysninger.",
        "The directory is unofficial. Opening an external link takes you to the provider’s website. Read its terms and privacy policy before sharing information.",
      ]),
    ],
  },
  "/rss": {
    tool: true,
    name: ["ThetaRSS", "ThetaRSS"],
    title: ["ThetaRSS – følg Theta med RSS og Atom", "ThetaRSS – follow Theta with RSS and Atom"],
    description: [
      "Følg Thetas driftsstatus, svartider, officielle nyheder, værktøjer og GitHub-opdateringer i din RSS-læser. Vælg feeds til fejl, genoprettelser, målinger, nyheder og kodeændringer.",
      "Follow Theta service status, response times, official news, tools and GitHub updates in your feed reader. Choose feeds for failures, recoveries, checks, news and commits.",
    ],
    guide: [
      section(["Vælg de feeds, du vil følge", "Choose the feeds you want to follow"], [
        "Kopiér et feedlink, og tilføj det i din RSS-læser. ThetaNet tilbyder feeds med driftsforstyrrelser, genoprettelser, svar på mindst tre sekunder, alle målinger og kataloget over værktøjer.",
        "Copy a feed link and add it to your RSS reader. ThetaNet offers feeds for disruptions, recoveries, responses taking at least three seconds, all checks and the tools directory.",
      ]),
      section(["Udviklingen af Theta på GitHub", "Theta development on GitHub"], [
        "Thetas offentlige kodeprojekt har Atom-feeds for udgivelser, tags og commits. De åbnes direkte hos GitHub og kræver en Atom-kompatibel læser. Du kan også læse de seneste kodeændringer i ThetaLog.",
        "Theta’s public repository has Atom feeds for releases, tags and commits. These open directly on GitHub and require an Atom-compatible reader. You can also read recent commits in ThetaLog.",
      ]),
    ],
  },
  "/log": {
    tool: true,
    name: ["ThetaLog", "ThetaLog"],
    title: ["ThetaLog – ændringer i Theta og ThetaNet", "ThetaLog – Theta and ThetaNet changelog"],
    description: [
      "Læs en uofficiel changelog med de seneste kodeændringer fra Thetas GitHub og nyt fra ThetaNet. Søg, filtrér og find Thetas officielle changelog.",
      "Read an unofficial changelog of recent Theta GitHub commits and ThetaNet updates. Search, filter and find Theta’s official changelog.",
    ],
    guide: [
      section(["Hvad viser ThetaLog?", "What does ThetaLog show?"], [
        "ThetaLog samler de seneste 30 commits fra standardgrenen i osogdata/theta og ThetaNets manuelt vedligeholdte ændringshistorik. Du kan filtrere efter kilde og søge lokalt i de viste ændringer. GitHub-titler vises på originalsproget.",
        "ThetaLog combines the latest 30 commits from the default branch of osogdata/theta with ThetaNet’s manually maintained change history. Filter by source and search the displayed changes locally. GitHub titles retain their original language.",
      ]),
      section(["Kodeændringer er ikke altid udgivet", "Commits are not always released"], [
        "En commit er en ændring i kildekoden, ikke en bekræftelse på, at en funktion er tilgængelig i Theta. Brug linket til Thetas officielle changelog for deres egne nyheder. GitHub-data hentes via ThetaNets server højst én gang i timen ved besøg.",
        "A commit is a source code change, not confirmation that a feature is available in Theta. Use the link to Theta’s official changelog for its own news. ThetaNet’s server fetches GitHub data at most once an hour when the page is visited.",
      ]),
    ],
  },
  "/om": {
    name: ["Om ThetaNet", "About ThetaNet"],
    title: ["Om ThetaNet – uofficielle værktøjer til Theta", "About ThetaNet – unofficial tools for Theta"],
    description: [
      "Læs om ThetaNet, et uafhængigt fællesskabsprojekt med elleve gratis værktøjer til Theta på dansk og engelsk. Egen kode er udgivet under MIT-licensen.",
      "Learn about ThetaNet, an independent community project with eleven free tools for Theta in Danish and English. Its own code is released under the MIT license.",
    ],
    guide: [
      section(["Et uafhængigt fællesskabsprojekt", "An independent community project"], [
        "ThetaNet gør det lettere at skabe materiale, dele links og følge udviklingen omkring Theta. Projektet er uofficielt og drives uafhængigt af Os & Data FMBA. Theta og dets varemærker tilhører deres rettighedshavere.",
        "ThetaNet makes it easier to create materials, share links and follow developments around Theta. The project is unofficial and operates independently of Os & Data FMBA. Theta and its trademarks belong to their respective owners.",
      ]),
      section(["Bidrag til projektet", "Contribute to the project"], [
        "ThetaNets egen kode er MIT-licenseret. Du kan bidrage med kode eller foreslå et fællesskab til kortet eller et værktøj til kataloget. Afhængigheder og enkelte eksterne datakilder har deres egne licenser.",
        "ThetaNet’s own code is MIT-licensed. You can contribute code or suggest a community for the map or a tool for the directory. Dependencies and some external data sources have their own licences.",
      ]),
    ],
  },
  "/vilkaar": {
    name: ["Vilkår", "Terms"],
    title: ["Vilkår for brug af ThetaNet", "Terms of use for ThetaNet"],
    description: [
      "Læs vilkårene for ThetaNets gratis værktøjer, dit indhold, eksterne tjenester og tilgængelighed. ThetaNet er et uafhængigt, uofficielt projekt.",
      "Read the terms for ThetaNet’s free tools, your content, external services and availability. ThetaNet is an independent, unofficial project.",
    ],
    guide: [
      section(["Brug værktøjerne med omtanke", "Use the tools responsibly"], [
        "Brug ThetaNet lovligt og med respekt for andres rettigheder. Spam, chikane, vildledning og misbrug er forbudt. Du beholder rettighederne til dit indhold og skal kun dele materiale, du har lov til at dele.",
        "Use ThetaNet lawfully and respect the rights of others. Spam, harassment, deception and abuse are prohibited. You retain the rights to your content and should share only material you are allowed to share.",
      ]),
      ...extensionTerms,
      section(["Tilgængelighed og egne kopier", "Availability and your own copies"], [
        "Gem selv vigtige resultater. ThetaNet garanterer ikke uafbrudt drift eller fejlfri målinger. Eksterne tjenester har egne vilkår. Intet i vilkårene begrænser dine ufravigelige rettigheder.",
        "Save important results yourself. ThetaNet does not guarantee uninterrupted service or error-free measurements. External services have their own terms. Nothing in the terms limits your statutory rights.",
      ]),
    ],
  },
  "/privatliv": {
    name: ["Privatlivspolitik", "Privacy policy"],
    title: ["Privatliv på ThetaNet – data og lokal behandling", "Privacy at ThetaNet – data and local processing"],
    description: [
      "Læs, hvordan ThetaNet behandler data: lokal billedredigering, krypterede formularer, sprogvalg og eksterne tjenester. Ingen annoncer eller analyseværktøjer.",
      "Learn how ThetaNet handles data: local image editing, encrypted forms, language preferences and external services. No advertising or analytics.",
    ],
    guide: [
      section(["Lokal behandling og nødvendige data", "Local processing and necessary data"], [
        "Billeder, design, QR-koder og grupperegler behandles i browseren. Designs, du selv gemmer i ThetaDesign, ligger kun i browserens lager. Temaer i ThetaTema laves i browseren og gemmes kun, når du henter filen eller sender temaet til ThetaNet Extension. Sprog og tema gemmes lokalt som præferencer. Delte formularer og svar gemmes krypteret på serveren og udløber efter den valgte periode. Fritekst kan indeholde personoplysninger. ThetaLive henter gruppetallene på serveren og gemmer kun de samlede antal én gang i timen.",
        "Images, designs, QR codes and group rules are processed in the browser. Designs you save in ThetaDesign stay only in browser storage. ThetaTema themes are made in the browser and kept only when you download the file or send the theme to the ThetaNet Extension. Language and theme are stored locally as preferences. Shared forms and responses are stored encrypted on the server and expire after the chosen period. Free text may contain personal data. ThetaLive fetches the group counts on the server and stores only the totals once an hour.",
      ]),
      ...extensionPrivacy,
      section(["Eksterne tjenester og dine valg", "External services and your choices"], [
        "ThetaNet bruger ingen cookies, annoncer eller analyseværktøjer. Serveren behandler forbindelsesoplysninger for at levere tjenesten og begrænse misbrug. OpenStreetMap indlæses først efter tilvalg; eksterne links besøges, når du åbner dem. Den fulde politik beskriver formål, opbevaring og dine rettigheder.",
        "ThetaNet uses no cookies, advertising or analytics. The server processes connection information to provide the service and prevent abuse. OpenStreetMap loads only after opt-in; external links are visited when you open them. The full policy explains purposes, retention and your rights.",
      ]),
    ],
  },
};

export const languages = ["da", "en"];
export const language = (value) => value === "en" ? "en" : "da";
export const translate = (pair, lang) => pair[lang === "en" ? 1 : 0];
export function localHref(path, lang = "da") {
  const [pathname, hash] = path.split("#");
  return pathname + (lang === "en" ? "?lang=en" : "") + (hash === undefined ? "" : "#" + hash);
}
export function getPage(path, lang = "da") {
  const shared = /^\/formularer\/[a-f0-9]{48}$/.test(path);
  const key = shared ? "/formularer" : path;
  const data = sitePages[key];
  if (!data) return null;
  const locale = language(lang);
  const slug = key === "/" ? "forside" : key.slice(1);
  return {
    path: key, lang: locale, shared, tool: Boolean(data.tool),
    index: !shared && data.index !== false,
    name: translate(data.name, locale),
    title: translate(data.title, locale),
    description: translate(data.description, locale),
    guide: data.guide.map(s => ({ heading: translate(s.heading, locale), text: translate(s.text, locale) })),
    url: siteOrigin + localHref(key, locale),
    image: `${siteOrigin}/social/${slug}-${locale}-${socialVersion}.jpg`,
    imageAlt: translate(["ThetaNet, uofficielle værktøjer til Theta", "ThetaNet, unofficial tools for Theta"], locale) + " · " + translate(data.name, locale),
  };
}

export function structuredData(page) {
  if (!page?.index) return "";
  const organisation = siteOrigin + "/#project";
  const website = siteOrigin + "/#website";
  const webPage = {
    "@type": page.path === "/om" ? "AboutPage" : "WebPage",
    "@id": page.url + "#webpage", url: page.url,
    name: page.title, description: page.description, inLanguage: page.lang,
    isPartOf: { "@id": website },
    publisher: { "@id": organisation },
    primaryImageOfPage: { "@type": "ImageObject", url: page.image, width: 1200, height: 630 },
  };
  const graph = [
    { "@type": "Organization", "@id": organisation, name: "ThetaNet", url: siteOrigin + "/",
      description: translate(sitePages["/"].guide[0].text, page.lang),
      logo: { "@type": "ImageObject", url: siteOrigin + "/icons/logo-512.png", width: 512, height: 512 } },
    { "@type": "WebSite", "@id": website, url: siteOrigin + "/", name: "ThetaNet",
      inLanguage: languages, publisher: { "@id": organisation } },
    webPage,
  ];
  if (page.path !== "/") {
    webPage.breadcrumb = { "@id": page.url + "#breadcrumb" };
    graph.push({ "@type": "BreadcrumbList", "@id": page.url + "#breadcrumb", itemListElement: [
      { "@type": "ListItem", position: 1, name: translate(["Forside", "Home"], page.lang), item: siteOrigin + localHref("/", page.lang) },
      { "@type": "ListItem", position: 2, name: page.name, item: page.url },
    ] });
  }
  if (page.tool) {
    webPage.mainEntity = { "@id": page.url + "#application" };
    graph.push({ "@type": "WebApplication", "@id": page.url + "#application",
      name: page.name, url: page.url, description: page.description,
      applicationCategory: "UtilitiesApplication", operatingSystem: "Web browser",
      inLanguage: languages, isAccessibleForFree: true, publisher: { "@id": organisation } });
  }
  return JSON.stringify({ "@context": "https://schema.org", "@graph": graph })
    .replaceAll("<", "\\u003c").replaceAll(">", "\\u003e").replaceAll("&", "\\u0026");
}
