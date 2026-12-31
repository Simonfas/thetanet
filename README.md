# ThetaNet

En verden af muligheder omkring Theta. Uofficielt projekt med elleve værktøjer på dansk og engelsk, uden login, annoncer, cookies eller salg. React, Vite, Node.js og Express. Egen kode er MIT-licenseret. [Theta](https://github.com/osogdata/theta) og dets varemærker tilhører Os & Data FMBA. Logo og illustration er lavet til ThetaNet. Afklar navnebrug med rettighedshaveren før offentlig lancering.

## Webadresser

De offentlige stinavne er danske på begge sprog. Dansk bruger den almindelige adresse; `?lang=en` giver en direkte engelsk version med engelsk HTML og metadata. `?lang=da` vælger udtrykkeligt dansk. Sprogskift bevarer den aktuelle visning og opdaterer adressen uden genindlæsning.

- Forside: `/` og `/#vaerktoejer`
- Værktøjer: `/kort`, `/status`, `/qr`, `/formularer`, `/regler`, `/design`, `/billede`, `/tema`, `/katalog`, `/rss`, `/log`
- ThetaBillede og ThetaDesign: fælles lokal billedimport med Canvas og ImageMagick/LibRaw i WebAssembly. PNG er standardoutput. ThetaBillede kan samle 2–12 billeder til en collage. Eksport genkoder pixels uden originale metadata. Ingen upload eller automatisk lagring. Bevar `connect-src 'none'` på `/billede`, `/design` og billeddekoderens worker ved udgivelse.
- ThetaRSS: `/api/status/rss` samt `/api/rss/{nedbrud,genoprettet,langsom,maalinger,katalog,nyheder}`. `nyheder` henter officielle Theta-nyheder fra `/api/v1/theta-news` højst én gang i timen og viser ikke forfatternavne.
- ThetaLog: `/api/log` samler GitHub-commits og produktionsversioner fra `/api/v1/meta`. Alle kilder hentes automatisk ved opstart og derefter hver time, uanset besøg. Kun version, build, commit og byggedato gemmes i `data/theta-meta.json`. Datoen for en produktionsversion er tidspunktet, ThetaNet første gang så den. Tilføj `?lang=en` for engelsk. Driftsfeeds viser op til 50 poster. Eksterne Atom-links åbnes direkte hos GitHub.
- Delte formularer: `/formularer/<id>`. Det private administrationslink har desuden en nøgle efter `#`.
- Information: `/om`, `/vilkaar`, `/privatliv`

Serveren viderestiller gamle adresser med HTTP 308. API-adresserne under `/api/` er uændrede.

## SEO, linkforhåndsvisninger og LLM-søgning

- `seo-content.js` er fælles kilde til sidetitler, meta descriptions, synlige beskrivelser, sproglinks og genererede oversigter. Opdatér begge sprog, når funktioner ændres. Der bruges ingen eksterne SEO-, analyse- eller oversættelsestjenester.
- `seo.js` leverer sidetilpasset HTML fra Node-serveren: overskrift, tekst og links findes **før JavaScript**. React tilføjer værktøjerne og viser de samme vejledningstekster. Forsiden forudgenereres også i `dist/index.html`. Vite-devserveren bruger samme renderer; en ren statisk SPA-host eller `vite preview` erstatter ikke produktionsserverens siderendering.
- Metadata omfatter canonical, gensidige `hreflang`-links (`da`, `en`, `x-default`), Open Graph, X/Twitter-kort, billedmål og alt-tekst. Kun den kanoniske adresse og sproget indgår, aldrig brugerens søgninger, andre query-parametre eller formular-id'er.
- JSON-LD beskriver ThetaNet som projekt, website, side, brødkrummer og relevante webværktøjer. Ingen opdigtede anmeldelser eller officielle tilknytninger. Serveren tillader netop sidens JSON-LD via en CSP-hash; øvrig scriptpolitik og lokale editorers netværksblokering bevares.
- `/robots.txt` tillader offentlige sider for almindelige søge- og AI-søgecrawlere og udelukker API'er og delte formularstier. Eksisterende `noindex` for kort, katalog og formularer bevares. Disse sider indgår ikke i sitemap eller LLM-oversigter. Robots-regler og `noindex` er ikke adgangskontrol.
- `/sitemap.xml` indeholder de indekserbare sider på begge sprog, med korrekte kanoniske adresser og uden konstruerede opdateringsdatoer. `/index.html` og afsluttende skråstreger viderestilles.
- `/llms.txt`, `/llms.en.txt`, `/llms-full.txt` og `/llms-full.en.txt` giver korte og udvidede tekstoversigter med kildelinks. `llms.txt` er en supplerende, endnu ikke universelt understøttet konvention; almindelig HTML, crawlbarhed og kildeindhold er stadig afgørende for søge- og LLM-tjenester.

### Delingsbilleder

`npm run build` genererer billeder og søgefiler lokalt med Sharp før Vite. Brug `npm run seo:assets` til kun at opdatere disse filer. Generatoren er `scripts/generate-seo.mjs`.

- **1200 × 630 JPG**: 14 sider × 2 sprog. Eksempel: `/social/log-da-v1.jpg`. Disse billeder bruges automatisk i Open Graph og X/Twitter og kan bruges til bl.a. Facebook, LinkedIn, chat og linkdeling.
- **1080 × 1080 JPG**: `/social/thetanet-square-da-v1.jpg` og `-en-v1.jpg` til kvadratiske opslag, fx Instagram.
- **1080 × 1920 JPG**: `/social/thetanet-story-da-v1.jpg` og `-en-v1.jpg` til Stories og andre lodrette opslag. De skal uploades manuelt til mediet; et link vælger ikke automatisk et Story-billede.
- `/social/images.json` angiver alle filnavne, sprog, mål og alt-tekster. Logo, favicon og Apple-touch-ikon findes under `/icons/`. Billederne bygger på projektets eksisterende logo, uden persondata eller eksterne billeder.
- Opdatér `socialVersion` i `seo-content.js`, når eksisterende delingsbilleder ændres, så nye billedadresser kan bryde sociale mediers cache.

### Udgivelse og verifikation

Kør `npm ci --include=dev`, `npm run build`, `npm test` og genstart Node/PM2. Medtag `seo.js`, `seo-content.js`, `src/thetanet-log.js`, `vite.config.js`, `scripts/`, de opdaterede pakke-/låsefiler og de øvrige eksisterende serverfiler. Synkronisér kildeudgivelsen i `Kildekode/`, inklusive de genererede offentlige aktiver, men aldrig driftsdata eller nøgler.

Canonical og sitemap bruger `https://thetanet.dk`, ikke den indgående Host-header. Ved en bevidst domæneflytning skal `siteOrigin` ændres og projektet bygges igen. Efter udgivelse:

1. Kontrollér `curl https://thetanet.dk/design` og `curl 'https://thetanet.dk/design?lang=en'`: titel, beskrivelse, indhold, canonical og JSON-LD skal være i HTML-responsen.
2. Indsend `https://thetanet.dk/sitemap.xml` i Google Search Console og Bing Webmaster Tools fra domæneejerens konti.
3. Kontrollér repræsentative links med platformenes preview-/inspektionsværktøjer. De kan cache gamle forhåndsvisninger; bed om genindlæsning efter udgivelse.
4. Verificér strukturerede data og faktiske søgeresultater efter crawl. Indeksering, rangering og optagelse i AI-svar bestemmes af de enkelte tjenester, ikke af metadata alene.

## Lokalt

### Lokal billedimport / Local image import

- **Input:** 3FR, ARW, AVIF, BMP, CR2, CR3, CRW, DCR, DNG, ERF, GIF, HEIC, HEIF, ICNS, ICO, IIQ, J2K, JFIF, JP2, JPE, JPEG, JPF, JPG, JXL, KDC, MOS, MRW, NEF, ORF, PCD, PCX, PEF, PNG, PPM, PSB, PSD, RAF, RAW, RW2, TGA, TIF, TIFF, WEBP og XCF.
- **Begrænsninger:** EPS, PS, ODG, PUB og XPS er endnu ikke implementeret; browserløsningen indeholder ikke Ghostscript, en XPS-renderer eller en kontorpakke. Disse formater vises ikke som understøttede i filvælgeren. RAW afhænger af LibRaws kameraunderstøttelse; `.raw` betyder kamera-RAW, ikke udokumenterede rå pixeldata. ICNS kræver et indlejret PNG/JP2-billede. Animationer/flersidede billeder bruger første billede/side. PSD/PSB bruger det gemte samlede billede; XCF-lag samles til ét billede. Import bevarer ikke redigerbare lag. Højst 32 MiB pr. fil; ThetaBillede bevarer grænsen på 24 MP/8192 px pr. side, ThetaDesign nedskalerer til 10 MP/4096 px.
- **Limitations:** EPS, PS, ODG, PUB and XPS are not implemented yet. Camera support depends on LibRaw. `.raw` means camera RAW, not arbitrary pixel data. ICNS needs an embedded PNG/JP2 image. Animations/multipage files use the first frame/page. PSD/PSB use their saved composite; XCF layers are merged. Editable layers are not preserved. Files are limited to 32 MiB, with the size limits above.
- **Dataflow / Data flow:** Filen læses i hukommelsen på enheden. Ved behov hentes en statisk worker fra eget domæne (ca. 21 MB før HTTP-komprimering); WASM ligger i JavaScript-filen og kræver ingen `fetch`. Workeren har `connect-src 'none'` og kun den nødvendige `wasm-unsafe-eval`-tilladelse. Der sendes ingen filnavne, metadata eller billeddata til serveren. Workeren afsluttes efter hver konvertering eller efter 90 sekunder. Ingen CDN, telemetri eller permanent lagring af importerede filer. / Files are decoded in device memory. The same-origin static worker contains its WASM bytes, cannot make network connections, and is terminated after conversion or a 90-second timeout. No file data is uploaded or persisted automatically.
- **Licenser / Licenses:** `npm run build` medtager bibliotekets LICENSE og samlede NOTICE i `/licenses/image-decoder.txt`. Egen kode er fortsat MIT; bibliotekernes licenser og kildehenvisninger fremgår af denne fil. / The build includes the decoder's licenses and source references.

Brug en understøttet Node.js LTS (anbefalet 24) med npm. Se [sikker drift og migrering](SECURITY.md) **før** opgradering. Serveren kræver en separat nøglefil. Ved ny lokal installation på Linux/macOS:

```sh
umask 077
mkdir -p "$HOME/.thetanet"
export FORM_KEY_FILE="$HOME/.thetanet/local.key"
node migrate-forms.js keygen # kun første gang
npm ci
npm run build
npm test
npm start
```

Åbn http://127.0.0.1:3050. Byg igen efter ændringer i `src/` eller `public/`. Serveren opretter `data/` ved første start. Del kun det offentlige projekt med kildekode, `package-lock.json` og licens. Undlad altid driftsdata, nøgler, miljøfiler og logfiler. Udgiv projektet fra et offentligt Git-repository og angiv URL'en med `REPO_URL`.

## Linux VPS med PM2

Kør som en separat bruger uden root-rettigheder. Eksemplet forudsætter Node.js, npm, PM2 (`npm install -g pm2`) og Caddy. Kør fra projektmappen. Erstat eksempelværdierne, og sæt dataansvarlig, kontakt og offentligt kodelink, før du går live.

```sh
umask 077
mkdir -p "$HOME/thetanet-data"
export DATA_DIR="$HOME/thetanet-data"
export FORM_KEY_FILE="$HOME/.thetanet/production.key"
# Opret eller gendan nøglen og migrér eksisterende data som beskrevet i SECURITY.md før start.
export OWNER="Navn og adresse på dataansvarlig"
export CONTACT="kontakt@example.org"
export REPO_URL="https://github.com/dit-navn/thetanet"
export TRUST_PROXY=1
npm ci --include=dev
npm run build
npm test
pm2 start ecosystem.config.cjs
pm2 save
pm2 startup
```

Kør den systemkommando, som `pm2 startup` viser. Kontrollér med `pm2 status` og `curl http://127.0.0.1:3050/api/status`. Ved opdatering: `npm ci --include=dev`, `npm run build`, `npm test`, `pm2 restart thetanet --update-env`, `pm2 save`. Behold samme miljøvariabler. `PORT` kan ændre standardporten 3050.

### ThetaNet.dk med eksisterende Caddy

Konfigurationen forudsætter, at Caddy og PM2 kører direkte på samme VPS. Sæt A-poster for `thetanet.dk` og `www.thetanet.dk` til VPS'ens offentlige IPv4-adresse. Brug kun AAAA-poster, hvis IPv6 også peger på Caddy. Åbn TCP 80 og 443. Port 3050 skal kun være lokal. Hvis du har ændret `PORT`, skal porten også rettes i `deploy/thetanet.caddy`.

Tjek om domænerne allerede er konfigureret, og undgå dobbelte definitioner. Kopiér filen fra projektmappen:

```sh
sudo install -m 0644 deploy/thetanet.caddy /etc/caddy/thetanet.caddy
sudoedit /etc/caddy/Caddyfile
```

Tilføj denne linje uden for de eksisterende blokke, medmindre filen allerede indlæses via et andet `import`:

```caddy
import /etc/caddy/thetanet.caddy
```

Validér den samlede konfiguration og genindlæs kun ved succes. Caddy henter automatisk certifikater. `www` viderestilles til hoveddomænet med samme sti og forespørgsel.

```sh
sudo caddy validate --config /etc/caddy/Caddyfile && sudo systemctl reload caddy
curl -I https://thetanet.dk/
curl -I https://www.thetanet.dk/status
curl -fsS https://thetanet.dk/api/status
```

Forvent 200, derefter 301 til `https://thetanet.dk/status`, og til sidst JSON. Aktivér kun `TRUST_PROXY=1` med en lokal betroet proxy, som overskriver klientens videresendte IP-header. Servér aldrig hele projektmappen eller datamappen som webrod. Undlad adgangslogs med IP-adresser, formularlinks, Authorization-headere eller indhold. Tjek også hostingudbyderens logning.

Brug **én PM2-proces** pr. datamappe. Filer udskiftes atomisk på lokal disk. Formularfiler krypteres. Offentligt katalog, kort og status er fortsat JSON i klartekst. Overvåg lagerplads og misbrug. Aftal sletning af backupdata og tilpas privatlivspolitik og vilkår til faktisk drift, behandlingsgrundlag, databehandlere og eventuelle overførsler inden offentliggørelse.

## ThetaDesign

**Designpakke** viser mobil- og computersimulering samt tre farvesynsfiltre, der kun påvirker visningen. Generér et monogram med farver og typografi ud fra navn og slogan. Hent alle syv PNG-formater og farvekoder/skriftnavne i ZIP. Kontrollér placeringen af egne lag efter formatskift.

CSV: UTF-8, komma, semikolon eller tabulator, op til 100 datarækker og 1 MiB. Brug `title` og `sub` eller indsæt `{{navn}}` i et tekstlag og angiv kolonnen `navn`. ZIP indeholder nummererede PNG-filer (maks. 128 MiB samlet). CSV behandles i browseren.

Åbn `/design`. **Simpel** giver ti skabeloner, fem skrifttyper og hurtig tilpasning af tekst, logo og baggrund. **Avanceret** åbner det samme design med lag, former, QR, billedfiltre og eget format (100–4096 px pr. side).

Nye designs starter som gruppebanner (1800 × 600). Gruppebanner (3:1), begivenhed (2:1), profilbanner (16:5) og profilbillede (1:1) følger Thetas billedforhold. Pixelmålene og formaterne til opslag og historier er forslag.

- Træk for at flytte, og brug hjørnegrebet til at skalere. Vælg flere lag med afkrydsningsfelter eller Shift-klik. Gruppér dem for at flytte dem samlet. Brug Lag til at vælge elementer bag andre.
- Ctrl/Cmd + Z, Y, C, V, D og S: fortryd, gentag, kopiér, indsæt, duplikér og gem projekt. Brug piletaster til at flytte og Delete til at slette.
- Vælg **Hent billede** for PNG eller JPG. Avanceret giver også WebP i understøttede browsere og 2×/3× op til 20 megapixel og 8192 px pr. side. Vælg **Projekt** for at gemme eller åbne `.thetadesign`. Ingen automatisk lagring. Gem inden du forlader editoren.
- Editorens billedbehandling foregår lokalt med Canvas. Ingen upload eller eksterne billedlinks. Brug produktionsserveren, som sætter `connect-src 'none'` på `/design`. Programfiler og skrifttyper leveres fra egen server. PNG, JPG og WebP indlæses som pixels uden originale filmetadata (maks. 32 MiB pr. fil, nedskaleres til højst 10 megapixel og 4096 px pr. side).
- **Mine kreationer** (knap **Gem** og **Mine kreationer**): Gemmes kun når brugeren selv vælger Gem. Designs ligger i `localStorage` under nøglen `thetadesign-projects`, kun i den pågældende browser, og sendes aldrig til serveren. Der er højst 50 designs, og hver gemmes som projektdata med skjulte lag og ubeskårne billeder. Brugeren kan åbne, omdøbe, overskrive med det aktuelle design og slette. Der gemmes ingen automatisk kopi. Kodestedet er `src/design/library.js`.
- **Download data** (`/privatliv`): laver en JSON-fil med alt, ThetaNet har gemt i `localStorage` i brugerens browser (sprog, tema, `thetadesign-projects` og formularkladder). Filen laves lokalt uden netværkskald. Kodestedet er `src/local-data.js`. Serverdata indgår ikke.
- Projektfiler indeholder **også skjulte lag og ubeskårne billeder**. Del kun det eksporterede billede, hvis du vil holde dem private. Projektgrænser: 100 MiB, 500 lag, 100 billeder og 60 megapixel samlet. Browserens hukommelse kan begrænse store projekter yderligere.
- Skrifttyperne Inter, Montserrat, Nunito, Roboto Slab og Playfair Display leveres via Fontsource under SIL Open Font License. Se `public/licenses/`.

## ThetaLive

**ThetaLive** (`/live`) viser antallet af grupper på Theta, samme tal som Grupper-siden bruger: `https://app.theta.dk/api/v1/group-count`, og heraf offentlige via `?public=true`. Serveren henter tallene automatisk ved opstart og derefter hver time, uanset besøg; `/api/live/groups` svarer med de gemte tal. Ud over gruppetallene bruges `group-count`'s `withoutLocation` (synlige og offentlige grupper uden kortlokation). Begivenheder hentes fra `https://app.theta.dk/api/v1/events?from=…&to=…&limit=100` med cursor-sideinddeling, højst 10 sider, og tælles for de næste 7 og 30 dage. Er grænsen nået, vises tallet som minimum (`≥`). Kun begivenheder, Theta viser anonymt, tælles; private begivenheder og deltagerlister hentes ikke. En fejl i begivenhedsopslaget skjuler kun begivenhedstallene, ikke gruppetallene. Der gemmes kun samlede antal i `data/live.json`: gruppetal, uden-lokation-tal og begivenhedstal (næste 7/30 dage og om tallet er et minimum). Ingen personer, grupper, begivenhedsnavne, IP-adresser eller browseroplysninger gemmes. Prognoser bygges på de seneste 14 dage og vises først efter mindst tre dages målinger. Kodestedet er `theta-live.js`, `src/live-model.js` og `src/ThetaLive.jsx`; tests ligger i `test/theta-live.test.js`, `test/theta-live-events.test.js` og `test/live-model.test.js`.

## ThetaTema og ThetaNet Extension

**ThetaTema** (`/tema`) laver et tema til Theta med seks farver for lys og mørk tilstand. Siden udleder Thetas temavariabler (`--background`, `--surface`, `--primary`, `--accent`, `--border` m.fl.) og kontrollerer tekst (4,5:1) og kanter (3:1). Temaet laves, vises og gemmes kun i browseren. Det hentes som `.thetatema.json`, kan åbnes igen, eller sendes med `window.postMessage` til udvidelsen. Kodestedet er `src/tema-model.js` og `src/ThetaTema.jsx`; tests ligger i `test/tema-model.test.js`.

**[ThetaNet Extension](https://github.com/Simonfas/thetanet-extension)** bygges med `npm run build` i udvidelsens eget projekt. Tema og indstillinger gemmes lokalt i browseren. I versioner med ThetaAssistent sendes hvert indsendt spørgsmål og sprogvalget til `https://assistant.thetanet.dk` uden cookies. Installér [ThetaNet Extension fra Chrome Web Store](https://chromewebstore.google.com/detail/thetanet-extension/lfmnmjbdkcndidadlkekafglkpjbpldm) for at bruge temaet på app.theta.dk. Serverruten for `/tema` ligger i `app.js`, og siden er beskrevet i `seo-content.js`.

## Manuel redigering

### ThetaLog

`/log` viser en uofficiel tidslinje med kildefilter og lokal søgning samt link til [Thetas officielle changelog](https://app.theta.dk/om/nyheder/changelog).

- `/api/log` henter ved besøg de seneste 30 commits fra standardgrenen i `osogdata/theta` via `https://api.github.com/repos/osogdata/theta/commits?per_page=30`. Højst ét forsøg i timen pr. serverproces, 12 sekunders timeout og højst 1 MiB svar. Ingen token nødvendig; GitHubs offentlige rate limit gælder.
- Serveren videresender ingen besøgsoplysninger. Kun første linje af commit-beskeden (maks. 300 tegn), dato, commit-id og konstrueret GitHub-link beholdes i hukommelsen i op til 24 timer. Ingen forfatternavne, e-mails, avatarer eller fulde beskeder gemmes. Ved fejl markeres et cachet resultat som forældet; efter 24 timer vises en fejltilstand i stedet. ThetaNets lokale historik er stadig tilgængelig.
- GitHub-titler beholdes på originalsproget. Kodeændringer er ikke bekræftede udgivelser. Ingen automatisk oversættelse eller kontakt fra browseren til GitHub.
- Vedligehold ThetaNets egne dokumenterede ændringer i `src/thetanet-log.js`, nyeste først, med stabilt id, faktisk dato (`YYYY-MM-DD`), dansk/engelsk titel og ændringspunkter. Historikken starter 28. december 2026; tidligere udgivelsesdatoer er ikke rekonstrueret. Byg igen efter ændringer.
- Medtag `theta-log.js` ved drift, og opdatér samme filer i `Kildekode/` ved udgivelse.

### Lokale opslag

Redigér filerne som UTF-8 i `DATA_DIR` (standard `data/`). De indeholder hver en JSON-liste, oprindeligt `[]`. Erstat eksempeldata med virkelige opslag, som må offentliggøres. Gem gyldig JSON; serveren læser filen ved næste forespørgsel. Genstart er unødvendig.

`communities.json`: Brug `"url": ""` indtil gruppen har et HTTPS-link. Med `"lat": null, "lng": null` vises gruppen kun i søgelisten. Grupper med samme koordinater deler en markør.

Flere grupper kan dele én placering. Tilføj nye grupper i byens `groups`-liste. Enkeltgrupper kan stadig stå direkte i filen.

```json
{
  "lat": 55.592,
  "lng": 12.672,
  "groups": [
    {"title": "Dragør", "url": ""},
    {"title": "Dragør Nyt", "url": ""}
  ]
}
```

Tallet i en cirkel viser antal grupper efter filtrering. Klik for at se listen, eller zoom ind for at adskille nærliggende placeringer.

```json
[
  {
    "title": "Eksempel i Aarhus",
    "lat": 56.16,
    "lng": 10.2,
    "url": "https://app.theta.dk/",
    "description": "Et lokalt fællesskab.",
    "en": "A local community."
  }
]
```

`apps.json` (kategori: `bot`, `integration` eller `website`):

```json
[
  {
    "title": "Eksempel",
    "category": "website",
    "url": "https://example.org/",
    "description": "Kort beskrivelse.",
    "en": "Short description."
  }
]
```

De rå filer er uden for `dist/`. API, kort, katalog og delte formularer får `X-Robots-Tag: noindex, nofollow`. Dette er en anmodning til søgemaskiner. Alle kan læse de viste kort- og katalogfelter via API'et. Gem ingen private oplysninger her.

## Drift og privatliv

- **ThetaFormularer**: Formularer i `forms/` udløber efter 1, 7, 14, 30, 60 eller 90 dage fra oprettelse (standard 90). Oprydning ved opstart og hver time. Maks. 15 spørgsmål, 500 svar eller ca. 4 mio. tegn pr. formular. Administrationsnøglen ligger i linkets fragment og sendes i Authorization-headeren ved administration. Beskyt linket som en adgangskode. Svar gemmes uden IP eller profil; fritekst kan identificere afsenderen. Ingen garanti for én besvarelse pr. person.
  - Editor: 14 spørgsmålstyper. Rangering og matrix kræver alle placeringer/rækker, hvis de besvares. Skabelon-JSON og den frivillige lokale kladde indeholder titel, spørgsmål og design. Slet kladden i editoren, især på delte enheder. Udløb på serveren sletter ikke lokale kopier.
  - Enkeltvalg og flervalg: Markér »Kræv fritekst« ved fx »Andet«. Hvert markeret valg kræver sin egen uddybning på højst 1.000 tegn, når det vælges. Fravalg fjerner teksten. Diagrammer tæller svarmuligheden; uddybninger kan læses separat og følger med i eksporten.
  - Administration: Tidsplanen vises i lokal tid og styrer kun modtagelse af svar. Genåbning tilsidesætter ikke tidsplan, kapacitet eller udløb. En kopi får nye links, standardgrænser og ingen svar. Gem straks det nye link ved nøgleskift. QR-koden indeholder kun deltagerlinket.
  - Rapport: Søgning filtrerer statistik og eksport. Flervalg viser andele blandt dem, der svarede, og kan overstige 100 % samlet. Rangering viser førstepladser. PDF gemmes via udskrivning. CSV er til regneark; JSON bevarer rå værdier. Beskyt og slet selv downloads.
  - Medtag `form-model.js` sammen med `app.js` ved drift. Ældre formularer uden type eller indstillinger læses som obligatorisk fritekst/enkeltvalg med standardgrænser.
- **ThetaStatus**: HTTP GET af `https://app.theta.dk/` med højst fem HTTPS-omdirigeringer inden for `app.theta.dk` og `theta.dk` og 15 sekunders timeout hvert 30. minut. `status.json` beskæres til 365 dage ved hver måling. Oppetid er andelen af 2xx-svar blandt gennemførte målinger i perioden. Svartider omfatter HTTP-svar i de sidste 30 dage. Fejl samles til første succes; huller over 35 minutter giver ukendt afslutning. `/api/status/rss` viser de 50 nyeste hændelser. `/api/status/badge.svg` kan indlejres eksternt (besøgendes IP sendes til ThetaNet; brug `referrerpolicy="no-referrer"`). Tilføj `?lang=en` for engelsk.
- **ThetaKort**: `/api/map` henter ved besøg højst én gang i timen pr. serverproces gruppedata fra `https://app.theta.dk/api/v1/group-points` og `/api/v1/groups?hasLocation=true&hasPoint=false`. Serveren videresender ingen brugeroplysninger. Navn, koordinater, område og link opbevares i hukommelsen i højst 24 timer. Ved fejl i områdelisten vises kun grupper med kortpunkt. Ved fejl i kortpunkterne bruges seneste resultat eller `data/communities.json`. Afklar genbrug med Theta før offentlig drift. Skift tilbage til den lokale liste med `MAP_SOURCE=local pm2 restart thetanet --update-env` på Linux, eller sæt `MAP_SOURCE` til `local` i serverens miljø og genstart. Brug `theta` for automatisk hentning igen. Leaflet henter kortfelter fra OpenStreetMap efter aktivt tilvalg. Overhold [korttjenestens vilkår](https://operations.osmfoundation.org/policies/tiles/). Skift udbyder eller host kortfelter selv ved større trafik.
  - Medtag `theta-map.js` og `theta-locations.json` ved drift. Stedtabellen er hentet fra [Theta / Os & Data](https://github.com/osogdata/theta/blob/main/next-app/lib/data/locations.json) ([AGPL-3.0](https://github.com/osogdata/theta/blob/main/LICENSE)), baseret på DAWA/Dataforsyningen. Områdepunkter er omtrentlige. Grupper med eget kortpunkt har forrang.
- **ThetaQR, ThetaRegler og ThetaDesign** kører lokalt i browseren. QR accepterer HTTPS-links til theta.dk og underdomæner.

Afhængigheder har egne licenser, herunder Inter (OFL), Leaflet (BSD-2-Clause), Lucide (ISC/MIT) og OpenStreetMap-data (ODbL). Bevar tilhørende licenstekster ved distribution.
