import * as THREE from 'three';

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let yy = y;
  for (const word of words) {
    const test = `${line}${word} `;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, yy);
      line = `${word} `;
      yy += lineHeight;
    } else {
      line = test;
    }
  }
  ctx.fillText(line, x, yy);
}

/** A simple always-readable world-space objective panel (plane + canvas
 *  texture). Minimal stand-in for the full diegetic/spatial UI described in
 *  the brief (§10) — enough that VR players aren't left with zero objective
 *  feedback, since the flat DOM HUD isn't visible inside the headset. */
export function createWorldSign(initialText, { width = 1.7, height = 0.55 } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 208;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;

  function redraw(text) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = 'rgba(10,16,11,0.82)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = '#9fb88a';
    ctx.lineWidth = 5;
    ctx.strokeRect(3, 3, canvas.width - 6, canvas.height - 6);
    ctx.fillStyle = '#9fb88a';
    ctx.font = '28px monospace';
    ctx.fillText('OBJECTIVE', 30, 52);
    ctx.fillStyle = '#e9e4d8';
    ctx.font = '32px monospace';
    wrapText(ctx, text, 30, 104, canvas.width - 60, 40);
    texture.needsUpdate = true;
  }
  redraw(initialText);

  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({ map: texture, transparent: true })
  );

  return { mesh, setText: redraw };
}
