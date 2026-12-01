import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { worldRandom as rand } from '../core/Random.js';

/** Zones that must stay clear of props (camp, trails, pickups). Set by Game. */
let keepClear = [];
export function setKeepClear(zones) { keepClear = zones; }
const blocked = (x, z, pad) => keepClear.some((k) => Math.hypot(x - k.x, z - k.z) < k.r + pad);

/** Rejection-sampled scatter: props don't clump and never land in a keep-clear zone. */
export function scatterPoints(count, { minRadius = 4, maxRadius = 30, minSpacing = 1.2, maxAttempts = 40, pad = 0 } = {}) {
  const points = [];
  for (let i = 0; i < count; i++) {
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const angle = rand() * Math.PI * 2;
      const r = minRadius + rand() * (maxRadius - minRadius);
      const x = Math.cos(angle) * r;
      const z = Math.sin(angle) * r;
      if (!blocked(x, z, pad) && points.every((p) => Math.hypot(p.x - x, p.z - z) >= minSpacing)) {
        points.push({ x, z, angle });
        break;
      }
    }
  }
  return points;
}

/**
 * Scatter that clusters around given centres (trees, rocks) the way undergrowth
 * does in a real forest, with a share of free-standing points. Respects the same
 * keep-clear zones and spacing as scatterPoints.
 */
export function scatterClustered(count, centres, { share = 0.65, spread = 3.5, minRadius = 3.5, maxRadius = 34, minSpacing = 0.6, pad = 0 } = {}) {
  const points = [];
  for (let i = 0; i < count; i++) {
    for (let attempt = 0; attempt < 30; attempt++) {
      let x, z;
      if (centres.length && rand() < share) {
        const c = centres[Math.floor(rand() * centres.length)];
        const a = rand() * Math.PI * 2, r = 0.8 + rand() * spread;
        x = c.x + Math.cos(a) * r; z = c.z + Math.sin(a) * r;
      } else {
        const a = rand() * Math.PI * 2, r = minRadius + rand() * (maxRadius - minRadius);
        x = Math.cos(a) * r; z = Math.sin(a) * r;
      }
      const R = Math.hypot(x, z);
      if (R < minRadius || R > maxRadius + 4) continue;
      if (!blocked(x, z, pad) && points.every((p) => Math.hypot(p.x - x, p.z - z) >= minSpacing)) { points.push({ x, z }); break; }
    }
  }
  return points;
}

/**
 * A model that holds several separate pieces side by side (the fern, rock and
 * ground-debris models in this asset pack do) becomes one InstancedMesh per piece,
 * recentred, with placements cycling through the pieces: every supplied variant
 * is used and each placement is one plant or one rock. One draw call per piece.
 */
export function createVariantField(gltfScene, points, { minScale = 0.8, maxScale = 1.3, castShadow = false, receiveShadow = true, sink = 0 } = {}) {
  const parts = [];
  gltfScene.updateMatrixWorld(true);
  gltfScene.traverse((c) => {
    if (!c.isMesh) return;
    const geo = c.geometry.clone().applyMatrix4(c.matrixWorld);
    geo.computeBoundingBox();
    const b = geo.boundingBox;
    geo.translate(-(b.min.x + b.max.x) / 2, -b.min.y - sink, -(b.min.z + b.max.z) / 2);
    geo.computeBoundingSphere();
    parts.push({ geo, material: c.material, radius: Math.max(b.max.x - b.min.x, b.max.z - b.min.z) / 2, height: b.max.y - b.min.y });
  });
  const group = new THREE.Group();
  const placed = [];
  if (!parts.length) return { group, placed };
  const buckets = parts.map(() => []);
  points.forEach((p, i) => buckets[i % parts.length].push(p));
  const dummy = new THREE.Object3D();
  parts.forEach((part, k) => {
    const list = buckets[k];
    if (!list.length) return;
    const inst = new THREE.InstancedMesh(part.geo, part.material, list.length);
    inst.castShadow = castShadow;
    inst.receiveShadow = receiveShadow;
    list.forEach((p, i) => {
      const s = minScale + rand() * (maxScale - minScale);
      dummy.position.set(p.x, 0, p.z);
      dummy.rotation.set(0, rand() * Math.PI * 2, 0);
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
      placed.push({ x: p.x, z: p.z, r: part.radius * s, h: part.height * s });
    });
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    group.add(inst);
  });
  return { group, placed };
}

