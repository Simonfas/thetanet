import React, { useEffect, useRef, useState } from "react";
import { clamp } from "./model";
import { paint } from "./draw";

export default function Stage({
  d,
  advanced,
  ids,
  select,
  commit,
  zoom,
  setZoom,
  revision,
  t,
}) {
  const canvas = useRef(),
    boxes = useRef([]),
    gesture = useRef(null),
    points = useRef(new Map());
  const [draft, setDraft] = useState(null);
  const [markers, mark] = useState([]);
  const scene = draft?.scene || d;
  useEffect(() => {
    const all = paint(
      canvas.current,
      scene,
      Math.min(1, 2000 / Math.max(scene.w, scene.h)),
    );
    boxes.current = all;
    mark(all.filter((b) => ids.includes(b.l.id)));
  }, [scene, ids, revision]);
  const point = (e) => {
    const r = canvas.current.getBoundingClientRect();
    return [
      ((e.clientX - r.left) * d.w) / r.width,
      ((e.clientY - r.top) * d.h) / r.height,
    ];
  };
  function down(e) {
    if (!advanced) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const pts = points.current;
    pts.set(e.pointerId, e);
    if (pts.size === 2) {
      const [a, b] = [...pts.values()];
      gesture.current = {
        pinch: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) || 1,
        zoom,
      };
      setDraft(null);
      return;
    }
    const [x, y] = point(e);
    const handle = e.target.dataset.handle;
    const hit = boxes.current
      .slice()
      .reverse()
      .find((b) => {
        if (handle) return b.l.id === handle;
        if (b.l.locked || b.l.role === "bg") return false;
        const u = x - b.x,
          v = y - b.y,
          C = Math.cos(b.a),
          S = Math.sin(b.a);
        return (
          Math.abs(u * C + v * S) <= b.w / 2 &&
          Math.abs(v * C - u * S) <= b.h / 2
        );
      });
    if (!hit) {
      select([]);
      return;
    }
    const { l } = hit;
    const group = d.layers
      .filter((o) => o.id === l.id || (l.group && o.group === l.group))
      .map((o) => o.id);
    const active =
      e.shiftKey || ids.includes(l.id)
        ? [...new Set([...ids, ...group])]
        : group;
    select(active);
    gesture.current = { x, y, active, hit, handle };
  }
  function move(e) {
    const g = gesture.current;
    if (!g || !points.current.has(e.pointerId)) return;
    points.current.set(e.pointerId, e);
    if (g.pinch) {
      const [a, b] = [...points.current.values()];
      if (b)
        setZoom(
          clamp(
            Math.round(
              (g.zoom *
                Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)) /
                g.pinch,
            ),
            50,
            250,
          ),
        );
      return;
    }
    const [x, y] = point(e),
      b = g.hit;
    let dx = (x - g.x) / d.w,
      dy = (y - g.y) / d.h;
    const gx = !g.handle && Math.abs(b.l.x + dx - 0.5) < 0.009,
      gy = !g.handle && Math.abs(b.l.y + dy - 0.5) < 0.015;
    if (gx) dx = 0.5 - b.l.x;
    if (gy) dy = 0.5 - b.l.y;
    const s =
      Math.hypot(x - b.x, y - b.y) /
      Math.max(1, Math.hypot(g.x - b.x, g.y - b.y));
    const layers = d.layers.map((l) => {
      if (!g.active.includes(l.id) || l.locked || l.role === "bg") return l;
      if (g.handle)
        return {
          ...l,
          w: clamp(l.w * s, 0.01, 4),
          h: clamp(l.h * s, 0.01, 4),
          size: clamp(l.size * s, 0.003, 0.8),
        };
      return { ...l, x: clamp(l.x + dx, 0, 1), y: clamp(l.y + dy, 0, 1) };
    });
    setDraft({ scene: { ...d, layers }, gx, gy });
  }
  function end(e) {
    points.current.delete(e.pointerId);
    if (draft && gesture.current && e.type !== "pointercancel")
      commit(draft.scene);
    gesture.current = null;
    setDraft(null);
  }
  return (
    <div className="viewport">
      <div
        className="sheet"
        style={{
          width: `${zoom}%`,
          maxWidth: `${Math.round((((460 * d.w) / d.h) * zoom) / 100)}px`,
          touchAction: advanced ? "none" : "auto",
        }}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={end}
        onPointerCancel={end}
      >
        <canvas ref={canvas} aria-label={t("Forhåndsvisning", "Preview")} />
        {advanced &&
          markers.map(({ x, y, w, h, a, l }) => (
            <div
              key={l.id}
              className="bounds"
              style={{
                left: `${(100 * x) / d.w}%`,
                top: `${(100 * y) / d.h}%`,
                width: `${(100 * w) / d.w}%`,
                height: `${(100 * h) / d.h}%`,
                transform: `translate(-50%,-50%) rotate(${a}rad)`,
              }}
            >
              {!l.locked && l.role !== "bg" && <i data-handle={l.id} />}
            </div>
          ))}
        {draft?.gx && <em className="vertical" />}
        {draft?.gy && <em className="horizontal" />}
      </div>
    </div>
  );
}
