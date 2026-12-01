import * as THREE from 'three';

const WALK = 2.4;
const SPRINT = 4.6;
const SNEAK = 1.2;
const WORLD_RADIUS = 66;
const UP = new THREE.Vector3(0, 1, 0);
const _fwd = new THREE.Vector3();
const _right = new THREE.Vector3();
const _move = new THREE.Vector3();

/**
 * Keyboard and mouse movement. Mouse look and movement only run while the
 * pointer is locked, so an open menu never moves the player.
 *
 * Movement forward is derived from yaw (see `forward()`), not from the camera.
 */
export class DesktopLocomotion {
  constructor(player, dom, { onLockChange = () => {} } = {}) {
    this.player = player;
    this.dom = dom;
    this.onLockChange = onLockChange;
    this.locked = false;
    this.keys = Object.create(null);
    this.yaw = 0;
    this.pitch = 0;
    this.recoil = 0;
    this.sensitivity = 1;
    this.info = { moving: false, sprinting: false, sneaking: false, speed: 0 };

    this._onKeyDown = (e) => { this.keys[e.code] = true; };
    this._onKeyUp = (e) => { this.keys[e.code] = false; };
    this._onMouseMove = (e) => {
      if (!this.locked) return;
      const k = 0.0022 * this.sensitivity;
      this.yaw -= e.movementX * k;
      this.pitch = THREE.MathUtils.clamp(this.pitch - e.movementY * k, -Math.PI / 2 + 0.05, Math.PI / 2 - 0.05);
    };
    this._onLockChange = () => {
      this.locked = document.pointerLockElement === this.dom;
      this.keys = Object.create(null);
      this.onLockChange(this.locked);
    };
    document.addEventListener('keydown', this._onKeyDown);
    document.addEventListener('keyup', this._onKeyUp);
    document.addEventListener('mousemove', this._onMouseMove);
    document.addEventListener('pointerlockchange', this._onLockChange);
  }

  lock() {
    try {
      const p = this.dom.requestPointerLock();
      if (p && p.catch) p.catch(() => {});
    } catch { /* not allowed right now; the menu explains how to re-enable */ }
  }

  unlock() {
    if (document.pointerLockElement === this.dom) document.exitPointerLock();
  }

  /** Forward direction in world space (horizontal). */
  forward(out = new THREE.Vector3()) {
    return out.set(0, 0, -1).applyAxisAngle(UP, this.yaw);
  }

  setLook(yaw) {
    this.yaw = yaw;
    this.pitch = 0;
  }

  kick(amount) {
    this.recoil = Math.min(0.12, this.recoil + amount);
  }

  update(dt, { canSprint = true } = {}) {
    this.recoil *= Math.exp(-10 * dt);
    this.player.dolly.rotation.y = this.yaw;
    this.player.camera.rotation.x = this.pitch + this.recoil;

    const info = this.info;
    info.moving = false;
    info.sprinting = false;
    info.sneaking = false;
    if (!this.locked) return info;
    // Holding Ctrl keeps you crouched and quiet whether or not you are moving.
    info.sneaking = !!(this.keys.ControlLeft || this.keys.ControlRight);

    this.forward(_fwd);
    _right.set(1, 0, 0).applyAxisAngle(UP, this.yaw);
    _move.set(0, 0, 0);
    const k = this.keys;
    if (k.KeyW) _move.add(_fwd);
    if (k.KeyS) _move.sub(_fwd);
    if (k.KeyD) _move.add(_right);
    if (k.KeyA) _move.sub(_right);

    if (_move.lengthSq() > 0) {
      _move.normalize();
      info.sprinting = !info.sneaking && !!(k.ShiftLeft || k.ShiftRight) && canSprint;
      info.speed = info.sneaking ? SNEAK : info.sprinting ? SPRINT : WALK;
      info.moving = true;
      this.player.dolly.position.addScaledVector(_move, info.speed * dt);
      const p = this.player.dolly.position;
      const r = Math.hypot(p.x, p.z);
      if (r > WORLD_RADIUS) { p.x *= WORLD_RADIUS / r; p.z *= WORLD_RADIUS / r; }
    }
    return info;
  }

  dispose() {
    document.removeEventListener('keydown', this._onKeyDown);
    document.removeEventListener('keyup', this._onKeyUp);
    document.removeEventListener('mousemove', this._onMouseMove);
    document.removeEventListener('pointerlockchange', this._onLockChange);
  }
}
