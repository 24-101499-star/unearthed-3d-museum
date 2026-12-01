import * as THREE from 'three';

/**
 * The abandoned expedition camp: a walkable open-front tent with a table,
 * radio, log, lantern and supplies, plus the equipment crate outside.
 *
 * Interactables are invisible anchors (Object3D) with userData.interact set to
 * an action id. Game.js resolves those ids, so gameplay logic stays in one place.
 */
export async function buildCamp(scene, assets) {
  const group = new THREE.Group();
  group.name = 'camp';
  const anchors = [];
  const props = {};

  // --- Tent: a ridge tent with an open front (no front cap), so the player can walk in.
  const W = 3.2, H = 2.3, zF = -4.5, zB = -8.5;
  const verts = new Float32Array([
    // left roof
    -W / 2, 0, zF,  -W / 2, 0, zB,  0, H, zB,  0, H, zF,
    // right roof
    W / 2, 0, zF,  W / 2, 0, zB,  0, H, zB,  0, H, zF,
    // back cap (closed)
    -W / 2, 0, zB,  W / 2, 0, zB,  0, H, zB,
  ]);
  const idx = [0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6, 8, 9, 10];
  const tentGeo = new THREE.BufferGeometry();
  tentGeo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
  tentGeo.setIndex(idx);
  tentGeo.computeVertexNormals();
  const tent = new THREE.Mesh(
    tentGeo,
    new THREE.MeshStandardMaterial({ color: 0x8f7d52, roughness: 0.95, side: THREE.DoubleSide })
  );
  tent.castShadow = true;
  tent.receiveShadow = true;
  group.add(tent);

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(W, zF - zB),
    new THREE.MeshStandardMaterial({ color: 0x2b2418, roughness: 1 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0.02, (zF + zB) / 2);
  floor.receiveShadow = true;
  group.add(floor);

  const box = (w, h, d, color, x, y, z, { rough = 0.9, shadow = true } = {}) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color, roughness: rough }));
    m.position.set(x, y, z);
    m.castShadow = shadow;
    m.receiveShadow = true;
    group.add(m);
    return m;
  };
  const anchor = (x, y, z, interact, prompt) => {
    const a = new THREE.Object3D();
    a.position.set(x, y, z);
    a.userData = { interact, prompt };
    group.add(a);
    anchors.push(a);
    return a;
  };

  // --- Interior: table with the expedition log, radio, lantern and revolver.
  const table = { x: 0.45, z: -6.2 };
  box(1.1, 0.05, 0.55, 0x5b4328, table.x, 0.72, table.z);
  for (const [dx, dz] of [[-0.5, -0.22], [0.5, -0.22], [-0.5, 0.22], [0.5, 0.22]]) {
    box(0.05, 0.72, 0.05, 0x3d2e1c, table.x + dx, 0.36, table.z + dz);
  }
  const log = box(0.24, 0.02, 0.18, 0xd8cfa8, 0.2, 0.76, -6.05, { rough: 0.8 });
  log.rotation.y = 0.3;
  anchor(0.2, 0.85, -6.05, 'read-log', 'Read the expedition log');

  box(0.26, 0.12, 0.16, 0x2d3a2c, -0.25, 0.81, -6.35);
  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.5, 6), new THREE.MeshStandardMaterial({ color: 0x9a9a92, metalness: 0.6, roughness: 0.4 }));
  antenna.position.set(-0.34, 1.07, -6.4);
  group.add(antenna);
  props.radioLed = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), new THREE.MeshBasicMaterial({ color: 0x552218 }));
  props.radioLed.position.set(-0.2, 0.89, -6.27);
  group.add(props.radioLed);
  anchor(-0.25, 0.95, -6.35, 'radio', 'Check the radio');

  const revolver = (await assets.optionalModel('revolver model', './models/revolver.glb'))?.scene;
  if (revolver) {
    revolver.scale.setScalar(2.2);
    revolver.position.set(0.85, 0.78, -6.25);
    revolver.rotation.y = 1.1;
    revolver.traverse((c) => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } });
    group.add(revolver);
    props.revolver = revolver;
  }
  anchor(0.85, 0.9, -6.25, 'take-revolver', 'Take the revolver');

  const lanternMesh = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffc27a }));
  lanternMesh.position.set(0.95, 0.85, -6.6);
  group.add(lanternMesh);
  const lantern = new THREE.PointLight(0xffb36b, 1.6, 6, 1.6);
  lantern.position.set(0.95, 1.1, -6.6);
  group.add(lantern);
  props.lantern = lantern;

  // --- Supplies and bedding on the floor.
  box(1.4, 0.06, 0.6, 0x3f4a2c, 0.5, 0.05, -7.9);
  box(0.3, 0.2, 0.2, 0xa23b2b, -1.2, 0.12, -8.0);
  anchor(-1.2, 0.3, -8.0, 'take-medkit', 'Take the medkit');
  box(0.3, 0.2, 0.2, 0xb88a2a, -1.1, 0.12, -7.3);
  anchor(-1.1, 0.3, -7.3, 'take-flares', 'Take the flares');

  // --- Equipment crate outside, with the field scanner on top.
  box(0.6, 0.45, 0.6, 0x5b4328, 1.2, 0.225, -4.6).rotation.y = 0.3;
  const scanner = new THREE.Group();
  const scannerBody = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.1, 0.22), new THREE.MeshStandardMaterial({ color: 0x2d3a2c, roughness: 0.5, metalness: 0.2 }));
  const scannerScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.12), new THREE.MeshBasicMaterial({ color: 0x3fd0c4 }));
  scannerScreen.rotation.x = -Math.PI / 2;
  scannerScreen.position.y = 0.052;
  scanner.add(scannerBody, scannerScreen);
  scanner.position.set(1.2, 0.5, -4.6);
  scanner.rotation.y = 0.3;
  group.add(scanner);
  props.scanner = scanner;
  anchor(1.2, 0.62, -4.6, 'take-scanner', 'Take the field scanner');

  // --- A ring of dead-fire stones near the start.
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16, 0), new THREE.MeshStandardMaterial({ color: 0x5f5d55, roughness: 1 }));
    stone.position.set(-1.6 + Math.cos(a) * 0.7, 0.08, 1.2 + Math.sin(a) * 0.7);
    stone.castShadow = true;
    group.add(stone);
  }

  // Supplies: a battery pack next to the flares.
  const battery = box(0.16, 0.1, 0.1, 0x3b5a7a, -0.6, 0.07, -7.6);
  anchor(-0.6, 0.25, -7.6, 'take-battery-camp', 'Take the batteries').userData.mesh = battery;
  // Flashlight on the table.
  const torch = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.2, 10), new THREE.MeshStandardMaterial({ color: 0x24282a, roughness: 0.4, metalness: 0.6 }));
  torch.rotation.z = Math.PI / 2;
  torch.position.set(0.55, 0.78, -6.0);
  group.add(torch);
  props.flashlight = torch;
  anchor(0.55, 0.85, -6.0, 'take-flashlight', 'Take the flashlight').userData.mesh = torch;

  scene.add(group);
  // Solid parts of the camp: the two sloped tent sides and its back (the front
  // stays open), the crate and the table. Used by Collision.
  const colliders = {
    segments: [[-W / 2, zF, -W / 2, zB], [W / 2, zF, W / 2, zB], [-W / 2, zB, W / 2, zB]],
    circles: [[1.2, -4.6, 0.42], [table.x, table.z, 0.5]],
  };
  return {
    group,
    anchors,
    props,
    colliders,
    tentCenter: new THREE.Vector3(0, 0, -6.5),
    startPosition: new THREE.Vector3(0, 0, 1.5),
    startFacing: new THREE.Vector3(0, 0, -1),
  };
}
