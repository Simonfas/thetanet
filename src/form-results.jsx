import React, { useEffect, useRef, useState } from "react";
import { blank, kind, optionLabel } from "../form-model";
import { ask } from "./site-dialog.js";

const optionText = (x) =>
  typeof x === "string" ? x : `${x.option}: ${x.text}`;

export function download(name, content) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    content instanceof Blob
      ? content
      : new Blob([content], {
          type: name.endsWith(".json")
            ? "application/json"
            : "text/csv;charset=utf-8",
        }),
  );
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
function csvCell(value) {
  const s = String(value);
  return `"${/^\s*[=+@\-]|^[\t\r\n]/.test(s) ? "'" : ""}${s.replaceAll('"', '""')}"`;
}
function Chart({ labels, counts, title, pie, t, format, total }) {
  const ref = useRef();
  const sum = counts.reduce((a, b) => a + b, 0);
  const lines = labels.map(
    (s, i) => `${s}: ${counts[i]} (${format((counts[i] * 100) / total)} %)`,
  );
  useEffect(() => {
    const c = ref.current.getContext("2d");
    c.fillStyle = "#fff";
    c.fillRect(0, 0, 960, ref.current.height);
    c.fillStyle = "#211936";
    c.font = "bold 24px sans-serif";
    c.fillText(title, 22, 38, 910);
    c.font = "22px sans-serif";
    let start = -Math.PI / 2;
    counts.forEach((n, i) => {
      const y = 70 + i * 48;
      c.fillStyle = `hsl(${(255 + i * 137) % 360} 62% 40%)`;
      if (pie) {
        const end = start + (2 * Math.PI * n) / sum;
        c.beginPath();
        c.moveTo(185, 235);
        c.arc(185, 235, 150, start, end);
        c.closePath();
        c.fill();
        start = end;
        c.fillRect(370, y, 20, 20);
      } else c.fillRect(460, y, (470 * n) / total, 24);
      c.fillStyle = "#211936";
      c.fillText(lines[i], pie ? 405 : 20, y + 19, pie ? 530 : 420);
    });
  });
  return (
    <>
      <canvas
        ref={ref}
        width="960"
        height={Math.max(pie ? 420 : 0, 80 + 48 * labels.length)}
        aria-label={title}
      />
      {lines.map((s, i) => (
        <div key={i}>{s}</div>
      ))}
      <button
        className="secondary"
        onClick={() =>
          ref.current.toBlob((blob) => download("chart.png", blob))
        }
      >
        {t("Hent PNG", "Download PNG")}
      </button>
    </>
  );
}
function Summary({ q, values, t, pie, format, display }) {
  const k = kind(q),
    filled = values.filter((x) => !blank(x)),
    n = filled.length;
  const numeric = ["number", "slider", "emoji", "stars", "rating"].includes(k);
  const nums = numeric ? filled.map(Number).sort((a, b) => a - b) : [];
  const explanations = q.explain ? filled.flat().filter((x) => x?.option) : [];
  const groups =
    k === "matrix"
      ? q.rows.map((r, i) => [r, filled.map((x) => x[i])])
      : [
          [
            k === "rank" ? t("Førsteplads", "First place") : "",
            k === "rank" ? filled.map((x) => x[0]) : filled,
          ],
        ];
  return (
    <section className="box">
      <h3>{q.label}</h3>
      <p>
        {t("Besvaret", "Answered")}: {n} · {t("Ubesvaret", "Skipped")}:{" "}
        {values.length - n}
      </p>
      {!!n && numeric && (
        <p>
          {t("Gennemsnit", "Mean")}:{" "}
          {format(nums.reduce((s, x) => s + x / n, 0))} · Median:{" "}
          {format(
            nums[Math.floor(n / 2)] / 2 + nums[Math.floor((n - 1) / 2)] / 2,
          )}
        </p>
      )}
      {!!n &&
        groups.map(([label, group], i) => {
          const keys = q.options.length
            ? q.options
            : k === "yes"
              ? ["yes", "no"]
              : Array.from(new Set(group)).sort(
                  numeric ? (a, b) => a - b : undefined,
                );
          if (["text", "short"].includes(k))
            return (
              <details key={i}>
                <summary>{t("Vis svar", "Show responses")}</summary>
                {group.map((x, j) => (
                  <p key={j}>{display(q, x)}</p>
                ))}
              </details>
            );
          const counts = keys.map(
            (x) =>
              group.filter((v) =>
                Array.isArray(v)
                  ? v.some((item) => optionLabel(item) === x)
                  : optionLabel(v) === x,
              ).length,
          );
          const most = keys.filter(
            (_, idx) => counts[idx] === Math.max(...counts),
          );
          return (
            <div key={i}>
              {label && <h4>{label}</h4>}
              {most.length < keys.length && (
                <p>
                  {t("Hyppigste svar", "Most frequent")}:{" "}
                  {most.map((x) => display(q, x)).join(", ")}
                </p>
              )}
              {keys.length > 15 ? (
                <details>
                  <summary>{t("Vis fordeling", "Show distribution")}</summary>
                  {keys.map((x, j) => (
                    <p key={j}>
                      {display(q, x)}: {counts[j]} (
                      {format((100 * counts[j]) / n)} %)
                    </p>
                  ))}
                </details>
              ) : (
                <Chart
                  labels={keys.map((x) => display(q, x))}
                  title={[q.label, label].filter(Boolean).join(" · ")}
                  counts={counts}
                  total={n}
                  pie={pie && k !== "multi"}
                  t={t}
                  format={format}
                />
              )}
            </div>
          );
        })}
      {!!explanations.length && (
        <details>
          <summary>
            {t("Uddybninger", "Explanations")} ({explanations.length})
          </summary>
          {explanations.map((x, i) => (
            <p key={i}>
              <strong>{x.option}: </strong>
              {x.text}
            </p>
          ))}
        </details>
      )}
    </section>
  );
}
export default function Results({ data, t, english, busy, act }) {
  const { questions: qs, answers } = data;
  const [view, tab] = useState(0),
    [filter, choose] = useState(""),
    [query, search] = useState(""),
    [page, go] = useState(0),
    [pie, toggle] = useState(false);
  const format = new Intl.NumberFormat(english ? "en-GB" : "da-DK", {
    maximumFractionDigits: 2,
  }).format;
  function display(q, v) {
    if (blank(v)) return "";
    if (typeof v === "string" && kind(q) !== "yes") return v;
    switch (kind(q)) {
      case "choice":
        return optionText(v);
      case "yes":
        return v === "yes" ? t("Ja", "Yes") : t("Nej", "No");
      case "matrix":
        return v.map((s, i) => `${q.rows[i]}: ${s}`).join("; ");
      case "rank":
        return v.map((s, i) => `${i + 1}. ${s}`).join("; ");
      case "multi":
        return v.map(optionText).join("; ");
      default:
        return v;
    }
  }
  const rows = answers
    .map((a, index) => ({
      a,
      index,
      cells: a.map((x, i) => display(qs[i], x)),
    }))
    .filter(({ cells }) =>
      cells.some(
        (s, j) =>
          (filter === "" || +filter === j) &&
          s.toLowerCase().includes(query.toLowerCase()),
      ),
    );
  const p = Math.min(page, rows.length - 1),
    row = rows[p];
  const labels = qs.map((q) => q.label);
  const csv = () =>
    download(
      "responses.csv",
      "\ufeff" +
        [labels, ...rows.map((r) => r.cells)]
          .map((a) => a.map(csvCell).join(";"))
          .join("\r\n"),
    );
  return (
    <div className="tf-results">
      <h2>
        {data.title} · {t("Besvarelser", "Responses")} ({rows.length}/
        {answers.length})
      </h2>
      <div className="tf-private">
        <div className="tf-grid">
          <label>
            {t("Filtrér efter spørgsmål", "Filter by question")}
            <select
              value={filter}
              onChange={(e) => {
                choose(e.target.value);
                go(0);
              }}
            >
              <option value="">{t("Alle", "All")}</option>
              {labels.map((s, i) => (
                <option key={i} value={i}>
                  {s}
                </option>
              ))}
            </select>
          </label>
          <label>
            {t("Søg i svar", "Search responses")}
            <input
              type="search"
              value={query}
              onChange={(e) => {
                search(e.target.value);
                go(0);
              }}
            />
          </label>
        </div>
        <div className="row">
          {t(
            ["Oversigt", "Individuelle svar", "Tabel"],
            ["Summary", "Individual responses", "Table"],
          ).map((s, i) => (
            <button
              key={i}
              aria-pressed={i === view}
              className={i === view ? "primary" : "secondary"}
              onClick={() => tab(i)}
            >
              {s}
            </button>
          ))}
        </div>
        <p>
          {t(
            "CSV og JSON indeholder alle filtrerede svar. Udskriv den viste rapport uden sidehoveder og sidefødder for at udelade linket.",
            "CSV and JSON include all filtered responses. Print the current report without headers and footers to omit the URL.",
          )}
        </p>
        <div className="row">
          <button className="secondary" onClick={csv}>
            CSV
          </button>
          <button
            className="secondary"
            onClick={() =>
              download(
                "responses.json",
                JSON.stringify(
                  { questions: qs, answers: rows.map((r) => r.a) },
                  null,
                  2,
                ),
              )
            }
          >
            JSON
          </button>
          <button
            className="secondary"
            onClick={() => {
              const url = location.href;
              history.replaceState(null, "", location.pathname);
              try {
                window.print();
              } finally {
                history.replaceState(null, "", url);
              }
            }}
          >
            {t("Udskriv / Gem PDF", "Print / Save PDF")}
          </button>
        </div>
      </div>
      {!row ? (
        <p>{t("Ingen besvarelser", "No responses")}</p>
      ) : view === 0 ? (
        <>
          <label className="check tf-private">
            <input
              type="checkbox"
              checked={pie}
              onChange={(e) => toggle(e.target.checked)}
            />
            {t(
              "Cirkeldiagrammer (undtagen flervalg)",
              "Pie charts (except multiple choice)",
            )}
          </label>
          {qs.map((q, i) => (
            <Summary
              key={i}
              {...{ q, t, pie, format, display }}
              values={rows.map((r) => r.a[i])}
            />
          ))}
        </>
      ) : view === 1 ? (
        <section className="box">
          <div className="row">
            <button disabled={!p} onClick={() => go(p - 1)}>
              {t("Forrige", "Previous")}
            </button>
            {p + 1}/{rows.length}
            <button disabled={p === rows.length - 1} onClick={() => go(p + 1)}>
              {t("Næste", "Next")}
            </button>
          </div>
          {labels.map((s, i) => (
            <p key={i}>
              <strong>{s}</strong>
              <br />
              {row.cells[i] || "—"}
            </p>
          ))}
          <button
            className="danger"
            disabled={busy}
            onClick={async () => {
              if (
                await ask(
                  t(
                    "Slet denne besvarelse permanent?",
                    "Delete this response permanently?",
                  ),
                )
              )
                act("remove", { index: row.index });
            }}
          >
            {t("Slet besvarelse", "Delete response")}
          </button>
        </section>
      ) : (
        <div className="tf-table">
          <table>
            <thead>
              <tr>
                {labels.map((s, i) => (
                  <th key={i}>{s}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.index}>
                  {r.cells.map((s, i) => (
                    <td key={i}>{s || "—"}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
