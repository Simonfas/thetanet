import React, { useLayoutEffect, useRef, useState } from "react";
import { ShieldCheck, Download } from "lucide-react";
import "./photo.css";
import { stamp } from "./stamp.js";

function surface(width, height) {
  const c = document.createElement("canvas");
  c.width = width;
  c.height = height;
  return c;
}

// Decode one file at a time. Only pixels go into the working canvas.
async function load(files, layout) {
  const count = files.length;
  if (!count || count > 12 || files.some(f => f.size > 32 * 1024 * 1024)) throw Error();
  const cols = Math.min(count, Number(layout) || Math.ceil(Math.sqrt(count)));
  const rows = Math.ceil(count / cols);
  const cell = Math.floor(3200 / Math.max(cols, rows));
  let base;
  for (const [i, file] of files.entries()) {
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw Error();
    const img = await createImageBitmap(file);
    try {
      const { width, height } = img;
      if (count === 1) {
        if (width * height > 24000000 || Math.max(width, height) > 8192) throw Error();
        base = surface(width, height);
        base.getContext("2d").drawImage(img, 0, 0);
      } else {
        base ??= surface(cell * cols, cell * rows);
        const x = (i % cols) * cell, y = Math.floor(i / cols) * cell;
        const scale = (cell - 12) / Math.max(width, height);
        const w = width * scale, h = height * scale;
        base.getContext("2d").drawImage(img, x + (cell-w)/2, y + (cell-h)/2, w, h);
      }
    } finally {
      img.close();
    }
  }
  return { base, bytes: files.reduce((sum, f) => sum + f.size, 0) };
}

function paint(canvas, base, edits) {
  canvas.width = base.width;
  canvas.height = base.height;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(base, 0, 0);
  for (const { mode, x, y, w, h } of edits) {
    if (mode === "cover") {
      ctx.fillStyle = "#000";
      ctx.fillRect(x, y, w, h);
      continue;
    }
    const crop = mode === "crop";
    const blur = !crop && "filter" in ctx;
    const scale = crop || blur ? 1 : Math.min(1, 10 / Math.max(w, h));
    const part = surface(Math.max(1, Math.round(w*scale)), Math.max(1, Math.round(h*scale)));
    part.getContext("2d").drawImage(canvas, x, y, w, h, 0, 0, part.width, part.height);
    if (crop) {
      canvas.width = w;
      canvas.height = h;
      ctx.drawImage(part, 0, 0);
    } else {
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, w, h);
      ctx.clip();
      ctx.fillStyle = "#777";
      ctx.fillRect(x, y, w, h);
      if (blur) ctx.filter = `blur(${Math.max(4, Math.min(w,h)/6)}px)`;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(part, x, y, w, h);
      ctx.restore();
    }
    part.width = 0;
  }
}

export default function Photo({ t }) {
  const [image, setImage] = useState(null);
  const [layout, setLayout] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  async function open(e) {
    const files = Array.from(e.target.files);
    e.target.value = "";
    if (!files.length) return;
    setBusy(true);
    setError(false);
    try { setImage(await load(files, layout)); }
    catch { setError(true); }
    finally { setBusy(false); }
  }
  return <section className="photo">
    <div className="box row"><ShieldCheck aria-hidden="true" />
      {t("Kun på din enhed. Billeder uploades aldrig. Du vælger selv, om du vil hente en kopi.",
        "Only on your device. Images are never uploaded. You choose whether to download a copy.")}
    </div>
    {image ? <Editor t={t} image={image} clear={() => setImage(null)} /> :
      <>
        <h2>{t("Vælg ét billede eller flere til en collage", "Choose one image or several for a collage")}</h2>
        <p>{t("JPG, PNG eller WebP, højst 32 MiB pr. fil. Ét billede på op til 24 megapixel og 8192 px pr. side, eller 2–12 billeder til en collage.",
          "JPG, PNG or WebP, up to 32 MiB each. One image up to 24 megapixels and 8192 px per side, or 2–12 images for a collage.")}</p>
        <label>{t("Collagens layout", "Collage layout")}
          <select disabled={busy} value={layout} onChange={e => setLayout(e.target.value)}>
            <option value="">{t("Automatisk gitter", "Automatic grid")}</option>
            {[1,2,3,4].map(n => <option key={n} value={n}>{n} {n === 1 ? t("kolonne","column") : t("kolonner","columns")}</option>)}
          </select>
        </label>
        <label>{t("Vælg billeder", "Choose images")}
          <input disabled={busy} type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={open} />
        </label>
        {busy && <p role="status">{t("Åbner lokalt …","Opening locally …")}</p>}
        {error && <p role="alert">{t("Kunne ikke åbne billederne. Kontrollér format, antal og størrelse.", "Could not open images. Check format, count and size.")}</p>}
      </>}
    <p>{t("Den hentede kopi indeholder kun det færdige billede. GPS-position, kameradata og andre metadata fra originalen fjernes. I stedet lægges en kort tekst om redigeringen ind i metadata. Originalen ændres ikke.",
      "The downloaded copy contains only the finished image. Original GPS, camera and other metadata are removed and replaced with a short note about the edit. Your original stays unchanged.")}</p>
  </section>;
}

