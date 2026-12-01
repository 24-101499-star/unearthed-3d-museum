import * as THREE from 'three';
import { frame, wrap, FONT_MONO } from './canvasText.js';

const W = 768, H = 640, ROW = 58, FOOTER = 64;

/**
 * World-space menu for VR (pause, settings, research, game over, rescue).
 * Placed 1.4 m in front of the player when opened; it stays put and does not
 * follow the head. Point with the right controller and pull the right trigger.
 */
export class VRMenu {
  constructor(scene) {
    this.canvas = document.createElement('canvas');
    this.canvas.width = W * 2;     // double resolution: crisp text in the headset
    this.canvas.height = H * 2;
    this.ctx = this.canvas.getContext('2d');
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.2, 1.0),
      new THREE.MeshBasicMaterial({ map: this.texture, transparent: true, depthTest: false, depthWrite: false })
    );
    this.mesh.renderOrder = 1001;
    this.mesh.visible = false;
    scene.add(this.mesh);
    this.raycaster = new THREE.Raycaster();
    this.items = [];
    this.hovered = -1;
    this.title = '';
    this.body = '';
  }

  get isOpen() { return this.mesh.visible; }

  /** Rows sit at the bottom; the more items, the less room for text, so every item always fits. */
  get top() { return H - FOOTER - this.items.length * ROW; }
  get row() { return ROW; }
  get height() { return H; }

  open(title, body, items, camera) {
    this.title = title;
    this.body = body;
    this.items = items;
    this.hovered = -1;
    const fwd = camera.getWorldDirection(new THREE.Vector3());
    fwd.y = 0;
    if (fwd.lengthSq() < 1e-6) fwd.set(0, 0, -1);
    fwd.normalize();
    const eye = camera.getWorldPosition(new THREE.Vector3());
    this.mesh.position.copy(eye).addScaledVector(fwd, 1.4);
    this.mesh.position.y = eye.y - 0.1;
    this.mesh.lookAt(eye.x, this.mesh.position.y, eye.z);
    this.mesh.visible = true;
    this.draw();
  }

  /** Replaces content in place (for example after a settings change). */
  refresh(body, items) {
    if (body !== undefined) this.body = body;
    if (items) this.items = items;
    this.draw();
  }

  close() {
    this.mesh.visible = false;
    this.hovered = -1;
  }

  /** Points the right controller's ray at the menu; returns the hovered item id. */
  update(controller) {
    if (!this.isOpen || !controller) return null;
    this.raycaster.setFromXRController(controller);
    const hit = this.raycaster.intersectObject(this.mesh, false)[0];
    let index = -1;
    if (hit && hit.uv) {
      const y = (1 - hit.uv.y) * H;
      const row = Math.floor((y - this.top) / ROW);
      if (row >= 0 && row < this.items.length) index = row;
    }
    if (index !== this.hovered) {
      this.hovered = index;
      this.draw();
    }
    return index >= 0 ? this.items[index].id : null;
  }

  selected() {
    return this.hovered >= 0 ? this.items[this.hovered].id : null;
  }

  draw() {
    const { ctx } = this;
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    frame(ctx, W, H, '#9fb88a');
    ctx.fillStyle = '#9fb88a';
    ctx.font = `20px ${FONT_MONO}`;
    ctx.fillText('FIELD DEVICE', 48, 58);
    ctx.fillStyle = '#ece7da';
    ctx.font = `bold 40px ${FONT_MONO}`;
    ctx.fillText(this.title, 48, 110);
    ctx.font = `22px ${FONT_MONO}`;
    ctx.fillStyle = '#c9c4b5';
    let y = 152;
    for (const para of String(this.body).split('\n')) {
      for (const line of wrap(ctx, para, W - 96)) {
        if (y > this.top - 12) break;
        ctx.fillText(line, 48, y);
        y += 28;
      }
    }
    this.items.forEach((item, i) => {
      const top = this.top + i * ROW;
      const hot = i === this.hovered;
      ctx.fillStyle = hot ? 'rgba(159,184,138,0.28)' : 'rgba(159,184,138,0.07)';
      ctx.fillRect(48, top + 6, W - 96, ROW - 12);
      ctx.strokeStyle = hot ? '#9fe8ff' : 'rgba(159,184,138,0.4)';
      ctx.lineWidth = 2;
      ctx.strokeRect(48, top + 6, W - 96, ROW - 12);
      ctx.fillStyle = hot ? '#ffffff' : '#ece7da';
      ctx.font = `26px ${FONT_MONO}`;
      ctx.fillText(item.label, 72, top + ROW / 2 + 9);
    });
    ctx.fillStyle = '#8f9d84';
    ctx.font = `18px ${FONT_MONO}`;
    ctx.fillText('Point with the right controller · right trigger to choose', 48, H - 30);
    this.texture.needsUpdate = true;
  }
}
