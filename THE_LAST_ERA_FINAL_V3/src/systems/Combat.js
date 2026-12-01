import * as THREE from 'three';

const MAG = 6;
const RELOAD_TIME = 1.7;

/**
 * Revolver: a defensive tool, not an unlimited weapon. Shots are hitscan and
 * scare creatures rather than killing them. Gunfire is the loudest thing the
 * player can make, so it draws predators in.
 */
export class Combat {
  constructor(game) {
    this.g = game;
    this.cooldown = 0;
    this.reloadTimer = 0;
    this.flash = new THREE.PointLight(0xffc27a, 0, 8, 2);
    game.scene.add(this.flash);
    this.flashTimer = 0;
    this.kickT = 0;          // recoil animation 1 → 0
    this.desktopGun = null;  // revolver.glb clone held in view (desktop)
    this.vrGun = null;       // revolver.glb clone in the right hand (VR)
    this.muzzleSprite = null;
  }

  /** Builds the held revolvers from the supplied model. Barrel is -Z, grip +Z
   *  (measured from the geometry), real size about 26 cm. */
  attachModels(gltf, camera) {
    if (!gltf) return;
    const make = () => {
      const m = gltf.scene.clone(true);
      m.position.set(0, 0, 0); m.rotation.set(0, 0, 0); m.scale.setScalar(1);
      m.traverse((c) => { if (c.isMesh) { c.castShadow = false; c.receiveShadow = false; } });
      const pivot = new THREE.Group();
      pivot.add(m);
      const muzzle = new THREE.Object3D();
      muzzle.position.set(0, 0.03, -0.16);
      pivot.add(muzzle);
      pivot.userData.muzzle = muzzle;
      pivot.visible = false;
      return pivot;
    };
    this.desktopGun = make();
    this.desktopRest = new THREE.Vector3(0.17, -0.15, -0.36);
    this.desktopGun.position.copy(this.desktopRest);
    camera.add(this.desktopGun);
    this.vrGun = make();
    this.vrGun.position.set(0, 0.035, -0.05);
    this.vrGun.rotation.x = -0.35;   // align the barrel with the controller's pointing ray
    const tex = new THREE.CanvasTexture((() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,230,170,1)'); r.addColorStop(0.4, 'rgba(255,150,60,0.7)'); r.addColorStop(1, 'rgba(255,120,40,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return c; })());
    this.muzzleSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.muzzleSprite.scale.set(0.18, 0.18, 1);
    this.muzzleSprite.visible = false;
    this.g.scene.add(this.muzzleSprite);
  }

  /** Puts the VR revolver into a controller grip (called when hands are known). */
  holdInHand(grip) {
    if (this.vrGun && grip && this.vrGun.parent !== grip) grip.add(this.vrGun);
  }

  /** The held gun currently in use, or null. */
  heldGun() {
    if (this.g.xr) return this.vrGun && this.vrGun.visible ? this.vrGun : null;
    return this.desktopGun && this.desktopGun.visible ? this.desktopGun : null;
  }

  get reloading() { return this.reloadTimer > 0; }

  update(dt) {
    this.cooldown = Math.max(0, this.cooldown - dt);
    if (this.reloadTimer > 0) {
      this.reloadTimer -= dt;
      if (this.reloadTimer <= 0) this._finishReload();
    }
    this.flashTimer -= dt;
    if (this.flashTimer <= 0) {
      this.flash.intensity = 0;
      if (this.muzzleSprite) this.muzzleSprite.visible = false;
    }
    this.kickT = Math.max(0, this.kickT - dt * 6);
    this._animateGuns();
  }

  _animateGuns() {
    const s = this.g.state;
    if (this.desktopGun) {
      const show = !this.g.xr && s.hasRevolver && this.g.tool === 'revolver';
      this.desktopGun.visible = show;
      if (show) {
        const k = this.kickT * this.kickT;
        const aim = this.g.aiming ? 1 : 0;
        // Aiming brings the gun toward the centre of the view.
        this.desktopGun.position.set(this.desktopRest.x * (1 - 0.75 * aim), this.desktopRest.y * (1 - 0.35 * aim) , this.desktopRest.z + k * 0.06);
        let rx = k * 0.35;
        let rz = 0;
        if (this.reloading) {
          // Reload: dip the gun and roll it open, then bring it back.
          const p = 1 - this.reloadTimer / RELOAD_TIME;
          const w = Math.sin(Math.min(1, p) * Math.PI);
          this.desktopGun.position.y -= 0.12 * w;
          rx -= 0.5 * w;
          rz = 0.9 * w;
        }
        this.desktopGun.rotation.set(rx, 0, rz);
      }
    }
    if (this.vrGun) {
      this.vrGun.visible = this.g.xr && s.hasRevolver;
      const k = this.kickT * this.kickT;
      this.vrGun.rotation.x = -0.35 + k * 0.3;   // recoil rotation only: never moves the camera
      this.vrGun.rotation.z = this.reloading ? 0.9 * Math.sin(Math.min(1, 1 - this.reloadTimer / RELOAD_TIME) * Math.PI) : 0;
    }
  }

  fire(origin, dir, { spread = 0 } = {}) {
    const g = this.g;
    const s = g.state;
    if (!s.hasRevolver) return g.ui.toast('You have no weapon equipped.', 'muted');
    if (this.reloading || this.cooldown > 0) return;
    if (s.cylinder <= 0) {
      this.cooldown = 0.5;
      g.audio.playOneShot(g.sfx.empty, { volume: 0.6 });
      return g.ui.toast('Click. Empty. Press R to reload.', 'warn');
    }
    s.cylinder--;
    s.touch('ammo');
    this.cooldown = 0.6;
    this.kickT = 1;

    const aim = dir.clone();
    if (spread > 0) {
      aim.x += (Math.random() - 0.5) * spread;
      aim.y += (Math.random() - 0.5) * spread;
      aim.normalize();
    }
    g.audio.playOneShot(g.sfx.fire, { volume: 0.9 });
    this._muzzle(origin, aim);
    g.noise.emit(origin.x, origin.z, 60, 'gunshot', 1.2);
    g.kick(0.025);

    const hit = g.creatures.raycastAnimals(origin, aim, 70);
    if (hit) {
      hit.animal.scareFrom(origin.x, origin.z, 7);
      s.scares++;
      s.touch('scare');
      g.ui.hitMarker();
      g.onShotHit?.(hit.animal);
    }
  }

  reload() {
    const s = this.g.state;
    if (!s.hasRevolver) return;
    if (this.reloading) return;
    if (s.cylinder >= MAG) return this.g.ui.toast('Cylinder already full.', 'muted');
    if (s.reserve <= 0) return this.g.ui.toast('No spare rounds.', 'warn');
    this.reloadTimer = RELOAD_TIME;
    this.g.audio.playOneShot(this.g.sfx.reload, { volume: 0.8 });
    this.g.ui.toast('Reloading…', 'muted');
  }

  _finishReload() {
    const s = this.g.state;
    const need = Math.min(MAG - s.cylinder, s.reserve);
    s.cylinder += need;
    s.reserve -= need;
    s.touch('ammo');
  }

  _muzzle(origin, dir) {
    const gun = this.heldGun();
    const at = gun ? gun.userData.muzzle.getWorldPosition(new THREE.Vector3()) : origin.clone().addScaledVector(dir, 0.8);
    this.flash.position.copy(at);
    this.flash.intensity = 6;
    if (this.muzzleSprite) {
      this.muzzleSprite.position.copy(at);
      this.muzzleSprite.visible = true;
    }
    this.flashTimer = 0.06;
  }
}
