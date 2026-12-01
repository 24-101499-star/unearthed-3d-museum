/**
 * Sound the player makes, as short-lived events. Predators and herbivores
 * check these each frame and react when they fall inside the event radius.
 */
export class Noise {
  constructor() {
    this.events = [];
  }
  emit(x, z, radius, kind, ttl = 0.8) {
    this.events.push({ x, z, radius, kind, ttl });
  }
  update(dt) {
    for (const e of this.events) e.ttl -= dt;
    this.events = this.events.filter((e) => e.ttl > 0);
  }
  list() {
    return this.events;
  }
}
