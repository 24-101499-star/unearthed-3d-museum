/** Minimal event emitter. Used by game state and settings so UI and systems
 *  react to changes instead of polling each other. */
export class Emitter {
  constructor() {
    this._handlers = new Map();
  }
  on(type, handler) {
    if (!this._handlers.has(type)) this._handlers.set(type, new Set());
    this._handlers.get(type).add(handler);
    return () => this.off(type, handler);
  }
  off(type, handler) {
    this._handlers.get(type)?.delete(handler);
  }
  emit(type, payload) {
    const set = this._handlers.get(type);
    if (set) for (const fn of [...set]) fn(payload);
  }
}
