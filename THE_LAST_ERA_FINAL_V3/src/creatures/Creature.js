import * as THREE from 'three';
import { clone as cloneRig } from 'three/examples/jsm/utils/SkeletonUtils.js';

const TAU = Math.PI * 2;
const _a = new THREE.Vector3();

/** Shortest-path interpolation between two headings (radians). */
export function lerpAngle(a, b, t) {
  let d = (b - a) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return a + d * t;
}

/**
 * One animal in the world. Every instance clones the supplied .glb rig so
 * skeletons are independent, and plays that model's own animation clip. The
 * clip's speed is scaled to movement, so standing animals look idle and
 * moving ones look like they are walking or running.
 *
 * Behaviour is chosen by `role`:
 *   predator  – patrols or holds territory, investigates noise, alerts, chases, bites
 *   herbivore – grazes, flees predators, defends itself (kentrosaurus)
 *   stalker   – wanders cover, stalks in view, freezes under the player's gaze, pounces
 *   flyer     – loops overhead; occasional low passes
 *   flyer-small – loops close, flees when approached
 *
 * Creatures never read the scene directly: they receive a context from the
 * CreatureManager (player, cover, noise events, callbacks). That keeps AI testable.
 */
export class Animal {
  constructor(cfg, gltf) {
    this.cfg = cfg;
    this.id = cfg.id;
    this.role = cfg.role;
    this.root = new THREE.Group();
    this.root.name = `animal:${cfg.id}`;

    this.model = cloneRig(gltf.scene);
    this.model.rotation.y = cfg.forwardOffset ?? 0;     // calibrates the rig's forward axis
    this.model.scale.setScalar(cfg.scale ?? 1);
    this.model.traverse((c) => {
      if (c.isMesh) {
        c.castShadow = true;
        c.receiveShadow = true;
        if (c.isSkinnedMesh) c.frustumCulled = false;   // skinned bounds are stale; avoid popping
      }
    });
    this.root.add(this.model);

    this.mixer = new THREE.AnimationMixer(this.model);
    this.action = null;
    const clip = gltf.animations && gltf.animations[0];
    if (clip) {
      this.action = this.mixer.clipAction(clip);
      this.action.setLoop(THREE.LoopRepeat, Infinity);
      this.action.play();
    }

    // Measure the rest pose once so hit tests and labels use real sizes.
    this.root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(this.model);
    this.size = box.getSize(new THREE.Vector3());
    this.sizeCenterY = (box.min.y + box.max.y) / 2;

    this.state = 'idle';
    this.stateTime = 0;
    this.seesPlayer = false;
    this.lastSeen = new THREE.Vector3();
    this.perceptionTimer = Math.random() * 0.2;
    this.cooldown = 0;
    this.threatFrom = null;     // position to flee from
    this.investigateAt = null;
    this.wanderTarget = null;
    this.routeIndex = 0;
    this.eyeHeight = cfg.eyeHeight ?? this.size.y * 0.8;
    this.home = new THREE.Vector2(cfg.home ? cfg.home[0] : this.root.position.x, cfg.home ? cfg.home[1] : this.root.position.z);
    this.loopAngle = Math.random() * TAU;
    this.flyover = null;
    this.lookTimer = 0;
    this.onStateChange = null;  // (animal, state) => void, set by CreatureManager
    this.hitCount = 0;
  }

  get position() { return this.root.position; }

  /** Sphere used for revolver hits and focus. */
  aimPoint(out = new THREE.Vector3()) {
    return out.set(this.root.position.x, this.root.position.y + this.size.y * 0.5, this.root.position.z);
  }
  get hitRadius() {
    return Math.max(this.size.x, this.size.z) * 0.5 * 0.85 + 0.4;
  }
  /** Point just above the animal, where its identification panel is anchored. */
  topPoint(out = new THREE.Vector3()) {
    return out.set(this.root.position.x, this.root.position.y + this.size.y + 0.5, this.root.position.z);
  }

  _set(state) {
    if (this.state === state) return;
    this.state = state;
    this.stateTime = 0;
    if (this.onStateChange) this.onStateChange(this, state);
  }

  _setPace(ratio) {
    if (this.action) this.action.timeScale = THREE.MathUtils.clamp(0.22 + ratio * 0.8, 0.22, 1.5);
  }