/** fern.glb: one InstancedMesh per frond part, so every fern costs one draw call
 *  per part. Ferns receive shadows but do not cast them: casting would put about
 *  a million extra triangles into the shadow pass every frame. */
export function createFernField(gltfScene, points, { minScale = 0.7, maxScale = 1.3 } = {}) {
  const meshes = [];
  gltfScene.traverse((c) => { if (c.isMesh) meshes.push(c); });
  const group = new THREE.Group();
  group.name = 'fern-field';
  const dummy = new THREE.Object3D();
  const instanced = meshes.map((mesh) => {
    const inst = new THREE.InstancedMesh(mesh.geometry, mesh.material, Math.max(points.length, 1));
    inst.castShadow = false;
    inst.receiveShadow = true;
    group.add(inst);
    return inst;
  });
  points.forEach((p, i) => {
    dummy.position.set(p.x, 0, p.z);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    dummy.scale.setScalar(minScale + rand() * (maxScale - minScale));
    dummy.updateMatrix();
    instanced.forEach((inst) => inst.setMatrixAt(i, dummy.matrix));
  });
  instanced.forEach((inst) => { inst.instanceMatrix.needsUpdate = true; inst.computeBoundingSphere(); });
  return group;
}

/** Small decorative scatter (ground-tile.glb): plain clones, low count. */
export function scatterClones(gltfScene, points, { minScale = 0.8, maxScale = 1.4 } = {}) {
  const group = new THREE.Group();
  points.forEach((p) => {
    const clone = gltfScene.clone(true);
    clone.position.set(p.x, 0, p.z);
    clone.rotation.y = rand() * Math.PI * 2;
    clone.scale.setScalar(minScale + rand() * (maxScale - minScale));
    clone.traverse((c) => { if (c.isMesh) c.receiveShadow = true; });
    group.add(clone);
  });
  return group;
}

/**
 * rock-moss.glb holds six separate rocks laid out side by side. Each rock gets
 * its own InstancedMesh (geometry recentred), and placements cycle through the
 * six shapes, so the forest gets varied single rocks at six draw calls total.
 * Returns the group and one occluder per placement.
 */
export function createRockField(gltfScene, points, { minScale = 0.9, maxScale = 1.6 } = {}) {
  const parts = [];
  gltfScene.updateMatrixWorld(true);
  gltfScene.traverse((c) => {
    if (!c.isMesh) return;
    const geo = c.geometry.clone().applyMatrix4(c.matrixWorld);
    geo.computeBoundingBox();
    const box = geo.boundingBox;
    const cx = (box.min.x + box.max.x) / 2, cz = (box.min.z + box.max.z) / 2;
    geo.translate(-cx, -box.min.y, -cz);
    geo.computeBoundingSphere();
    parts.push({ geo, material: c.material, radius: Math.max(box.max.x - box.min.x, box.max.z - box.min.z) / 2, height: box.max.y - box.min.y });
  });
  const group = new THREE.Group();
  group.name = 'rock-field';
  const occluders = [];
  if (!parts.length) return { group, occluders };
  const buckets = parts.map(() => []);
  points.forEach((p, i) => buckets[i % parts.length].push(p));
  const dummy = new THREE.Object3D();
  parts.forEach((part, k) => {
    const list = buckets[k];
    if (!list.length) return;
    const inst = new THREE.InstancedMesh(part.geo, part.material, list.length);
    inst.castShadow = true;
    inst.receiveShadow = true;
    list.forEach((p, i) => {
      const s = minScale + rand() * (maxScale - minScale);
      dummy.position.set(p.x, 0, p.z);
      dummy.rotation.set(0, rand() * Math.PI * 2, 0);
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
      occluders.push({ x: p.x, z: p.z, r: part.radius * s * 0.85, h: part.height * s });
    });
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    group.add(inst);
  });
  return { group, occluders };
}

