import React, { useEffect, useRef, useState } from "react";
import {
  Undo2,
  Redo2,
  Download,
  LockKeyhole,
  ImagePlus,
  Trash2,
  Copy,
  Eye,
  EyeOff,
  Lock,
  Unlock,
  ArrowUp,
  ArrowDown,
  Save,
  FolderOpen,
  RotateCcw,
  Plus,
  Minus,
  Type,
  QrCode,
  Shapes,
  Layers,
  Settings2,
} from "lucide-react";
import QRCode from "qrcode";
import "@fontsource-variable/montserrat";
import "@fontsource-variable/nunito";
import "@fontsource-variable/playfair-display";
import "@fontsource-variable/roboto-slab";
import {
  themes,
  fonts,
  formats,
  initial,
  theme,
  place,
  resize,
  uid,
  layer,
  pixels,
  saveFile,
  project,
  openProject,
  clamp,
  types,
} from "./model";
import { paint } from "./draw";
import * as library from "./library";
import { ask, notify } from "../site-dialog.js";
import { stamp } from "../stamp.js";
import Stage from "./Stage";
import "./studio.css";
import { imageAccept, imageError } from "../image-formats.js";
import ImageFormats from "../ImageFormats.jsx";

function IconButton({ icon: I, label, ...props }) {
  return (
    <button aria-label={label} title={label} {...props}>
      <I size={17} />
    </button>
  );
}
function Picker({ onFile, children, project = false }) {
  const input = useRef();
  return (
    <>
      <button className="secondary" onClick={() => input.current.click()}>
        {children}
      </button>
      <input
        hidden
        ref={input}
        type="file"
        accept={project ? ".thetadesign" : imageAccept}
        onChange={(e) => {
          const f = e.target.files[0];
          e.target.value = "";
          if (f) onFile(f);
        }}
      />
    </>
  );
}
function Range({ label, value, min = 0, max = 100, step = 1, onChange }) {
  const [draft, setDraft] = useState(null);
  function apply(raw) {
    if (raw === "" || !Number.isFinite(+raw)) return;
    const n = clamp(+raw, min, max);
    const snapped = Number((min + Math.round((n - min) / step) * step).toFixed(2));
    if (snapped !== Number(value.toFixed(2))) onChange(snapped);
  }
  return (
    <div className="slider">
      <span>{label}</span>
      <input type="number" aria-label={label} min={min} max={max} step={step}
        value={draft ?? Number(value.toFixed(2))}
        onChange={e => {
          const raw = e.target.value;
          setDraft(raw);
          if (+raw >= min && +raw <= max) apply(raw);
        }}
        onBlur={e => { apply(e.target.value); setDraft(null); }}
        onKeyDown={e => {
          if (e.key === "Enter") { e.preventDefault(); e.currentTarget.blur(); }
        }}
      />
      <input
        type="range"
        aria-label={label}
        style={{
          "--progress": `${clamp((value - min) / (max - min), 0, 1) * 100}%`,
        }}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(+e.target.value)}
      />
    </div>
  );
}
function Color({ label, value, onChange }) {
  return (
    <label className="swatch">
      <input
        type="color"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      {label}
    </label>
  );
}
function Font({ value, onChange, t }) {
  return (
    <select
      aria-label={t("Skrifttype", "Font")}
      value={value}
      onChange={(e) => onChange(+e.target.value)}
    >
      {fonts.map((f, i) => (
        <option style={{ fontFamily: `${f} Variable` }} key={f} value={i}>
          {f}
        </option>
      ))}
    </select>
  );
}
function Tile({ d, i, t, english, apply }) {
  const ref = useRef();
  useEffect(() => {
    const sample = theme(initial(t), i);
    sample.layers[0].text = "ThetaNet";
    sample.layers[1].text = "Design";
    paint(ref.current, sample, 0.2);
  }, [i, english]);
  return (
    <button className={d.theme === i ? "chosen" : ""} onClick={apply}>
      <canvas ref={ref} />
      {themes[i][english ? 1 : 0]}
    </button>
  );
}
function Dimensions({ d, t, commit, advanced }) {
  const [custom, set] = useState(false);
  const ix = formats.findIndex(([w, h]) => d.w === w && d.h === h);
  const names = [
    t("Gruppebanner", "Group banner"),
    t("Begivenhed", "Event"),
    t("Opslag", "Post"),
    t("Lodret opslag", "Portrait post"),
    t("Historie", "Story"),
    t("Profilbillede", "Profile picture"),
    t("Profilbanner", "Profile banner"),
  ];
  return (
    <div className="dimensions">
      <select
        aria-label="Format"
        value={advanced && custom ? -1 : ix}
        onChange={(e) => {
          const i = +e.target.value;
          set(i === -1);
          if (i >= 0) commit(resize(d, ...formats[i]));
        }}
      >
        {formats.map(([w, h], i) => (
          <option value={i} key={i}>
            {names[i]} · {w} × {h}
          </option>
        ))}
        {(advanced || ix === -1) && (
          <option value="-1">{t("Eget format", "Custom size")}</option>
        )}
      </select>
      {advanced && (custom || ix === -1) && (
        <form
          key={d.w + "-" + d.h}
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.target);
            commit(resize(d, +f.get("w"), +f.get("h")));
          }}
        >
          {["w", "h"].map((k) => (
            <input
              type="number"
              key={k}
              aria-label={
                k === "w" ? t("Bredde", "Width") : t("Højde", "Height")
              }
              required
              min="100"
              max="4096"
              name={k}
              defaultValue={d[k]}
            />
          ))}
          <button>OK</button>
        </form>
      )}
    </div>
  );
}
function Export({ t, d, advanced, close }) {
  const [name, set] = useState("ThetaDesign"),
    [format, choose] = useState("png"),
    [quality, q] = useState(92),
    [scale, mult] = useState(1),
    [busy, wait] = useState(false);
  const dialog = useRef();
  useEffect(() => {
    dialog.current.showModal();
  }, []);
  async function download() {
    wait(true);
    try {
      await document.fonts.ready;
      const c = document.createElement("canvas");
      paint(c, d, scale, format === "jpeg");
      const blob = await new Promise((resolve) =>
        c.toBlob(resolve, "image/" + format, quality / 100),
      );
      if (!blob) throw Error();
      saveFile(
        await stamp(blob),
        (name.trim() || "ThetaDesign") +
          "." +
          blob.type.split("/")[1].replace("jpeg", "jpg"),
      );
      close();
    } catch {
      await notify(t("Prøv en mindre opløsning.", "Try a smaller size."));
      wait(false);
    }
  }
  return (
    <dialog ref={dialog} onCancel={close}>
      <h2>{t("Hent billede", "Download image")}</h2>
      <label>
        {t("Filnavn", "File name")}
        <input value={name} onChange={(e) => set(e.target.value)} />
      </label>
      <label>
        Format
        <select value={format} onChange={(e) => choose(e.target.value)}>
          <option value="png">PNG</option>
          <option value="jpeg">JPG</option>
          {advanced && <option value="webp">WebP</option>}
        </select>
      </label>
      {format !== "png" && (
        <Range
          label={t("Kvalitet", "Quality")}
          min={10}
          value={quality}
          onChange={q}
        />
      )}
      {advanced && (
        <label>
          {t("Opløsning", "Resolution")}
          <select value={scale} onChange={(e) => mult(+e.target.value)}>
            {[1, 2, 3].map((n) => (
              <option
                key={n}
                disabled={
                  d.w * d.h * n * n > 20000000 || Math.max(d.w, d.h) * n > 8192
                }
                value={n}
              >
                {n}× · {d.w * n} × {d.h * n} px
              </option>
            ))}
          </select>
        </label>
      )}
      {format === "jpeg" && (d.transparent || (d.gradient && d.fade)) && (
        <p>{t("JPG bruger hvid baggrund.", "JPG uses a white background.")}</p>
      )}
      <div className="row">
        <button onClick={close}>{t("Annullér", "Cancel")}</button>
        <button className="primary" disabled={busy} onClick={download}>
          <Download size={16} />
          {t("Hent", "Download")}
        </button>
      </div>
    </dialog>
  );
}

