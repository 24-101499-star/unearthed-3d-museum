import * as THREE from 'three';
import { settings } from '../core/Settings.js';
import { SPECIES } from '../game/Species.js';
import { SPAWNS } from '../creatures/CreatureManager.js';
import { DiegeticPanel } from '../ui/DiegeticPanel.js';
import { frame, row, FONT_MONO } from '../ui/canvasText.js';

const _anchor = new THREE.Vector3();
const ROLE = Object.fromEntries(SPAWNS.map((s) => [s.id, s.defensive ? 'defensive' : s.role]));
const PRELIM = {
  predator: 'HIGH (estimated)',
  stalker: 'HIGH (estimated)',
  defensive: 'MODERATE (estimated)',
  herbivore: 'LOW (estimated)',
  flyer: 'LOW (estimated)',
  'flyer-small': 'NONE (estimated)',
};

/**
 * Diegetic creature identification. The panel shows for whichever creature or
 * trace the player is looking at, and never pauses the world. Information
 * depends on research: undetected → detected (unidentified) → partial
 * (classified) → full (researched).
 */
export class Identification {
  constructor(game) {
    this.g = game;
    this.panel = new DiegeticPanel(game.scene, { width: 640, height: 440 });
    this.panel.texture.anisotropy = game.renderer.capabilities.getMaxAnisotropy();
    this.lastKey = '';
    this.data = null;
    this._screen = new THREE.Vector3();
  }

  update(dt, focus) {
    const g = this.g;
    let visible = false;
    if (focus && settings.get('showLabels') && focus.distance <= 28) {
      if (focus.kind === 'creature') {
        const a = focus.target;
        if (g.state.researchStatus(a.id) === 'undetected') g.onFirstDetection(a);
        const status = g.state.researchStatus(a.id);
        const key = `creature|${a.id}|${status}|${Math.round(focus.distance)}`;
        this.panel.setVisible(true, a.aimPoint(_anchor), focus.distance);
        visible = true;
        if (key !== this.lastKey) {
          this.lastKey = key;
          const data = this._creatureData(a.id, status, focus.distance);
          this.data = data;
          this.panel.draw((ctx, w, h) => drawCreature(ctx, w, h, data));
        }
      } else if (focus.kind === 'clue') {
        const clue = focus.target.userData.clue;
        const done = !!g.state.clues[clue.id];
        const key = `clue|${clue.id}|${done}|${Math.round(focus.distance)}`;
        focus.target.getWorldPosition(_anchor);
        _anchor.y += 0.8;
        this.panel.setVisible(true, _anchor, focus.distance);
        visible = true;
        if (key !== this.lastKey) {
          this.lastKey = key;
          const label = clue.label;
          const dist = focus.distance;
          const evidence = clue.kind === 'evidence';
          this.data = {
            header: evidence ? 'TRACE · EXPEDITION EVIDENCE' : 'TRACE · FOOTPRINTS', title: label, accent: '#7fd6cc',
            rows: [['Range', `${dist.toFixed(0)} m`], ['Status', done ? 'Reconstructed' : 'Hold scan to reconstruct'],
              ['Note', evidence ? 'Scanning this replays what the expedition team did here.' : 'Scanning this trace plays an echo of the animal that made it.']],
          };
          this.panel.draw((ctx, w, h) => drawTrace(ctx, w, h, { label, done, dist, evidence }));
        }
      }
    }
    if (!visible) this.panel.setVisible(false);
    // Desktop: crisp HTML panel beside the animal. VR: the world-space panel.
    this.panel.domMode = !this.g.xr;
    this.panel.update(dt, this.g.camera);
    if (!this.g.xr) {
      if (visible && this.data) {
        const v = this._screen.copy(this.panel.anchor).project(this.g.camera);
        const onScreen = v.z < 1 && Math.abs(v.x) < 1.2 && Math.abs(v.y) < 1.2;
        this.g.ui.setIdPanel(onScreen ? this.data : null, onScreen ? { x: (v.x + 1) / 2, y: (1 - v.y) / 2 } : null);
      } else {
        this.g.ui.setIdPanel(null);
      }
    }
  }

  _creatureData(id, status, dist) {
    const sp = SPECIES[id];
    const role = ROLE[id];
    const prelim = PRELIM[role] ?? 'UNKNOWN';
    const range = `${dist.toFixed(0)} m`;
    if (!sp || status === 'detected' || status === 'undetected') {
      return {
        header: 'CONTACT · UNIDENTIFIED',
        title: 'Unidentified animal',
        accent: role === 'predator' || role === 'stalker' ? '#c4553f' : '#9fb88a',
        rows: [['Range', range], ['Threat (estimate)', prelim], ['Next', 'Hold scan to classify']],
      };
    }
    if (status === 'partial') {
      return {
        header: `${sp.code} · CLASSIFIED`,
        title: sp.name,
        accent: sp.threat.startsWith('EXTREME') || sp.threat.startsWith('HIGH') ? '#c4553f' : '#9fb88a',
        rows: [['Class', sp.kind], ['Period', sp.period], ['Threat', sp.threat], ['Next', 'Keep scanning for the full profile']],
      };
    }
    return {
      header: `${sp.code} · FULLY RESEARCHED`,
      title: sp.name,
      accent: sp.threat.startsWith('EXTREME') || sp.threat.startsWith('HIGH') ? '#c4553f' : '#9fb88a',
      rows: [['Class', sp.kind], ['Period', sp.period], ['Threat', sp.threat], ['Fact', sp.fact]],
    };
  }
}

function drawCreature(ctx, w, h, d) {
  frame(ctx, w, h, d.accent);
  const x = 34;
  ctx.font = `18px ${FONT_MONO}`;
  ctx.fillStyle = d.accent;
  ctx.fillText(d.header, x, 46);
  ctx.font = `bold 32px ${FONT_MONO}`;
  ctx.fillStyle = '#ece7da';
  ctx.fillText(d.title, x, 92);
  let y = 132;
  for (const [label, value] of d.rows) y = row(ctx, label, value, x, y, w - x * 2);
}

function drawTrace(ctx, w, h, d) {
  frame(ctx, w, h, '#7fd6cc');
  const x = 34;
  ctx.font = `18px ${FONT_MONO}`;
  ctx.fillStyle = '#7fd6cc';
  ctx.fillText(d.evidence ? 'TRACE · EXPEDITION EVIDENCE' : 'TRACE · FOOTPRINTS', x, 46);
  ctx.font = `bold 30px ${FONT_MONO}`;
  ctx.fillStyle = '#ece7da';
  ctx.fillText(d.label, x, 92);
  let y = 132;
  y = row(ctx, 'Range', `${d.dist.toFixed(0)} m`, x, y, w - x * 2);
  y = row(ctx, 'Status', d.done ? 'Reconstructed' : 'Hold scan to reconstruct', x, y, w - x * 2);
  row(ctx, 'Note', d.evidence ? 'Scanning this replays what the expedition team did here.' : 'Scanning this trace plays an echo of the animal that made it.', x, y, w - x * 2);
}
