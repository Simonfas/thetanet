import React, { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import L from "leaflet";
import { focusedClusters } from "./clusters.js";
import "leaflet/dist/leaflet.css";
import { Copy } from "./forms";

export function QR({ t }) {
  const [url, set] = useState("");
  const [png, show] = useState("");
  useEffect(() => {
    let valid = true;
    show("");
    try {
      const u = new URL(url);
      if (
        u.protocol === "https:" &&
        (u.hostname === "theta.dk" || u.hostname.endsWith(".theta.dk")) &&
        !u.username &&
        !u.password
      )
        QRCode.toDataURL(url.trim(), { width: 1024, margin: 4 })
          .then((src) => valid && show(src))
          .catch(() => {});
    } catch {}
    return () => {
      valid = false;
    };
  }, [url]);
  return (
    <>
      <label>
        {t("Indsæt delingslinket fra Theta", "Paste the share link from Theta")}
        <input
          type="url"
          maxLength="1500"
          placeholder="https://app.theta.dk/…"
          value={url}
          onChange={(e) => set(e.target.value)}
        />
      </label>
      {png ? (
        <>
          <img className="preview" width="300" src={png} alt="QR" />
          <a className="primary" download="ThetaQR.png" href={png}>
            {t("Hent QR-kode", "Download QR code")} (PNG)
          </a>
        </>
      ) : (
        url && (
          <p role="alert">
            {t(
              "Brug et gyldigt HTTPS-link til theta.dk.",
              "Use a valid HTTPS link to theta.dk.",
            )}
          </p>
        )
      )}
    </>
  );
}

export function Rules({ t }) {
  const [name, set] = useState("");
  const [selected, toggle] = useState([true, true, true, true, false, false]);
  const [text, edit] = useState("");
  const list = [
    t(
      "Tal respektfuldt til hinanden, også når I er uenige.",
      "Be respectful, even when you disagree.",
    ),
    t(
      "Hold opslag og kommentarer relevante for gruppens emne.",
      "Keep posts and comments relevant to the group.",
    ),
    t(
      "Del kun billeder og oplysninger om andre med deres tilladelse.",
      "Only share photos and information about others with permission.",
    ),
    t(
      "Undgå spam, reklamer og gentagne opslag.",
      "Avoid spam, advertising and duplicate posts.",
    ),
    t(
      "Angiv kilder, når du deler nyheder eller faktuelle påstande.",
      "Include sources when sharing news or factual claims.",
    ),
    t(
      "Kontakt en administrator, hvis du oplever brud på reglerne.",
      "Contact an administrator if you notice a rule violation.",
    ),
  ];
  return (
    <>
      <label>
        {t("Gruppens navn", "Group name")}
        <input value={name} onChange={(e) => set(e.target.value)} />
      </label>
      {list.map((rule, i) => (
        <label className="check" key={i}>
          <input
            type="checkbox"
            checked={selected[i]}
            onChange={() => toggle(selected.map((v, j) => (i === j ? !v : v)))}
          />
          {rule}
        </label>
      ))}
      <button
        className="primary"
        disabled={!selected.some(Boolean)}
        onClick={() =>
          edit(
            (name
              ? t("Regler for ", "Rules for ") + name
              : t("Grupperegler", "Group rules")) +
              "\n\n" +
              list
                .filter((_, i) => selected[i])
                .map((v, i) => `${i + 1}. ${v}`)
                .join("\n"),
          )
        }
      >
        {t("Generér regler", "Generate rules")}
      </button>
      {text && (
        <>
          <label>
            {t("Tilpas reglerne", "Edit the rules")}
            <textarea
              rows="9"
              value={text}
              onChange={(e) => edit(e.target.value)}
            />
          </label>
          <Copy t={t} value={text} />
        </>
      )}
    </>
  );
}

function useFeed(name) {
  const [data, set] = useState();
  useEffect(() => {
    function refresh() {
      fetch("/api/" + name)
        .then((r) => r.json())
        .then((result) =>
          name === "map" && result.local
            ? fetch("/api/communities").then((r) => r.json())
            : result,
        )
        .then(set)
        .catch(() => set(null));
    }
    refresh();
    if (name === "status") {
      const timer = setInterval(refresh, 60000);
      return () => clearInterval(timer);
    }
  }, [name]);
  return data;
}
function Loading({ t, data }) {
  return (
    <p>
      {data === null
        ? t("Kunne ikke hente data.", "Could not load data.")
        : t("Henter …", "Loading …")}
    </p>
  );
}
export function Directory({ t, id, english }) {
  const map = id === "kort";
  const feed = useFeed(map ? "map" : "apps");
  const data = map ? (feed?.groups ?? feed) : feed;
  const [search, filter] = useState("");
  const pendingLink = t(
    "Linket er på vej. Jeg arbejder alene på projektet, så det tager lidt tid at få alle links på plads.",
    "The link is coming. I’m working on this project on my own, so it takes a little time to add all the links.",
  );
  const [listOpen, setListOpen] = useState(false);
  const [category, choose] = useState("");
  const node = useRef();
  const markers = useRef();
  const rows = data?.filter(
    (d) =>
      (!category || d.category === category) &&
      [d.title, d.area, d.description, d.en, map ? "" : d.url]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  function groupLabel(entry) {
    if (!entry.area) return entry.title;
    const type = {
      kommune: t("kommune", "municipality"),
      region: t("region", "region"),
      land: t("land", "country"),
      postnummer: t("postnummer", "postcode"),
    }[entry.areaType];
    return `${entry.title} · ${t("Omtrentligt område", "Approximate area")} (${type}): ${entry.area}`;
  }
  useEffect(() => {
    if (!map) return;
    const view = L.map(node.current, { zoomControl: false }).setView(
      [56.12, 10.6],
      6,
    );
    L.control
      .zoom({
        zoomInTitle: t("Zoom ind", "Zoom in"),
        zoomOutTitle: t("Zoom ud", "Zoom out"),
      })
      .addTo(view);
    view.attributionControl.setPrefix(
      '<a href="https://leafletjs.com/">Leaflet</a>',
    );
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      crossOrigin: "anonymous",
      maxZoom: 19,
      attribution:
        '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(view);
    markers.current = view;
    return () => view.remove();
  }, [map, english]);
  useEffect(() => {
    if (!map) return;
    const view = markers.current;
    const layer = L.layerGroup().addTo(view);
    function choices(group, marker) {
      const content = document.createElement("div");
      content.className = "group-choices";
      const notice = document.createElement("div");
      notice.setAttribute("role", "status");
      if (group.length > 1) {
        const heading = document.createElement("strong");
        heading.textContent = t("Vælg gruppe", "Choose a group");
        content.append(heading);
      }
      for (const entry of group) {
        const title = document.createElement(
          entry.url ? "a" : group.length > 1 ? "button" : "span",
        );
        if (entry.url) {
          title.href = entry.url;
          title.target = "_blank";
          title.rel = "noreferrer";
        } else if (group.length > 1) {
          title.type = "button";
          title.onclick = () => {
            title.after(notice);
            notice.textContent = pendingLink;
            marker.getPopup().update();
            notice.scrollIntoView({ block: "nearest" });
          };
        }
        title.textContent = groupLabel(entry);
        content.append(title);
        if (!entry.url && group.length === 1) {
          notice.textContent = pendingLink;
          content.append(notice);
        }
      }
      return content;
    }
    const select = focusedClusters(
      rows ?? [],
      (item, level) => view.project(item, level),
      (item) => view.latLngToContainerPoint(item),
    );
    const drawn = new Map();
    const container = view.getContainer();
    let focus;
    const aim = (event) => {
      focus = view.mouseEventToContainerPoint(event);
    };
    const pinch = ({ touches }) => {
      if (touches.length === 2)
        focus = view
          .mouseEventToContainerPoint(touches[0])
          .add(view.mouseEventToContainerPoint(touches[1]))
          .divideBy(2);
    };
    const reset = () => {
      focus = undefined;
    };
    function draw() {
      const sizePx = view.getSize();
      const active = new Set(
        select(view.getZoom(), focus ?? sizePx.divideBy(2), sizePx.x, sizePx.y),
      );
      for (const [node, marker] of drawn) {
        if (active.has(node)) continue;
        layer.removeLayer(marker);
        drawn.delete(node);
      }
      for (const node of active) {
        if (drawn.has(node)) continue;
        const { group } = node;
        const item = group[0];
        const count = group.length;
        const size =
          count === 1 ? 21 : Math.max(36, 12 + String(count).length * 9);
        const marker = L.marker([item.lat, item.lng], {
          title:
            count > 1 ? `${count} ${t("grupper", "groups")}` : groupLabel(item),
          icon: L.divIcon({
            className: group.some((entry) => entry.area)
              ? "group-marker area-marker"
              : "group-marker",
            iconSize: [size, size],
            popupAnchor: [0, -size / 2],
            html: count > 1 ? String(count) : "",
          }),
        });
        drawn.set(node, marker);
        marker
          .bindPopup(() => choices(group, marker), { maxHeight: 240 })
          .on("popupopen", ({ popup }) => {
            const close = popup
              .getElement()
              .querySelector(".leaflet-popup-close-button");
            close?.setAttribute("aria-label", t("Luk", "Close"));
            close?.setAttribute("title", t("Luk", "Close"));
          })
          .addTo(layer);
      }
    }
    draw();
    container.addEventListener("wheel", aim, { capture: true, passive: true });
    container.addEventListener("dblclick", aim, true);
    view.on("dragstart", reset);
    container.addEventListener("touchstart", pinch, { passive: true });
    view.on("moveend", draw);
    const close = () => view.closePopup();
    view.on("zoomstart", close);
    return () => {
      view.off("zoomstart", close);
      container.removeEventListener("wheel", aim, true);
      container.removeEventListener("dblclick", aim, true);
      view.off("dragstart", reset);
      container.removeEventListener("touchstart", pinch);
      view.off("moveend", draw);
      layer.remove();
    };
  }, [map, data, search, category, english, pendingLink]);
  return (
    <>
      {data?.length > 0 && (
        <label>
          {t("Søg", "Search")}
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setListOpen(Boolean(e.target.value.trim()));
              filter(e.target.value);
            }}
          />
        </label>
      )}
      {!map && (
        <label>
          {t("Kategori", "Category")}
          <select onChange={(e) => choose(e.target.value)}>
            <option value="">{t("Alle", "All")}</option>
            <option value="bot">{t("Robotter", "Bots")}</option>
            <option value="integration">
              {t("Integrationer", "Integrations")}
            </option>
            <option value="website">{t("Hjemmesider", "Websites")}</option>
          </select>
        </label>
      )}
      {map && (
        <>
          {Array.isArray(feed) && (
            <p>
              {t(
                "Viser den lokale gruppeliste.",
                "Showing the local group list.",
              )}
            </p>
          )}
          <div className="map" ref={node} />
          {rows?.some((entry) => entry.area) && (
            <small>
              {t(
                "En stiplet kant betyder, at mindst én gruppe kun har angivet et område. Markøren viser ikke en mødeadresse.",
                "A dashed border means at least one group specified only an area. The marker does not indicate a meeting address.",
              )}
            </small>
          )}
        </>
      )}
      {!data && <Loading {...{ data, t }} />}
      {rows?.length === 0 && (
        <p>
          {data.length
            ? t("Ingen resultater", "No matches")
            : map
              ? t(
                  "Der er endnu ingen fællesskaber på kortet.",
                  "No communities have been added yet.",
                )
              : t(
                  "Der er endnu ingen opslag i kataloget.",
                  "No apps have been added yet.",
                )}
        </p>
      )}
      {map && rows?.length > 0 && (
        <button
          type="button"
          aria-expanded={listOpen}
          aria-controls="community-list"
          onClick={() => setListOpen(!listOpen)}
        >
          {listOpen
            ? t("Skjul gruppeliste", "Hide group list")
            : t("Vis gruppeliste", "Show group list")}{" "}
          ({rows.length})
        </button>
      )}
      <div id={map ? "community-list" : undefined} hidden={map && !listOpen}>
        {(!map || listOpen) &&
          rows?.map((d, i) => (
            <div className="box" key={map ? d.url || i : i}>
              {d.url ? (
                <a href={d.url} rel="noreferrer" target="_blank">
                  {groupLabel(d)} ↗
                </a>
              ) : map ? (
                <details>
                  <summary>
                    <strong>{d.title}</strong>
                  </summary>
                  <p>{pendingLink}</p>
                </details>
              ) : (
                <strong>{d.title}</strong>
              )}
              {(d.description || (english && d.en)) && (
                <p>{(english && d.en) || d.description}</p>
              )}
            </div>
          ))}
      </div>
    </>
  );
}
import { incidents, day, ok } from "./status";
export function Status({ t, english }) {
  const data = useFeed("status");
  if (!data) return <Loading {...{ data, t }} />;
  const last = data.at(-1);
  const events = incidents(data);
  const lang = english ? "?lang=en" : "";
  const badge = location.origin + "/api/status/badge.svg" + lang;
  const date = (r) =>
    new Date(r.time).toLocaleString(english ? "en-GB" : "da-DK");
  const recent = data.filter((r) => Date.now() - r.time <= 30 * 86400000);
  return (
    <>
      <div className="box">
        <h2>
          {!last || Date.now() - last.time > 35 * 60000
            ? t("Ukendt status", "Unknown status")
            : ok(last)
              ? t("Forsiden svarer normalt", "Homepage responding normally")
              : t("Problemer med at nå forsiden", "Trouble reaching homepage")}
        </h2>
        {last && (
          <p>
            {t("Seneste måling", "Last check")}: {date(last)} ·{" "}
            {last.code ? "HTTP " + last.code : t("Intet svar", "No response")} ·{" "}
            {last.ms} ms
          </p>
        )}
      </div>
      <p>
        {t(
          "Vi tjekker app.theta.dk hvert 30. minut. Målingen dækker kun forsiden og kan påvirkes af forbindelsen fra vores server.",
          "We check app.theta.dk every 30 minutes. Checks cover only the homepage and depend on our server connection.",
        )}
      </p>
      <div className="box">
        <h3>
          {t("Oppetid · vellykkede målinger", "Uptime · successful checks")}
        </h3>
        {data.length > 0 && (
          <p>
            {t("Data siden", "Data since")} {date(data[0])}
          </p>
        )}
        {[7, 30, 90, 365].map((n) => {
          const rows = data.filter((r) => Date.now() - r.time < n * day);
          const count = rows.filter(ok).length;
          return (
            <p key={n}>
              {n} {t("dage", "days")} ·{" "}
              <strong>
                {rows.length
                  ? (count / rows.length).toLocaleString(
                      english ? "en" : "da",
                      { style: "percent", maximumFractionDigits: 2 },
                    )
                  : "—"}
              </strong>{" "}
              ({count}/{rows.length})
            </p>
          );
        })}
        <details>
          <summary>
            {t(
              "Gennemsnitlig svartid pr. time · lokal tid, 30 dage",
              "Hourly average response time · local time, 30 days",
            )}
          </summary>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit,minmax(140px,1fr))",
              gap: 10,
              marginTop: 16,
            }}
          >
            {Array.from({ length: 24 }, (_, h) => {
              const rows = recent.filter(
                (r) => r.code && new Date(r.time).getHours() === h,
              );
              return (
                <span key={h}>
                  <b>{String(h).padStart(2, "0")}:00</b> ·{" "}
                  {rows.length
                    ? Math.round(
                        rows.reduce((a, r) => a + r.ms, 0) / rows.length,
                      ) + " ms"
                    : "—"}
                </span>
              );
            })}
          </div>
        </details>
        <h3>{t("Hændelseshistorik", "Incident history")}</h3>
        <div style={{ maxHeight: 280, overflow: "auto" }}>
          {!events.length &&
            t("Ingen registrerede hændelser.", "No recorded incidents.")}
          {events.map((e) => (
            <p key={e.start}>
              {date({ time: e.start })} –{" "}
              {e.end
                ? date({ time: e.end })
                : e.current
                  ? t("I gang", "Ongoing")
                  : t("Ukendt afslutning", "Unknown end")}{" "}
              · {e.code ? "HTTP " + e.code : t("Intet svar", "No response")}
            </p>
          ))}
        </div>
        <p>
          <a href={"/api/status/rss" + lang}>
            RSS · {t("Driftsforstyrrelser", "Disruptions")}
          </a>
        </p>
        <details>
          <summary>{t("Integrér statusbadge", "Embed status badge")}</summary>
          <p>
            {t(
              "Besøgendes browsere henter badget fra ThetaNet og sender dermed deres IP-adresse.",
              "Visitors’ browsers request the badge from ThetaNet, sharing their IP address.",
            )}
          </p>
          <img src={badge} alt="ThetaStatus" />
          <textarea
            readOnly
            aria-label="HTML"
            rows={4}
            style={{ width: "100%" }}
            onFocus={(e) => e.target.select()}
            value={`<img src="${badge}" alt="ThetaStatus" referrerpolicy="no-referrer">`}
          />
        </details>
      </div>
      {!!recent.length && (
        <>
          <h3>{t("Seneste 30 dage", "Last 30 days")}</h3>
          <p>
            {recent.length}{" "}
            {t(
              "målinger. Grøn viser svar, rød viser fejl.",
              "checks. Green shows successful responses, red shows failures.",
            )}
          </p>
          <div className="bars">
            {recent.slice(-48).map((r) => (
              <span
                key={r.time}
                title={date(r)}
                style={{ background: ok(r) ? "#34b797" : "#d74868" }}
              />
            ))}
          </div>
          <h3>{t("Seneste fejl", "Recent failures")}</h3>
          {recent.every(ok) ? (
            <p>{t("Ingen registrerede fejl.", "No failures recorded.")}</p>
          ) : (
            recent
              .filter((r) => !ok(r))
              .slice(-10)
              .reverse()
              .map((r) => (
                <p key={r.time}>
                  {date(r)} · {r.code || t("Intet svar", "No response")}
                </p>
              ))
          )}
        </>
      )}
    </>
  );
}