/** Materials shared by every tree (one shader program, one texture upload). */
export function createTreeMaterials(tex) {
  return {
    bark: new THREE.MeshStandardMaterial({
      color: tex.trunkDiff ? 0xffffff : 0x4e3b2a, map: tex.trunkDiff, normalMap: tex.trunkNor, roughnessMap: tex.trunkRough, roughness: 1,
    }),
    leaves: new THREE.MeshStandardMaterial({
      color: tex.leavesDiff ? 0xffffff : 0x6f8a4a,
      map: tex.leavesDiff, alphaMap: tex.leavesAlpha, normalMap: tex.leavesNor, roughnessMap: tex.leavesRough,
      alphaTest: 0.4, side: THREE.DoubleSide, roughness: 1,
    }),
  };
}

/**
 * The pack has jacaranda texture maps but no tree model, so trees are built
 * procedurally. All trees are merged into two meshes for the whole forest
 * (wood and leaves): two draw calls instead of about fifteen per tree.
 * Returns { group, occluders }.
 */
export function createJacarandaForest(tex, points, { minHeight = 7, maxHeight = 13 } = {}) {
  const mats = sharedTreeMaterials(tex);
  const wood = [];
  const leaves = [];
  const occluders = [];
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const up = new THREE.Vector3(0, 1, 0);
  const one = new THREE.Vector3(1, 1, 1);

  for (const p of points) {
    const height = minHeight + rand() * (maxHeight - minHeight);
    const k = height / 7;                                  // thickness grows with height
    const yaw = rand() * Math.PI * 2;
    const base = new THREE.Matrix4().makeRotationY(yaw).setPosition(p.x, 0, p.z);
    const trunkHeight = height * 0.62;

    const trunk = new THREE.CylinderGeometry(0.13 * k, 0.34 * k, trunkHeight, 7, 1, true);
    trunk.translate(0, trunkHeight / 2, 0);
    wood.push(trunk.applyMatrix4(base));

    // Branches fan out from the upper trunk; each ends in a leaf cluster.
    const tips = [new THREE.Vector3(0, trunkHeight + height * 0.08, 0)];
    const branches = 4 + Math.floor(rand() * 3);
    for (let i = 0; i < branches; i++) {
      const len = height * (0.3 + rand() * 0.18);
      const branch = new THREE.CylinderGeometry(0.025 * k, 0.08 * k, len, 5, 1, true);
      branch.translate(0, len / 2, 0);
      e.set(Math.PI / 2.8 + rand() * 0.35, (i / branches) * Math.PI * 2 + rand() * 0.5, 0, 'YXZ');
      const at = new THREE.Vector3(0, trunkHeight * (0.62 + rand() * 0.3), 0);
      m.compose(at, q.setFromEuler(e), one);
      wood.push(branch.applyMatrix4(m).applyMatrix4(base));
      tips.push(new THREE.Vector3(0, len, 0).applyEuler(e).add(at));
    }
    // Extra clusters fill the crown so the canopy reads as solid foliage.
    for (let i = 0; i < 3; i++) {
      const a = rand() * Math.PI * 2, r = height * (0.12 + rand() * 0.18);
      tips.push(new THREE.Vector3(Math.cos(a) * r, trunkHeight + height * (0.12 + rand() * 0.2), Math.sin(a) * r));
    }

    for (const tip of tips) {
      const size = height * (0.42 + rand() * 0.22);
      const spin = rand() * Math.PI;
      for (let c = 0; c < 2; c++) {
        const card = new THREE.PlaneGeometry(size, size * 0.85);
        card.applyMatrix4(new THREE.Matrix4().makeRotationAxis(up, spin + c * Math.PI / 2));
        card.translate(tip.x, tip.y + size * 0.12, tip.z);
        leaves.push(card.applyMatrix4(base));
      }
      // A horizontal card gives the crown a roof when seen from below.
      const roof = new THREE.PlaneGeometry(size * 0.9, size * 0.9);
      roof.rotateX(-Math.PI / 2);
      roof.translate(tip.x, tip.y + size * 0.18, tip.z);
      leaves.push(roof.applyMatrix4(base));
    }
    occluders.push({ x: p.x, z: p.z, r: 0.36 * k + 0.05, h: trunkHeight });
  }

  const group = new THREE.Group();
  group.name = 'jacaranda-forest';
  if (wood.length) {
    const mesh = new THREE.Mesh(mergeGeometries(wood), mats.bark);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  if (leaves.length) {
    const mesh = new THREE.Mesh(mergeGeometries(leaves), mats.leaves);
    mesh.castShadow = true;
    group.add(mesh);
  }
  wood.concat(leaves).forEach((g) => g.dispose());
  return { group, occluders };
}

let treeMats = null;
function sharedTreeMaterials(tex) {
  if (!treeMats) treeMats = createTreeMaterials(tex);
  return treeMats;
}

/** boulder_01 ships a PBR texture set but no mesh. A jittered icosahedron. */
export function createBoulder(tex, scale = 1, material = null) {
  const geo = new THREE.IcosahedronGeometry(scale, 1);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  // Non-indexed geometry: the jitter is a pure function of position, or the
  // copies of each corner would diverge and crack the surface.
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n = v.clone().normalize();
    const jitter = (Math.sin(v.x * 3.1) + Math.cos(v.y * 2.7) + Math.sin(v.z * 4.3)) * 0.12 * scale;
    v.addScaledVector(n, jitter);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  const mat = material || new THREE.MeshStandardMaterial({
    color: tex.diff ? 0xffffff : 0x6b6a5c, map: tex.diff, normalMap: tex.nor, roughnessMap: tex.rough, roughness: 1,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  geo.computeBoundingBox();
  mesh.position.y = -geo.boundingBox.min.y * 0.55;
  return mesh;
}

/** Fallback used when fern.glb cannot load: three crossed fronds. */
export function createFallbackFern() {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0x3d6434, roughness: 0.9, side: THREE.DoubleSide });
  for (let i = 0; i < 3; i++) {
    const frond = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.5), mat);
    frond.geometry.translate(0, 0.25, 0);
    frond.rotation.y = (i / 3) * Math.PI;
    group.add(frond);
  }
  return { scene: group };
}

