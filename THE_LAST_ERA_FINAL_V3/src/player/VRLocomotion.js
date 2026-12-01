import * as THREE from 'three';

const GRAVITY = -9.8;
const ARC_SPEED = 8.5;
const ARC_SEGMENTS = 24;
const GROUND_HALF = 66;

/** Analytic landing time for a parabolic arc from height originY, velocity vy. */
function solveLandingTime(originY, vy) {
  const a = 0.5 * GRAVITY;
  const disc = vy * vy - 4 * a * originY;
  if (disc < 0) return null;
  const s = Math.sqrt(disc);
  const candidates = [(-vy + s) / (2 * a), (-vy - s) / (2 * a)].filter((t) => Number.isFinite(t) && t > 0.02);
  return candidates.length ? Math.min(...candidates) : null;
}

class FadeOverlay {
  constructor(camera) {
    this.mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(6, 6),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0, depthTest: false, depthWrite: false })
    );
    this.mesh.renderOrder = 999;
    this.mesh.position.set(0, 0, -0.12);
    this.mesh.visible = false;
    camera.add(this.mesh);
    this.state = 'idle';
    this.t = 0;
    this.half = 0.11;
    this._mid = null;
  }
  trigger(mid) {
    if (this.state !== 'idle') return;
    this.state = 'out';
    this.t = 0;
    this._mid = mid;
    this.mesh.visible = true;
  }
  update(dt) {
    if (this.state === 'idle') return;
    this.t += dt;
    if (this.state === 'out') {
      this.mesh.material.opacity = Math.min(1, this.t / this.half);
      if (this.t >= this.half) {
        this._mid?.();
        this.state = 'in';
        this.t = 0;
      }
    } else {
      this.mesh.material.opacity = Math.max(0, 1 - this.t / this.half);
      if (this.t >= this.half) {
        this.state = 'idle';
        this.mesh.visible = false;
      }
    }
  }
}

/**
 * Teleport (parabolic arc, valid/invalid landing) and snap turn. Teleporting
 * is only allowed onto open ground: not off the map and not into a trunk or rock.
 */
export class VRLocomotion {
  constructor(player, { environment, collision = null, snapAngleDeg = 35 }) {
    this.player = player;
    this.environment = environment;
    this.collision = collision;
    this.snapAngle = THREE.MathUtils.degToRad(snapAngleDeg);
    this.fade = new FadeOverlay(player.camera);
    this.aiming = null;
    this.snapReady = true;
    this.lastValid = null;

    this.arcLine = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x9fb88a }));
    this.arcLine.visible = false;
    player.dolly.add(this.arcLine);

    this.reticle = new THREE.Mesh(
      new THREE.RingGeometry(0.18, 0.26, 24),
      new THREE.MeshBasicMaterial({ color: 0x9fb88a, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
    );
    this.reticle.rotation.x = -Math.PI / 2;
    this.reticle.visible = false;
    player.dolly.add(this.reticle);
  }

  _validLanding(p) {
    if (!p || Math.abs(p.x) > GROUND_HALF || Math.abs(p.z) > GROUND_HALF) return false;
    // Never land inside a trunk, rock, boulder, crate or a tent wall.
    if (this.collision) return !this.collision.blocked(p.x, p.z, 0.4);
    for (const o of this.environment.occluders) {
      if (Math.hypot(p.x - o.x, p.z - o.z) < o.r + 0.5) return false;
    }
    return true;
  }

  beginAim(controller) {
    this.aiming = controller;
    controller.userData.ray.visible = true;
    this.arcLine.visible = true;
  }

  endAim() {
    if (!this.aiming) return;
    this.aiming.userData.ray.visible = false;
    this.aiming = null;
    this.arcLine.visible = false;
    this.reticle.visible = false;
    if (this.lastValid) {
      const target = this.lastValid.clone();
      this.fade.trigger(() => this.player.teleportTo(target));
      this.lastValid = null;
    }
  }

  _updateAim() {
    const controller = this.aiming;
    const origin = controller.getWorldPosition(new THREE.Vector3());
    // Forward is -Z for a controller's target ray, so negate its +Z axis.
    const dir = controller.getWorldDirection(new THREE.Vector3()).negate();
    const velocity = dir.clone().multiplyScalar(ARC_SPEED);
    const tLand = solveLandingTime(origin.y, velocity.y);
    const tMax = tLand ?? 0.9;

    const points = [];
    for (let i = 0; i <= ARC_SEGMENTS; i++) {
      const t = (i / ARC_SEGMENTS) * tMax;
      const w = origin.clone().addScaledVector(velocity, t);
      w.y = origin.y + velocity.y * t + 0.5 * GRAVITY * t * t;
      points.push(this.player.dolly.worldToLocal(w));
    }
    this.arcLine.geometry.dispose();
    this.arcLine.geometry = new THREE.BufferGeometry().setFromPoints(points);

    const landing = tLand !== null ? origin.clone().addScaledVector(velocity, tLand).setY(0) : null;
    const valid = this._validLanding(landing);
    this.lastValid = valid ? landing : null;
    if (landing) {
      this.reticle.visible = true;
      this.reticle.position.copy(this.player.dolly.worldToLocal(landing.clone()));
      this.reticle.material.color.set(valid ? 0x9fb88a : 0xb5543f);
    } else {
      this.reticle.visible = false;
    }
  }

  _updateSnap(session) {
    for (const source of session.inputSources) {
      if (source.handedness !== 'right' || !source.gamepad) continue;
      const axes = source.gamepad.axes;
      if (!axes || axes.length < 2) continue;
      const x = axes[axes.length - 2];
      if (Math.abs(x) < 0.25) { this.snapReady = true; continue; }
      if (this.snapReady && Math.abs(x) > 0.6) {
        this.player.dolly.rotation.y -= Math.sign(x) * this.snapAngle;
        this.snapReady = false;
      }
    }
  }

  update(dt, session) {
    this.fade.update(dt);
    if (!session) return;
    if (this.aiming) this._updateAim();
    this._updateSnap(session);
  }
}
