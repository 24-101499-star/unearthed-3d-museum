import * as THREE from 'three';

/**
 * The "dolly" is what locomotion actually moves — both desktop WASD and VR
 * teleport/snap-turn operate on `dolly.position` / `dolly.rotation.y`, never
 * on the camera directly. In an active WebXR session, three.js overrides the
 * camera's local transform every frame from real head tracking relative to
 * the 'local-floor' reference space (= the dolly's origin), so this one rig
 * works for both desktop and VR without special-casing.
 */
export class Player {
  constructor(camera) {
    this.dolly = new THREE.Group();
    this.dolly.name = 'player-dolly';
    this.camera = camera;
    this.camera.position.set(0, 1.65, 0); // desktop eye height; ignored once an XR session takes over the camera
    this.dolly.add(this.camera);
  }

  getWorldPosition(target = new THREE.Vector3()) {
    return this.camera.getWorldPosition(target);
  }

  /** Moves the dolly so the camera's horizontal world position lands on
   *  `point`, preserving whatever horizontal offset the head currently has
   *  from the dolly origin (matters in VR: the player may be standing away
   *  from where they started in their room). */
  teleportTo(point) {
    const camWorld = this.getWorldPosition();
    const offsetX = camWorld.x - this.dolly.position.x;
    const offsetZ = camWorld.z - this.dolly.position.z;
    this.dolly.position.set(point.x - offsetX, point.y, point.z - offsetZ);
  }

  setStart(position, facingDir) {
    this.dolly.position.copy(position);
    if (facingDir) {
      this.dolly.rotation.y = Math.atan2(facingDir.x, facingDir.z);
    }
  }

  resetDesktopCameraHeight() {
    this.camera.position.set(0, 1.65, 0);
  }
}