/** Fallback used when rock-moss.glb cannot load. */
export function createFallbackRock() {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0x5b5d52, roughness: 1 });
  for (let i = 0; i < 3; i++) {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.7 + i * 0.15, 0), mat);
    rock.position.set(i * 3, 0.35, 0);
    group.add(rock);
  }
  return { scene: group };
}

/**
 * Old-growth forest like a redwood stand: very tall, straight, reddish trunks
 * with a flared base, almost no low branches, and the crown high up, so the
 * player walks among columns of trunks under a distant canopy. Uses the supplied
 * jacaranda trunk and leaf maps (bark tinted reddish-brown). All trees are merged
 * into two meshes. Returns { group, occluders }.
 */
export function createOldGrowthForest(tex, points, { minHeight = 18, maxHeight = 30 } = {}) {
  if (!oldGrowthMats) {
    oldGrowthMats = {
      bark: new THREE.MeshStandardMaterial({
        color: tex.trunkDiff ? 0xc0835e : 0x6b4228, map: tex.trunkDiff, normalMap: tex.trunkNor, roughnessMap: tex.trunkRough, roughness: 1,
      }),
      leaves: new THREE.MeshStandardMaterial({
        color: tex.leavesDiff ? 0xb8d98a : 0x5d8a3a,
        map: tex.leavesDiff, alphaMap: tex.leavesAlpha, normalMap: tex.leavesNor, roughnessMap: tex.leavesRough,
        alphaTest: 0.4, side: THREE.DoubleSide, roughness: 1,
      }),
    };
  }
  const wood = [], leaves = [], occluders = [];
  const up = new THREE.Vector3(0, 1, 0);
  for (const p of points) {
    const height = minHeight + rand() * (maxHeight - minHeight);
    const rBase = 0.35 + rand() * 0.55 + (height - minHeight) * 0.02;
    const yaw = rand() * Math.PI * 2;
    const lean = (rand() - 0.5) * 0.05;
    const base = new THREE.Matrix4().makeRotationY(yaw).multiply(new THREE.Matrix4().makeRotationZ(lean)).setPosition(p.x, 0, p.z);
    const trunkH = height * 0.9;
    const trunk = new THREE.CylinderGeometry(rBase * 0.45, rBase, trunkH, 9, 3, true);
    trunk.translate(0, trunkH / 2, 0);
    wood.push(trunk.applyMatrix4(base));
    const flare = new THREE.CylinderGeometry(rBase, rBase * 1.7, 1.4, 9, 1, true);   // root flare
    flare.translate(0, 0.7, 0);
    wood.push(flare.applyMatrix4(base));
    // A few short upper branches, then the high crown.
    const crownBase = height * (0.62 + rand() * 0.1);
    for (let i = 0; i < 3; i++) {
      const len = 1.5 + rand() * 2.5;
      const b = new THREE.CylinderGeometry(0.05, 0.12, len, 5, 1, true);
      b.translate(0, len / 2, 0);
      const e = new THREE.Euler(Math.PI / 2.4 + rand() * 0.3, rand() * Math.PI * 2, 0, 'YXZ');
      b.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(0, crownBase + rand() * (trunkH - crownBase), 0), new THREE.Quaternion().setFromEuler(e), new THREE.Vector3(1, 1, 1)));
      wood.push(b.applyMatrix4(base));
    }
    const clusters = 5 + Math.floor(rand() * 3);
    for (let i = 0; i < clusters; i++) {
      const a = rand() * Math.PI * 2, r = rand() * height * 0.12;
      const y = crownBase + rand() * (height - crownBase);
      const size = height * (0.16 + rand() * 0.1);
      for (let c = 0; c < 2; c++) {
        const card = new THREE.PlaneGeometry(size, size);
        card.applyMatrix4(new THREE.Matrix4().makeRotationAxis(up, a + c * Math.PI / 2));
        card.translate(Math.cos(a) * r, y, Math.sin(a) * r);
        leaves.push(card.applyMatrix4(base));
      }
      const roof = new THREE.PlaneGeometry(size, size);
      roof.rotateX(-Math.PI / 2);
      roof.translate(Math.cos(a) * r, y + size * 0.2, Math.sin(a) * r);
      leaves.push(roof.applyMatrix4(base));
    }
    occluders.push({ x: p.x, z: p.z, r: rBase * 1.15, h: trunkH });
  }
  const group = new THREE.Group();
  group.name = 'old-growth-forest';
  if (wood.length) {
    const m = new THREE.Mesh(mergeGeometries(wood), oldGrowthMats.bark);
    m.castShadow = true; m.receiveShadow = true;
    group.add(m);
  }
  if (leaves.length) {
    const m = new THREE.Mesh(mergeGeometries(leaves), oldGrowthMats.leaves);
    m.castShadow = true;
    group.add(m);
  }
  wood.concat(leaves).forEach((g) => g.dispose());
  return { group, occluders };
}
let oldGrowthMats = null;