  _faceDir(dx, dz, dt, rate = 3) {
    this.root.rotation.y = lerpAngle(this.root.rotation.y, Math.atan2(dx, dz), 1 - Math.exp(-rate * dt));
  }

  /** Walks toward a point. Returns the remaining distance. */
  _moveTo(tx, tz, speed, dt, rate = 3) {
    const p = this.root.position;
    const dx = tx - p.x, dz = tz - p.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.05) return dist;
    const step = Math.min(dist, speed * dt);
    let ux = dx / dist, uz = dz / dist;
    const body = Math.max(0.3, Math.min(this.size.x, this.size.z) * 0.35);
    if (this._collision && p.y < 0.5) [ux, uz] = this._collision.steer(p.x, p.z, ux, uz, body, 3 + body);
    p.x += ux * step;
    p.z += uz * step;
    // Ground animals slide around trunks, rocks and camp structures.
    if (this._collision && p.y < 0.5) this._collision.resolve(p, body, 1);
    this._faceDir(ux, uz, dt, rate);
    this._setPace(speed / Math.max(0.1, this.cfg.runSpeed ?? speed));
    return dist - step;
  }

  _distTo(x, z) {
    return Math.hypot(x - this.root.position.x, z - this.root.position.z);
  }

  _randomInTerritory(radius) {
    const a = Math.random() * TAU;
    const r = Math.sqrt(Math.random()) * radius;
    return { x: this.home.x + Math.cos(a) * r, z: this.home.y + Math.sin(a) * r };
  }

  /** Perception: range scales with the player's visibility (sprint is loud,
   *  crouching is quiet), needs a field of view and a clear line of sight. */
  _canSeePlayer(ctx) {
    const p = ctx.player.pos;
    const dx = p.x - this.root.position.x, dz = p.z - this.root.position.z;
    const dist = Math.hypot(dx, dz);
    if (dist > this.cfg.sight * ctx.player.visibility) return false;
    if (dist > 3.5) {
      const fx = Math.sin(this.root.rotation.y), fz = Math.cos(this.root.rotation.y);
      const cos = (fx * dx + fz * dz) / dist;
      const half = THREE.MathUtils.degToRad((this.cfg.fov ?? 120) / 2);
      if (cos < Math.cos(half)) return false;
    }
    _a.set(this.root.position.x, this.eyeHeight, this.root.position.z);
    return ctx.lineOfSight(_a, p);
  }

  _heardNoise(ctx) {
    let best = null;
    for (const n of ctx.noises) {
      const d = this._distTo(n.x, n.z);
      if (d < n.radius * (this.cfg.hearing ?? 1) && (!best || d < best.d)) best = { x: n.x, z: n.z, d, kind: n.kind };
    }
    return best;
  }

  /** Called by the game when the player shoots near this animal, or when it is
   *  otherwise startled. Predators back off briefly; herbivores run. */
  scareFrom(x, z, seconds = 6) {
    this.threatFrom = { x, z };
    this.fleeTime = seconds;
    if (this.role === 'stalker') this._set('retreat');
    else if (this.role === 'predator') this._set('flee');
    else if (this.role === 'herbivore') this._set('flee');
    else this._set('flee');
  }

  update(dt, ctx) {
    this._collision = ctx.collision || null;
    this.stateTime += dt;
    this.cooldown = Math.max(0, this.cooldown - dt);
    this.perceptionTimer -= dt;
    if (this.perceptionTimer <= 0) {
      this.perceptionTimer = 0.2;
      this.seesPlayer = this._canSeePlayer(ctx);
      if (this.seesPlayer) this.lastSeen.set(ctx.player.pos.x, 0, ctx.player.pos.z);
    }
    switch (this.role) {
      case 'predator': this._updatePredator(dt, ctx); break;
      case 'herbivore': this._updateHerbivore(dt, ctx); break;
      case 'stalker': this._updateStalker(dt, ctx); break;
      case 'flyer': this._updateFlyer(dt, ctx); break;
      case 'flyer-small': this._updateSmallFlyer(dt, ctx); break;
    }
    // Unseen animals keep thinking and moving but only animate a few times a second.
    this._animAcc = (this._animAcc ?? 0) + dt;
    if (this.animate !== false || this._animAcc > 0.25) {
      this.mixer.update(this._animAcc);
      this._animAcc = 0;
    }
  }

  // ---------------------------------------------------------------- predators
  _updatePredator(dt, ctx) {
    const cfg = this.cfg;
    const player = ctx.player.pos;
    switch (this.state) {
      case 'idle':
      case 'patrol': {
        if (this.seesPlayer) return this._set('alert');
        const noise = this._heardNoise(ctx);
        if (noise) { this.investigateAt = { x: noise.x, z: noise.z }; return this._set('investigate'); }
        this._patrol(dt, ctx);
        return;
      }
      case 'investigate': {
        if (this.seesPlayer) return this._set('alert');
        const rest = this._moveTo(this.investigateAt.x, this.investigateAt.z, cfg.walkSpeed * 1.3, dt);
        if (rest < 1.5 || this.stateTime > 12) {
          this.lastSeen.set(this.investigateAt.x, 0, this.investigateAt.z);
          return this._set('search');
        }
        return;
      }
      case 'alert': {
        if (this.seesPlayer) this._faceDir(player.x - this.root.position.x, player.z - this.root.position.z, dt, 6);
        this._setPace(0.1);
        if (this.stateTime > 1.2) {
          if (this.seesPlayer) {
            ctx.onRoar?.(this);
            return this._set('chase');
          }
          return this._set('search');
        }
        return;
      }
      case 'chase': {
        const target = this.seesPlayer ? player : this.lastSeen;
        const rest = this._moveTo(target.x, target.z, cfg.runSpeed, dt, 4);
        if (this.seesPlayer && rest < cfg.attackRange) return this._set('attack');
        if (!this.seesPlayer && this.stateTime > 5) return this._set('search');
        return;
      }
      case 'attack': {
        const dist = this._distTo(player.x, player.z);
        if (this.seesPlayer) this._faceDir(player.x - this.root.position.x, player.z - this.root.position.z, dt, 8);
        if (this.seesPlayer && dist > cfg.attackRange * 1.8) return this._set('chase');
        if (!this.seesPlayer && this.stateTime > 4) return this._set('search');
        this._setPace(0.5);
        if (this.cooldown <= 0 && dist < cfg.attackRange * 1.2) {
          this.cooldown = 1.8;
          ctx.onAttack?.(this, cfg.damage);
        }
        return;
      }
      case 'search': {
        if (this.seesPlayer) return this._set('alert');
        this._moveTo(this.lastSeen.x, this.lastSeen.z, cfg.walkSpeed * 0.8, dt);
        if (this.stateTime > 9) return this._set('patrol');
        return;
      }
      case 'flee': {
        const from = this.threatFrom || { x: this.root.position.x + 1, z: this.root.position.z };
        const away = this.root.position.clone().sub(new THREE.Vector3(from.x, 0, from.z));
        away.y = 0;
        if (away.lengthSq() < 0.01) away.set(1, 0, 0);
        away.normalize().multiplyScalar(40);
        this._moveTo(this.root.position.x + away.x, this.root.position.z + away.z, cfg.runSpeed * 0.9, dt, 4);
        if (this.stateTime > (this.fleeTime || 6)) return this._set('patrol');
        return;
      }
    }
  }

  _patrol(dt, ctx) {
    const cfg = this.cfg;
    if (cfg.route) {
      const wp = cfg.route[this.routeIndex % cfg.route.length];
      const rest = this._moveTo(wp[0], wp[1], cfg.walkSpeed, dt);
      if (rest < 1) this.routeIndex = (this.routeIndex + 1) % cfg.route.length;
      return;
    }
    // Territory patrol (tarbosaurus): wander a random point within its territory.
    if (!this.wanderTarget || this._distTo(this.wanderTarget.x, this.wanderTarget.z) < 1.5 || this.stateTime > 25) {
      this.wanderTarget = this._randomInTerritory(cfg.territory ?? 10);
      this.wanderTarget.stateTimeStamp = this.stateTime;
    }
    this._moveTo(this.wanderTarget.x, this.wanderTarget.z, cfg.walkSpeed * 0.75, dt);
  }

  // ---------------------------------------------------------------- herbivores
  _updateHerbivore(dt, ctx) {
    const cfg = this.cfg;
    const player = ctx.player.pos;
    const d = this._distTo(player.x, player.z);
    const predator = ctx.nearestPredator(this.root.position, 15);
    if (this.state !== 'flee' && predator) {
      this.threatFrom = { x: predator.x, z: predator.z };
      this.fleeTime = 8;
      return this._set('flee');
    }
    switch (this.state) {
      case 'idle':
      case 'graze': {
        this._setPace(0.1);
        if (this.seesPlayer && d < 9) return this._set('alert');
        if (this.stateTime > 4 + Math.random() * 4) {
          this.wanderTarget = this._randomInTerritory(cfg.territory ?? 8);
          return this._set('wander');
        }
        return;
      }
      case 'wander': {
        if (this.seesPlayer && d < 9) return this._set('alert');
        const rest = this._moveTo(this.wanderTarget.x, this.wanderTarget.z, cfg.walkSpeed, dt);
        if (rest < 0.6 || this.stateTime > 20) return this._set('graze');
        return;
      }
      case 'alert': {
        this._faceDir(player.x - this.root.position.x, player.z - this.root.position.z, dt, 3);
        this._setPace(0.15);
        if (this.stateTime > 1.2) {
          if (cfg.defensive && d < 3.2 && !ctx.player.sneaking) return this._set('defend');
          if (d < 4.5) {
            this.threatFrom = { x: player.x, z: player.z };
            this.fleeTime = 6;
            return this._set('flee');
          }
          return this._set('graze');
        }
        return;
      }
      case 'defend': {
        this._faceDir(player.x - this.root.position.x, player.z - this.root.position.z, dt, 6);
        this._moveTo(player.x, player.z, 1.6, dt, 6);
        if (d < 2.2 && this.cooldown <= 0) {
          this.cooldown = 3;
          ctx.onAttack?.(this, cfg.damage ?? 12);
        }
        if (this.stateTime > 2.2) {
          this.threatFrom = { x: player.x, z: player.z };
          this.fleeTime = 6;
          return this._set('flee');
        }
        return;
      }
      case 'flee': {
        const from = this.threatFrom || { x: this.root.position.x + 1, z: this.root.position.z };
        const away = new THREE.Vector3(this.root.position.x - from.x, 0, this.root.position.z - from.z);
        if (away.lengthSq() < 0.01) away.set(1, 0, 0);
        away.normalize().multiplyScalar(30);
        this._moveTo(this.root.position.x + away.x, this.root.position.z + away.z, cfg.runSpeed, dt, 4);
        if (this.stateTime > (this.fleeTime ?? 6)) return this._set('graze');
        return;
      }
    }
  }

  // ------------------------------------------------------------------ stalker
  _updateStalker(dt, ctx) {
    const cfg = this.cfg;
    const player = ctx.player.pos;
    const d = this._distTo(player.x, player.z);
    // Eye contact: a cat that is being watched closely loses its nerve and backs off.
    if (ctx.focusedId === this.id && d < 14 && this.state !== 'retreat' && this.state !== 'pounce') {
      this.lookTimer += dt;
      if (this.lookTimer > 1.1) { this.lookTimer = 0; return this._set('retreat'); }
    } else {
      this.lookTimer = Math.max(0, this.lookTimer - dt);
    }
    switch (this.state) {
      case 'idle':
      case 'wander': {
        this._setPace(0.2);
        if (this.seesPlayer && ctx.player.visibility > 0.45) return this._set('stalk');
        const noise = this._heardNoise(ctx);
        if (noise) { this.investigateAt = { x: noise.x, z: noise.z }; return this._set('investigate'); }
        if (!this.wanderTarget || this._distTo(this.wanderTarget.x, this.wanderTarget.z) < 1.2 || this.stateTime > 14) {
          this.wanderTarget = this._randomInTerritory(cfg.territory);
          this._set('wander');
        }
        this._moveTo(this.wanderTarget.x, this.wanderTarget.z, cfg.walkSpeed * 0.6, dt);
        return;
      }
      case 'investigate': {
        if (this.seesPlayer) return this._set('stalk');
        const rest = this._moveTo(this.investigateAt.x, this.investigateAt.z, cfg.walkSpeed, dt);
        if (rest < 1.2 || this.stateTime > 10) return this._set('wander');
        return;
      }
      case 'stalk': {
        if (!this.seesPlayer && this.stateTime > 5) return this._set('wander');
        if (d < 4.2) return this._set('pounce');
        const target = this.seesPlayer ? player : this.lastSeen;
        if (d > 6.5) this._moveTo(target.x, target.z, cfg.walkSpeed * 1.6, dt, 5);
        else this._faceDir(player.x - this.root.position.x, player.z - this.root.position.z, dt, 5);
        this._setPace(0.6);
        return;
      }
      case 'pounce': {
        this._moveTo(player.x, player.z, cfg.runSpeed * 1.25, dt, 10);
        if (this.stateTime > 0.95) {
          if (this._distTo(player.x, player.z) < cfg.attackRange && this.cooldown <= 0) {
            this.cooldown = 4;
            ctx.onAttack?.(this, cfg.damage);
          }
          this.threatFrom = { x: player.x, z: player.z };
          this.fleeTime = 3;
          return this._set('retreat');
        }
        return;
      }
      case 'retreat': {
        const from = this.threatFrom || { x: player.x, z: player.z };
        const away = new THREE.Vector3(this.root.position.x - from.x, 0, this.root.position.z - from.z);
        if (away.lengthSq() < 0.01) away.set(1, 0, 0);
        away.normalize().multiplyScalar(20);
        this._moveTo(this.root.position.x + away.x, this.root.position.z + away.z, cfg.walkSpeed * 1.4, dt);
        if (this.stateTime > (this.fleeTime ?? 3)) return this._set('wander');
        return;
      }
    }
  }

  // ------------------------------------------------------------------ flyers
  _loopPose(dt, radius, height, speed) {
    const L = this.cfg.loop;
    this.loopAngle += dt * speed;
    const x = L.cx + Math.cos(this.loopAngle) * radius;
    const z = L.cz + Math.sin(this.loopAngle) * radius;
    const y = height + Math.sin(this.loopAngle * 2) * 0.5;
    this.root.position.set(x, y, z);
    this.root.rotation.y = Math.atan2(-Math.sin(this.loopAngle), Math.cos(this.loopAngle));
  }

  _updateFlyer(dt, ctx) {
    const L = this.cfg.loop;
    if (this.flyover) {
      this.flyover.t += dt;
      const k = Math.min(1, this.flyover.t / this.flyover.duration);
      const from = this.flyover.from, to = this.flyover.to;
      this.root.position.set(from.x + (to.x - from.x) * k, 9, from.z + (to.z - from.z) * k);
      this.root.rotation.y = Math.atan2(to.x - from.x, to.z - from.z);
      if (k >= 1) {
        ctx.onFlyoverDone?.(this);
        this.flyover = null;
        this.flyoverTimer = 50 + Math.random() * 30;
      }
      return;
    }
    this._loopPose(dt, L.radius, L.height, L.speed);
    this.flyoverTimer = (this.flyoverTimer ?? 35) - dt;
    if (this.flyoverTimer <= 0) {
      const start = { x: L.cx - 60, z: L.cz + (Math.random() * 16 - 8) };
      const end = { x: L.cx + 60, z: start.z };
      this.flyover = { t: 0, duration: 9, from: start, to: end };
      ctx.onFlyoverStart?.(this);
    }
  }

  _updateSmallFlyer(dt, ctx) {
    const L = this.cfg.loop;
    const player = ctx.player.pos;
    const d = this._distTo(player.x, player.z);
    const predator = ctx.nearestPredator(this.root.position, 12);
    if (this.state !== 'flee' && (d < 3.5 || predator)) {
      if (predator) this.threatFrom = { x: predator.x, z: predator.z };
      this.fleeTime = 5;
      this._set('flee');
    }
    const flee = this.state === 'flee';
    if (flee && this.stateTime > this.fleeTime) this._set('loop');
    if (this.state === 'idle') this._set('loop');
    this._loopPose(dt, L.radius + (flee ? 10 : 0), L.height + (flee ? 4 : 0), L.speed * (flee ? 2.2 : 1));
  }
}
