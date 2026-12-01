import { settings } from './Settings.js';

/**
 * Render-cost presets. Gameplay is identical at every level; only vegetation
 * density, shadow resolution and pixel ratio change. `?quality=low` in the URL
 * overrides the saved setting (used by the automated browser tests).
 */
const PRESETS = {
  low:    { ferns: 220, trees: 80, ring: 70, logs: 14, debris: 8,  shadowMap: 1024, pixelRatio: 1,   rocks: 2, antialias: false, viewDistance: 110, xrScale: 0.75 },
  medium: { ferns: 480, trees: 120, ring: 100, logs: 22, debris: 16, shadowMap: 1024, pixelRatio: 1.25, rocks: 3, antialias: true, viewDistance: 160, xrScale: 0.9 },
  high:   { ferns: 900, trees: 170, ring: 140, logs: 30, debris: 24, shadowMap: 2048, pixelRatio: 2,   rocks: 4, antialias: true, viewDistance: 250, xrScale: 1.0 },
};

export function qualityLevel() {
  const fromUrl = new URLSearchParams(location.search).get('quality');
  const level = fromUrl || settings.get('quality') || 'low';
  return PRESETS[level] ? level : 'low';
}

export function quality() {
  return PRESETS[qualityLevel()];
}
