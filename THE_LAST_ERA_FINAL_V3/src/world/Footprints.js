import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const SIZES = {
  trex:  { pad: 0.27, toe: 0.2,  stride: 3.4, biped: true,  toes: 3 },
  tarbo: { pad: 0.24, toe: 0.18, stride: 2.8, biped: true,  toes: 3 },
  cat:   { pad: 0.09, toe: 0.07, stride: 0.7, biped: false, toes: 4 },
};

let sharedMaterial = null;
function trailMaterial() {
  if (!sharedMaterial) {
    sharedMaterial = new THREE.MeshStandardMaterial({
      color: 0x1f170e, roughness: 1, transparent: true, opacity: 0.85,
      depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    });
  }
  return sharedMaterial;
}

/**
 * Builds a trail of footprints along a path as ONE merged mesh of flat ground
 * decals (one draw call per trail). The trail's clue anchor lets the scanner
 * reconstruct it as an Echo.
 */
export function buildTrail({ id, kind, points, label }) {
  const spec = SIZES[kind];
  const dense = [];
  for (let i = 0; i < points.length - 1; i++) {
    const a = new THREE.Vector2(points[i].x, points[i].z);
    const b = new THREE.Vector2(points[i + 1].x, points[i + 1].z);
    const steps = Math.max(1, Math.round(a.distanceTo(b) / 0.1));
    for (let s = 0; s < steps; s++) dense.push(a.clone().lerp(b, s / steps));
  }
  dense.push(new THREE.Vector2(points[points.length - 1].x, points[points.length - 1].z));

  const prints = [];
  let travelled = 0;
  let nextAt = 0;
  for (let i = 1; i < dense.length; i++) {
    travelled += dense[i].distanceTo(dense[i - 1]);
    if (travelled >= nextAt) {
      prints.push({ p: dense[i], dir: dense[i].clone().sub(dense[i - 1]).normalize() });
      nextAt += spec.biped ? spec.stride / 2 : spec.stride;
    }
  }

  const parts = [];
  const m = new THREE.Matrix4();
  prints.forEach(({ p, dir }, n) => {
    const side = (n % 2 === 0 ? -1 : 1) * (spec.biped ? 0.35 : 0.14);
    const perp = new THREE.Vector2(-dir.y, dir.x);
    const x = p.x + perp.x * side;
    const z = p.y + perp.y * side;
    const heading = Math.atan2(dir.x, dir.y);   // local +Z = direction of travel
    const place = new THREE.Matrix4().makeRotationY(heading).setPosition(x, 0.02, z);

    const pad = new THREE.CircleGeometry(1, 10);
    pad.rotateX(-Math.PI / 2);
    pad.scale(spec.pad, 1, spec.pad * 1.05);
    parts.push(pad.applyMatrix4(place));
    for (let t = 0; t < spec.toes; t++) {
      const toe = new THREE.CircleGeometry(1, 6);
      toe.rotateX(-Math.PI / 2);
      toe.scale(spec.toe * 0.42, 1, spec.toe * 0.9);
      const spread = (t - (spec.toes - 1) / 2) * spec.toe * 0.55;
      m.makeTranslation(spread, 0, spec.pad * 0.95 + spec.toe * 0.3);   // toes point forward
      parts.push(toe.applyMatrix4(m).applyMatrix4(place));
    }
  });

  const group = new THREE.Group();
  group.name = `trail:${id}`;
  const mesh = new THREE.Mesh(mergeGeometries(parts), trailMaterial());
  mesh.receiveShadow = true;
  mesh.renderOrder = 1;
  group.add(mesh);
  parts.forEach((g) => g.dispose());

  // The clue sits at the print nearest the camp: that is where the player meets the trail.
  const near = prints.reduce((best, q) => (q.p.length() < best.p.length() ? q : best), prints[0]);
  const anchor = new THREE.Object3D();
  anchor.position.set(near.p.x, 0.4, near.p.y);
  anchor.userData.clue = { id, kind, label };
  group.add(anchor);

  const centerline = points.map((q) => new THREE.Vector3(q.x, 0, q.z));
  return { group, anchor, centerline, label, kind, id, printCount: prints.length };
}
