import * as THREE from 'three';
import {
  createJacarandaForest, createOldGrowthForest, createFallenLogs, createLightShafts,
  createBoulder, scatterPoints, scatterClustered, createVariantField,
  createFallbackFern, createFallbackRock,
} from './Vegetation.js';
import { quality } from '../core/Quality.js';
import { worldRandom as rand } from '../core/Random.js';
import { createSky } from './Sky.js';
import { settings } from '../core/Settings.js';

/**
 * Lighting, ground, vegetation and rocks for the continuous forest.
 *
 * Every texture and model here is optional. A missing file produces a
 * documented fallback, never a rejected boot. `occluders` lists the trunks,
 * rocks and boulders that block creature line of sight (cover for the player).
 */
export class Environment {
  constructor(scene, assets) {
    this.scene = scene;
    this.assets = assets;
    this.floorMeshes = [];   // the only surfaces teleport may target
    this.occluders = [];     // { x, z, r, h } vertical cylinders that block sight
  }

  async build() {
    this._buildLightingAndSky();
    await this._buildGround();
    await this._buildVegetation();
    await this._buildRocksAndBoulders();
  }

  _buildLightingAndSky() {
    // Fog matches the sky's horizon so the forest fades into it; slightly thinner
    // than before so the canopy and sky read from the camp.
    // Warm low sun through a high canopy, green-tinted haze between the trunks.
    this.scene.background = new THREE.Color(0xa9b8a6);
    this.scene.fog = new THREE.FogExp2(0x8fa58a, 0.019);

    this.scene.add(new THREE.HemisphereLight(0xb9d4e8, 0x2e2a1a, 0.95));

    const sun = new THREE.DirectionalLight(0xffe7b8, 2.1);
    sun.position.set(-18, 26, 9);
    sun.castShadow = settings.get('shadows');
    sun.shadow.mapSize.set(quality().shadowMap, quality().shadowMap);
    Object.assign(sun.shadow.camera, { left: -35, right: 35, top: 35, bottom: -35, far: 90 });
    sun.shadow.bias = -0.0015;
    this.scene.add(sun);
    this.scene.add(sun.target);
    this.sky = createSky(sun.position.clone());
    this.scene.add(this.sky);
    this.sun = sun;
  }

  async _buildGround() {
    // The displacement map is not used: it would need a much denser plane,
    // which costs too much frame time in VR. The normal map carries the detail.
    const [diff, rough, nor] = await Promise.all([
      this.assets.optionalTexture('ground colour map', './textures/ground/diff.jpg', { srgb: true, repeat: [20, 20] }),
      this.assets.optionalTexture('ground roughness map', './textures/ground/rough.jpg', { repeat: [20, 20] }),
      this.assets.optionalEXR('ground normal map', './textures/ground/nor.exr', { repeat: [20, 20] }),
    ]);

    const geo = new THREE.PlaneGeometry(140, 140, 2, 2);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshStandardMaterial({
      color: diff ? 0xffffff : 0x4a5636,
      map: diff, roughnessMap: rough, normalMap: nor, roughness: 1,
    });
    const ground = new THREE.Mesh(geo, mat);
    ground.receiveShadow = true;
    ground.name = 'ground-floor';
    this.scene.add(ground);
    this.floorMeshes.push(ground);

    // ground-tile.glb (forest-floor debris): its pieces instanced as varied patches.
    const tile = await this.assets.optionalModel('ground-tile model', './models/ground-tile.glb');
    if (tile) {
      const spots = scatterPoints(quality().debris, { minRadius: 5, maxRadius: 34, minSpacing: 3, pad: 1 });
      this.scene.add(createVariantField(tile.scene, spots, { minScale: 0.7, maxScale: 1.2, sink: 0.02 }).group);
    }
  }