/**
 * Fallen, moss-covered logs on the forest floor: a bark cylinder with a moss cap
 * along its top. Merged into two meshes. Returns { group, segments } where each
 * segment [ax, az, bx, bz, r] is a collision wall the player walks around.
 */
export function createFallenLogs(barkMap, points) {
  const bark = [], moss = [], segments = [];
  for (const p of points) {
    const len = 5 + rand() * 7, r = 0.3 + rand() * 0.3, yaw = rand() * Math.PI;
    const place = new THREE.Matrix4().makeRotationY(yaw).setPosition(p.x, r * 0.75, p.z);
    const log = new THREE.CylinderGeometry(r * 0.85, r, len, 10, 1, false);
    log.rotateZ(Math.PI / 2);
    bark.push(log.applyMatrix4(place));
    const cap = new THREE.CylinderGeometry(r * 1.05, r * 1.08, len * 0.92, 10, 1, true, -Math.PI * 0.45, Math.PI * 0.9);
    cap.rotateZ(Math.PI / 2);
    moss.push(cap.applyMatrix4(place));
    const dx = Math.cos(yaw) * len / 2, dz = -Math.sin(yaw) * len / 2;
    segments.push([p.x - dx, p.z - dz, p.x + dx, p.z + dz, r + 0.05]);
  }
  const group = new THREE.Group();
  group.name = 'fallen-logs';
  if (bark.length) {
    const b = new THREE.Mesh(mergeGeometries(bark), new THREE.MeshStandardMaterial({ color: barkMap ? 0x9a6a4c : 0x5a3c28, map: barkMap, roughness: 1 }));
    b.castShadow = true; b.receiveShadow = true;
    group.add(b);
    const m = new THREE.Mesh(mergeGeometries(moss), new THREE.MeshStandardMaterial({ color: 0x5f8a32, roughness: 1 }));
    m.receiveShadow = true;
    group.add(m);
  }
  bark.concat(moss).forEach((g) => g.dispose());
  return { group, segments };
}

