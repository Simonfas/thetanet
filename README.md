# ThetaNet

En verden af muligheder omkring Theta. Uofficielt projekt med ni værktøjer på dansk og engelsk, uden login, annoncer, cookies eller salg. React, Vite, Node.js og Express. Egen kode er MIT-licenseret. [Theta](https://github.com/osogdata/theta) og dets varemærker tilhører Os & Data FMBA. Logo og illustration er lavet til ThetaNet. Afklar navnebrug med rettighedshaveren før offentlig lancering.

## Webadresser

De offentlige adresser er danske på begge sprog. Sprogskift ændrer kun sidernes indhold.

- Forside: `/` og `/#vaerktoejer`
- Værktøjer: `/kort`, `/status`, `/qr`, `/formularer`, `/regler`, `/design`, `/billede`, `/katalog`, `/rss`
- ThetaBillede: JPG, PNG og WebP behandles lokalt i Canvas. Vælg 2–12 billeder til en collage. Eksport genkoder pixels uden originale metadata. Ingen upload eller automatisk lagring. Bevar `connect-src 'none'` på `/billede` ved udgivelse.
- ThetaRSS: `/api/status/rss` samt `/api/rss/{nedbrud,genoprettet,langsom,maalinger,katalog}`. Tilføj `?lang=en` for engelsk. Driftsfeeds viser op til 50 poster. Eksterne Atom-links åbnes direkte hos GitHub.
- Delte formularer: `/formularer/<id>`. Det private administrationslink har desuden en nøgle efter `#`.
- Information: `/om`, `/vilkaar`, `/privatliv`

Serveren viderestiller gamle adresser med HTTP 308. API-adresserne under `/api/` er uændrede.

## Lokalt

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
- Projektfiler indeholder **også skjulte lag og ubeskårne billeder**. Del kun det eksporterede billede, hvis du vil holde dem private. Projektgrænser: 100 MiB, 500 lag, 100 billeder og 60 megapixel samlet. Browserens hukommelse kan begrænse store projekter yderligere.
- Skrifttyperne Inter, Montserrat, Nunito, Roboto Slab og Playfair Display leveres via Fontsource under SIL Open Font License. Se `public/licenses/`.

## Manuel redigering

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
