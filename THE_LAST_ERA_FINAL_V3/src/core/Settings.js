import { Emitter } from './Emitter.js';

const KEY = 'the-last-era.settings.v1';
const DEFAULTS = {
  masterVolume: 0.8,  // 0..1
  sensitivity: 1.0,   // mouse-look multiplier
  showLabels: true,   // diegetic creature identification panels
  shadows: false,     // real-time shadows (off by default: the biggest single cost on ordinary PCs)
  quality: 'low',     // low | medium | high: vegetation density and resolution (low by default; raise it in Settings)
};

class Settings extends Emitter {
  constructor() {
    super();
    this.values = { ...DEFAULTS, ...readStorage() };
  }
  get(key) {
    return this.values[key];
  }
  set(key, value) {
    this.values[key] = value;
    try { localStorage.setItem(KEY, JSON.stringify(this.values)); } catch { /* storage may be blocked */ }
    this.emit('change', { key, value });
  }
}

function readStorage() {
  try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; }
}

export const settings = new Settings();
