import * as THREE from 'three';
import { Animal } from './Creature.js';

/**
 * Where each supplied creature lives and how it behaves. Every model is one of
 * the 11 .glb files in the asset pack; all seven species appear in the forest.
 * `scale` and `forwardOffset` were measured in the running scene: sizes from each
 * rig's world bounding box, facing from the head bone's position relative to the
 * walking direction (see ASSET_REPORT.md). All walking rigs face +Z, so offset 0.
 */
export const SPAWNS = [
  { id: 'trex', file: './models/trex.glb', role: 'predator', scale: 0.85, forwardOffset: 0,
    walkSpeed: 1.1, runSpeed: 4.4, sight: 26, fov: 120, attackRange: 7.5, damage: 40, hearing: 1.0,
    roar: true, eyeHeight: 4.5, route: [[19, -18], [25, -2], [15, 15], [2, 21]], home: [19, -5] },
  { id: 'tarbosaurus', file: './models/tarbosaurus.glb', role: 'predator', scale: 1.0, forwardOffset: 0,
    walkSpeed: 0.9, runSpeed: 4.0, sight: 22, fov: 120, attackRange: 6.5, damage: 35, hearing: 0.9,
    roar: true, eyeHeight: 3.8, territory: 12, home: [40, -12] },
  { id: 'mammoth', file: './models/mammoth.glb', role: 'herbivore', scale: 1.1, forwardOffset: 0,
    walkSpeed: 0.55, runSpeed: 2.0, sight: 16, fov: 230, hearing: 0.7, territory: 9, home: [-30, -8], eyeHeight: 2.6 },
  { id: 'kentrosaurus', file: './models/kentrosaurus.glb', role: 'herbivore', defensive: true, count: 2,
    scale: 0.8, forwardOffset: 0, walkSpeed: 0.5, runSpeed: 2.2, sight: 14, fov: 230, hearing: 0.7,
    territory: 9, home: [-18, 22], damage: 12, eyeHeight: 1.4, spread: 3 },
  { id: 'ice-age-big-cat', file: './models/ice-age-big-cat.glb', role: 'stalker', scale: 1.0, forwardOffset: 0,
    walkSpeed: 0.8, runSpeed: 5.0, sight: 22, fov: 130, attackRange: 2.4, damage: 30, hearing: 1.1,
    territory: 12, home: [28, 8], eyeHeight: 1.0 },
  { id: 'pterodactyl', file: './models/pterodactyl.glb', role: 'flyer', scale: 1.5, forwardOffset: 0,
    loop: { cx: 0, cz: 0, radius: 30, height: 16, speed: 0.05 }, eyeHeight: 16 },
  { id: 'archaeopteryx', file: './models/archaeopteryx.glb', role: 'flyer-small', scale: 0.3, forwardOffset: 0,
    loop: { cx: -14, cz: -2, radius: 4, height: 3.6, speed: 0.6 }, eyeHeight: 3.6 },
];

/** Stand-in used if a creature file is missing: a labelled capsule that still
 *  runs the same AI, so the ecosystem and its objectives keep working. */
function placeholderGltf(spec) {
  const group = new THREE.Group();
  const mesh = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.5 * (spec.scale ?? 1), 1.2 * (spec.scale ?? 1), 4, 8),
    new THREE.MeshStandardMaterial({ color: 0x6b5a3a, roughness: 1 })
  );
  mesh.rotation.x = Math.PI / 2;
  mesh.position.y = 0.9 * (spec.scale ?? 1);
  group.add(mesh);
  return { scene: group, animations: [] };
}

const _frustum = new THREE.Frustum();
const _projScreen = new THREE.Matrix4();
const _sphere = new THREE.Sphere();
const _eyeC = new THREE.Vector3();

export class CreatureManager {
  constructor({ scene, assets, onEvent = () => {} }) {
    this.scene = scene;
    this.assets = assets;
    this.onEvent = onEvent;
    this.animals = [];
    this.gltfs = {};
  }

