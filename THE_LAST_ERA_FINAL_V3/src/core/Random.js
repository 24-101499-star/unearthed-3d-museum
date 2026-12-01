/**
 * Seeded pseudo-random numbers (mulberry32). World layout uses this instead of
 * Math.random(), so the forest is identical on every load: props never land on a
 * trail or pickup on one run and not the next. Creature behaviour still uses
 * Math.random().
 */
export function createRandom(seed = 1) {
  let a = seed >>> 0;
  return function random() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const worldRandom = createRandom(0x1a57e2a);
