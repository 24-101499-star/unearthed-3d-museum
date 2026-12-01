/**
 * Named regions of the one continuous forest (world units = metres, camp at 0,0).
 * Used for mission triggers, creature territories, the map, and extraction.
 */
export const ZONES = {
  camp:     { name: 'North Ridge camp',         x: 0,    z: 0,   r: 9 },
  mammoth:  { name: 'Mammoth clearing',         x: -30,  z: -8,  r: 12 },
  station:  { name: 'Abandoned research station', x: -26, z: -30, r: 10 },
  ridge:    { name: 'North ridge',              x: 22,   z: -32, r: 12 },
  hollow:   { name: 'Fern hollow',              x: 28,   z: 8,   r: 13 },
  ravine:   { name: 'Tarbosaurus ravine',       x: 40,   z: -12, r: 12 },
  grazing:  { name: 'Grazing flats',            x: -18,  z: 22,  r: 13 },
  cache:    { name: 'Southern cache',           x: 14,   z: 30,  r: 7 },
  lz:       { name: 'Extraction clearing',      x: -36,  z: 32,  r: 12 },
};

/** Creature territories (home point and radius). */
export const TERRITORIES = {
  trex:          { x: 19, z: -5,  r: 0 },   // patrols a route instead
  tarbosaurus:   { x: 40, z: -12, r: 12 },
  mammoth:       { x: -30, z: -8, r: 9 },
  kentrosaurus:  { x: -18, z: 22, r: 9 },
  'ice-age-big-cat': { x: 28, z: 8, r: 12 },
  archaeopteryx: { x: -14, z: -2, r: 4 },
};

export function zoneAt(x, z) {
  let best = null;
  for (const [id, zone] of Object.entries(ZONES)) {
    const d = Math.hypot(x - zone.x, z - zone.z);
    if (d <= zone.r && (!best || d < best.d)) best = { id, d };
  }
  return best ? best.id : null;
}
