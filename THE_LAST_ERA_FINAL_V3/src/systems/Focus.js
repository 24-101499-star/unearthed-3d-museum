import * as THREE from 'three';

/**
 * Works out what the player is looking at (desktop crosshair, or the VR
 * headset gaze / left controller ray). Candidates are creatures, clue anchors
 * (footprint trails), and interactable anchors. Nothing is picked through an
 * occluder, so trees and rocks give real cover.
 */
export class Focus {
  constructor({ creatures, lineOfSight }) {
    this.creatures = creatures;
    this.lineOfSight = lineOfSight;
    this.clues = [];        // Object3D anchors with userData.clue
    this.interactables = []; // Object3D anchors with userData.interact
  }

  /**
   * Returns the best candidate inside `cone` (radians) and `maxDist` metres,
   * or null. `kinds` limits which candidate types are considered.
   */
  find({ origin, dir, maxDist = 24, cone = 0.2, kinds = ['creature', 'clue', 'interact'] }) {
    let best = null;
    const consider = (target, kind, point, radius = 0) => {
      const to = _toPoint.subVectors(point, origin);
      const dist = to.length();
      if (dist > maxDist || dist < 0.01) return;
      const cosA = THREE.MathUtils.clamp(to.dot(dir) / dist, -1, 1);
      const centre = Math.acos(cosA);                          // angle to the target's centre
      const edge = centre - Math.atan2(radius, dist);          // angle to its nearest edge
      if (edge > cone) return;                                 // size decides whether it is in view…
      // …but the target nearest the centre of the crosshair wins; near-ties go to the closer one.
      if (best && (centre > best.centre + 0.02 || (Math.abs(centre - best.centre) <= 0.02 && dist >= best.distance))) return;
      const angle = Math.max(0, edge);
      if (!this.lineOfSight(origin, point)) return;
      best = { target, kind, point: point.clone(), distance: dist, angle, centre };
    };

    if (kinds.includes('creature')) {
      for (const a of this.creatures.animals) {
        consider(a, 'creature', a.aimPoint(new THREE.Vector3()), a.hitRadius);
      }
    }
    if (kinds.includes('clue')) {
      for (const c of this.clues) {
        if (!c.userData.clue) continue;
        consider(c, 'clue', c.getWorldPosition(new THREE.Vector3()), 0.4);
      }
    }
    if (kinds.includes('interact')) {
      for (const c of this.interactables) {
        if (!c.userData.interact) continue;
        consider(c, 'interact', c.getWorldPosition(new THREE.Vector3()), 0.25);
      }
    }
    return best;
  }
}

const _toPoint = new THREE.Vector3();
