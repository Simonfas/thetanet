import React, { useState } from "react";
import { Survey } from "./forms";
import {
  days,
  design,
  definition,
  lists,
  types,
} from "../form-model";
import { download } from "./form-results";

const draft = "theta-form-draft-v1";
function question(type = "text", label = "", options = ["", ""]) {
  return {
    type,
    label,
    options: lists.includes(type) ? options : [],
    rows: ["", ""],
    scale: 5,
    min: type === "slider" ? 0 : "",
    max: type === "slider" ? 100 : "",
    required: true,
    help: "",
  };
}
function templates(t) {
  const feedback = question(
    "text",
    t("Har du andre kommentarer?", "Any other comments?"),
  );
  feedback.required = false;
  return [
    ["", question()],
    [
      t("Tilfredshed", "Satisfaction"),
      question("stars", t("Hvor tilfreds er du?", "How satisfied are you?")),
      feedback,
    ],
    [
      t("Arrangement", "Event"),
      question("yes", t("Deltager du?", "Will you attend?")),
      question("number", t("Hvor mange kommer?", "How many will attend?")),
    ],
    [
      t("Afstemning", "Poll"),
      question(
        "choice",
        t("Hvilken dag passer bedst?", "Which day works best?"),
        [t("Lørdag", "Saturday"), t("Søndag", "Sunday")],
      ),
    ],
    [
      t("Undervisning", "Teaching"),
      question(
        "rating",
        t("Hvor tydelig var undervisningen?", "How clear was the lesson?"),
      ),
      feedback,
    ],
    [
      t("Fejlrapport", "Bug report"),
      question("short", t("Hvad gik galt?", "What went wrong?")),
      question(
        "text",
        t("Hvordan kan vi genskabe fejlen?", "How can we reproduce it?"),
      ),
    ],
    [
      t("Forslagskasse", "Suggestions"),
      question("text", t("Hvad kan vi forbedre?", "What could we improve?")),
    ],
    [
      t("Markedsundersøgelse", "Market research"),
      question("rank", t("Hvad er vigtigst?", "What matters most?"), [
        t("Pris", "Price"),
        t("Kvalitet", "Quality"),
        "Design",
      ]),
      feedback,
    ],
    [
      t("Frivilligtilmelding", "Volunteering"),
      question(
        "multi",
        t("Hvad vil du hjælpe med?", "How would you like to help?"),
        [t("Planlægning", "Planning"), t("Oprydning", "Cleanup")],
      ),
      question("date", t("Hvornår kan du hjælpe?", "When can you help?")),
    ],
  ];
}
function move(items, i, j) {
  const next = items.slice();
  next.splice(j, 0, ...next.splice(i, 1));
  return next;
}
function Options({ items, set, t, label, explain }) {
  return (
    <>
      {items.map((o, i) => (
        <div className="row" key={i}>
          <label>
            {label} {i + 1}
            <input
              required
              maxLength={100}
              value={o}
              onChange={(e) =>
                set(items.map((x, j) => (i === j ? e.target.value : x)))
              }
            />
          </label>
          {explain && (
            <label className="check">
              <input
                type="checkbox"
                checked={explain[i]}
                aria-label={`${label} ${i + 1}: ${t("Kræv fritekst", "Require text")}`}
                onChange={(e) =>
                  set(
                    items,
                    explain.map((x, j) => (j === i ? e.target.checked : x)),
                  )
                }
              />
              {t("Kræv fritekst", "Require text")}
            </label>
          )}
          <button
            type="button"
            disabled={!i}
            aria-label={t("Flyt op", "Move up")}
            onClick={() =>
              set(move(items, i, i - 1), explain && move(explain, i, i - 1))
            }
          >
            ↑
          </button>
          <button
            type="button"
            disabled={items.length <= 2}
            onClick={() =>
              set(
                items.filter((_, j) => j !== i),
                explain?.filter((_, j) => j !== i),
              )
            }
          >
            {t("Fjern", "Remove")}
          </button>
        </div>
      ))}
      {items.length < 10 && (
        <button
          type="button"
          className="secondary"
          onClick={() => set([...items, ""], explain && [...explain, false])}
        >
          + {label}
        </button>
      )}
    </>
  );
}
export default function Editor({ t, request, busy }) {
  const [past, back] = useState([]),
    [future, ahead] = useState([]),
    [f, set] = useState({
      title: "",
      questions: [question()],
      design,
      days: 90,
    });
  const [preview, show] = useState(false),
    [message, say] = useState(""),
    [mobile, narrow] = useState(false);
  const { questions: qs, design: d } = f;
  const change = (patch) => {
    back([...past.slice(-79), f]);
    set({ ...f, ...patch });
    ahead([]);
    say("");
  };
  const style = (patch) => change({ design: { ...d, ...patch } });
  const names = t(
    [
      "Fritekst",
      "Kort tekst",
      "Vælg ét svar",
      "Flervalg",
      "Ja/nej",
      "Vurdering",
      "Stjerner",
      "Emoji",
      "Tal",
      "Skyder",
      "Dato",
      "Tidspunkt",
      "Rangering",
      "Matrix",
    ],
    [
      "Long text",
      "Short text",
      "Single choice",
      "Multiple choice",
      "Yes/no",
      "Rating",
      "Stars",
      "Emoji",
      "Number",
      "Slider",
      "Date",
      "Time",
      "Ranking",
      "Matrix",
    ],
  );
  const invalid = t(
    "Tjek titel, spørgsmål, unikke svarmuligheder og talgrænser.",
    "Check title, questions, unique options and numeric limits.",
  );
  const spec = definition(f);
  const restore = (raw) => {
    const value = definition(JSON.parse(raw));
    if (!value) throw Error();
    change(value);
  };
  const storageError = t(
    "Kontrollér filen eller browserens lokale lager.",
    "Check the file or browser storage.",
  );
  if (preview)
    return (
      <>
        <div className="row">
          <button
            className="secondary"
            onClick={() => {
              show(false);
              say("");
            }}
          >
            {t("Tilbage til editor", "Back to editor")}
          </button>
          <button onClick={() => narrow(!mobile)}>
            {mobile ? t("Fuld bredde", "Full width") : t("Mobil", "Mobile")}
          </button>
        </div>
        <div style={{ maxWidth: mobile ? 375 : "100%", margin: "auto" }}>
          {message ? (
            <h2>{message}</h2>
          ) : (
            <Survey
              data={spec}
              t={t}
              submit={() =>
                say(d.thanks || t("Tak for dit svar!", "Thank you!"))
              }
            />
          )}
        </div>
      </>
    );
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!spec) return say(invalid);
        request("POST", { ...spec, days: f.days });
      }}
    >
      <p>
        {t(
          "Opret uden konto. Undgå personlige og følsomme oplysninger. Du får et deltagerlink og et privat administrationslink.",
          "Create without an account. Avoid personal or sensitive information. You get a participant link and a private admin link.",
        )}
      </p>
      <details>
        <summary>{t("Skabeloner og kladde", "Templates and draft")}</summary>
        <div className="tf-grid">
          {templates(t).map(([title, ...questions], i) => (
            <button
              type="button"
              className="secondary"
              key={i}
              onClick={() => change({ title, questions, design })}
            >
              {title || t("Tom formular", "Blank form")}
            </button>
          ))}
        </div>
        <p>
          {t(
            "Kun titel, spørgsmål og design. En gemt kladde bliver på denne enhed, indtil den slettes. Gem overskriver den forrige kladde.",
            "Title, questions and design only. A saved draft stays on this device until deleted. Saving replaces the previous draft.",
          )}
        </p>
        <div className="row">
          {[
            t("Gem kladde", "Save draft"),
            t("Åbn kladde", "Open draft"),
            t("Slet kladde", "Delete draft"),
            t("Eksportér JSON", "Export JSON"),
          ].map((label, i) => (
            <button
              type="button"
              key={i}
              className="secondary"
              onClick={() => {
                try {
                  if (i === 1) {
                    const raw = localStorage.getItem(draft);
                    if (!raw) throw Error();
                    const saved = definition(JSON.parse(raw), true);
                    if (!saved) throw Error();
                    change(saved);
                    return;
                  }
                  if (i === 2) localStorage.removeItem(draft);
                  else if (i === 0)
                    localStorage.setItem(
                      draft,
                      JSON.stringify({
                        title: f.title,
                        questions: qs,
                        design: d,
                      }),
                    );
                  else if (spec)
                    download("template.json", JSON.stringify(spec, null, 2));
                  else return say(invalid);
                  say(t("Udført", "Done"));
                } catch {
                  say(storageError);
                }
              }}
            >
              {label}
            </button>
          ))}
        </div>
        <label>
          {t("Importér JSON", "Import JSON")}
          <input
            type="file"
            accept=".json"
            onChange={async (e) => {
              const file = e.target.files[0];
              e.target.value = "";
              if (!file) return;
              try {
                if (file.size > 262144) throw Error();
                restore(await file.text());
              } catch {
                say(storageError);
              }
            }}
          />
        </label>
      </details>
      <div className="row">
        <button
          type="button"
          disabled={!past.length}
          onClick={() => {
            set(past.at(-1));
            back(past.slice(0, -1));
            ahead([f, ...future]);
          }}
        >
          {t("↶ Fortryd", "↶ Undo")}
        </button>
        <button
          type="button"
          disabled={!future.length}
          onClick={() => {
            set(future[0]);
            ahead(future.slice(1));
            back([...past, f]);
          }}
        >
          {t("↷ Gentag", "↷ Redo")}
        </button>
      </div>
      <label>
        {t("Titel", "Title")}
        <input
          required
          maxLength={120}
          value={f.title}
          onChange={(e) => change({ title: e.target.value })}
        />
      </label>
      <details>
        <summary>{t("Design og tekster", "Design and text")}</summary>
        {["description", "welcome", "thanks", "banner"].map((k, i) => (
          <label key={k}>
            {
              t(
                ["Beskrivelse", "Velkomst", "Takkebesked", "Overskriftsbanner"],
                [
                  "Description",
                  "Welcome",
                  "Thank-you message",
                  "Heading banner",
                ],
              )[i]
            }
            <input
              maxLength={i === 3 ? 100 : 800}
              value={d[k]}
              onChange={(e) => style({ [k]: e.target.value })}
            />
          </label>
        ))}
        <div className="tf-grid">
          <label>
            {t("Accentfarve", "Accent colour")}
            <input
              type="color"
              value={d.accent}
              onChange={(e) => style({ accent: e.target.value })}
            />
          </label>
          <label>
            {t("Skrifttype", "Font")}
            <select
              value={d.font}
              onChange={(e) => style({ font: e.target.value })}
            >
              {["system-ui", "Georgia", "Verdana", "monospace"].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label>
            Layout
            <select
              value={d.layout}
              onChange={(e) => style({ layout: e.target.value })}
            >
              <option value="normal">Standard</option>
              <option value="compact">{t("Kompakt", "Compact")}</option>
              <option value="step">
                {t("Ét spørgsmål ad gangen", "One at a time")}
              </option>
            </select>
          </label>
        </div>
        {["progress", "numbered"].map((k, i) => (
          <label className="check" key={k}>
            <input
              type="checkbox"
              checked={d[k]}
              onChange={(e) => style({ [k]: e.target.checked })}
            />
            {i
              ? t("Nummerering", "Numbering")
              : t("Statuslinje", "Progress bar")}
          </label>
        ))}
      </details>
      {qs.map((q, i) => {
        const update = (patch) =>
          change({
            questions: qs.map((x, j) => (i === j ? { ...q, ...patch } : x)),
          });
        const reorder = (from, to) => change({ questions: move(qs, from, to) });
        return (
          <section
            className="box"
            key={i}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const n = e.dataTransfer.getData("application/x-theta");
              if (n && qs[n]) reorder(+n, i);
            }}
          >
            <div className="row">
              <strong
                draggable
                onDragStart={(e) =>
                  e.dataTransfer.setData("application/x-theta", String(i))
                }
              >
                ⠿ {t("Spørgsmål", "Question")} {i + 1}
              </strong>
              <button
                type="button"
                disabled={!i}
                aria-label={t("Flyt op", "Move up")}
                onClick={() => reorder(i, i - 1)}
              >
                ↑
              </button>
              <button
                type="button"
                disabled={i === qs.length - 1}
                aria-label={t("Flyt ned", "Move down")}
                onClick={() => reorder(i, i + 1)}
              >
                ↓
              </button>
              <button
                type="button"
                disabled={qs.length >= 15}
                onClick={() =>
                  change({
                    questions: [...qs.slice(0, i + 1), q, ...qs.slice(i + 1)],
                  })
                }
              >
                {t("Duplikér", "Duplicate")}
              </button>
              <button
                type="button"
                className="danger"
                disabled={qs.length === 1}
                onClick={() =>
                  change({ questions: qs.filter((_, j) => j !== i) })
                }
              >
                {t("Fjern", "Remove")}
              </button>
            </div>
            <label>
              {t("Spørgsmålstekst", "Question text")}
              <input
                required
                maxLength={200}
                value={q.label}
                onChange={(e) => update({ label: e.target.value })}
              />
            </label>
            <label>
              {t("Hjælpetekst", "Help text")}
              <input
                maxLength={300}
                value={q.help}
                onChange={(e) => update({ help: e.target.value })}
              />
            </label>
            <div className="tf-grid">
              <label>
                {t("Svartype", "Answer type")}
                <select
                  value={q.type}
                  onChange={(e) =>
                    update({
                      ...question(
                        e.target.value,
                        q.label,
                        q.options.length ? q.options : undefined,
                      ),
                      required: q.required,
                      explain: ["choice", "multi"].includes(e.target.value)
                        ? q.explain
                        : undefined,
                      help: q.help,
                    })
                  }
                >
                  {types.map((s, j) => (
                    <option value={s} key={s}>
                      {names[j]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="check">
                <input
                  type="checkbox"
                  checked={q.required}
                  onChange={(e) => update({ required: e.target.checked })}
                />
                {t("Obligatorisk", "Required")}
              </label>
            </div>
            {lists.includes(q.type) && (
              <Options
                t={t}
                items={q.options}
                explain={
                  ["choice", "multi"].includes(q.type)
                    ? (q.explain ?? q.options.map(() => false))
                    : undefined
                }
                set={(options, explain = q.explain) =>
                  update({ options, explain })
                }
                label={t("Svarmulighed", "Option")}
              />
            )}
            {q.type === "matrix" && (
              <Options
                t={t}
                items={q.rows}
                set={(rows) => update({ rows })}
                label={t("Række", "Row")}
              />
            )}
            {q.type === "rating" && (
              <label>
                {t("Skala", "Scale")}
                <select
                  value={q.scale}
                  onChange={(e) => update({ scale: +e.target.value })}
                >
                  <option>5</option>
                  <option>10</option>
                </select>
              </label>
            )}
            {["number", "slider"].includes(q.type) && (
              <div className="tf-grid">
                {["min", "max"].map((k) => (
                  <label key={k}>
                    {k}
                    <input
                      type="number"
                      required={q.type === "slider"}
                      value={q[k]}
                      onChange={(e) =>
                        update({
                          [k]: e.target.value === "" ? "" : +e.target.value,
                        })
                      }
                    />
                  </label>
                ))}
              </div>
            )}
          </section>
        );
      })}
      <button
        type="button"
        className="secondary"
        disabled={qs.length >= 15}
        onClick={() => change({ questions: [...qs, question()] })}
      >
        + {t("Tilføj spørgsmål", "Add question")} ({qs.length}/15)
      </button>
      <label>
        {t(
          "Automatisk sletning efter oprettelse (dage)",
          "Automatic deletion after creation (days)",
        )}
        <select
          value={f.days}
          onChange={(e) => change({ days: +e.target.value })}
        >
          {days.map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
      </label>
      {message && <p role="status">{message}</p>}
      <div className="row">
        <button
          type="button"
          className="secondary"
          onClick={() => {
            if (!spec) return say(invalid);
            say("");
            show(true);
          }}
        >
          {t("Forhåndsvisning", "Preview")}
        </button>
        <button disabled={busy} className="primary">
          {t("Opret formular", "Create form")}
        </button>
      </div>
    </form>
  );
}
