import * as THREE from 'three';
import { clone as cloneRig } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { SPAWNS } from '../creatures/CreatureManager.js';

const COMPASS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];

function pointAt(path, dist) {
  let remaining = dist;
  for (let i = 0; i < path.length - 1; i++) {
    const seg = path[i].distanceTo(path[i + 1]);
    if (remaining <= seg || i === path.length - 2) {
      const t = seg > 0 ? THREE.MathUtils.clamp(remaining / seg, 0, 1) : 0;
      return { pos: path[i].clone().lerp(path[i + 1], t), dir: path[i + 1].clone().sub(path[i]).normalize() };
    }
    remaining -= seg;
  }
  return { pos: path[0].clone(), dir: new THREE.Vector3(0, 0, 1) };
}

/** Compass direction of travel along a path (north is -z). */
export function travelDirection(path) {
  const a = path[0], b = path[path.length - 1];
  const bearing = (Math.atan2(b.x - a.x, -(b.z - a.z)) * 180) / Math.PI;
  return COMPASS[Math.round((((bearing % 360) + 360) % 360) / 45) % 8];
}

const pathLength = (path) => path.reduce((sum, p, i) => (i ? sum + p.distanceTo(path[i - 1]) : 0), 0);

/**
 * Echoes of the Past: scanning a trace reconstructs what happened there.
 * An echo is a set of actors, each walking a real route in translucent form:
 *   { type: 'rig', species, path, pace, delay }  — the supplied creature rig and clip
 *   { type: 'human', path, pace, delay }         — a researcher silhouette
 * A faint route line, a distant slowed roar (when a creature is involved) and a
 * caption explain the reconstruction. The world keeps running throughout.
 */
export class Echoes {
  constructor(game) {
    this.g = game;
    this.active = [];
  }

  play(clue) {
    const g = this.g;
    const actors = [];
    for (const def of clue.actors) {
      const path = def.path.map((p) => new THREE.Vector3(p.x, 0, p.z));
      const actor = def.type === 'human' ? this._human() : this._rig(def.species);
      if (!actor) continue;
      const total = pathLength(path);
      const duration = THREE.MathUtils.clamp(total / (def.pace ?? 1.5), 6, 18);
      const lineMat = new THREE.LineBasicMaterial({ color: def.type === 'human' ? 0xffe2a8 : 0x9fe8ff, transparent: true, opacity: 0 });
      const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(path.map((p) => p.clone().setY(0.06))), lineMat);
      g.scene.add(actor.root, line);
      actors.push({ ...actor, path, total, duration, delay: def.delay ?? 0, t: -(def.delay ?? 0), line, lineMat, human: def.type === 'human' });
    }
    if (!actors.length) return false;
    const creature = clue.actors.find((a) => a.type === 'rig');
    if (creature) {
      const start = clue.actors[0].path[0];
      g.audio.playAt(g.scene, new THREE.Vector3(start.x, 2.5, start.z), g.sfx.roar, { volume: 0.22, refDistance: 14, rate: creature.species === 'ice-age-big-cat' ? 1.3 : 0.6 });
    }
    const main = clue.actors[0];
    const summary = clue.summary || `${clue.label}: moving ${travelDirection(main.path.map((p) => new THREE.Vector3(p.x, 0, p.z)))}.`;
    this.active.push({ clue, actors, summary });
    return true;
  }

  _rig(speciesId) {
    const gltf = this.g.creatures.gltfs[speciesId];
    const spec = SPAWNS.find((s) => s.id === speciesId);
    if (!gltf || !spec) return null;
    const rig = cloneRig(gltf.scene);
    rig.scale.setScalar(spec.scale);
    rig.rotation.y = spec.forwardOffset ?? 0;
    const root = new THREE.Group();
    root.add(rig);
    const mat = new THREE.MeshBasicMaterial({ color: 0x9fe8ff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
    rig.traverse((c) => { if (c.isMesh) { c.material = mat; c.castShadow = false; c.receiveShadow = false; c.frustumCulled = false; } });
    const mixer = new THREE.AnimationMixer(rig);
    const clip = gltf.animations && gltf.animations[0];
    if (clip) mixer.clipAction(clip).play();
    return { root, mixer, mat };
  }

  /** A researcher silhouette: capsule body, head and a pack, warm-tinted. */
  _human() {
    const mat = new THREE.MeshBasicMaterial({ color: 0xffe2a8, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
    const root = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.9, 4, 10), mat);
    body.position.y = 0.95;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), mat);
    head.position.y = 1.65;
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.4, 0.16), mat);
    pack.position.set(0, 1.15, -0.2);
    root.add(body, head, pack);
    return { root, mixer: null, mat, body };
  }

  update(dt) {
    if (!this.active.length) return;
    this.active = this.active.filter((e) => {
      let running = false;
      for (const a of e.actors) {
        a.t += dt;
        if (a.t >= a.duration) {
          if (a.root.parent) {
            this.g.scene.remove(a.root, a.line);
            a.mat.dispose(); a.lineMat.dispose(); a.line.geometry.dispose();
          }
          continue;
        }
        running = true;
        if (a.t < 0) continue;   // waiting for its delay
        const k = Math.min(1, a.t / a.duration);
        const { pos, dir } = pointAt(a.path, k * a.total);
        a.root.position.set(pos.x, 0, pos.z);
        a.root.rotation.y = Math.atan2(dir.x, dir.z);
        if (a.mixer) a.mixer.update(dt);
        if (a.human) a.root.position.y = Math.abs(Math.sin(a.t * 9)) * 0.06;   // running bob
        const fade = Math.max(0, Math.min(1, a.t / 0.8, (a.duration - a.t) / 1.2));
        a.mat.opacity = (a.human ? 0.5 : 0.45) * fade;
        a.lineMat.opacity = 0.4 * fade;
      }
      if (!running) {
        this.g.onEchoFinished(e.clue, e.summary);
        return false;
      }
      return true;
    });
  }
}