export function Legal({ t, id, info }) {
  return (
    <>
      {id === "om" ? (
        <>
          <p>
            {t(
              "ThetaNet er en uofficiel samling af gratis værktøjer til fællesskaber på Theta. Du kan bruge dem uden profil, reklamer eller tredjepartscookies. Vi sælger hverken produkter eller data.",
              "ThetaNet is an unofficial collection of free tools for Theta communities. No account, ads or third-party cookies. We sell neither products nor data.",
            )}
          </p>
          <p>
            {t(
              "ThetaNet drives uafhængigt af Os & Data FMBA, der ejer Theta.",
              "ThetaNet operates independently of Os & Data FMBA, the owner of Theta.",
            )}
          </p>
          <h2>{t("Åben kildekode", "Open source")}</h2>
          <p>
            {t(
              "ThetaNets egen kode er udgivet under MIT-licensen. Du kan bidrage med kode eller foreslå et fællesskab til kortet eller et værktøj til kataloget.",
              "ThetaNet’s own code is released under the MIT license. Contribute code or suggest a community or app for the directory.",
            )}
          </p>
          {info.repo && (
            <p>
              <a href={info.repo}>{t("Se kildekoden", "View source code")} ↗</a>
            </p>
          )}
          <p>
            <a href="https://app.theta.dk/">
              {t("Gå til Theta", "Visit Theta")} ↗
            </a>
          </p>
        </>
      ) : id === "vilkaar" ? (
        <>
          <h2>{t("Brug af ThetaNet", "Using ThetaNet")}</h2>
          <p>
            {t(
              "ThetaNet er et uafhængigt, gratis værktøj. Brug det lovligt og med respekt for andres rettigheder. Spam, chikane, vildledning og misbrug af tjenesten er forbudt. Vi kan fjerne indhold og begrænse misbrug.",
              "ThetaNet is independent and free. Use it lawfully and respect the rights of others. Spam, harassment, deception and abuse are prohibited. We may remove content and restrict abuse.",
            )}
          </p>
          <h2>{t("Dit indhold", "Your content")}</h2>
          <p>
            {t(
              "Du beholder rettighederne til dit indhold. Brug kun materiale, du må dele. Som formularopretter skal du forklare formålet, beskytte administrationslinket og overholde databeskyttelsesreglerne. Indsaml ikke personlige eller følsomme oplysninger.",
              "You retain rights to your content. Only use material you may share. Form creators must explain the purpose, protect the admin link and comply with data protection law. Do not collect personal or sensitive information.",
            )}
          </p>
          <h2>{t("Tilgængelighed og ansvar", "Availability and liability")}</h2>
          <p>
            {t(
              "Gem selv vigtige resultater. Vi garanterer ikke uafbrudt drift eller fejlfri målinger. Eksterne tjenester har egne vilkår. Intet her begrænser dine ufravigelige rettigheder.",
              "Save important results yourself. We cannot guarantee continuous availability or error-free measurements. External services have their own terms. Your statutory rights are unaffected.",
            )}
          </p>
        </>
      ) : (
        <>
          <h2>{t("Data og formål", "Data and purposes")}</h2>
          <p>
            {t(
              "Vi bruger ingen cookies, annoncer eller analyseværktøjer og sælger ingen data. Dit valg af sprog og tema gemmes lokalt i din browser, til du rydder hjemmesidedata. QR-koder, regler og billeder behandles i browseren. ThetaDesign sender ikke billeder eller projekter til serveren. En gemt projektfil indeholder også skjulte lag og de dele af billederne, du har beskåret væk.",
              "We use no cookies, advertising or analytics and sell no data. Your language and theme preferences stay in browser storage until you clear site data. QR codes, rules and images are processed in the browser. ThetaDesign never sends images or projects to the server. Saved project files include hidden layers and cropped-out image areas.",
            )}
          </p>
          <p>
            {t(
              "Serveren behandler din IP-adresse for at levere siden og begrænse misbrug. Tællere for API-kald opbevares i hukommelsen i op til 10 minutter. Grundlaget er vores legitime interesse i sikker drift (GDPR art. 6, stk. 1, litra f).",
              "Our server processes IP addresses to serve pages and prevent abuse. API request counters stay in memory for up to 10 minutes. We rely on our legitimate interest in secure operation (GDPR Art. 6(1)(f)).",
            )}
          </p>
          <h2>{t("ThetaFormularer", "ThetaForms")}</h2>
          <p>
            {t(
              "Formularens indhold, indstillinger og svar gemmes på serveren uden navn eller IP-adresse knyttet til svarene. Fritekst kan identificere dig. Alle med deltagerlinket kan se spørgsmålene, også efter lukning. Administrationslinket giver adgang til at læse, eksportere og slette svar samt ændre indstillinger. Adgangen udløber efter 1–90 dage fra oprettelse. Data slettes inden for den næste time ved normal drift. Kladder gemmes kun på anmodning i browseren. Slet dem i editoren. Eksporterede filer skal du selv beskytte og slette.",
              "Form content, settings and responses are stored on our server without names or IP addresses attached to responses. Free text may identify you. Anyone with the participant link can see questions even after closing. The admin link allows reading, exporting and deleting responses and changing settings. Access expires 1–90 days after creation. Data is deleted within the following hour during normal operation. Drafts are stored in the browser only on request. Delete them in the editor. Protect and delete exported files yourself.",
            )}
          </p>
          <h2>{t("Eksterne tjenester", "External services")}</h2>
          <p>
            {t(
              "Ved automatisk opdatering henter serveren gruppedata fra Theta uden at videresende din IP-adresse eller søgning. Gruppenavne, koordinater og links gemmes i hukommelsen i op til 24 timer. Når du åbner ThetaKort, henter browseren automatisk kortfelter fra OpenStreetMap, som modtager din IP-adresse, browseroplysninger, webstedets domæne og det valgte kortområde. Se ",
              "For automatic updates, the server fetches group data from Theta without forwarding your IP address or search. Group names, coordinates and links are kept in memory for up to 24 hours. Opening ThetaMap automatically loads map tiles from OpenStreetMap, which receives your IP address, browser details, site domain and selected map area. See the ",
            )}
            <a href="https://osmfoundation.org/wiki/Privacy_Policy">
              {t(
                "OpenStreetMaps privatlivspolitik",
                "OpenStreetMap Privacy Policy",
              )}
            </a>
            .
          </p>
          <h2>{t("Dine rettigheder", "Your rights")}</h2>
          <p>
            {t(
              "Du kan bede om indsigt, rettelse, sletning, begrænsning eller dataportabilitet, hvor det gælder, gøre indsigelse og klage til Datatilsynet. Vi kan ikke altid knytte anonyme svar til dig.",
              "You may request access, correction, erasure, restriction or portability where applicable, object to processing and complain to the Danish Data Protection Agency. We may be unable to identify anonymous responses.",
            )}
          </p>
        </>
      )}
      {info.owner && (
        <p>
          {t("Ansvarlig", "Operator")}: {info.owner}
        </p>
      )}
      {info.contact && (
        <p>
          {t("Kontakt", "Contact")}:{" "}
          <a href={"mailto:" + info.contact}>{info.contact}</a>
        </p>
      )}
    </>
  );
}