  async build() {
    for (const spec of SPAWNS) {
      const gltf = (await this.assets.optionalModel(`${spec.id} model`, spec.file)) || placeholderGltf(spec);
      this.gltfs[spec.id] = gltf;   // kept so Echoes can replay a creature's footprints
      const count = spec.count ?? 1;
      for (let i = 0; i < count; i++) {
        const animal = new Animal(spec, gltf);
        this._place(animal, spec, i, count);
        animal.onStateChange = (a, state) => this.onEvent({ type: 'state', animal: a, state });
        this.scene.add(animal.root);
        this.animals.push(animal);
      }
    }
  }

  _place(animal, spec, index, count) {
    if (spec.loop) {
      animal.root.position.set(spec.loop.cx + spec.loop.radius, spec.loop.height, spec.loop.cz);
      return;
    }
    const [hx, hz] = spec.home;
    const spread = spec.spread ?? 0;
    const offset = count > 1 ? (index - (count - 1) / 2) * spread : 0;
    animal.root.position.set(spec.route ? spec.route[0][0] : hx + offset, 0, spec.route ? spec.route[0][1] : hz);
    animal.root.rotation.y = Math.random() * Math.PI * 2;
    if (spec.route) animal.routeIndex = 0;
  }

  byId(id) {
    return this.animals.filter((a) => a.id === id);
  }

  /** Predators that can hurt the player. Used by herbivores and flyers to flee. */
  nearestPredator(pos, radius) {
    let best = null;
    for (const a of this.animals) {
      if (a.role !== 'predator' && a.role !== 'stalker') continue;
      const d = Math.hypot(a.root.position.x - pos.x, a.root.position.z - pos.z);
      if (d < radius && (!best || d < best.d)) best = { x: a.root.position.x, z: a.root.position.z, d };
    }
    return best;
  }

  /** Makes every animal near a point startled (gunshot, flare). */
  startleNear(x, z, radius, seconds = 6) {
    for (const a of this.animals) {
      if (a.role === 'flyer') continue;
      const d = Math.hypot(a.root.position.x - x, a.root.position.z - z);
      if (d < radius) a.scareFrom(x, z, seconds);
    }
  }

  /** Hides animals that are off-screen or lost in the fog, so they cost nothing to draw. */
  cull(camera, maxDistance) {
    camera.updateMatrixWorld();
    _projScreen.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    _frustum.setFromProjectionMatrix(_projScreen);
    const eye = camera.getWorldPosition(_eyeC);
    for (const a of this.animals) {
      a.aimPoint(_sphere.center);
      _sphere.radius = Math.max(a.size.x, a.size.y, a.size.z) * 0.7 + 1;
      const d = _sphere.center.distanceTo(eye);
      a.root.visible = d - _sphere.radius < maxDistance && _frustum.intersectsSphere(_sphere);
    }
  }

  update(dt, world) {
    const ctx = {
      ...world,
      nearestPredator: (pos, r) => this.nearestPredator(pos, r),
    };
    const p = world.player.pos;
    for (const a of this.animals) {
      // Distance-based update rate: far animals think 4 times a second.
      const d = Math.hypot(a.root.position.x - p.x, a.root.position.z - p.z);
      a._lodAcc = (a._lodAcc ?? 0) + dt;
      if (d > 90 && a._lodAcc < 0.25) continue;
      const step = d > 90 ? a._lodAcc : dt;
      a._lodAcc = 0;
      a.animate = a.root.visible || d < 25;   // skip skinning work for unseen animals
      a.update(step, ctx);
      if (a.role === 'flyer') this._flyerEvents(a, ctx);
    }
  }

  _flyerEvents(a, ctx) {
    // Wingbeats of a low pass are audible to nearby predators.
    if (a.flyover && a.flyover.t < 0.05) {
      this.onEvent({ type: 'noise', x: a.root.position.x, z: a.root.position.z, radius: 25, kind: 'wingbeat' });
    }
  }

  /** Returns the first animal hit by a ray (hitscan for the revolver). */
  raycastAnimals(origin, dir, maxDist) {
    let best = null;
    const center = new THREE.Vector3();
    const ray = new THREE.Ray(origin, dir);
    for (const a of this.animals) {
      a.aimPoint(center);
      const r = a.hitRadius;
      const hit = new THREE.Vector3();
      if (!ray.intersectSphere(new THREE.Sphere(center, r), hit)) continue;
      const t = hit.distanceTo(origin);
      if (t <= maxDist && (!best || t < best.t)) best = { animal: a, t, point: hit };
    }
    return best;
  }
}
