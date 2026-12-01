import * as THREE from 'three';

const COMPASS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
const WARN_RADIUS = 20;

/**
 * Scout, the expedition dog. The asset pack has no dog model, so it is built from
 * simple shapes. It follows the player (desktop and VR), sits when the player
 * stops, catches up after a teleport, and warns of predators: it turns toward the
 * nearest one within 20 m and barks (synthesised sound), with a direction message.
 * It can be petted with the interact button. It takes no damage and is ignored by
 * the animals, so it never changes the difficulty.
 */
export class Dog {
  constructor(game) {
    this.g = game;
    this.root = new THREE.Group();
    this.root.name = 'dog';
    const fur = new THREE.MeshStandardMaterial({ color: 0x8a6440, roughness: 0.95 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x3b2a1c, roughness: 0.9 });
    const light = new THREE.MeshStandardMaterial({ color: 0xc9a77c, roughness: 0.95 });
    const part = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; return m; };

    this.body = new THREE.Group();
    this.body.position.y = 0.42;
    this.root.add(this.body);
    const torso = part(new THREE.CapsuleGeometry(0.15, 0.42, 4, 10), fur, 0, 0, 0);
    torso.rotation.x = Math.PI / 2;
    this.body.add(torso);
    this.body.add(part(new THREE.SphereGeometry(0.12, 10, 8), light, 0, -0.05, 0.12));   // chest
    // head
    this.head = new THREE.Group();
    this.head.position.set(0, 0.17, 0.32);
    this.body.add(this.head);
    this.head.add(part(new THREE.SphereGeometry(0.12, 12, 10), fur, 0, 0, 0));
    const snout = part(new THREE.CylinderGeometry(0.05, 0.07, 0.16, 8), light, 0, -0.03, 0.12);
    snout.rotation.x = Math.PI / 2;
    this.head.add(snout);
    this.head.add(part(new THREE.SphereGeometry(0.025, 8, 6), dark, 0, -0.01, 0.2));    // nose
    for (const sx of [-1, 1]) {
      const ear = part(new THREE.ConeGeometry(0.045, 0.12, 6), dark, 0.07 * sx, 0.1, -0.02);
      ear.rotation.z = -0.35 * sx;
      this.head.add(ear);
      this.head.add(part(new THREE.SphereGeometry(0.018, 6, 6), dark, 0.05 * sx, 0.03, 0.09));   // eyes
    }
    // tail
    this.tail = new THREE.Group();
    this.tail.position.set(0, 0.06, -0.33);
    this.body.add(this.tail);
    const tailMesh = part(new THREE.CylinderGeometry(0.015, 0.03, 0.26, 6), fur, 0, 0.12, -0.04);
    tailMesh.rotation.x = -0.6;
    this.tail.add(tailMesh);
    // legs (pivot at the hip)
    this.legs = [];
    for (const [x, z] of [[-0.09, 0.2], [0.09, 0.2], [-0.09, -0.2], [0.09, -0.2]]) {
      const hip = new THREE.Group();
      hip.position.set(x, -0.05, z);
      hip.add(part(new THREE.CylinderGeometry(0.03, 0.025, 0.36, 6), fur, 0, -0.18, 0));
      hip.add(part(new THREE.SphereGeometry(0.032, 6, 5), dark, 0, -0.36, 0.01));
      this.body.add(hip);
      this.legs.push(hip);
    }
    game.scene.add(this.root);

    // "Pet the dog" interactable that travels with it.
    this.anchor = new THREE.Object3D();
    this.anchor.position.set(0, 0.6, 0.15);
    this.anchor.userData = { interact: 'pet-dog', prompt: 'Pet Scout', origInteract: 'pet-dog' };
    this.root.add(this.anchor);

