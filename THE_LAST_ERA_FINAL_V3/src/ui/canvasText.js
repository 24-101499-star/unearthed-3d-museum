/** Shared drawing helpers for every canvas-based panel (diegetic, wrist, world). */

export const FONT_MONO = '"Courier New", ui-monospace, monospace';

/** Dark field-notebook frame with corner brackets and faint scanlines. */
export function frame(ctx, w, h, accent = '#9fb88a') {
  ctx.fillStyle = 'rgba(7, 12, 9, 0.84)';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(159, 184, 138, 0.045)';
  for (let y = 0; y < h; y += 6) ctx.fillRect(0, y, w, 2);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  ctx.strokeRect(6, 6, w - 12, h - 12);
  const L = Math.round(Math.min(w, h) * 0.08);
  ctx.lineWidth = 6;
  for (const [x, y, sx, sy] of [[6, 6, 1, 1], [w - 6, 6, -1, 1], [6, h - 6, 1, -1], [w - 6, h - 6, -1, -1]]) {
    ctx.beginPath();
    ctx.moveTo(x, y + sy * L);
    ctx.lineTo(x, y);
    ctx.lineTo(x + sx * L, y);
    ctx.stroke();
  }
}

/** Splits text into lines that fit maxWidth in the current font. */
export function wrap(ctx, text, maxWidth) {
  const words = String(text).split(/\s+/);
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/** Label above a wrapped value. Returns the y position after the row. */
export function row(ctx, label, value, x, y, maxWidth) {
  ctx.font = `16px ${FONT_MONO}`;
  ctx.fillStyle = '#8f9d84';
  ctx.fillText(label.toUpperCase(), x, y);
  ctx.font = `22px ${FONT_MONO}`;
  ctx.fillStyle = '#ece7da';
  let yy = y + 26;
  for (const line of wrap(ctx, value, maxWidth)) {
    ctx.fillText(line, x, yy);
    yy += 28;
  }
  return yy + 8;
}