  async _buildVegetation() {
    const fernGltf = (await this.assets.optionalModel('fern model', './models/fern.glb')) || createFallbackFern();
    const [fernDiff, fernAlpha, fernNor, fernRough] = await Promise.all([
      this.assets.optionalTexture('fern colour map', './textures/fern/diff.jpg', { srgb: true }),
      this.assets.optionalTexture('fern alpha map', './textures/fern/alpha.png'),
      this.assets.optionalEXR('fern normal map', './textures/fern/nor.exr'),
      this.assets.optionalEXR('fern roughness map', './textures/fern/rough.exr'),
    ]);
    let fernMat = null;
    fernGltf.scene.traverse((c) => {
      if (!c.isMesh) return;
      if (!fernMat) {
        fernMat = c.material.clone();
        fernMat.map = fernDiff;
        fernMat.alphaMap = fernAlpha;
        fernMat.normalMap = fernNor;
        fernMat.roughnessMap = fernRough;
        fernMat.alphaTest = 0.4;
        fernMat.transparent = false;
        fernMat.side = THREE.DoubleSide;
        fernMat.roughness = 1;
      }
      c.material = fernMat;
    });
    // Trees first, so the undergrowth can gather around them.
    const jTex = await this._loadJacarandaTextures();
    // The forest: trees throughout the playable area, then a dense, taller ring
    // at the edge of the map so the horizon is always forest fading into fog.
    // Old-growth stand: tall straight trunks everywhere, a smaller understorey of
    // jacarandas, and a dense ring of giants at the map edge fading into the haze.
    const treePoints = scatterPoints(quality().trees, { minRadius: 8, maxRadius: 54, minSpacing: 4.6, pad: 1.6, maxAttempts: 60 });
    const tall = createOldGrowthForest(jTex, treePoints, { minHeight: 18, maxHeight: 30 });
    this.scene.add(tall.group);
    this.occluders.push(...tall.occluders);
    const under = scatterPoints(Math.round(quality().trees * 0.25), { minRadius: 10, maxRadius: 50, minSpacing: 5, pad: 1.2, maxAttempts: 40 });
    const small = createJacarandaForest(jTex, under, { minHeight: 5, maxHeight: 8 });
    this.scene.add(small.group);
    this.occluders.push(...small.occluders);
    const ringPoints = scatterPoints(quality().ring, { minRadius: 57, maxRadius: 69, minSpacing: 3.4, pad: 1, maxAttempts: 60 });
    const ring = createOldGrowthForest(jTex, ringPoints, { minHeight: 24, maxHeight: 34 });
    this.scene.add(ring.group);
    this.occluders.push(...ring.occluders);
    this.treePoints = treePoints;

    // Moss-covered fallen logs (solid: walk around them).
    const logPoints = scatterPoints(quality().logs, { minRadius: 7, maxRadius: 52, minSpacing: 7, pad: 6.5, maxAttempts: 60 });   // pad = longest half-log: no log reaches a path, pickup or the camp
    const logs = createFallenLogs(jTex.trunkDiff, logPoints);
    this.scene.add(logs.group);
    this.logSegments = logs.segments;

    // Sun rays breaking through the canopy, mostly north of camp where the player looks first.
    const shaftPoints = [];
    for (let i = 0; i < 9; i++) shaftPoints.push({ x: -18 + rand() * 36, z: -6 - rand() * 30 });
    for (let i = 0; i < 5; i++) shaftPoints.push({ x: -40 + rand() * 80, z: -40 + rand() * 80 });
    this.scene.add(createLightShafts(this.sun.position.clone(), shaftPoints));

    // fern.glb holds four different fern plants: each placement is one of them.
    const fernPoints = scatterClustered(quality().ferns, treePoints, { spread: 3.5, minSpacing: 0.55, pad: 0.3 });
    this.scene.add(createVariantField(fernGltf.scene, fernPoints, { minScale: 0.8, maxScale: 1.5 }).group);
  }

  async _loadJacarandaTextures() {
    const L = (label, url, opts) => this.assets.optionalTexture(label, url, opts);
    const [trunkDiff, trunkNor, trunkRough, branchesDiff, branchesNor, branchesRough,
      leavesDiff, leavesAlpha, leavesNor, leavesRough] = await Promise.all([
      L('jacaranda trunk colour', './textures/jacaranda/trunk-diff.png', { srgb: true }),
      L('jacaranda trunk normal', './textures/jacaranda/trunk-nor.png'),
      L('jacaranda trunk roughness', './textures/jacaranda/trunk-rough.png'),
      L('jacaranda branch colour', './textures/jacaranda/branches-diff.png', { srgb: true }),
      L('jacaranda branch normal', './textures/jacaranda/branches-nor.png'),
      L('jacaranda branch roughness', './textures/jacaranda/branches-rough.png'),
      L('jacaranda leaf colour', './textures/jacaranda/leaves-diff.png', { srgb: true }),
      L('jacaranda leaf alpha', './textures/jacaranda/leaves-alpha.png'),
      L('jacaranda leaf normal', './textures/jacaranda/leaves-nor.png'),
      L('jacaranda leaf roughness', './textures/jacaranda/leaves-rough.png'),
    ]);
    return {
      trunkDiff, trunkNor, trunkRough,
      branchesDiff, branchesNor, branchesRough,
      leavesDiff, leavesAlpha, leavesNor, leavesRough,
    };
  }

  async _buildRocksAndBoulders() {
    const rockGltf = (await this.assets.optionalModel('rock-moss model', './models/rock-moss.glb')) || createFallbackRock();
    // rock_moss_set holds six separate rocks: each placement is one of them.
    const rockPoints = scatterClustered(6 * quality().rocks, this.treePoints || [], { share: 0.4, spread: 4, minRadius: 5, maxRadius: 34, minSpacing: 3.5, pad: 2 });
    const rocks = createVariantField(rockGltf.scene, rockPoints, { minScale: 0.9, maxScale: 1.7, castShadow: true });
    this.scene.add(rocks.group);
    // Only rocks big enough to hide behind block sight and movement.
    for (const r of rocks.placed) if (r.h > 0.6) this.occluders.push({ x: r.x, z: r.z, r: r.r * 0.85, h: r.h });

    const [bDiff, bRough, bNor] = await Promise.all([
      this.assets.optionalTexture('boulder colour map', './textures/boulder/diff.jpg', { srgb: true }),
      // Roughness is the PNG conversion of rough.exr (three r170 cannot decode
      // its single-channel DWAA encoding). See ASSET_REPORT.md.
      this.assets.optionalTexture('boulder roughness map', './textures/boulder/rough.png'),
      this.assets.optionalEXR('boulder normal map', './textures/boulder/nor.exr'),
    ]);
    const boulderTex = { diff: bDiff, rough: bRough, nor: bNor };
    this.boulderMaterial = new THREE.MeshStandardMaterial({
      color: bDiff ? 0xffffff : 0x6b6a5c, map: bDiff, normalMap: bNor, roughnessMap: bRough, roughness: 1,
    });
    scatterPoints(5, { minRadius: 10, maxRadius: 32, minSpacing: 8, pad: 2.5 }).forEach((p) => {
      const scale = 1 + rand() * 1.1;
      const boulder = createBoulder(boulderTex, scale, this.boulderMaterial);
      boulder.position.set(p.x, 0, p.z);
      boulder.rotation.y = rand() * Math.PI * 2;
      this.scene.add(boulder);
      this.occluders.push({ x: p.x, z: p.z, r: scale * 1.05, h: scale * 1.3 });
    });
  }
}
