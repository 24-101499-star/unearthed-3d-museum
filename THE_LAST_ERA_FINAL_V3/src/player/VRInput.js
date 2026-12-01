import * as THREE from 'three';
import { XRControllerModelFactory } from 'three/examples/jsm/webxr/XRControllerModelFactory.js';

/** xr-standard button indices that have no WebXR event of their own. */
const BUTTON_NAMES = {
  'right:4': 'A', 'right:5': 'B', 'right:3': 'stick-press',
  'left:4': 'X', 'left:5': 'Y', 'left:3': 'stick-press',
};

/**
 * Both VR controllers: models, aim rays, and every button. Trigger and grip
 * arrive as WebXR events; face buttons and thumbstick presses are polled each
 * frame with edge detection, so a held button fires once.
 *
 * Hands are identified from the 'connected' event. Until it fires, index 0 is
 * treated as left and index 1 as right.
 */
export class VRInput {
  constructor(renderer, player, handlers) {
    this.renderer = renderer;
    this.player = player;
    this.h = handlers;
    this.controllers = [];
    this.grips = [];
    this.prev = new Map();
    this.wrist = null;
    // Controller meshes are vendored in public/xr-profiles (Meta Touch + generic
    // fallbacks), so VR works offline instead of fetching them from a CDN.
    const factory = new XRControllerModelFactory().setPath('./xr-profiles');
    const rayGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, -1)]);

    for (let i = 0; i < 2; i++) {
      const grip = renderer.xr.getControllerGrip(i);
      grip.add(factory.createControllerModel(grip));
      player.dolly.add(grip);
      this.grips.push(grip);

      const controller = renderer.xr.getController(i);
      controller.userData.index = i;
      controller.addEventListener('connected', (e) => {
        controller.userData.handedness = e.data.handedness;
      });
      controller.addEventListener('selectstart', () => this.h.onSelectStart?.(this.handOf(controller)));
      controller.addEventListener('selectend', () => this.h.onSelectEnd?.(this.handOf(controller)));
      controller.addEventListener('squeezestart', () => this.h.onSqueeze?.(this.handOf(controller)));

      const ray = new THREE.Line(rayGeo, new THREE.LineBasicMaterial({ color: 0x9fb88a }));
      ray.scale.z = 4;
      ray.visible = false;
      controller.add(ray);
      controller.userData.ray = ray;
      player.dolly.add(controller);
      this.controllers.push(controller);
    }
  }

  handOf(controller) {
    return controller.userData.handedness || (this.controllers.indexOf(controller) === 0 ? 'left' : 'right');
  }

  controllerFor(hand) {
    return this.controllers.find((c) => c.userData.handedness === hand) || this.controllers[hand === 'left' ? 0 : 1];
  }

  setRay(hand, visible, color = 0x9fb88a) {
    const c = this.controllerFor(hand);
    if (!c) return;
    c.userData.ray.visible = visible;
    c.userData.ray.material.color.setHex(color);
  }

  /** The wrist device follows the left hand's grip pose. */
  setWrist(mesh) {
    this.wrist = mesh;
  }

  _placeWrist() {
    if (!this.wrist) return;
    const left = this.controllerFor('left');
    const idx = this.controllers.indexOf(left);
    const grip = idx >= 0 ? this.grips[idx] : null;
    if (!grip || !grip.visible || !this.renderer.xr.isPresenting) {
      this.wrist.visible = false;
      return;
    }
    this.wrist.visible = true;
    grip.getWorldPosition(this.wrist.position);
    this.wrist.quaternion.copy(grip.getWorldQuaternion(new THREE.Quaternion()));
    this.wrist.translateY(0.07);
    this.wrist.translateZ(-0.02);
    this.wrist.rotateX(-Math.PI / 2 + 0.7);
  }

  update(session) {
    this._placeWrist();
    if (!session) return;
    for (const source of session.inputSources) {
      const hand = source.handedness;
      const gp = source.gamepad;
      if (!gp || (hand !== 'left' && hand !== 'right')) continue;
      // Left thumbstick pushed forward (axis y < -0.75) fires once per push.
      if (hand === 'left' && gp.axes && gp.axes.length >= 2) {
        const y = gp.axes[gp.axes.length - 1];
        const was = this.prev.get('left:stick-up') ?? false;
        const now = was ? y < -0.4 : y < -0.75;
        if (now && !was) this.h.onButton?.(hand, 'stick-up');
        this.prev.set('left:stick-up', now);
      }
      for (const [key, name] of Object.entries(BUTTON_NAMES)) {
        const [h, idx] = key.split(':');
        if (h !== hand) continue;
        const pressed = !!gp.buttons[Number(idx)]?.pressed;
        const k = `${hand}:${idx}`;
        const was = this.prev.get(k) ?? false;
        if (pressed && !was) this.h.onButton?.(hand, name);
        this.prev.set(k, pressed);
      }
    }
  }
}
