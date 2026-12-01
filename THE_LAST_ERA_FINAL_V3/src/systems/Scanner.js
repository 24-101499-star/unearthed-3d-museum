/**
 * Hold-to-scan research tool. A creature needs a quick scan to be classified
 * (partial) and a longer one for the full profile. Clues (footprint trails)
 * take a short scan and then play an Echo of the past. Scanning is loud near
 * predators, which can ruin the scan.
 */
const CREATURE_PARTIAL_AT = 1.5;
const CREATURE_FULL_AT = 4.0;
const CLUE_SCAN_AT = 2.2;
const MAX_SCAN_DIST = 20;

export class Scanner {
  constructor(game) {
    this.game = game;
    this.held = false;
    this.target = null;
    this.progress = 0;
    this.noiseTimer = 0;
    this.lostFor = 0;   // seconds the current target has been out of focus
  }

  setHeld(value) {
    this.held = value;
    if (!value) this._reset();
  }

  _reset() {
    this.target = null;
    this.progress = 0;
    this.lostFor = 0;
    this.game.ui.setScanProgress(0, '');
  }

  update(dt, focus, player) {
    const g = this.game;
    if (!this.held || !g.state.hasScanner) {
      if (this.target) this._reset();
      return;
    }
    const valid = focus && focus.kind !== 'interact' && focus.distance <= MAX_SCAN_DIST;
    if (!valid || (this.target && focus.target !== this.target)) {
      // Brief loss of focus (an animal stepping across the beam, a moving
      // target leaving the cone) pauses the scan instead of resetting it.
      if (this.target) {
        this.lostFor += dt;
        if (this.lostFor > 0.5) this._reset();
        return;
      }
      if (!valid) return;
    }
    this.lostFor = 0;
    const { target, kind } = focus;
    if (target !== this.target) {
      this.target = target;
      this.progress = 0;
    }

    if (kind === 'creature') {
      const status = g.state.researchStatus(target.id);
      if (status === 'full') return this._reset();
      this.progress += dt;
      this.progress = Math.min(this.progress, CREATURE_FULL_AT);
      g.ui.setScanProgress(this.progress / CREATURE_FULL_AT, status === 'partial' ? 'Deep scan' : 'Classifying');
      if (this.progress >= CREATURE_PARTIAL_AT && (status === 'undetected' || status === 'detected')) g.onScanPartial(target);
      if (this.progress >= CREATURE_FULL_AT) {
        g.onScanFull(target);
        this._reset();
      }
    } else if (kind === 'clue') {
      if (g.state.clues[target.userData.clue.id]) return this._reset();
      this.progress += dt;
      g.ui.setScanProgress(Math.min(1, this.progress / CLUE_SCAN_AT), 'Reading trace');
      if (this.progress >= CLUE_SCAN_AT) {
        g.onClueScanned(target.userData.clue);
        this._reset();
      }
    }

    // Scanning is loud: predators within earshot can notice it.
    this.noiseTimer -= dt;
    if (this.noiseTimer <= 0 && player) {
      this.noiseTimer = 0.5;
      g.noise.emit(player.x, player.z, 6, 'scan', 0.6);
    }
  }
}
