/**
 * Cheap 2D collision on the ground plane, shared by the player, the animals and
 * teleport validation.
 *  - circles:  trunks, rocks, boulders, crates ({ x, z, r })
 *  - segments: thin walls such as the tent sides ({ ax, az, bx, bz, r })
 * `resolve()` pushes a body of radius `radius` out of every shape it overlaps,
 * so movement slides along obstacles instead of stopping dead.
 */
export class Collision {
  constructor() {
    this.circles = [];
    this.segments = [];
  }

  addCircle(x, z, r) { this.circles.push({ x, z, r }); }
  addSegment(ax, az, bx, bz, r = 0.08) { this.segments.push({ ax, az, bx, bz, r }); }

  /** Moves `p` ({x, z}) out of every overlapping shape. Returns true if it moved. */
  resolve(p, radius, iterations = 2) {
    let moved = false;
    for (let it = 0; it < iterations; it++) {
      for (const c of this.circles) {
        const dx = p.x - c.x, dz = p.z - c.z;
        const min = c.r + radius;
        const d2 = dx * dx + dz * dz;
        if (d2 < min * min) {
          const d = Math.sqrt(d2) || 1e-4;
          p.x = c.x + (dx / d) * min;
          p.z = c.z + (dz / d) * min;
          moved = true;
        }
      }
      for (const s of this.segments) {
        const sx = s.bx - s.ax, sz = s.bz - s.az;
        const len2 = sx * sx + sz * sz;
        let t = len2 > 0 ? ((p.x - s.ax) * sx + (p.z - s.az) * sz) / len2 : 0;
        t = Math.max(0, Math.min(1, t));
        const cx = s.ax + sx * t, cz = s.az + sz * t;
        const dx = p.x - cx, dz = p.z - cz;
        const min = s.r + radius;
        const d2 = dx * dx + dz * dz;
        if (d2 < min * min) {
          const d = Math.sqrt(d2) || 1e-4;
          // On the line exactly: push along the wall's normal.
          const nx = d > 1e-4 ? dx / d : -sz / Math.sqrt(len2);
          const nz = d > 1e-4 ? dz / d : sx / Math.sqrt(len2);
          p.x = cx + nx * min;
          p.z = cz + nz * min;
          moved = true;
        }
      }
    }
    return moved;
  }

  /**
   * Steering: if a circle obstacle lies on the path ahead (within `look` metres),
   * bend the unit direction (dx, dz) toward the side where it is less in the way,
   * so walkers go around trunks and rocks instead of pressing into them.
   * Returns [dx, dz] (unit length).
   */
  steer(px, pz, dx, dz, radius, look = 3) {
    let best = null;
    for (const c of this.circles) {
      const rx = c.x - px, rz = c.z - pz;
      const ahead = rx * dx + rz * dz;                     // distance along the path
      const R = c.r + radius;
      if (ahead < -R * 0.2 || ahead > look + R) continue;
      const lateral = rx * dz - rz * dx;                   // signed offset to the side (n = (dz, -dx))
      if (Math.abs(lateral) < R && (!best || ahead < best.ahead)) best = { ahead, lateral, R };
    }
    if (!best) return [dx, dz];
    const away = best.lateral >= 0 ? -1 : 1;               // go to the side the obstacle is not on
    const strength = 0.6 + 1.6 * (1 - Math.abs(best.lateral) / best.R) * (1 - Math.max(0, best.ahead) / (look + best.R));
    let sx = dx + away * dz * strength;
    let sz = dz - away * dx * strength;
    const len = Math.hypot(sx, sz) || 1;
    return [sx / len, sz / len];
  }

  /** True when a body of `radius` at (x, z) overlaps any shape (teleport check). */
  blocked(x, z, radius) {
    const p = { x, z };
    return this.resolve(p, radius, 1);
  }
}