    this.phase = 0;
    this.speed = 0;
    this.sit = 0;
    this.wag = 0;
    this.happy = 0;
    this.alertOn = null;
    this.barkTimer = 0;
    this.warnTimer = 0;
    this.barkBuffer = null;
  }

  placeNear(pos, yaw = 0) {
    this.root.position.set(pos.x + Math.cos(yaw) * 0.9, 0, pos.z - Math.sin(yaw) * 0.9 + 1.2);
  }

  pet() {
    this.happy = 3;
    this._bark(0.35, 1.25);
    this.g.ui.toast('Scout wags happily.', 'good', 2.5);
  }

  _barkSound() {
    if (this.barkBuffer) return this.barkBuffer;
    const ctx = this.g.audio.context;
    const len = Math.floor(ctx.sampleRate * 0.22);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let phase = 0;
    for (let i = 0; i < len; i++) {
      const t = i / ctx.sampleRate;
      const f = 520 - 900 * t;                          // falling pitch, like a short "woof"
      phase += (2 * Math.PI * Math.max(140, f)) / ctx.sampleRate;
      const env = Math.min(1, t * 60) * Math.exp(-t * 14);
      d[i] = (Math.sin(phase) * 0.6 + Math.sin(phase * 2.01) * 0.25 + (Math.random() * 2 - 1) * 0.35) * env;
    }
    this.barkBuffer = buf;
    return buf;
  }

  _bark(volume = 0.8, rate = 1) {
    try {
      const p = this.root.position.clone(); p.y = 0.6;
      this.g.audio.playAt(this.g.scene, p, this._barkSound(), { volume, refDistance: 5, rate });
    } catch { /* audio not unlocked yet */ }
    this.wag = 0.4;
  }

  update(dt, player, yaw) {
    const p = this.root.position;
    // Follow point: just behind and to the right of the player.
    const tx = player.x + Math.cos(yaw) * 0.8 + Math.sin(yaw) * 1.3;
    const tz = player.z - Math.sin(yaw) * 0.8 + Math.cos(yaw) * 1.3;
    let dx = tx - p.x, dz = tz - p.z;
    let dist = Math.hypot(dx, dz);
    if (Math.hypot(player.x - p.x, player.z - p.z) > 25) {   // teleported or far behind: catch up at once
      p.set(tx, 0, tz); dx = 0; dz = 0; dist = 0;
    }

    // Predator warning.
    this.barkTimer -= dt;
    this.warnTimer -= dt;
    this.happy = Math.max(0, this.happy - dt);
    let threat = null;
    for (const a of this.g.creatures.animals) {
      if (a.role !== 'predator' && a.role !== 'stalker') continue;
      const d = Math.hypot(a.root.position.x - p.x, a.root.position.z - p.z);
      if (d < WARN_RADIUS && (!threat || d < threat.d)) threat = { a, d };
    }
    this.alertOn = threat ? threat.a : null;
    if (threat && this.barkTimer <= 0) {
      this.barkTimer = 2.2 + Math.random();
      this._bark(0.9, 1);
      if (this.warnTimer <= 0) {
        this.warnTimer = 15;
        const bx = threat.a.root.position.x - player.x, bz = threat.a.root.position.z - player.z;
        const bearing = ((Math.atan2(bx, -bz) * 180) / Math.PI + 360) % 360;
        this.g.ui.toast(`Scout is barking: something large to the ${COMPASS[Math.round(bearing / 45) % 8]}, ${Math.round(threat.d)} m.`, 'warn', 4);
      }
    }

    // Move.
    let want = 0;
    if (dist > 0.6) want = Math.min(6.5, 1.2 + dist * 1.6);
    if (threat && dist < 4) want = 0;              // stands its ground by the player
    this.speed += (want - this.speed) * Math.min(1, dt * 6);
    if (this.speed > 0.05 && dist > 0.01) {
      let ux = dx / dist, uz = dz / dist;
      if (this.g.collision) [ux, uz] = this.g.collision.steer(p.x, p.z, ux, uz, 0.3, 2);
      p.x += ux * this.speed * dt;
      p.z += uz * this.speed * dt;
      if (this.g.collision) this.g.collision.resolve(p, 0.3, 1);
      this.root.rotation.y = turn(this.root.rotation.y, Math.atan2(ux, uz), dt * 8);
    } else if (threat) {
      const ta = threat.a.root.position;
      this.root.rotation.y = turn(this.root.rotation.y, Math.atan2(ta.x - p.x, ta.z - p.z), dt * 6);
    }

    // Animate: trot, sit, wag, alert posture.
    const moving = this.speed > 0.2;
    this.phase += dt * (4 + this.speed * 3.2) * (moving ? 1 : 0);
    const swing = moving ? Math.min(0.7, 0.2 + this.speed * 0.12) : 0;
    this.legs.forEach((leg, i) => { leg.rotation.x = Math.sin(this.phase + (i === 0 || i === 3 ? 0 : Math.PI)) * swing; });
    const sitting = !moving && !threat;
    this.sit += ((sitting ? 1 : 0) - this.sit) * Math.min(1, dt * 3);
    this.body.rotation.x = -0.35 * this.sit;
    this.body.position.y = 0.42 - 0.08 * this.sit + (moving ? Math.abs(Math.sin(this.phase)) * 0.025 : 0);
    this.legs[2].rotation.x += 1.1 * this.sit;
    this.legs[3].rotation.x += 1.1 * this.sit;
    this.wag = Math.max(0, this.wag - dt);
    const wagSpeed = threat ? 0 : this.happy > 0 ? 22 : 9;
    this.tail.rotation.y = threat ? 0 : Math.sin(performance.now() * 0.001 * wagSpeed) * (this.happy > 0 ? 0.7 : 0.35);
    this.tail.rotation.x = threat ? -0.5 : 0;
    this.head.rotation.x = threat ? -0.15 : this.sit * 0.2;
  }
}

function turn(a, b, t) {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * Math.min(1, t);
}
