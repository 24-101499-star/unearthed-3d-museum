/**
 * True when the segment a→b is not blocked by any occluder. Occluders are
 * vertical cylinders { x, z, r, h }: trunks, rocks and boulders. A sight line
 * is blocked only if it passes through the cylinder below its top height.
 */
export function clearLine(a, b, occluders) {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const len2 = dx * dx + dz * dz;
  for (const o of occluders) {
    let t = len2 > 1e-9 ? ((o.x - a.x) * dx + (o.z - a.z) * dz) / len2 : 0;
    t = Math.min(1, Math.max(0, t));
    const px = a.x + dx * t;
    const pz = a.z + dz * t;
    if (Math.hypot(px - o.x, pz - o.z) < o.r) {
      const h = a.y + (b.y - a.y) * t;
      if (h < o.h) return false;
    }
  }
  return true;
}
