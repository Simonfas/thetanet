import { fonts, themes } from "./model";

function backdrop(c, d) {
  const { w, h, bg, end, gradient, theme } = d;
  if (d.transparent) return;
  const fade = gradient && d.fade;
  const g = c.createLinearGradient(0, 0, w, fade ? 0 : h);
  g.addColorStop(0, fade === "start" ? end + "00" : bg);
  g.addColorStop(1, fade === "end" ? bg + "00" : end);
  c.fillStyle = gradient ? g : bg;
  c.fillRect(0, 0, w, h);
  if (fade) return;
  c.save();
  c.scale(w, h);
  c.fillStyle = c.strokeStyle = themes[theme][4];
  c.globalAlpha = 0.13;
  c.lineWidth = 0.004;
  const motif = themes[theme][6];
  if (motif === "orb" || motif === "sun") {
    for (const [x, y, r] of motif === "orb"
      ? [
          [0, 0.03, 0.45],
          [0.94, 1, 0.6],
          [1, 0.95, 0.43],
          [0.19, 0.2, 0.06],
          [0.77, 0.12, 0.1],
        ]
      : [[0.82, 0.38, 0.32]]) {
      c.beginPath();
      c.ellipse(x, y, (r * h) / w, r, 0, 0, 7);
      c.fill();
    }
  }
  if (["wave", "sun", "forest"].includes(motif)) {
    for (let i = 0; i < 3; i++) {
      c.beginPath();
      c.moveTo(0, 1);
      const y = 0.68 + i * 0.105;
      if (motif === "forest")
        for (let j = 0; j <= 10; j++)
          c.lineTo(j / 10, y + 0.13 * Math.cos(j * 2 + i));
      else {
        c.lineTo(0, y);
        c.bezierCurveTo(0.28, y - 0.27, 0.65, y + 0.4, 1, y - 0.16);
      }
      c.lineTo(1, 1);
      c.fill();
    }
  }
  if (motif === "frame") c.strokeRect(0.025, 0.055, 0.95, 0.89);
  if (motif === "grid")
    for (let i = -1; i < 1; i += 0.06) {
      c.beginPath();
      c.moveTo(i, 0);
      c.lineTo(i + 0.4, 1);
      c.stroke();
    }
  c.restore();
}
function text(c, l, d, w) {
  const lines = l.text.split("\n");
  const size = Math.min(d.w * l.size, d.h * 0.22);
  const set = (s) => {
    c.font = `${l.italic ? "italic " : ""}${l.bold ? 750 : 400} ${s}px "${fonts[l.font]} Variable", sans-serif`;
    c.letterSpacing = `${(l.spacing * s) / 100}px`;
  };
  set(size);
  const width = () => Math.max(1, ...lines.map((s) => c.measureText(s).width));
  const fitted = Math.min(size, (size * w) / width());
  set(fitted);
  c.textBaseline = "middle";
  c.textAlign = l.align;
  const x = l.align === "center" ? 0 : l.align === "left" ? -w / 2 : w / 2;
  lines.forEach((s, i) => {
    const y = (i - (lines.length - 1) / 2) * fitted * l.leading;
    if (l.outline) {
      c.strokeStyle = l.stroke;
      c.lineWidth = l.outline;
      c.lineJoin = "round";
      c.strokeText(s, x, y, w);
    }
    c.fillText(s, x, y, w);
    if (l.underline) {
      const a = Math.min(w, c.measureText(s).width);
      c.fillRect(
        x - (l.align === "center" ? a / 2 : l.align === "right" ? a : 0),
        y + fitted * 0.48,
        a,
        fitted * 0.05,
      );
    }
  });
  return fitted * lines.length * l.leading;
}
function shape(c, kind, w, h, r) {
  c.beginPath();
  if (kind === "rect") {
    c.roundRect(-w / 2, -h / 2, w, h, r);
    c.fill();
    return;
  }
  c.scale(w / 2, h / 2);
  if (kind === "circle") c.arc(0, 0, 1, 0, 7);
  if (kind === "triangle") {
    c.moveTo(0, -1);
    c.lineTo(1, 1);
    c.lineTo(-1, 1);
  }
  if (kind === "line") c.rect(-1, -1, 2, 2);
  if (kind === "arrow") {
    c.moveTo(-1, -0.28);
    for (const p of [
      [0.25, -0.28],
      [0.25, -1],
      [1, 0],
      [0.25, 1],
      [0.25, 0.28],
      [-1, 0.28],
    ])
      c.lineTo(...p);
  }
  if (kind === "star")
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5,
        r = i % 2 ? 0.44 : 1;
      c.lineTo(Math.sin(a) * r, -Math.cos(a) * r);
    }
  if (kind === "heart") {
    c.moveTo(0, 1);
    c.bezierCurveTo(-2, -0.4, -0.54, -1.62, 0, -0.6);
    c.bezierCurveTo(0.54, -1.62, 2, -0.4, 0, 1);
  }
  if (kind === "pin") {
    c.moveTo(0, 1);
    c.bezierCurveTo(-2, -1.65, 2, -1.65, 0, 1);
    c.closePath();
    c.moveTo(0.28, -0.35);
    c.arc(0, -0.35, 0.28, 0, 7);
  }
  c.fill("evenodd");
}
export function paint(canvas, d, scale = 1, white = false) {
  canvas.width = Math.round(d.w * scale);
  canvas.height = Math.round(d.h * scale);
  const c = canvas.getContext("2d");
  c.scale(scale, scale);
  if (white) {
    c.fillStyle = "#fff";
    c.fillRect(0, 0, d.w, d.h);
  }
  backdrop(c, d);
  const boxes = [];
  for (const l of d.layers) {
    if (l.hidden || (l.kind === "text" && !l.text)) continue;
    const x = l.x * d.w,
      y = l.y * d.h,
      w = l.w * d.w,
      a = (l.angle * Math.PI) / 180;
    let h = l.h * d.h;
    c.save();
    c.translate(x, y);
    c.rotate(a);
    c.globalAlpha = l.alpha;
    c.fillStyle = l.color;
    if (l.shadow) {
      c.shadowColor = "#08052388";
      c.shadowBlur = l.shadow * scale;
      c.shadowOffsetY = l.shadow * scale * 0.45;
    }
    if (l.flip) c.scale(-1, 1);
    if (l.kind === "text") h = text(c, l, d, w);
    else if (l.kind === "image") {
      const im = l.image;
      const z = Math.max(w / im.width, h / im.height) * l.crop;
      const iw = im.width * z,
        ih = im.height * z;
      c.beginPath();
      c.roundRect(-w / 2, -h / 2, w, h, l.radius);
      if (l.shadow) {
        c.fill();
        c.shadowColor = "transparent";
      }
      c.clip();
      c.filter = `brightness(${l.brightness}%) contrast(${l.contrast}%) saturate(${l.saturation}%) blur(${l.blur * scale}px)`;
      c.drawImage(
        im,
        -iw / 2 + ((iw - w) * l.panX) / 2,
        -ih / 2 + ((ih - h) * l.panY) / 2,
        iw,
        ih,
      );
    } else shape(c, l.kind, w, h, l.radius);
    c.restore();
    boxes.push({ x, y, w, h, a, l });
  }
  return boxes;
}
