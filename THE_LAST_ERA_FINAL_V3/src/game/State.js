import { Emitter } from '../core/Emitter.js';

const SAVE_KEY = 'the-last-era.save.v1';

/** Fields that are kept between sessions. Everything else resets. */
const SAVED_FIELDS = [
  'medkits', 'flares', 'hasScanner', 'hasRevolver', 'cylinder', 'reserve', 'hasFlashlight', 'batteries', 'charge',
  'components', 'research', 'clues', 'echoes', 'flags', 'missionIndex',
  'completed', 'elapsed', 'scares', 'deaths',
];

const RESEARCH_RANK = { undetected: 0, detected: 1, partial: 2, full: 3 };

/** The single source of truth for gameplay values. Systems read and write here
 *  and listen for 'change'; nothing else keeps its own copy of these numbers. */
export class GameState extends Emitter {
  constructor() {
    super();
    this.reset();
  }

  reset() {
    this.health = 100;
    this.maxHealth = 100;
    this.stamina = 100;
    this.maxStamina = 100;
    this.medkits = 2;
    this.flares = 3;
    this.hasScanner = false;
    this.hasRevolver = false;
    this.cylinder = 0;       // rounds loaded in the revolver (max 6)
    this.reserve = 0;        // spare rounds
    this.hasFlashlight = false;
    this.batteries = 0;      // spare battery packs
    this.charge = 0;         // flashlight charge 0..100
    this.components = [];    // signal component ids collected
    this.research = {};      // speciesId -> 'detected' | 'partial' | 'full'
    this.clues = {};         // clueId -> true once scanned
    this.echoes = 0;         // echo reconstructions played
    this.flags = {};         // story flags
    this.missionIndex = 0;
    this.completed = [];     // objective ids
    this.elapsed = 0;
    this.scares = 0;         // times a creature was made to flee
    this.deaths = 0;
    this.dead = false;
    this.ended = null;       // 'rescued' | 'withdrawn' | null
    this.touch('reset');
  }

  /** Call after changing a field so listeners refresh. */
  touch(reason = 'change') {
    this.emit('change', { reason });
  }

  flag(name) { return !!this.flags[name]; }
  setFlag(name, value = true) {
    this.flags[name] = value;
    this.touch('flag:' + name);
  }

  researchStatus(id) { return this.research[id] || 'undetected'; }

  /** Research only ever moves forward: undetected → detected → partial → full. */
  upgradeResearch(id, status) {
    if (RESEARCH_RANK[status] > RESEARCH_RANK[this.researchStatus(id)]) {
      this.research[id] = status;
      this.touch('research:' + id);
      return true;
    }
    return false;
  }

  completeObjective(id) {
    if (this.completed.includes(id)) return false;
    this.completed.push(id);
    this.touch('objective:' + id);
    return true;
  }

  hasObjective(id) { return this.completed.includes(id); }

  addComponent(id) {
    if (this.components.includes(id)) return false;
    this.components.push(id);
    this.touch('component:' + id);
    return true;
  }

  toSave() {
    const out = { v: 1 };
    for (const key of SAVED_FIELDS) out[key] = this[key];
    return out;
  }

  save() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(this.toSave()));
      return true;
    } catch {
      return false;
    }
  }

  hasSave() {
    try { return !!localStorage.getItem(SAVE_KEY); } catch { return false; }
  }

  /** Restores saved progress. Vitals always start full, at the camp. */
  loadSave() {
    let data = null;
    try { data = JSON.parse(localStorage.getItem(SAVE_KEY)); } catch { data = null; }
    if (!data) return false;
    this.reset();
    for (const key of SAVED_FIELDS) {
      if (data[key] !== undefined) this[key] = data[key];
    }
    this.touch('load');
    return true;
  }

  clearSave() {
    try { localStorage.removeItem(SAVE_KEY); } catch { /* ignore */ }
  }
}
