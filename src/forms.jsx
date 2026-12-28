import React, { useEffect, useState } from "react";
import QRCode from "qrcode";
import Editor from "./form-editor";
import Results from "./form-results";
import { ask } from "./site-dialog.js";
import {
  accepts,
  blank,
  design,
  kind,
  optionLabel,
  needsText,
} from "../form-model";
import "./forms.css";

export function Copy({ t, value }) {
  const [msg, set] = useState("");
  return (
    <button
      type="button"
      className="secondary"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          set(t("Kopieret", "Copied"));
        } catch {
          set(t("Markér og kopiér manuelt", "Select and copy manually"));
        }
        setTimeout(() => set(""), 2500);
      }}
    >
      {msg || t("Kopiér", "Copy")}
    </button>
  );
}
export function Schedule({ t, value, set }) {
  return (
    <div className="tf-grid">
      {["start", "end"].map((k, i) => {
        const d = new Date(value[k]);
        return (
          <label key={k}>
            {i ? t("Lukker", "Closes") : t("Åbner", "Opens")}
            <input
              type="datetime-local"
              value={
                value[k]
                  ? new Date(+d - d.getTimezoneOffset() * 60000)
                      .toISOString()
                      .slice(0, 16)
                  : ""
              }
              onChange={(e) =>
                set({ ...value, [k]: Date.parse(e.target.value) || 0 })
              }
            />
          </label>
        );
      })}
      <label>
        {t("Maks. svar (1–500)", "Response limit (1–500)")}
        <input
          type="number"
          min="1"
          max="500"
          required
          value={value.cap}
          onChange={(e) =>
            set({ ...value, cap: e.target.value === "" ? "" : +e.target.value })
          }
        />
      </label>
    </div>
  );
}
function Field({ q, t, v, set }) {
  const k = kind(q),
    name = { "aria-label": q.label },
    change = (e) => set(e.target.value);
  const select = (options, val, on, label) => (
    <select aria-label={label} value={val} onChange={(e) => on(e.target.value)}>
      <option value="">{t("Vælg svar", "Choose an answer")}</option>
      {options.map((o, i) => (
        <option key={i} value={o}>
          {k === "yes" ? (i ? t("Nej", "No") : t("Ja", "Yes")) : o}
        </option>
      ))}
    </select>
  );
  if (k === "yes") return select(["yes", "no"], v, set, q.label);
  const pick = (option) =>
    needsText(q, option) ? { option, text: "" } : option;
  const explanation = (answer, update) =>
    answer?.option && (
      <label>
        {answer.option} ·{" "}
        {t("Uddyb dit svar (påkrævet)", "Please explain (required)")}
        <textarea
          required
          maxLength={1000}
          value={answer.text}
          onChange={(e) => update({ ...answer, text: e.target.value })}
        />
      </label>
    );
  if (k === "choice")
    return (
      <>
        {select(q.options, optionLabel(v), (o) => set(pick(o)), q.label)}
        {explanation(v, set)}
      </>
    );
  if (k === "multi") {
    const selected = v || [];
    return q.options.map((o) => {
      const answer = selected.find((x) => optionLabel(x) === o);
      return (
        <React.Fragment key={o}>
          <label className="check">
            <input
              type="checkbox"
              checked={!!answer}
              onChange={(e) =>
                set(
                  e.target.checked
                    ? [...selected, pick(o)]
                    : selected.filter((x) => x !== answer),
                )
              }
            />
            {o}
          </label>
          {explanation(answer, (next) =>
            set(selected.map((x) => (x === answer ? next : x))),
          )}
        </React.Fragment>
      );
    });
  }
  if (k === "matrix" || k === "rank") {
    const rows = k === "matrix" ? q.rows : q.options;
    return rows.map((r, i) => {
      const label = k === "matrix" ? r : `${i + 1}. ${t("plads", "place")}`;
      return (
        <label key={i}>
          {label}
          {select(
            q.options.filter(
              (o) => k === "matrix" || !v.includes(o) || v[i] === o,
            ),
            v[i] || "",
            (x) => {
              const a = rows.map((_, j) => (j === i ? x : v[j] || ""));
              set(a.some(Boolean) ? a : "");
            },
            label,
          )}
        </label>
      );
    });
  }
  if (["stars", "emoji", "rating"].includes(k))
    return (
      <div className="row">
        {Array.from({ length: q.scale || 5 }, (_, i) => (
          <button
            type="button"
            key={i}
            aria-label={`${i + 1} / ${q.scale || 5}`}
            aria-pressed={+v === i + 1}
            className={+v === i + 1 ? "primary" : "secondary"}
            onClick={() => set(String(i + 1))}
          >
            {k === "stars"
              ? i < +v
                ? "★"
                : "☆"
              : k === "emoji"
                ? ["😞", "🙁", "😐", "🙂", "😄"][i]
                : i + 1}
          </button>
        ))}
      </div>
    );
  if (k === "slider")
    return (
      <>
        <input
          {...name}
          type="range"
          min={q.min}
          max={q.max}
          value={v || q.min}
          onChange={change}
          onClick={change}
        />
        <div className="row">
          {q.min} — {q.max}
          <output>{v || t("Intet valgt", "No selection")}</output>
          <button
            type="button"
            className="secondary"
            onClick={() => set(String(q.min))}
          >
            {t("Vælg minimum", "Select minimum")}
          </button>
        </div>
      </>
    );
  if (k === "text")
    return <textarea {...name} value={v} maxLength={1000} onChange={change} />;
  return (
    <input
      {...name}
      type={k === "short" ? "text" : k}
      min={q.min}
      max={q.max}
      step={k === "number" ? "any" : undefined}
      value={v}
      maxLength={200}
      onChange={change}
    />
  );
}
export function Survey({ data, t, submit, busy }) {
  const { questions, title, design: d = design } = data;
  const [a, set] = useState(() => questions.map(() => "")),
    [page, go] = useState(0),
    [check, validate] = useState(false);
  const step = d.layout === "step",
    more = step && page < questions.length - 1;
  const count = a.filter(
    (v, i) => !blank(v) && accepts(questions[i], v),
  ).length;
  return (
    <form
      className={"tf-survey " + d.layout}
      style={{ "--stripe": d.accent, fontFamily: d.font }}
      onSubmit={(e) => {
        e.preventDefault();
        if (
          questions.some((q, i) => (!step || i === page) && !accepts(q, a[i]))
        ) {
          validate(true);
          return;
        }
        if (more) {
          go(page + 1);
          validate(false);
        } else submit(a);
      }}
    >
      {d.banner && <h3 className="box tf-banner">{d.banner}</h3>}
      <h2>{title}</h2>
      <p>{d.description}</p>
      <p>{d.welcome}</p>
      <p>
        {t(
          "Undgå personlige og følsomme oplysninger. Fritekst kan identificere dig.",
          "Avoid personal and sensitive information. Free text can identify you.",
        )}
      </p>
      {d.progress && (
        <label>
          {t("Besvaret", "Answered")} {count}/{a.length}{" "}
          <progress value={count} max={a.length} />
        </label>
      )}
      {questions.map((q, i) =>
        step && i !== page ? null : (
          <fieldset key={i} className="box">
            <legend>
              {d.numbered && `${i + 1}. `}
              {q.label} ·{" "}
              {q.required === false
                ? t("Valgfrit", "Optional")
                : t("Påkrævet", "Required")}
            </legend>
            {q.help && <p>{q.help}</p>}
            <Field
              q={q}
              t={t}
              v={a[i]}
              set={(v) => set(a.map((x, j) => (i === j ? v : x)))}
            />
            {!blank(a[i]) && (
              <button
                type="button"
                onClick={() => set(a.map((x, j) => (i === j ? "" : x)))}
              >
                {t("Ryd svar", "Clear answer")}
              </button>
            )}
            {check && !accepts(q, a[i]) && (
              <p role="alert">
                {t(
                  "Udfyld spørgsmålet med et gyldigt svar.",
                  "Complete the question with a valid answer.",
                )}
              </p>
            )}
          </fieldset>
        ),
      )}
      <div className="row">
        {page > 0 && (
          <button
            type="button"
            className="secondary"
            onClick={() => {
              go(page - 1);
              validate(false);
            }}
          >
            {t("Tilbage", "Back")}
          </button>
        )}
        <button className="primary" disabled={busy}>
          {more ? t("Næste", "Next") : t("Send svar", "Submit")}
        </button>
      </div>
    </form>
  );
}
function Admin({ data, t, request, busy, english, adminKey }) {
  const [settings, set] = useState(data.settings),
    [qr, image] = useState(""),
    [now, tick] = useState(Date.now);
  const share = location.origin + location.pathname;
  useEffect(() => {
    QRCode.toDataURL(share, { width: 240 }).then(image);
    const timer = setInterval(() => tick(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => set(data.settings), [data.settings]);
  const minutes = Math.max(0, Math.ceil((data.expires - now) / 60000));
  const act = (action, extra = {}) =>
    request("POST", { action, revision: data.revision, ...extra });
  return (
    <>
      <aside className="tf-private">
        <h2>{data.title}</h2>
        <p>
          {data.available
            ? t("Åben", "Open")
            : t(
                "Lukket, planlagt eller fuld",
                "Closed, scheduled or full",
              )}{" "}
          · {t("Udløber om", "Expires in")} {Math.floor(minutes / 1440)}{" "}
          {t("dage", "days")} {Math.floor(minutes / 60) % 24} h {minutes % 60}{" "}
          min
        </p>
        <div className="box">
          {[
            [t("Del med deltagere", "Share with participants"), share],
            [
              t(
                "Privat administrationslink – gem det sikkert",
                "Private admin link – save securely",
              ),
              share + "#" + adminKey,
            ],
          ].map(([label, url]) => (
            <div key={url}>
              <label>
                {label}
                <input
                  readOnly
                  autoComplete="off"
                  value={url}
                  onFocus={(e) => e.target.select()}
                />
              </label>
              <Copy t={t} value={url} />
            </div>
          ))}
          <p>{t("Gem det private link nu. Adresselinjen viser kun deltagerlinket. Brug det private link igen efter genindlæsning.",
            "Save the private link now. The address bar only shows the participant link. Reopen the private link after refreshing.")}</p>
          <details>
            <summary>QR · {t("Deltagerlink", "Participant link")}</summary>
            {qr && (
              <a href={qr} download="QR.png">
                <img alt={t("Hent QR-kode", "Download QR code")} src={qr} />
              </a>
            )}
          </details>
        </div>
        <details>
          <summary>{t("Administration", "Administration")}</summary>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              act("settings", { settings });
            }}
          >
            <Schedule t={t} value={settings} set={set} />
            <p>
              {t(
                "Lokale tider inden udløb. En manuel genåbning respekterer tidsplan og svargrænse.",
                "Local times before expiry. Reopening respects the schedule and response limit.",
              )}
            </p>
            <button className="primary" disabled={busy}>
              {t("Gem indstillinger", "Save settings")}
            </button>
          </form>
          <div className="row">
            {[
              [
                data.settings.closed
                  ? t("Genåbn", "Reopen")
                  : t("Luk", "Close"),
                () =>
                  act("settings", {
                    settings: {
                      ...data.settings,
                      closed: !data.settings.closed,
                    },
                  }),
              ],
              [
                t("Opret kopi uden svar", "Create copy without responses"),
                () =>
                  request(
                    "POST",
                    {
                      title: data.title,
                      questions: data.questions,
                      design: data.design,
                    },
                    true,
                  ),
              ],
              [t("Udskift nøgle", "Replace key"), () => act("rotate")],
              [t("Ryd alle svar", "Clear responses"), () => act("clear")],
              [
                t("Slet formular og svar", "Delete form and responses"),
                () => request("DELETE"),
              ],
            ].map(([label, fn], i) => (
              <button
                disabled={busy}
                className={i > 1 ? "danger" : "secondary"}
                key={i}
                onClick={async () => {
                  if (
                    !i ||
                    (await ask(
                      label +
                        "? " +
                        (i === 2
                          ? t(
                              "Det gamle link stopper straks med at virke.",
                              "The old link will stop working immediately.",
                            )
                          : ""),
                    ))
                  )
                    fn();
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </details>
        <button
          className="secondary"
          disabled={busy}
          onClick={() => request("GET")}
        >
          {t("Opdater", "Refresh")}
        </button>
      </aside>
      <Results {...{ data, t, english, busy, act }} />
    </>
  );
}
export default function Forms({ t, english }) {
  const [data, load] = useState(null),
    [error, fail] = useState(false),
    [busy, wait] = useState(false),
    [done, finish] = useState(false);
  const [id, setId] = useState(location.pathname.split("/")[2]);
  const [key, setKey] = useState(() => id ? location.hash.slice(1) : "");
  const [created, setCreated] = useState(false);
  async function request(method, body, copy = false, target = id, secret = key) {
    wait(true);
    fail(false);
    try {
      const create = !target || copy;
      if (!create && secret && !/^[a-f0-9]{48}$/.test(secret)) throw Error();
      const r = await fetch("/api/forms" + (create ? "" : "/" + target), {
        method,
        cache: "no-store",
        redirect: "error",
        referrerPolicy: "no-referrer",
        headers: {
          "Content-Type": "application/json",
          ...(!create && secret ? { Authorization: "Bearer " + secret } : {}),
        },
        body: JSON.stringify(body),
      });
      if (!r.ok) throw Error();
      if (method === "GET") load(await r.json());
      else if (create) {
        const f = await r.json();
        history.pushState(null, "", "/formularer/" + f.id);
        load(null);
        setId(f.id);
        setKey(f.key);
        setCreated(true);
        await request("GET", undefined, false, f.id, f.key);
      } else if (body?.action) {
        const f = await r.json();
        if (f.key) setKey(f.key);
        await request("GET", undefined, false, target, f.key || secret);
      } else finish(true);
    } catch {
      fail(true);
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    if (id) {
      if (location.hash) history.replaceState(null, "", location.pathname);
      request("GET");
    }
    const reload = () => location.reload();
    const restore = e => { if (e.persisted) reload(); };
    window.addEventListener("pageshow", restore);
    window.addEventListener("popstate", reload);
    window.addEventListener("hashchange", reload);
    return () => {
      window.removeEventListener("pageshow", restore);
      window.removeEventListener("popstate", reload);
      window.removeEventListener("hashchange", reload);
    };
  }, []);
  const props = { data, t, english, busy, request };
  return (
    <div className="tf">
      {error && (
        <p role="alert">
          {t(
            "Handlingen mislykkedes. Tjek link, tidsplan og grænser. Brug det private link for at åbne administrationen igen.",
            "Action failed. Check link, schedule and limits. Use the private link to reopen administration.",
          )}
        </p>
      )}
      {error && created && !data && (
        <label>{t("Gem det private link før du prøver igen", "Save the private link before retrying")}
          <input readOnly autoComplete="off" value={location.origin + location.pathname + "#" + key}
            onFocus={e => e.target.select()} />
        </label>
      )}
      {done ? (
        <h2>
          {key
            ? t("Formularen er slettet.", "Form deleted.")
            : data.design?.thanks || t("Tak for dit svar!", "Thank you!")}
        </h2>
      ) : !id ? (
        <Editor {...props} />
      ) : !data ? (
        !error && t("Henter …", "Loading …")
      ) : (
        <>
          <p className="tf-private">
            {t("Udløber", "Expires")}{" "}
            {new Date(data.expires).toLocaleString(english ? "en-GB" : "da-DK")}
          </p>
          {data.answers ? (
            <Admin {...props} adminKey={key} />
          ) : data.available ? (
            <Survey
              {...props}
              submit={(answers) => request("POST", { answers })}
            />
          ) : (
            t(
              "Formularen modtager ikke svar lige nu.",
              "This form is not accepting responses right now.",
            )
          )}
        </>
      )}
    </div>
  );
}
