import * as THREE from 'three';

const DRAIN_PER_SECOND = 1.0;    // one battery lasts 100 seconds of light
const LOW = 20;

/**
 * Flashlight and batteries. The spotlight exists from startup (intensity 0) so
 * switching it on never changes the light count. Desktop: held low on the left
 * of the view. VR: attached to the left controller and aimed along it.
 */
export class Flashlight {
  constructor(game) {
    this.g = game;
    this.on = false;
    this.lowWarned = false;
    this.flicker = 0;

    this.light = new THREE.SpotLight(0xfff1d6, 0, 28, Math.PI / 7, 0.45, 1.3);
    this.light.castShadow = false;
    this.target = new THREE.Object3D();
    this.light.target = this.target;

    this.holder = new THREE.Group();          // moved between camera and controller
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.024, 0.16, 10),
      new THREE.MeshStandardMaterial({ color: 0x24282a, roughness: 0.4, metalness: 0.6 })
    );
    body.rotation.x = Math.PI / 2;
    this.lens = new THREE.Mesh(new THREE.CircleGeometry(0.02, 12), new THREE.MeshBasicMaterial({ color: 0x40403a }));
    this.lens.position.z = -0.081;
    this.lens.rotation.y = Math.PI;
    this.model = new THREE.Group();
    this.model.add(body, this.lens);
    this.holder.add(this.model, this.light, this.target);
    this.light.position.set(0, 0, -0.09);
    this.target.position.set(0, 0, -5);
    this.model.visible = false;
    this.attachDesktop();
  }

  attachDesktop() {
    this.g.camera.add(this.holder);
    this.holder.position.set(-0.2, -0.2, -0.35);
    this.holder.rotation.set(0.04, 0.05, 0);
  }

  attachTo(object3D) {
    object3D.add(this.holder);
    this.holder.position.set(0, 0, -0.04);
    this.holder.rotation.set(0, 0, 0);
  }

  toggle() {
    const s = this.g.state;
    if (!s.hasFlashlight) return this.g.ui.toast('You have not found a flashlight yet.', 'muted');
    if (!this.on && s.charge <= 0 && !this._swapBattery()) return this.g.ui.toast('Flashlight battery is dead. Find batteries.', 'warn');
    this.on = !this.on;
    this.g.audio.playClick?.();
    s.touch('flashlight');
    return undefined;
  }

  _swapBattery() {
    const s = this.g.state;
    if (s.batteries <= 0) return false;
    s.batteries--;
    s.charge = 100;
    this.lowWarned = false;
    s.touch('battery');
    this.g.ui.toast(`Fresh battery fitted. Spares left: ${s.batteries}.`, 'info');
    return true;
  }

  update(dt) {
    const s = this.g.state;
    this.model.visible = !!s.hasFlashlight && (this.on || this.g.xr);
    if (!this.on || !s.hasFlashlight) {
      this.light.intensity = 0;
      this.lens.material.color.setHex(0x40403a);
      return;
    }
    s.charge = Math.max(0, s.charge - DRAIN_PER_SECOND * dt);
    if (s.charge <= 0 && !this._swapBattery()) {
      this.on = false;
      this.light.intensity = 0;
      this.g.ui.toast('Flashlight battery died.', 'warn');
      s.touch('flashlight');
      return;
    }
    if (s.charge < LOW && !this.lowWarned) {
      this.lowWarned = true;
      this.g.ui.toast(`Flashlight battery low (${Math.ceil(s.charge)}%).`, 'warn');
    }
    let intensity = 9;
    if (s.charge < LOW) {          // a weak battery flickers and dims
      this.flicker -= dt;
      if (this.flicker <= 0) this.flicker = 0.05 + Math.random() * 0.4;
      intensity = (this.flicker < 0.08 ? 2 : 6) * (0.4 + s.charge / LOW * 0.6);
    }
    this.light.intensity = intensity;
    this.lens.material.color.setHex(0xfff1d6);
  }
}