import StudioKit from "./StudioKit";
export default function Editor({ t, english }) {
  const [d, show] = useState(() => initial(t)),
    [advanced, mode] = useState(false),
    [ids, select] = useState([]);
  const [zoom, setZoom] = useState(100),
    [revision, redraw] = useState(0),
    [exporting, exportNow] = useState(false),
    [busy, wait] = useState(false);
  const [url, setUrl] = useState(""),
    [panel, tab] = useState(0);
  const [openId, setOpenId] = useState(null),
    [saved, setSaved] = useState(library.list),
    [entry, setEntry] = useState(""),
    [editing, setEditing] = useState(null),
    [draftName, setDraftName] = useState("");
  const savedDialog = useRef();
  const [mobile, setMobile] = useState(
    () => matchMedia("(max-width:900px)").matches,
  );
  const history = useRef({ past: [], future: [] }),
    clipboard = useRef([]),
    dirty = useRef(false),
    current = useRef(d);
  const { past, future } = history.current;
  const title = t("Overskrift", "Title"),
    sub = t("Undertekst", "Subtitle"),
    bg = t("Baggrund", "Background");
  const labels = [
    t("Tekst", "Text"),
    t("Billede", "Image"),
    t("Firkant", "Rectangle"),
    t("Cirkel", "Circle"),
    t("Trekant", "Triangle"),
    t("Linje", "Line"),
    t("Pil", "Arrow"),
    t("Hjerte", "Heart"),
    t("Stjerne", "Star"),
    t("Sted", "Pin"),
  ];
  const role = (r) => d.layers.find((l) => l.role === r);
  const name = (l) =>
    ({ title, sub, bg, logo: "Logo", qr: "QR" })[l.role] ||
    l.text ||
    labels[types.indexOf(l.kind)];
  const selected = d.layers.filter((l) => ids.includes(l.id));
  const active = selected.at(-1),
    photo = role("bg");
  function update(scene) {
    current.current = scene;
    show(scene);
    dirty.current = true;
  }
  function commit(scene) {
    if (scene === current.current) return;
    past.push(current.current);
    if (past.length > 40) past.shift();
    future.length = 0;
    update(scene);
  }
  function undo(back = true) {
    const [from, to] = back ? [past, future] : [future, past];
    if (from.length) {
      to.push(current.current);
      update(from.pop());
      select([]);
    }
  }
  function reset(scene) {
    history.current = { past: [], future: [] };
    clipboard.current = [];
    select([]);
    setOpenId(null);
    setUrl("");
    setZoom(100);
    update(scene);
    dirty.current = false;
  }
  function change(fn) {
    commit({ ...d, layers: d.layers.map(fn) });
  }
  function edit(l, patch) {
    change((o) => (o === l ? { ...o, ...patch } : o));
  }
  function focus(l) {
    select([l.id]);
    tab(1);
    if (mobile && advanced) {
      requestAnimationFrame(() =>
        document
          .querySelector(".studio .workspace")
          ?.scrollIntoView({ block: "start" }),
      );
    }
  }
  function add(l) {
    const base = current.current;
    const layers = base.layers.filter(
      (o) => !l.role || l.role === "qr" || o.role !== l.role,
    );
    commit({
      ...base,
      layers: l.role === "bg" ? [l, ...layers] : [...layers, l],
    });
    focus(l);
  }
  function basic(r, patch) {
    let l = role(r);
    if (l?.locked) return;
    const layers = l
      ? d.layers
      : [...d.layers, initial(t).layers.find((o) => o.role === r)];
    const next = {
      ...d,
      layers: layers.map((o) => (o.role === r ? { ...o, ...patch } : o)),
    };
    commit(!l || !!l.text !== !!patch.text ? place(next, d.position) : next);
  }
  function remove() {
    commit({
      ...d,
      layers: d.layers.filter((o) => !ids.includes(o.id) || o.locked),
    });
    select([]);
  }
  function duplicate(items) {
    const clones = items.map((o) => ({
      ...o,
      role: "",
      id: uid(),
      group: "",
      locked: false,
      x: Math.min(1, o.x + 0.035),
      y: Math.min(1, o.y + 0.035),
    }));
    if (clones.length) {
      commit({ ...d, layers: [...d.layers, ...clones] });
      select(clones.map((o) => o.id));
    }
  }
  function shift(l, n) {
    const layers = d.layers.slice(),
      i = layers.indexOf(l);
    if (!layers[i + n]) return;
    layers.splice(i, 1);
    layers.splice(i + n, 0, l);
    commit({ ...d, layers });
  }
  async function local(fn) {
    if (busy) return;
    wait(true);
    try {
      await fn();
    } catch (error) {
      await notify(
        error?.message?.startsWith("image-") ? imageError(error, t) : t(
          "Filen kunne ikke behandles. Kontrollér format og størrelse.",
          "Could not process file. Check its type and size.",
        ),
      );
    } finally {
      wait(false);
    }
  }
  function picture(image, r) {
    const scene = current.current;
    const ratio = ((image.width / image.height) * scene.h) / scene.w;
    const h = r === "logo" ? 0.2 : 0.48;
    const w = Math.min(r === "logo" ? 0.2 : 0.6, h * ratio);
    add(
      layer("image", {
        image,
        role: r,
        ...(r === "bg"
          ? { w: 1, h: 1, alpha: 0.82 }
          : { w, h: w / ratio, ...(r === "logo" ? { x: 0.14, y: 0.17 } : {}) }),
      }),
    );
  }
  function upload(file, r = advanced ? "" : "bg") {
    if (r && role(r)?.locked) return;
    local(async () => picture(await pixels(file), r));
  }
  async function save() {
    if (
      await ask(
        t(
          "Projektfilen indeholder også skjulte lag og ubeskårne billeder. Gem lokalt?",
          "Project includes hidden layers and uncropped images. Save locally?",
        ),
      )
    ) {
      try {
        saveFile(project(d), "ThetaDesign.thetadesign");
        dirty.current = false;
      } catch {
        await notify(t("Projektet er for stort.", "Project too large."));
      }
    }
  }
  async function keep(name, id) {
    try {
      const next = await library.store(current.current, name, id);
      setOpenId(next);
      dirty.current = false;
      setSaved(library.list());
      return true;
    } catch (error) {
      await notify(
        error.message === "limit"
          ? t(
              "Du har nået grænsen på 50 gemte designs. Slet et design, før du gemmer et nyt.",
              "You have reached the limit of 50 saved designs. Delete one before saving a new one.",
            )
          : error.message === "full"
            ? t(
                "Browserens lager er fuldt. Slet gamle designs, eller hent en projektfil i stedet.",
                "Browser storage is full. Delete older designs, or download a project file instead.",
              )
            : t("Projektet er for stort.", "Project too large."),
      );
      return false;
    }
  }
  function quickSave() {
    const found = saved.find((s) => s.id === openId);
    if (found) keep(found.name, found.id);
    else savedDialog.current.showModal();
  }
  async function openSaved(id) {
    if (!(await replace())) return;
    const file = library.open(id);
    if (!file) return setSaved(library.list());
    try {
      reset(await openProject(file));
      setOpenId(id);
      savedDialog.current.close();
    } catch {
      await notify(
        t(
          "Det gemte design kunne ikke åbnes. Kontrollér, at browserens data ikke er ændret.",
          "The saved design could not be opened. Check that the browser data has not changed.",
        ),
      );
    }
  }
  function renameSaved(id) {
    library.rename(id, draftName);
    setEditing(null);
    setSaved(library.list());
  }
  async function removeSaved(found) {
    if (
      await ask(
        t(
          `Slet "${found.name}"? Det kan ikke fortrydes.`,
          `Delete "${found.name}"? This cannot be undone.`,
        ),
      )
    ) {
      library.remove(found.id);
      if (openId === found.id) setOpenId(null);
      setSaved(library.list());
    }
  }
  async function overwriteSaved(found) {
    if (
      await ask(
        t(
          `Overskriv "${found.name}" med det design, du arbejder på?`,
          `Overwrite "${found.name}" with the design you are working on?`,
        ),
      )
    )
      keep(found.name, found.id);
  }
  const replace = async () =>
    !dirty.current ||
    (await ask(
      t(
        "Erstat dit nuværende design og ryd historikken?",
        "Replace your design and clear history?",
      ),
    ));
  useEffect(() => {
    const mq = matchMedia("(max-width:900px)");
    const onResize = () => setMobile(mq.matches);
    mq.addEventListener("change", onResize);
    Promise.allSettled(
      fonts.map((f) => document.fonts.load(`700 32px "${f} Variable"`, "Aæøå")),
    ).then(() => redraw((n) => n + 1));
    const warn = (e) => {
      if (dirty.current) {
        e.preventDefault();
        e.returnValue = true;
      }
    };
    window.addEventListener("beforeunload", warn);
    return () => {
      window.removeEventListener("beforeunload", warn);
      mq.removeEventListener("change", onResize);
    };
  }, []);
  useEffect(() => {
    function key(e) {
      if (
        busy ||
        exporting ||
        document.querySelector("dialog[open]") ||
        e.target.closest("input,textarea,select,[contenteditable]")
      )
        return;
      const cmd = e.ctrlKey || e.metaKey,
        k = e.key.toLowerCase();
      if (cmd && k === "z") undo(!e.shiftKey);
      else if (cmd && k === "y") undo(false);
      else if (!advanced) return;
      else if (cmd && k === "s") save();
      else if (cmd && k === "c" && selected.length)
        clipboard.current = selected;
      else if (cmd && k === "d" && selected.length) duplicate(selected);
      else if (k === "delete" || k === "backspace") remove();
      else if (k === "escape") select([]);
      else if (k.startsWith("arrow") && selected.length) {
        const n = e.shiftKey ? 10 : 1;
        change((l) =>
          selected.includes(l) && !l.locked && l.role !== "bg"
            ? {
                ...l,
                x: clamp(
                  l.x +
                    (((k === "arrowright") - (k === "arrowleft")) * n) / d.w,
                  0,
                  1,
                ),
                y: clamp(
                  l.y + (((k === "arrowdown") - (k === "arrowup")) * n) / d.h,
                  0,
                  1,
                ),
              }
            : l,
        );
      } else return;
      e.preventDefault();
    }
    function paste(e) {
      if (
        busy ||
        exporting ||
        document.querySelector("dialog[open]") ||
        e.target.closest("input,textarea")
      )
        return;
      const f = e.clipboardData.files[0];
      if (f) upload(f);
      else if (advanced) duplicate(clipboard.current);
    }
    window.addEventListener("keydown", key);
    window.addEventListener("paste", paste);
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("paste", paste);
    };
  });
  const range = (l, k, label, min, max, step = 1) => {
    const ratio = ["alpha", "w", "h", "x", "y", "panX", "panY"].includes(k);
    const unit = ratio ? 100 : k === "size" ? d.w : 1;
    return (
      <Range
        label={label + (ratio ? " (%)" : k === "size" ? " (px)" : "")}
        min={min * unit}
        max={max * unit}
        step={k === "size" ? 0.01 : step * unit}
        value={l[k] * unit}
        onChange={(v) => edit(l, { [k]: v / unit })}
      />
    );
  };
  const crop = (l) => (
    <>
      {range(l, "crop", t("Billedzoom", "Image zoom"), 1, 6, 0.05)}
      {range(l, "panX", t("Vandret", "Horizontal"), -1, 1, 0.01)}
      {range(l, "panY", t("Lodret", "Vertical"), -1, 1, 0.01)}
    </>
  );
  const colors = (
    <>
      <div className="row">
        {(!d.gradient || d.fade !== "start") && <Color
          label={bg}
          value={d.bg}
          onChange={(v) => commit({ ...d, bg: v, transparent: false })}
        />}
        {d.gradient && d.fade !== "end" && (
          <Color
            label={t("Slutfarve", "End color")}
            value={d.end}
            onChange={(v) => commit({ ...d, end: v, transparent: false })}
          />
        )}
      </div>
      <label className="check">
        <input
          type="checkbox"
          checked={d.gradient}
          onChange={() => commit({ ...d, gradient: !d.gradient, transparent: false })}
        />
        {t("Farveovergang", "Gradient")}
      </label>
      {d.gradient && (
        <label>
          {t("Gennemsigtig side", "Transparent side")}
          <select value={d.fade} onChange={e => commit({ ...d, fade: e.target.value, transparent: false })}>
            <option value="">{t("Ingen", "None")}</option>
            <option value="start">{t("Venstre", "Left")}</option>
            <option value="end">{t("Højre", "Right")}</option>
          </select>
        </label>
      )}
      {advanced && (
        <label className="check">
          <input
            type="checkbox"
            checked={d.transparent}
            onChange={() => commit({ ...d, transparent: !d.transparent })}
          />
          {t("Gennemsigtig baggrund", "Transparent background")}
        </label>
      )}
    </>
  );
  const tiles = (
    <div className="tiles">
      {themes.map((_, i) => (
        <Tile
          key={i}
          {...{ i, d, t, english }}
          apply={() => commit(theme(d, i))}
        />
      ))}
    </div>
  );
  const pictures = (
    <>
      <Picker onFile={(f) => upload(f, "bg")}>
        <ImagePlus size={16} />
        {t("Baggrundsbillede", "Background image")}
      </Picker>
      {photo && (
        <fieldset disabled={photo.locked}>
          {crop(photo)}
          {range(photo, "alpha", t("Synlighed", "Opacity"), 0, 1, 0.01)}
          <button
            className="danger"
            onClick={() =>
              commit({ ...d, layers: d.layers.filter((o) => o !== photo) })
            }
          >
            {t("Fjern billede", "Remove image")}
          </button>
        </fieldset>
      )}
      <Picker onFile={(f) => upload(f, "logo")}>
        <ImagePlus size={16} />
        {t("Tilføj logo", "Add logo")}
      </Picker>
      {role("logo") && (
        <fieldset disabled={role("logo").locked}>
          {range(role("logo"), "x", "X", 0, 1, 0.01)}
          {range(role("logo"), "y", "Y", 0, 1, 0.01)}
          <button
            className="danger"
            onClick={() =>
              commit({
                ...d,
                layers: d.layers.filter((o) => o.role !== "logo"),
              })
            }
          >
            {t("Fjern logo", "Remove logo")}
          </button>
        </fieldset>
      )}
    </>
  );
  const simple = (
    <section className="controls">
      {["title", "sub"].map((r, i) => (
        <label key={r}>
          {i ? sub : title}
          <input
            value={role(r)?.text || ""}
            disabled={role(r)?.locked}
            maxLength={200}
            onChange={(e) => basic(r, { text: e.target.value })}
          />
        </label>
      ))}
      <label>
        {t("Skrifttype", "Font")}
        <Font
          t={t}
          value={role("title")?.font || 0}
          onChange={(font) =>
            change((l) =>
              l.role && l.kind === "text" && !l.locked ? { ...l, font } : l,
            )
          }
        />
      </label>
      <div className="position">
        <div>
          {t("Tekstplacering", "Text position")}
          <Color
            label={t("Tekstfarve", "Text color")}
            value={role("title")?.color || "#ffffff"}
            onChange={(color) =>
              change((l) =>
                l.role && l.kind === "text" && !l.locked ? { ...l, color } : l,
              )
            }
          />
        </div>
        <div className="nine">
          {Array.from("↖↑↗←•→↙↓↘", (s, i) => (
            <button
              key={i}
              className={d.position === i ? "chosen" : ""}
              onClick={() => commit(place(d, i))}
            >
              {s}
            </button>
          ))}
        </div>
      </div>
      {colors}
      {pictures}
    </section>
  );
  const insert = (
    <section className="controls">
      <button
        className="secondary"
        onClick={() =>
          add(
            layer("text", {
              text: t("Ny tekst", "New text"),
              w: 0.6,
              size: 0.05,
              color: themes[d.theme][4],
            }),
          )
        }
      >
        <Type size={17} />
        {t("Ny tekst", "New text")}
      </button>
      <Picker onFile={(f) => upload(f, "")}>
        <ImagePlus size={16} />
        {t("Tilføj billede", "Add image")}
      </Picker>
      <h4>{t("Elementer", "Elements")}</h4>
      <div className="shapes">
        {types.slice(2).map((kind, i) => (
          <button
            key={kind}
            aria-label={labels[i + 2]}
            title={labels[i + 2]}
            onClick={() => {
              const w = Math.min(0.23, (0.32 * d.h) / d.w);
              add(
                layer(kind, {
                  w,
                  h: kind === "line" ? 0.015 : (w * d.w) / d.h,
                  color: themes[d.theme][4],
                }),
              );
            }}
          >
            {["■", "●", "▲", "━", "➜", "♥", "★", "⚑"][i]}
          </button>
        ))}
      </div>
      <details>
        <summary>
          <QrCode size={16} /> QR
        </summary>
        <input
          placeholder="https://…"
          aria-label="QR"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          maxLength={1500}
        />
        <button
          className="secondary"
          disabled={!url.trim()}
          onClick={() =>
            local(async () =>
              picture(await QRCode.toCanvas(url, { width: 1024 }), "qr"),
            )
          }
        >
          {t("Indsæt QR-kode", "Insert QR code")}
        </button>
      </details>
      <details>
        <summary>{bg}</summary>
        {colors}
        {pictures}
      </details>
      <details>
        <summary>{t("Skabeloner", "Templates")}</summary>
        {tiles}
      </details>
      <details>
        <summary>{t("Projekt", "Project")}</summary>
        <button className="secondary" onClick={save}>
          <Save size={16} />
          {t("Gem projekt", "Save project")}
        </button>
        <Picker
          project
          onFile={async (file) => {
            if (await replace()) local(async () => reset(await openProject(file)));
          }}
        >
          <FolderOpen size={16} />
          {t("Åbn projekt", "Open project")}
        </Picker>
      </details>
    </section>
  );
  const l = active;
  const properties = (
    <section className="controls">
      {!l ? (
        <p>
          {t(
            "Vælg et element på billedet eller i laglisten.",
            "Select an item on the canvas or in Layers.",
          )}
        </p>
      ) : (
        <>
          <div className="row">
            <b>{t("Egenskaber", "Properties")}</b>
            <IconButton
              icon={Copy}
              label={t("Duplikér", "Duplicate")}
              onClick={() => duplicate(selected)}
            />
            <IconButton
              icon={Trash2}
              label={t("Slet", "Delete")}
              onClick={remove}
              disabled={l.locked}
            />
          </div>
          {l.locked ? (
            <p>{t("Laget er låst.", "Layer locked.")}</p>
          ) : (
            <>
              {l.kind === "text" && (
                <>
                  <textarea
                    aria-label={labels[0]}
                    maxLength={1000}
                    value={l.text}
                    onChange={(e) => edit(l, { text: e.target.value })}
                  />
                  <Font
                    t={t}
                    value={l.font}
                    onChange={(font) => edit(l, { font })}
                  />
                  <div className="row">
                    {["bold", "italic", "underline"].map((k, i) => (
                      <button
                        key={k}
                        className={l[k] ? "chosen" : ""}
                        onClick={() => edit(l, { [k]: !l[k] })}
                      >
                        {["𝐁", "𝘐", "U̲"][i]}
                      </button>
                    ))}
                  </div>
                  {range(
                    l,
                    "size",
                    t("Skriftstørrelse", "Font size"),
                    0.005,
                    0.3,
                    0.001,
                  )}
                  {range(
                    l,
                    "spacing",
                    t("Bogstavafstand", "Tracking"),
                    -10,
                    40,
                  )}
                  {range(
                    l,
                    "leading",
                    t("Linjeafstand", "Line height"),
                    0.7,
                    2.5,
                    0.1,
                  )}
                  {range(l, "outline", t("Omrids", "Outline"), 0, 18)}
                  {l.outline > 0 && (
                    <Color
                      label={t("Omrids", "Outline")}
                      value={l.stroke}
                      onChange={(stroke) => edit(l, { stroke })}
                    />
                  )}
                </>
              )}
              {l.kind !== "image" ? (
                <Color
                  label={t("Farve", "Color")}
                  value={l.color}
                  onChange={(color) => edit(l, { color })}
                />
              ) : (
                <>
                  {crop(l)}
                  {range(l, "brightness", t("Lysstyrke", "Brightness"), 0, 200)}
                  {range(l, "contrast", t("Kontrast", "Contrast"), 0, 200)}
                  {range(
                    l,
                    "saturation",
                    t("Farvemætning", "Saturation"),
                    0,
                    200,
                  )}
                  {range(l, "blur", t("Sløring", "Blur"), 0, 30)}
                  <button onClick={() => edit(l, { flip: !l.flip })}>
                    {t("Spejlvend", "Flip")}
                  </button>
                </>
              )}
              {l.role !== "bg" && (
                <>
                  {range(l, "w", t("Bredde", "Width"), 0.01, 2, 0.01)}
                  {l.kind !== "text" &&
                    range(l, "h", t("Højde", "Height"), 0.01, 2, 0.01)}
                  {range(l, "angle", "Rotation", -180, 180)}
                </>
              )}
              {range(l, "alpha", t("Synlighed", "Opacity"), 0, 1, 0.01)}
              {range(l, "shadow", t("Skygge", "Shadow"), 0, 60)}
              {["image", "rect"].includes(l.kind) &&
                range(l, "radius", t("Hjørner", "Corners"), 0, 300)}
            </>
          )}
        </>
      )}
    </section>
  );
  const layers = (
    <section className="controls layers">
      <h4>{t("Lag", "Layers")}</h4>
      {selected.length > 1 && (
        <button
          className="secondary"
          onClick={() => {
            const group = selected.every((o) => o.group && o.group === l.group)
              ? ""
              : uid();
            change((o) => (selected.includes(o) ? { ...o, group } : o));
          }}
        >
          {l.group && selected.every((o) => o.group === l.group)
            ? t("Ophæv gruppe", "Ungroup")
            : t("Gruppér", "Group")}
        </button>
      )}
      {d.layers
        .slice()
        .reverse()
        .map((o) => (
          <div key={o.id} className={selected.includes(o) ? "chosen" : ""}>
            <input
              type="checkbox"
              aria-label={t("Markér ", "Select ") + name(o)}
              checked={ids.includes(o.id)}
              onChange={() =>
                select(
                  ids.includes(o.id)
                    ? ids.filter((id) => id !== o.id)
                    : [...ids, o.id],
                )
              }
            />
            <button onClick={() => focus(o)}>
              {o.group ? "⌘ " : ""}
              {name(o)}
            </button>
            <IconButton
              label={t("Op", "Up")}
              icon={ArrowUp}
              disabled={o.locked}
              onClick={() => shift(o, 1)}
            />
            <IconButton
              label={t("Ned", "Down")}
              icon={ArrowDown}
              disabled={o.locked}
              onClick={() => shift(o, -1)}
            />
            <IconButton
              label={t("Lås", "Lock")}
              icon={o.locked ? Lock : Unlock}
              onClick={() => edit(o, { locked: !o.locked })}
            />
            <IconButton
              label={t("Vis/skjul", "Show/hide")}
              icon={o.hidden ? EyeOff : Eye}
              onClick={() => edit(o, { hidden: !o.hidden })}
            />
          </div>
        ))}
    </section>
  );
  return (
    <div
      className={"editor " + (advanced ? "advanced" : "simple")}
      spellCheck={false}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        if (e.dataTransfer.files[0]) upload(e.dataTransfer.files[0]);
      }}
    >
      <div className="mode">
        {[t("Simpel", "Simple"), t("Avanceret", "Advanced")].map((s, i) => (
          <button
            key={i}
            aria-pressed={advanced === !!i}
            onClick={() => {
              mode(!!i);
              tab(0);
              setZoom(100);
            }}
          >
            {s}
          </button>
        ))}
      </div>
      <div className="toolbar">
        <Dimensions {...{ d, advanced, commit, t }} />
        <IconButton
          icon={Undo2}
          label={t("Fortryd", "Undo")}
          disabled={!past.length}
          onClick={() => undo()}
        />
        <IconButton
          icon={Redo2}
          label={t("Gentag", "Redo")}
          disabled={!future.length}
          onClick={() => undo(false)}
        />
        <IconButton
          icon={RotateCcw}
          label={t("Nulstil", "Reset")}
          onClick={async () => {
            if (
              await ask(
                t(
                  "Ryd hele projektet og historikken?",
                  "Clear the project and history?",
                ),
              )
            )
              reset(initial(t));
          }}
        />
        {advanced && (
          <IconButton
            icon={Save}
            label={t("Gem projekt", "Save project")}
            onClick={save}
          />
        )}
        <button
          className="secondary"
          title={t("Gem i denne browser", "Save in this browser")}
          onClick={quickSave}
        >
          <Save size={16} />
          {t("Gem", "Save")}
        </button>
        <button className="secondary" onClick={() => savedDialog.current.showModal()}>
          <FolderOpen size={16} />
          {t("Mine kreationer", "My designs")}
        </button>
        <dialog ref={savedDialog} className="saved">
          <h2>{t("Mine kreationer", "My designs")}</h2>
          <p>
            {t(
              "Gemmes kun i denne browser, når du selv vælger Gem. Gemte designs indeholder skjulte lag og ubeskårne billeder. Slet dem på delte enheder.",
              "Saved only in this browser when you choose Save. Saved designs include hidden layers and uncropped images. Delete them on shared devices.",
            )}
          </p>
          <div className="row">
            <label>
              {t("Navn", "Name")}
              <input
                value={entry}
                maxLength={80}
                placeholder="ThetaDesign"
                onChange={(e) => setEntry(e.target.value)}
              />
            </label>
            <button
              className="primary"
              onClick={async () => {
                if (await keep(entry)) setEntry("");
              }}
            >
              <Save size={16} />
              {t("Gem som nyt", "Save as new")}
            </button>
          </div>
          {saved.length ? (
            <ul className="saved-list">
              {saved.map((s) => (
                <li key={s.id}>
                  {editing === s.id ? (
                    <div className="row">
                      <input
                        aria-label={t("Nyt navn", "New name")}
                        value={draftName}
                        maxLength={80}
                        onChange={(e) => setDraftName(e.target.value)}
                      />
                      <button className="primary" onClick={() => renameSaved(s.id)}>
                        {t("Gem navn", "Save name")}
                      </button>
                      <button onClick={() => setEditing(null)}>
                        {t("Annullér", "Cancel")}
                      </button>
                    </div>
                  ) : (
                    <>
                      <div>
                        <strong>{s.name}</strong>
                        {s.id === openId && <span> · {t("Åbent nu", "Open now")}</span>}
                        <br />
                        <time dateTime={s.updated}>
                          {new Date(s.updated).toLocaleString(english ? "en-GB" : "da-DK")}
                        </time>
                      </div>
                      <div className="row">
                        <button onClick={() => openSaved(s.id)}>{t("Åbn", "Open")}</button>
                        <button onClick={() => overwriteSaved(s)}>
                          {t("Overskriv med nuværende", "Overwrite with current")}
                        </button>
                        <button
                          onClick={() => {
                            setEditing(s.id);
                            setDraftName(s.name);
                          }}
                        >
                          {t("Omdøb", "Rename")}
                        </button>
                        <button onClick={() => removeSaved(s)}>{t("Slet", "Delete")}</button>
                      </div>
                    </>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p>{t("Ingen gemte designs endnu.", "No saved designs yet.")}</p>
          )}
          <div className="row">
            <button onClick={() => savedDialog.current.close()}>
              {t("Luk", "Close")}
            </button>
          </div>
        </dialog>
        <StudioKit
          {...{ d, t, revision }}
          apply={(scene) => {
            commit(scene);
            select([]);
          }}
        />
        <button className="primary" onClick={() => exportNow(true)}>
          <Download size={16} />
          {t("Hent billede", "Download image")}
        </button>
      </div>
      <div className="workspace">
        {advanced && !mobile && <aside>{insert}</aside>}
        <div className="center">
          <Stage
            {...{
              d,
              advanced,
              ids,
              select,
              commit,
              zoom,
              setZoom,
              revision,
              t,
            }}
          />
          <div className="meta">
            <span>
              {d.w} × {d.h} px
            </span>
            {advanced && (
              <>
                <IconButton
                  icon={Minus}
                  label="−"
                  onClick={() => setZoom(Math.max(50, zoom - 10))}
                />
                <button onClick={() => setZoom(100)}>{zoom}%</button>
                <IconButton
                  icon={Plus}
                  label="+"
                  onClick={() => setZoom(Math.min(250, zoom + 10))}
                />
              </>
            )}
            <span>
              <LockKeyhole size={14} />
              {t("Kun på din enhed", "Only on your device")}
            </span>
          </div>
          {!advanced && (
            <>
              <h4>{t("Skabeloner", "Templates")}</h4>
              {tiles}
            </>
          )}
        </div>
        {advanced
          ? !mobile && (
              <aside>
                {properties}
                {layers}
              </aside>
            )
          : simple}
      </div>
      {advanced && mobile && (
        <div className="mobiletools">
          <div className="row">
            {[Shapes, Settings2, Layers].map((I, i) => (
              <button
                key={i}
                className={panel === i ? "chosen" : ""}
                onClick={() => tab(i)}
              >
                <I size={16} />
                {
                  [t("Tilføj", "Add"), t("Tilpas", "Edit"), t("Lag", "Layers")][
                    i
                  ]
                }
              </button>
            ))}
          </div>
          {[insert, properties, layers][panel]}
        </div>
      )}
      <p className="privacy">
        <LockKeyhole size={16} />
        {t(
          "Dine billeder behandles i browseren og sendes aldrig til vores server. Træk et billede ind, eller indsæt det med Ctrl+V.",
          "Images are processed in your browser and never sent to our server. Drop an image here or paste with Ctrl+V.",
        )}
      </p>
      <ImageFormats t={t} />
      {busy && (
        <div className="working">
          {t("Behandler lokalt …", "Processing locally …")}
        </div>
      )}
      {exporting && (
        <Export {...{ t, d, advanced }} close={() => exportNow(false)} />
      )}
    </div>
  );
}
