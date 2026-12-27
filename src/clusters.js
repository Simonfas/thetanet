// Anchor each circle to a real location so neighbouring circles stay apart.
export function clusters(items, project) {
  const result = [];
  for (const item of items) {
    if (!Number.isFinite(item.lat) || !Number.isFinite(item.lng)) continue;
    const point = project(item);
    let nearest;
    let distance = 44;
    for (const cluster of result) {
      const d = Math.hypot(point.x - cluster.point.x, point.y - cluster.point.y);
      if (d < distance) {
        nearest = cluster;
        distance = d;
      }
    }
    if (nearest) nearest.group.push(item);
    else result.push({ point, group: [item] });
  }
  return result;
}

// Keep each branch intact until the user zooms near it.
export function focusedClusters(items, project, position = project) {
  const roots = new Map();
  return (zoom, focus, width, height) => {
    const base = Math.min(6, zoom);
    if (!roots.has(base))
      roots.set(base, clusters(items, item => project(item, base)));
    const visible = [];
    const radius = Math.max(100, Math.min(width, height) * 0.32);
    function visit(node, level) {
      const { x, y } = position(node.group[0], zoom);
      // A child can be up to 44 pixels from its parent at the parent's zoom.
      const reach = 44 * 2 ** (zoom - level);
      if (level < zoom && node.group.length > 1 &&
          Math.hypot(x - focus.x, y - focus.y) <= Math.max(radius, reach)) {
        node.children ??= clusters(node.group, item => project(item, level + 1));
        for (const child of node.children) visit(child, level + 1);
      } else if (x >= -40 && x <= width + 40 && y >= -40 && y <= height + 40) {
        visible.push(node);
      }
    }
    for (const root of roots.get(base)) visit(root, base);
    return visible;
  };
}
