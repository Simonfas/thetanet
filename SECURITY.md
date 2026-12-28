# Sikker drift af ThetaNet

## Nøgler og lagring

Brug Node 24 LTS og én uprivilegeret proces med egen konto, `umask 077`, private mapper (0700) og filer (0600). Hold `DATA_DIR` og nøgler uden for webrod, projekt og synkroniserede mapper. Brug lokale diske uden symbolske links. Beskyt også PM2-mappen. På Windows skal du selv begrænse NTFS-rettighederne til driftskontoen. Nøglen må aldrig optræde i kommandolinjer, PM2, miljøvariabler eller logs. Angiv kun stien.

* `FORM_KEY_FILE` (påkrævet): absolut sti til en fil med 32 tilfældige binære bytes uden linjeskift. Filen skal ligge uden for datamappen. Brug forskellige nøgler til udvikling og produktion.
* `PREVIOUS_FORM_KEY_FILE` (kun offline): sti til den eksisterende nøgle ved genkryptering af en allerede krypteret kopi. Skal være fjernet ved migrering fra klartekst.
* `DATA_DIR`: mappen med `forms/`, `apps.json`, `communities.json` og `status.json`. Standard er projektets `data/`. Angiv en separat absolut sti i drift.

Ny nøgle på Linux (kun én gang pr. ny installation eller nøgleskift):

```sh
umask 077
mkdir -p "$HOME/.thetanet"
chmod 700 "$HOME/.thetanet"
export FORM_KEY_FILE="$HOME/.thetanet/production.key"
node migrate-forms.js keygen
```

PowerShell til lokal udvikling: opret en privat mappe uden for projektet, sæt fx `$env:FORM_KEY_FILE = "$HOME\.thetanet\local.key"` og kør samme `node`-kommando. Eksisterende nøglefiler overskrives ikke. Ved manglende eller forkert nøgle: stop og gendan den korrekte nøgle fra separat, adgangsbegrænset opbevaring. Uden den kan krypterede svar ikke gendannes.

## Overgang fra klartekst efter godkendelse

1. Afprøv først på en isoleret kopi. Planlæg vedligeholdelsesvindue. Stop skrivninger og den gamle proces. Tag et konsistent, krypteret snapshot af hele datamappen inkl. skjulte filer, og verificér gendannelse. Registrér antallet af formularer uden at logge id'er eller svar. Kontrollér plads til begge kopier. Opret den nye nøgle og sikkerhedskopiér den separat.
2. Sæt stierne nedenfor til de faktiske mapper. Destinationen må ikke eksistere. Kopieringen er offline og starter hverken webserver, eksterne kald eller oprydning.

```sh
export DATA_DIR="$HOME/thetanet-data"
unset PREVIOUS_FORM_KEY_FILE
node migrate-forms.js copy "$HOME/thetanet-data-v1"
```

3. Fortsæt kun ved exitkode 0 og korrekt antal. Værktøjet kopierer de tre kendte offentlige JSON-filer, hvis de findes, og kontrollerer hver formular ved dekryptering og sammenligning. Undersøg øvrige filer manuelt; uventede filer i `forms/` afbryder kopieringen. Ved fejl beholdes kilden, og en delvis destination med `.incomplete` må aldrig bruges. Start forfra med ny destination. Gamle administrationslinks bevares gennem en hash af den oprindelige tilfældige nøgle.
4. Angiv `DATA_DIR` til den nye mappe, behold `FORM_KEY_FILE`, og kontrollér ejer og rettigheder. Kontrollér `pm2`-miljøet før start; opdatér også proceskonfigurationen og den gemte opstart. Før åbning: kontrollér deltager- og administrationsadgang på en syntetisk formular. Før første nye skrivning kan man gå tilbage til den gamle kode og urørte mappe i vedligeholdelsestilstand. Efter nye skrivninger kræves afstemning, så nye svar og sletninger bevares. Den gamle mappe er fortsat følsom klartekst. Isolér den og aftal dokumenteret sletning efter verificeret overgang.

For senere nøgleskift: stop skrivninger, tag snapshot, sæt `PREVIOUS_FORM_KEY_FILE` til den hidtidige nøglesti, `FORM_KEY_FILE` til en ny nøglesti, kør `keygen` og `copy` til en ny mappe, og følg samme kontroller. Fjern `PREVIOUS_FORM_KEY_FILE` fra miljøet bagefter. Bevar nødvendige historiske nøgler adskilt fra deres sikkerhedskopier indtil udløb.

## Kontrolpunkter for drift

- **Adgang og databeskyttelse:** Node `crypto` bruger AES-256-GCM pr. formular med ny 96-bit tilfældig IV ved hver skrivning, 128-bit tag og filnavn/version som autentificerede data. Filer afslører stadig id og størrelse. Serverprocessen har nøglen. Individuelle administrationsnøgler er 192 tilfældige bit; kun SHA-256-hashen gemmes. Udskiftning tilbagekalder det tidligere link. Fragmentet fjernes ved åbning. Gem det private link sikkert før genindlæsning. Browserhistorik, udklipsholder, eksport og browserudvidelser ligger uden for serverens kontrol.
- **Sletning:** Adgang ophører ved udløb. Serveren fjerner udløbne aktive filer ved start og derefter hver time. Kontrollér fejl og restfiler efter nedbrud. Der er ingen automatisk backupfunktion. Fastlæg kort, dokumenteret backupfrist, slet udløbne kopier og aftal databehandlere. Ved gendannelse skal tidligere sletninger, tilbagekaldelser og udløb afstemmes før åbning. Test gendannelse regelmæssigt på isolerede systemer. Filsletning garanterer ikke fysisk overskrivning.
- **Transport og logs:** Caddy alene på 80/443 med automatisk HTTPS. Validér hele Caddy-konfigurationen. Kontrollér certifikat, omdirigering, HSTS, CSP, `no-store` og fravær af åbne CORS-regler. Bind appen til loopback. `TRUST_PROXY=1` kræver én lokal betroet Caddy med direkte klientadgang. Ved ekstra proxy/CDN skal tillidsgrænser vurderes på ny. Slå adgangslogs og debug fra, og kontrollér også fejl- og supportlogs for URL'er, Authorization, IP'er og indhold. Ingen administration via query-parametre.
- **Kapacitet:** Hold øje med RAM, svartider, CPU og disk. API-grænser pr. IP pr. 10 minutter: 600 generelt, 15 oprettelser, 120 kald til individuelle formularer. Tællerne nulstilles ved genstart. JSON-grænse 256 KiB uden komprimerede request-bodies. Lageret læser og skriver hele formularer synkront. Vurder yderligere driftsgrænser før større trafik.
- **Kontrolgrundlag:** OWASP ASVS anvendt som defensiv tjekliste for validering, adgangskontrol, kryptografi, transport, konfiguration, databeskyttelse, logning og fejl. Ingen certificering. Kør `npm ci`, `npm audit`, `npm test` og `npm run build` i isoleret miljø. Kontrollér sprog, temaer, gamle links og netværkskald før frigivelse.
