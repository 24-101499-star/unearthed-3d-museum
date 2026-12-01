import { ZONES } from '../game/Zones.js';
import { FONT_MONO } from './canvasText.js';

const WORLD = 140;        // the ground is 140 m square, centred on camp
const HALF = WORLD / 2;

/**
 * Top-down map. Used by the desktop map panel and the VR wrist device, so both
 * show the same information.
 */
export function drawMap(ctx, x, y, size, d) {
  const k = size / WORLD;
  const px = (wx) => x + (wx + HALF) * k;
  const py = (wz) => y + (wz + HALF) * k;

  ctx.save();
  ctx.fillStyle = 'rgba(11, 17, 12, 0.96)';
  ctx.fillRect(x, y, size, size);

  ctx.strokeStyle = 'rgba(159, 184, 138, 0.12)';
  ctx.lineWidth = 1;
  for (let g = -HALF; g <= HALF; g += 20) {
    ctx.beginPath(); ctx.moveTo(px(g), py(-HALF)); ctx.lineTo(px(g), py(HALF)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(px(-HALF), py(g)); ctx.lineTo(px(HALF), py(g)); ctx.stroke();
  }

  ctx.font = `${Math.max(10, size / 34)}px ${FONT_MONO}`;
  for (const [id, z] of Object.entries(ZONES)) {
    ctx.strokeStyle = 'rgba(159, 184, 138, 0.25)';
    ctx.beginPath();
    ctx.arc(px(z.x), py(z.z), z.r * k, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(159, 184, 138, 0.5)';
    ctx.fillText(z.name.split(' ')[0].toLowerCase(), px(z.x) + 3, py(z.z) - z.r * k - 3);
  }

  for (const a of d.anchors || []) {
    ctx.fillStyle = a.color || '#e9e4d8';
    ctx.fillRect(px(a.x) - 3, py(a.z) - 3, 6, 6);
    ctx.fillStyle = '#c9c4b5';
    ctx.fillText(a.label, px(a.x) + 6, py(a.z) + 4);
  }

  if (d.lz && d.lz.active) {
    ctx.strokeStyle = '#9fe8ff';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(px(d.lz.x), py(d.lz.z), d.lz.radius * k, 0, Math.PI * 2); ctx.stroke();
  }

  for (const c of d.creatures || []) {
    ctx.fillStyle = '#c4553f';
    ctx.beginPath(); ctx.arc(px(c.x), py(c.z), Math.max(3, size / 120), 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e9e4d8';
    ctx.fillText(c.code, px(c.x) + 5, py(c.z) - 4);
  }

  if (d.objective) {
    ctx.strokeStyle = '#e8c15a';
    ctx.lineWidth = 2;
    const ox = px(d.objective.x), oy = py(d.objective.z), r = Math.max(7, size / 60);
    ctx.beginPath(); ctx.moveTo(ox, oy - r); ctx.lineTo(ox + r, oy); ctx.lineTo(ox, oy + r); ctx.lineTo(ox - r, oy); ctx.closePath(); ctx.stroke();
  }

  if (d.player) {
    const { x: wx, z: wz, yaw } = d.player;
    const cx = px(wx), cy = py(wz);
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    const s = Math.max(7, size / 45);
    ctx.fillStyle = '#ece7da';
    ctx.beginPath();
    ctx.moveTo(cx + fx * s, cy + fz * s);
    ctx.lineTo(cx - fz * s * 0.6, cy + fx * s * 0.6);
    ctx.lineTo(cx + fz * s * 0.6, cy - fx * s * 0.6);
    ctx.closePath();
    ctx.fill();
  }

  ctx.strokeStyle = 'rgba(159, 184, 138, 0.6)';
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, size - 2, size - 2);
  ctx.restore();
}
