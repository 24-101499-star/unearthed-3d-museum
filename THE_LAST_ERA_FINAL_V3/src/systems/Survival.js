import * as THREE from 'three';

const SPRINT_DRAIN = 22;
const STAMINA_REGEN = 16;
const FLARE_LIFE = 22;
const FLARE_NOISE_EVERY = 1.5;

function glowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,190,120,1)');
  grad.addColorStop(0.25, 'rgba(255,110,60,0.6)');
  grad.addColorStop(1, 'rgba(255,60,20,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Vitals and survival tools: stamina, damage, medkits and flares. Flares are a
 * real decision: they draw predators toward them for about twenty seconds.
 */
export class Survival {
  constructor(game) {
    this.g = game;
    this.staminaDelay = 0;
    this.flares = [];
    this.flareGlow = null;
    this.damageFlash = 0;
    // Fixed pool: adding lights at runtime would recompile every shader.
    this.lightPool = [0].map(() => {
      const l = new THREE.PointLight(0xff6b3d, 0, 24, 1.4);
      game.scene.add(l);
      return l;
    });
  }

  update(dt, loco) {
    const s = this.g.state;
    if (loco && loco.sprinting) {
      s.stamina = Math.max(0, s.stamina - SPRINT_DRAIN * dt);
      this.staminaDelay = 0.8;
    } else {
      this.staminaDelay = Math.max(0, this.staminaDelay - dt);
      if (this.staminaDelay <= 0) s.stamina = Math.min(s.maxStamina, s.stamina + STAMINA_REGEN * dt);
    }
    this.damageFlash = Math.max(0, this.damageFlash - dt * 1.6);
    this._updateFlares(dt);
  }

  canSprint() {
    return this.g.state.stamina > 4;
  }

  damage(amount, source) {
    const s = this.g.state;
    if (s.dead || this.g.mode === 'ended') return;
    s.health = Math.max(0, s.health - amount);
    this.damageFlash = 1;
    this.g.ui.damage(amount, source);
    s.touch('health');
    if (s.health <= 0) this.g.onPlayerDied(source);
  }

  useMedkit() {
    const s = this.g.state;
    if (s.medkits <= 0) return this.g.ui.toast('No medkits left.', 'warn');
    if (s.health >= s.maxHealth) return this.g.ui.toast('Health is already full.', 'muted');
    s.medkits--;
    s.health = Math.min(s.maxHealth, s.health + 40);
    s.touch('medkit');
    this.g.ui.toast('Medkit used. Health restored.', 'good');
  }

  /** Drops a flare in front of the player. */
  throwFlare(origin, forward) {
    const s = this.g.state;
    if (s.flares <= 0) return this.g.ui.toast('No flares left.', 'warn');
    s.flares--;
    s.touch('flares');
    const pos = origin.clone().addScaledVector(forward, 6);
    pos.y = 0.1;
    if (!this.flareGlow) this.flareGlow = glowTexture();
    const used = new Set(this.flares.map((f) => f.light));
    let light = this.lightPool.find((l) => !used.has(l));
    if (!light) {   // both lights busy: recycle the oldest flare's light
      const oldest = this.flares.shift();
      this.g.scene.remove(oldest.sprite);
      oldest.sprite.material.dispose();
      light = oldest.light;
    }
    light.position.copy(pos).setY(1.2);
    light.intensity = 5;
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.flareGlow, color: 0xffffff, transparent: true, depthWrite: false }));
    sprite.scale.set(2.4, 2.4, 1);
    sprite.position.copy(pos).setY(1.0);
    this.g.scene.add(sprite);
    this.flares.push({ pos, light, sprite, t: 0, noiseTimer: 0 });
    this.g.noise.emit(pos.x, pos.z, 42, 'flare', 2);
    this.g.ui.toast('Flare lit. Predators will come to the light.', 'warn');
  }

  _updateFlares(dt) {
    for (const f of this.flares) {
      f.t += dt;
      f.light.intensity = 4 + Math.sin(f.t * 17) * 0.6 + Math.sin(f.t * 3.1) * 0.8;
      f.sprite.material.opacity = Math.max(0, 1 - Math.max(0, f.t - FLARE_LIFE + 4) / 4);
      f.noiseTimer -= dt;
      if (f.noiseTimer <= 0) {
        f.noiseTimer = FLARE_NOISE_EVERY;
        this.g.noise.emit(f.pos.x, f.pos.z, 42, 'flare', 1.2);
      }
    }
    const alive = [];
    for (const f of this.flares) {
      if (f.t >= FLARE_LIFE) {
        f.light.intensity = 0;
        this.g.scene.remove(f.sprite);
        f.sprite.material.dispose();
      } else {
        alive.push(f);
      }
    }
    this.flares = alive;
  }
}
