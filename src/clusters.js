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