function Editor({ t, image: {base, bytes}, clear }) {
  const ref = useRef(null);
  const start = useRef(null);
  const [box, select] = useState(null);
  const [edits, setEdits] = useState([]);
  const [mode, setMode] = useState("cover");
  const [format, setFormat] = useState("png");
  const [quality, setQuality] = useState("82");
  const [width, setWidth] = useState(String(base.width));
  const [output, setOutput] = useState(null);
  const size = edits.findLast(e => e.mode === "crop") || {w: base.width, h: base.height};
  const height = Math.max(1, Math.round(width * size.h / size.w));
  const valid = Number.isInteger(+width) && +width > 0 && +width <= 8192 && height <= 8192 &&
    width * height <= 24000000 && (format === "png" || (+quality >= 1 && +quality <= 100));
  useLayoutEffect(() => { paint(ref.current, base, edits); }, [base, edits]);
  useLayoutEffect(() => {
    setOutput(null);
    if (!valid) return;
    let active = true, url;
    const timer = setTimeout(() => {
      const c = surface(+width, height);
      const ctx = c.getContext("2d");
      if (format === "jpeg") {
        ctx.fillStyle = "white";
        ctx.fillRect(0, 0, +width, height);
      }
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(ref.current, 0, 0, +width, height);
      c.toBlob(async blob => {
        if (!active) return;
        if (!blob || blob.type !== "image/" + format) return setOutput(false);
        const stamped = await stamp(blob);
        if (!active) return;
        url = URL.createObjectURL(stamped);
        setOutput({url, bytes: stamped.size});
      }, "image/" + format, quality / 100);
    }, 250);
    return () => { active = false; clearTimeout(timer); if (url) URL.revokeObjectURL(url); };
  }, [edits, format, quality, width, height, valid]);

  function point(e) {
    const r = ref.current.getBoundingClientRect();
    return [Math.round(size.w * Math.max(0, Math.min(1, (e.clientX-r.left)/r.width))),
      Math.round(size.h * Math.max(0, Math.min(1, (e.clientY-r.top)/r.height)))];
  }
  function move(e, finish) {
    if (start.current?.id !== e.pointerId) return;
    const [a,b] = start.current.point, [c,d] = point(e);
    const area = {mode, x: Math.min(a,c), y: Math.min(b,d), w: Math.abs(c-a), h: Math.abs(d-b)};
    if (!finish) return select(area);
    start.current = null;
    select(null);
    if (!area.w || !area.h) return;
    setEdits([...edits, area]);
    if (mode === "crop") setWidth(String(area.w));
  }
  const kb = n => `${Math.ceil(n/1024)} KB`;
  return <>
    <div className="row">
      {Object.entries({cover:t("Dæk med sort","Black out"), blur:t("Slør","Blur"), crop:t("Beskær","Crop")}).map(([key,label]) =>
        <button key={key} aria-pressed={mode === key} className={mode === key ? "primary" : "secondary"} onClick={() => setMode(key)}>{label}</button>)}
      <button className="secondary" disabled={!edits.length} onClick={() => {
        const prev = edits.slice(0,-1);
        if (edits.at(-1).mode === "crop") setWidth(String(prev.findLast(e => e.mode === "crop")?.w || base.width));
        setEdits(prev);
      }}>{t("Fortryd","Undo")}</button>
    </div>
    <p>{t("Træk en firkant på billedet. Slør fx ansigter og nummerplader. Dæk følsom tekst helt med sort, da sløring kan efterlade den læsbar.",
      "Drag a rectangle on the image. Blur faces and licence plates. Fully cover sensitive text in black as blur can leave it readable.")}</p>
    <div className="photo-stage" style={{width:`min(100%, ${size.w}px, ${60*size.w/size.h}vh)`}}>
      <canvas ref={ref} aria-label={t("Billede til redigering","Image to edit")}
        onPointerDown={e => {
          if (!e.isPrimary || e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          start.current = {id:e.pointerId, point:point(e)};
        }}
        onPointerMove={e => move(e,false)} onPointerUp={e => move(e,true)}
        onLostPointerCapture={() => {start.current = null; select(null);}} />
      {box && <span style={{left:`${100*box.x/size.w}%`, top:`${100*box.y/size.h}%`,
        width:`${100*box.w/size.w}%`, height:`${100*box.h/size.h}%`}} />}
    </div>
    <h2>{t("Tilpas og hent","Resize and download")}</h2>
    <div className="photo-options">
      <label>{t("Bredde (px)","Width (px)")}<input type="number" min="1" max="8192" value={width} onChange={e => setWidth(e.target.value)} /></label>
      <label>{t("Højde (automatisk)","Height (automatic)")}<input readOnly value={width ? height + " px" : ""} /></label>
      <label>Format<select value={format} onChange={e => setFormat(e.target.value)}>
        <option value="png">PNG</option><option value="jpeg">JPG</option><option value="webp">WebP</option>
      </select></label>
      {format !== "png" && <label>{t("Kvalitet (%)","Quality (%)")}<input type="number" min="1" max="100" value={quality} onChange={e => setQuality(e.target.value)} /></label>}
    </div>
    <p>{format === "png" ? t("Vælg JPG eller WebP for at justere komprimeringen.", "Choose JPG or WebP to adjust compression.") :
      t("Lavere kvalitet giver typisk en mindre fil. JPG giver gennemsigtige områder hvid baggrund.",
        "Lower quality usually reduces file size. JPG turns transparent areas white.")}</p>
    <p role="status">{!valid ? t("Vælg en gyldig størrelse og kvalitet (1–100 %).","Choose a valid size and quality (1–100%).") :
      output === false ? t("Prøv et andet format eller en mindre størrelse.","Try another format or a smaller size.") :
      output ? `${kb(bytes)} → ${kb(output.bytes)} · ${width} × ${height} px` : t("Beregner størrelse …","Calculating size …")}</p>
    <div className="row">
      {valid && output && <a className="primary" href={output.url} download={`ThetaBillede.${format === "jpeg" ? "jpg" : format}`}>
        <Download size={18}/>{t("Hent kopi","Download copy")}</a>}
      <button className="secondary" onClick={clear}>{t("Ryd og start forfra","Clear and start over")}</button>
    </div>
  </>;
}
