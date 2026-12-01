import * as THREE from 'three';
import { createBoulder } from './Vegetation.js';

/** Glowing signal component. Collecting one counts toward the beacon. */
function componentPickup(group, anchors, x, y, z, id, prompt) {
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.09, 0.4, 10),
    new THREE.MeshStandardMaterial({ color: 0x1d4a4a, emissive: 0x2fd3c4, emissiveIntensity: 1.2, roughness: 0.4 })
  );
  mesh.position.set(x, y, z);
  group.add(mesh);
  const a = new THREE.Object3D();
  a.position.set(x, y + 0.1, z);
  a.userData = { interact: id, prompt };
  group.add(a);
  anchors.push(a);
  return mesh;
}

/** Battery pack pickup (for the flashlight). */
function batteryPickup(group, anchors, x, y, z, id) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.1), new THREE.MeshStandardMaterial({ color: 0x3b5a7a, roughness: 0.6 }));
  mesh.position.set(x, y, z);
  mesh.name = id;
  group.add(mesh);
  const a = new THREE.Object3D();
  a.position.set(x, y + 0.1, z);
  a.userData = { interact: id, prompt: 'Take the batteries', mesh };
  group.add(a);
  anchors.push(a);
}

/** Supply crate used by the cache and the station. */
function crate(group, x, z, rot = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.7, 0.8), new THREE.MeshStandardMaterial({ color: 0x5b4328, roughness: 0.9 }));
  m.position.set(x, 0.35, z);
  m.rotation.y = rot;
  m.castShadow = true;
  m.receiveShadow = true;
  group.add(m);
  return m;
}

/**
 * Story locations away from camp. Each one exists for a mission beat:
 *  - station:  mission 2 destination, signal component #1
 *  - cache:    mission 3 destination (field kit), signal component #2
 *  - ravine:   Tarbosaurus territory, signal component #3
 *  - lz:       the extraction clearing used in mission 5
 */
export function buildLandmarks(scene) {
  const group = new THREE.Group();
  group.name = 'landmarks';
  const anchors = [];
  const pickups = {};

  // --- Abandoned research station (north-west)
  const sx = -26, sz = -30;
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.08, 1.8), new THREE.MeshStandardMaterial({ color: 0x6c6a52, roughness: 0.95 }));
  roof.position.set(sx, 1.4, sz);
  roof.rotation.z = 0.25;
  roof.castShadow = true;
  group.add(roof);
  for (const dx of [-1.3, 1.3]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.4, 6), new THREE.MeshStandardMaterial({ color: 0x3d2e1c }));
    pole.position.set(sx + dx, 0.7, sz);
    group.add(pole);
  }
  crate(group, sx + 2.4, sz + 0.2, 0.2);
  crate(group, sx + 2.6, sz - 1.3, -0.4);
  const console = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.5, 0.4), new THREE.MeshStandardMaterial({ color: 0x2d3a2c, roughness: 0.6 }));
  console.position.set(sx - 1.6, 0.25, sz - 0.6);
  group.add(console);
  const stationLed = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), new THREE.MeshBasicMaterial({ color: 0x3fd0c4 }));
  stationLed.position.set(sx - 1.6, 0.52, sz - 0.4);
  group.add(stationLed);
  const stationAnchor = new THREE.Object3D();
  stationAnchor.position.set(sx - 1.6, 0.6, sz - 0.6);
  stationAnchor.userData = { interact: 'station-radio', prompt: 'Read the station radio logs' };
  group.add(stationAnchor);
  anchors.push(stationAnchor);
  batteryPickup(group, anchors, sx + 2.4, 0.78, sz + 0.2, 'take-battery-station');
  pickups.station = componentPickup(group, anchors, sx - 0.8, 0.9, sz - 0.9, 'pickup-component-station', 'Take signal component (1/3)');

  // --- Southern lost cache (mission 3 destination)
  const cx = 14, cz = 30;
  crate(group, cx - 0.8, cz - 0.4, 0.15);
  const cacheAnchor = new THREE.Object3D();
  cacheAnchor.position.set(cx - 0.8, 0.9, cz - 0.4);
  cacheAnchor.userData = { interact: 'open-cache', prompt: 'Open the lost cache' };
  group.add(cacheAnchor);
  anchors.push(cacheAnchor);
  batteryPickup(group, anchors, cx - 0.8, 0.78, cz - 0.1, 'take-battery-cache');
  pickups.cache = componentPickup(group, anchors, cx + 0.9, 0.9, cz + 0.6, 'pickup-component-cache', 'Take signal component (2/3)');

  // --- Tarbosaurus ravine: component #3 among boulders
  const rx = 40, rz = -12;
  pickups.ravine = componentPickup(group, anchors, rx - 0.8, 0.9, rz + 0.5, 'pickup-component-ravine', 'Take signal component (3/3)');
  for (const [dx, dz, s] of [[1.6, -1.4, 1.5], [-1.9, 1.7, 1.2], [2.6, 1.8, 1.0]]) {
    const b = createBoulder({}, s);
    b.position.set(rx + dx, 0, rz + dz);
    b.rotation.y = dx;
    group.add(b);
  }

  // --- Landing zone: a ring of flare posts. Inactive until transmission.
  const lzX = -36, lzZ = 32;
  const ring = new THREE.Mesh(new THREE.RingGeometry(11.4, 12, 48), new THREE.MeshBasicMaterial({ color: 0x9fb88a, transparent: true, opacity: 0.0, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(lzX, 0.03, lzZ);
  group.add(ring);
  const postTops = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const x = lzX + Math.cos(a) * 11;
    const z = lzZ + Math.sin(a) * 11;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.1, 6), new THREE.MeshStandardMaterial({ color: 0x3d2e1c }));
    post.position.set(x, 0.55, z);
    group.add(post);
    const top = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshBasicMaterial({ color: 0x3a2416 }));
    top.position.set(x, 1.15, z);
    group.add(top);
    postTops.push(top);
  }
  // One light for the whole clearing; it stays in the scene (intensity 0) so
  // turning it on never changes the light count and never recompiles shaders.
  const lzLight = new THREE.PointLight(0xff6b3d, 0, 30, 1.2);
  lzLight.position.set(lzX, 3, lzZ);
  group.add(lzLight);

  scene.add(group);
  const colliders = {
    circles: [[sx + 2.4, sz + 0.2, 0.6], [sx + 2.6, sz - 1.3, 0.6], [cx - 0.8, cz - 0.4, 0.6], [sx - 1.6, sz - 0.6, 0.4]],
    segments: [],
  };
  return {
    group,
    anchors,
    pickups,
    colliders,
    lz: { x: lzX, z: lzZ, radius: 12, ring, light: lzLight, postTops, stationLed },
  };
}
