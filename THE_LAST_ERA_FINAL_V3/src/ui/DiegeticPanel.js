import * as THREE from 'three';

const _eye = new THREE.Vector3();
const _to = new THREE.Vector3();
const _right = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);

/**
 * The scanner's identification panel. It appears close in front of the player
 * (about 1.6 m away, along the line to the animal and offset to the side so the
 * animal stays visible), keeps a fixed readable size whatever the animal's
 * distance, and a thin leader line connects it to the animal. It fades in and
 * out and never pauses the world. Works the same on desktop and in VR.
 */
export class DiegeticPanel {
  constructor(scene, { width = 640, height = 380 } = {}) {
    this.width = width;
    this.height = height;
    // Drawn at twice the logical size so text stays crisp in the headset.
    this.canvas = document.createElement('canvas');
    this.canvas.width = width * 2;
    this.canvas.height = height * 2;
    this.domMode = false;   // desktop shows the sharp HTML panel instead (see Identification)
    this.ctx = this.canvas.getContext('2d');
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;

    this.material = new THREE.MeshBasicMaterial({ map: this.texture, transparent: true, depthTest: false, depthWrite: false, opacity: 0, side: THREE.DoubleSide });
    this.plane = new THREE.Mesh(new THREE.PlaneGeometry(1, height / width), this.material);
    this.plane.renderOrder = 1000;

    this.lineGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
    this.lineMat = new THREE.LineBasicMaterial({ color: 0x9fb88a, transparent: true, opacity: 0, depthTest: false });
    this.line = new THREE.Line(this.lineGeo, this.lineMat);
    this.line.renderOrder = 999;
    this.line.frustumCulled = false;

    this.group = new THREE.Group();
    this.group.add(this.plane, this.line);
    this.group.visible = false;
    scene.add(this.group);

    this.opacity = 0;
    this.visible = false;
    this.anchor = new THREE.Vector3();
    this.distance = 6;
    this.smoothPos = null;
  }

  draw(fn) {
    this.ctx.setTransform(2, 0, 0, 2, 0, 0);
    this.ctx.clearRect(0, 0, this.width, this.height);
    fn(this.ctx, this.width, this.height);
    this.texture.needsUpdate = true;
  }

  setVisible(visible, anchor = null, distance = null) {
    this.visible = visible;
    if (anchor) this.anchor.copy(anchor);
    if (distance !== null) this.distance = distance;
  }

  /** `camera` is the player's view (desktop camera or XR head). */
  update(dt, camera) {
    const target = this.visible ? 1 : 0;
    this.opacity += (target - this.opacity) * Math.min(1, dt * 8);
    this.group.visible = this.opacity > 0.01 && !this.domMode;
    if (!this.group.visible) { this.smoothPos = null; return; }

    camera.getWorldPosition(_eye);
    _to.subVectors(this.anchor, _eye);
    const dist = _to.length();
    _to.normalize();
    _right.crossVectors(_to, _up).normalize();
    const near = Math.min(1.0, Math.max(0.7, dist * 0.6));   // about an arm's length away, never behind the animal
    const pos = _eye.clone().addScaledVector(_to, near).addScaledVector(_right, 0.36).addScaledVector(_up, -0.08);
    // Slight smoothing so the panel does not jitter when the animal moves.
    if (!this.smoothPos) this.smoothPos = pos.clone();
    else this.smoothPos.lerp(pos, Math.min(1, dt * 10));
    this.plane.position.copy(this.smoothPos);
    this.plane.lookAt(_eye);
    const w = 0.7;
    this.plane.scale.set(w, w, 1);
    this.material.opacity = this.opacity;

    // Leader line: from the panel's inner edge to the animal.
    const edge = this.smoothPos.clone().addScaledVector(_right, -w * 0.5);
    const p = this.lineGeo.attributes.position;
    p.setXYZ(0, edge.x, edge.y, edge.z);
    p.setXYZ(1, this.anchor.x, this.anchor.y, this.anchor.z);
    p.needsUpdate = true;
    this.lineMat.opacity = 0.7 * this.opacity;
  }
}
