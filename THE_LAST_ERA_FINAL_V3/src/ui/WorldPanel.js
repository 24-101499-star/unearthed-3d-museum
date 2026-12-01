import * as THREE from 'three';
import { frame, wrap, FONT_MONO } from './canvasText.js';

const ACCENT = { info: '#9fb88a', good: '#7fa06a', warn: '#e8c15a', mission: '#9fe8ff', danger: '#c4553f', muted: '#8f9d84' };

/**
 * A world-space message panel for VR: toasts, notes and pause text. It appears
 * in front of the player's gaze when shown, stays where it was placed (it does
 * not follow the head), and fades out after its timer.
 */
export class WorldPanel {
  constructor(scene) {
    this.canvas = document.createElement('canvas');
    this.canvas.width = 1536;      // double resolution: crisp text in the headset
    this.canvas.height = 640;
    this.ctx = this.canvas.getContext('2d');
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.2, 0.5),
      new THREE.MeshBasicMaterial({ map: this.texture, transparent: true, depthTest: false, depthWrite: false, opacity: 0 })
    );
    this.mesh.renderOrder = 997;
    this.mesh.visible = false;
    scene.add(this.mesh);
    this.timer = 0;
    this.opacity = 0;
    this.queue = [];
  }

  show(text, kind = 'info', seconds = 3.2, { title = null } = {}) {
    this.queue.push({ text, kind, seconds, title });
    if (this.timer <= 0) this._next();
  }

  /** Places the next queued message in front of the player's gaze. */
  _next() {
    const item = this.queue.shift();
    if (!item) return;
    this._draw(item);
    this.timer = item.seconds;
    this.opacity = 0;
    this.mesh.visible = true;
  }

  _draw({ text, kind, title }) {
    const { ctx } = this;
    const canvas = { width: 768, height: 320 };
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    frame(ctx, canvas.width, canvas.height, ACCENT[kind] ?? ACCENT.info);
    ctx.fillStyle = ACCENT[kind] ?? ACCENT.info;
    ctx.font = `20px ${FONT_MONO}`;
    if (title) ctx.fillText(title.toUpperCase(), 48, 56);
    ctx.fillStyle = '#ece7da';
    ctx.font = `26px ${FONT_MONO}`;
    let y = title ? 104 : 88;
    for (const line of wrap(ctx, text, canvas.width - 96)) {
      ctx.fillText(line, 48, y);
      y += 36;
    }
    this.texture.needsUpdate = true;
  }

  /** Call every frame. `camera` is used once, when a message appears. */
  update(dt, camera) {
    if (this.timer <= 0 && !this.queue.length) {
      this.opacity = Math.max(0, this.opacity - dt * 4);
      this._fade();
      if (this.opacity <= 0) this.mesh.visible = false;
      return;
    }
    if (this.timer > 0) {
      this.timer -= dt;
      if (this.mesh.visible && this.opacity === 0 && camera && !this._placed) {
        const fwd = camera.getWorldDirection(new THREE.Vector3()); // Camera override: already the view direction
        const pos = camera.getWorldPosition(new THREE.Vector3()).addScaledVector(fwd, 1.6);
        pos.y -= 0.18;
        this.mesh.position.copy(pos);
        this.mesh.lookAt(camera.getWorldPosition(new THREE.Vector3()));
        this._placed = true;
      }
      this.opacity = Math.min(1, this.opacity + dt * 5);
      if (this.timer <= 0.4) this.opacity = Math.min(this.opacity, Math.max(0, this.timer / 0.4));
      this._fade();
      if (this.timer <= 0) {
        this._placed = false;
        if (this.queue.length) this._next();
      }
    } else if (this.queue.length) {
      this._next();
    }
  }

  _fade() {
    this.mesh.material.opacity = this.opacity;
  }
}
