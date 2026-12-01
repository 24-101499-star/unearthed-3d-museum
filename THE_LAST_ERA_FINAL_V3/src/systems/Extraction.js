import * as THREE from 'three';

const DURATION = 150;   // seconds from transmission to the rescue team landing
const PULSE_EVERY = 12; // seconds between beacon noises that draw predators in

/**
 * Mission 5: the rescue set piece. Transmitting turns the landing zone into a
 * beacon. The beacon's noise draws predators toward it. The player must reach
 * the clearing and stay inside it when the timer runs out.
 */
export class Extraction {
  constructor(game) {
    this.g = game;
    this.state = 'idle';   // idle | active | success | failed
    this.timer = 0;
    this.pulseTimer = 0;
    this.lz = null;
    this.beam = null;
    this.announced = new Set();
  }

  get active() { return this.state === 'active'; }
  get remaining() { return Math.max(0, this.timer); }

  start(lz) {
    this.lz = lz;
    this.state = 'active';
    this.timer = DURATION;
    this.pulseTimer = 0;
    this.announced = new Set();
    lz.light.intensity = 6;
    for (const top of lz.postTops) top.material.color.setHex(0xff7a45);
    lz.ring.material.opacity = 0.55;
    const geo = new THREE.CylinderGeometry(1.2, 2.2, 60, 24, 1, true);
    const mat = new THREE.MeshBasicMaterial({
      color: 0x9fe8ff, transparent: true, opacity: 0.14, side: THREE.DoubleSide,
      depthWrite: false, blending: THREE.AdditiveBlending,
    });
    this.beam = new THREE.Mesh(geo, mat);
    this.beam.position.set(lz.x, 30, lz.z);
    this.g.scene.add(this.beam);
    this.g.noise.emit(lz.x, lz.z, 60, 'beacon', 2.5);
  }

  update(dt, playerPos) {
    if (this.state !== 'active') return;
    const g = this.g;
    this.timer -= dt;
    this.pulseTimer -= dt;
    if (this.pulseTimer <= 0) {
      this.pulseTimer = PULSE_EVERY;
      g.noise.emit(this.lz.x, this.lz.z, 55, 'beacon', 2.5);
    }
    this.beam.material.opacity = 0.12 + Math.sin(performance.now() * 0.002) * 0.04;
    for (const mark of [60, 30, 10]) {
      if (this.timer <= mark && !this.announced.has(mark)) {
        this.announced.add(mark);
        g.ui.toast(`Rescue team: ${mark} seconds to landing. Hold the clearing.`, 'warn', 4);
      }
    }
    if (this.timer <= 0) this._resolve(playerPos);
  }

  inside(playerPos) {
    if (!this.lz) return false;
    return Math.hypot(playerPos.x - this.lz.x, playerPos.z - this.lz.z) < this.lz.radius;
  }

  _resolve(playerPos) {
    if (this.inside(playerPos)) {
      this.state = 'success';
      this.g.onRescued();
    } else {
      this.state = 'failed';
      this.g.onRescueWithdrawn();
    }
    this._clearBeam();
  }

  _clearBeam() {
    if (this.beam) {
      this.g.scene.remove(this.beam);
      this.beam.geometry.dispose();
      this.beam.material.dispose();
      this.beam = null;
    }
  }

  /** Used when the player is sent back to camp after a failed rescue. */
  reset() {
    this._clearBeam();
    if (this.lz) {
      this.lz.light.intensity = 0;
      for (const top of this.lz.postTops) top.material.color.setHex(0x3a2416);
      this.lz.ring.material.opacity = 0;
    }
    this.state = 'idle';
    this.timer = 0;
  }
}