/**
 * Sun rays through the canopy: long crossed planes aligned with the sun's
 * direction, with a soft additive gradient. Cheap, no post-processing.
 */
export function createLightShafts(sunDirection, points) {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 256;
  const g = c.getContext('2d');
  const vert = g.createLinearGradient(0, 0, 0, 256);
  vert.addColorStop(0, 'rgba(255,244,210,0.9)');
  vert.addColorStop(0.7, 'rgba(255,240,200,0.35)');
  vert.addColorStop(1, 'rgba(255,240,200,0)');
  g.fillStyle = vert; g.fillRect(0, 0, 64, 256);
  g.globalCompositeOperation = 'destination-in';
  const horiz = g.createLinearGradient(0, 0, 64, 0);
  horiz.addColorStop(0, 'rgba(0,0,0,0)'); horiz.addColorStop(0.5, 'rgba(0,0,0,1)'); horiz.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = horiz; g.fillRect(0, 0, 64, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
  const dir = sunDirection.clone().normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  const parts = [];
  for (const p of points) {
    const w = 1.2 + rand() * 2.2, L = 34;
    for (let k = 0; k < 2; k++) {
      const plane = new THREE.PlaneGeometry(w, L);
      plane.translate(0, L / 2, 0);
      plane.rotateY(k * Math.PI / 2 + rand() * 0.3);
      plane.applyQuaternion(q);
      plane.translate(p.x, 0, p.z);
      parts.push(plane);
    }
  }
  const group = new THREE.Group();
  group.name = 'light-shafts';
  if (parts.length) {
    const mesh = new THREE.Mesh(mergeGeometries(parts), mat);
    mesh.renderOrder = 2;
    group.add(mesh);
  }
  parts.forEach((p) => p.dispose());
  return group;
}
