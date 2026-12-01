import * as THREE from 'three';
import { frame, row, FONT_MONO } from './canvasText.js';
import { drawMap } from './MapDraw.js';
import { SPECIES, SPECIES_ORDER } from '../game/Species.js';
import { MISSIONS } from '../game/Missions.js';

const PAGES = ['status', 'inventory', 'objectives', 'research', 'map'];
const PAGE_LABEL = { status: 'Status', inventory: 'Inventory', objectives: 'Objectives', research: 'Research', map: 'Map' };

/**
 * The VR field device, strapped to the left wrist. Its pages are cycled with
 * the left thumbstick. Its content is the same data as the desktop panels.
 */
export class WristDevice {
  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.width = 1024;      // double resolution: crisp text on the wrist
    this.canvas.height = 768;
    this.ctx = this.canvas.getContext('2d');
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.16, 0.12),
      new THREE.MeshBasicMaterial({ map: this.texture, transparent: true, depthTest: false })
    );
    this.mesh.renderOrder = 998;
    this.mesh.visible = false;
    this.page = 0;
    this.timer = 0;
    this.dirty = true;
  }

  get pageName() { return PAGES[this.page]; }

  next() {
    this.page = (this.page + 1) % PAGES.length;
    this.dirty = true;
  }

  update(dt, data) {
    this.timer -= dt;
    if (this.dirty || this.timer <= 0) {
      this.timer = 0.25;
      this.dirty = false;
      this.draw(data);
    }
  }

  draw(d) {
    const { ctx } = this;
    const w = 512, h = 384;
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    frame(ctx, w, h, '#9fb88a');
    ctx.font = `18px ${FONT_MONO}`;
    ctx.fillStyle = '#9fb88a';
    ctx.fillText(`FIELD DEVICE · ${PAGE_LABEL[this.pageName].toUpperCase()}`, 28, 40);
    ctx.textAlign = 'right';
    ctx.fillText(`${this.page + 1}/${PAGES.length}`, w - 28, 40);
    ctx.textAlign = 'left';

    if (this.pageName === 'status') {
      let y = 84;
      y = bar(ctx, 'Health', d.health / d.maxHealth, 28, y, w - 56, '#c4553f');
      y = bar(ctx, 'Stamina', d.stamina / d.maxStamina, 28, y + 8, w - 56, '#9fb88a');
      y = row(ctx, 'Tool', d.tool, 28, y + 18, w - 56);
      y = row(ctx, 'Medkits · flares', `${d.medkits} · ${d.flares}`, 28, y, w - 56);
      row(ctx, 'Signal components', `${d.components}/3 recovered`, 28, y, w - 56);
    } else if (this.pageName === 'inventory') {
      let y = 84;
      y = row(ctx, 'Revolver', d.ammo, 28, y, w - 56);
      y = row(ctx, 'Flashlight', d.light, 28, y, w - 56);
      y = row(ctx, 'Spare batteries · medkits · flares', `${d.batteries} · ${d.medkits} · ${d.flares}`, 28, y, w - 56);
      row(ctx, 'Signal components', `${d.components}/3`, 28, y, w - 56);
    } else if (this.pageName === 'objectives') {
      let y = 84;
      ctx.font = `22px ${FONT_MONO}`;
      ctx.fillStyle = '#ece7da';
      ctx.fillText(d.missionTitle, 28, y);
      y += 40;
      for (const o of d.objectives) {
        ctx.font = `20px ${FONT_MONO}`;
        ctx.fillStyle = o.done ? '#7fa06a' : '#ece7da';
        const lines = wrapLines(ctx, `${o.done ? '[x]' : '[ ]'} ${o.text}`, w - 56);
        for (const line of lines) { ctx.fillText(line, 28, y); y += 26; }
        y += 8;
      }
    } else if (this.pageName === 'research') {
      let y = 84;
      ctx.font = `18px ${FONT_MONO}`;
      for (const r of d.research) {
        ctx.fillStyle = r.status === 'full' ? '#7fa06a' : r.status === 'undetected' ? '#5d6657' : '#ece7da';
        ctx.fillText(`${r.code.padEnd(6, ' ')} ${r.label}`, 28, y);
        ctx.fillStyle = '#8f9d84';
        ctx.textAlign = 'right';
        ctx.fillText(r.status.toUpperCase(), w - 28, y);
        ctx.textAlign = 'left';
        y += 34;
      }
    } else if (this.pageName === 'map') {
      drawMap(ctx, 40, 66, 432, d.map);
    }
    this.texture.needsUpdate = true;
  }
}

function bar(ctx, label, frac, x, y, width, color) {
  ctx.font = `16px ${FONT_MONO}`;
  ctx.fillStyle = '#8f9d84';
  ctx.fillText(label.toUpperCase(), x, y);
  const by = y + 10;
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fillRect(x, by, width, 14);
  ctx.fillStyle = color;
  ctx.fillRect(x, by, width * Math.max(0, Math.min(1, frac)), 14);
  return by + 14;
}

function wrapLines(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) { lines.push(line); line = word; }
    else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

export { SPECIES, SPECIES_ORDER, MISSIONS };
