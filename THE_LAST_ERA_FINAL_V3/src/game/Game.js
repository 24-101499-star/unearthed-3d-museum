import * as THREE from 'three';
import { VRButton } from 'three/examples/jsm/webxr/VRButton.js';
import { AssetManager } from '../core/AssetManager.js';
import { AudioManager } from '../core/AudioManager.js';
import { settings } from '../core/Settings.js';
import { quality } from '../core/Quality.js';
import { GameState } from './State.js';
import { MISSIONS } from './Missions.js';
import { ZONES, zoneAt } from './Zones.js';
import { SPECIES, SPECIES_ORDER } from './Species.js';
import { Environment } from '../world/Environment.js';
import { setKeepClear } from '../world/Vegetation.js';
import { buildCamp } from '../world/Camp.js';
import { buildLandmarks } from '../world/Landmarks.js';
import { buildTrail } from '../world/Footprints.js';
import { CreatureManager } from '../creatures/CreatureManager.js';
import { Dog } from '../creatures/Dog.js';
import { Noise } from '../systems/Noise.js';
import { Focus } from '../systems/Focus.js';
import { Scanner } from '../systems/Scanner.js';
import { Identification } from '../systems/Identification.js';
import { Echoes } from '../systems/Echoes.js';
import { Survival } from '../systems/Survival.js';
import { Combat } from '../systems/Combat.js';
import { Extraction } from '../systems/Extraction.js';
import { clearLine } from '../systems/LineOfSight.js';
import { Collision } from '../systems/Collision.js';
import { Flashlight } from '../systems/Flashlight.js';
import { VRMenu } from '../ui/VRMenu.js';
import { Player } from '../player/Player.js';
import { DesktopLocomotion } from '../player/DesktopLocomotion.js';
import { VRInput } from '../player/VRInput.js';
import { VRLocomotion } from '../player/VRLocomotion.js';
import { UI } from '../ui/UI.js';
import { WristDevice } from '../ui/WristDevice.js';
import { WorldPanel } from '../ui/WorldPanel.js';
import { createWorldSign } from '../ui/WorldSign.js';
import { drawMap } from '../ui/MapDraw.js';

const _eye = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _tmp = new THREE.Vector3();
const IDLE = Object.freeze({ moving: false, sprinting: false, sneaking: false, speed: 0 });

/** Footprint trails. Centreline points are walked in order by the Echo. */
const TRAILS = [
  { id: 'trex-trail', kind: 'trex', label: 'Tyrannosaurus footprints',
    points: [{ x: 13, z: -25 }, { x: 9, z: -22 }, { x: 5, z: -19 }, { x: 1, z: -16 }, { x: -2, z: -13 }, { x: -4, z: -10 }] },
  { id: 'tarbo-trail', kind: 'tarbo', label: 'Tarbosaurus footprints',
    points: [{ x: 30, z: -6 }, { x: 33, z: -8 }, { x: 36, z: -9 }, { x: 38, z: -11 }] },
  { id: 'cat-trail', kind: 'cat', label: 'Large cat tracks',
    points: [{ x: 22, z: 6 }, { x: 24, z: 4 }, { x: 26, z: 2 }, { x: 27, z: 0 }] },
];

/** Expedition evidence: scanning each replays what the team did there. */
const EVIDENCE = [
  {
    id: 'tent-evidence', label: 'Torn tent flap', at: { x: -1.3, y: 0.9, z: -4.6 },
    summary: 'Reconstruction: two researchers ran from the tent toward the research station, north-west. Something had already been through camp.',
    actors: [
      { type: 'human', path: [{ x: -0.8, z: -5.5 }, { x: -4, z: -8 }, { x: -10, z: -14 }, { x: -16, z: -20 }], pace: 2.6 },
      { type: 'human', path: [{ x: 0.6, z: -5.5 }, { x: -3, z: -9 }, { x: -9, z: -15 }, { x: -15, z: -21 }], pace: 2.4, delay: 0.8 },
    ],
  },
  {
    id: 'station-evidence', label: 'Smashed station equipment', at: { x: -27.6, y: 0.45, z: -30.6 },
    summary: 'Reconstruction: one researcher left the station on the south track toward the supply cache. The tyrant followed the same line minutes later.',
    actors: [
      { type: 'human', path: [{ x: -25, z: -28 }, { x: -18, z: -14 }, { x: -6, z: 4 }, { x: 4, z: 18 }, { x: 12, z: 28 }], pace: 3.2 },
      { type: 'rig', species: 'trex', path: [{ x: -22, z: -36 }, { x: -18, z: -20 }, { x: -10, z: -4 }, { x: 0, z: 12 }], pace: 2.4, delay: 3 },
    ],
  },
  {
    id: 'branch-evidence', label: 'Broken branches', at: { x: 34, y: 1.4, z: -4 },
    summary: 'Reconstruction: a tarbosaur forced its way out of the ravine toward the fern hollow. Its territory reaches further than it looks.',
    actors: [
      { type: 'rig', species: 'tarbosaurus', path: [{ x: 40, z: -12 }, { x: 36, z: -6 }, { x: 31, z: 2 }, { x: 28, z: 8 }], pace: 1.8 },
    ],
  },
];

const TEXT = {
  log: 'EXPEDITION LOG · DAY 6\n“The readings near the north ridge don’t add up. Something is moving out there that shouldn’t exist.”',
  station: 'STATION RADIO LOG\n“Team split at the ridge. Halvorsen has the south track to the cache. The tyrant walks the east route at dusk. Stay in the ferns. If you hear this, the beacon is in camp.”',
  cache: 'CACHE MANIFEST\nField kit, spare .357 rounds, two medkits. The team left a signal component here, marked clearly. Take it and head back north.',
  radioCheck: 'Static. A voice breaks through, then fades: “…beacon damaged. Three signal components required…”',
};

/** Where things are, for the map and the objective markers. */
const POINTS = {
  camp: { x: 0, z: 0 },
  station: { x: -26, z: -30 },
  cache: { x: 14, z: 30 },
  ravine: { x: 40, z: -12 },
  trexTrail: { x: -4, z: -10 },
  lz: { x: -36, z: 32 },
  stationEvidence: { x: -27.6, z: -30.6 },
};
const COMPONENT_AT = { station: { x: -25.4, z: -30.6 }, cache: { x: 14.9, z: 30.6 }, ravine: { x: 39.2, z: -12.4 } };

/** Places that must stay free of props: the camp and tent, every trail
 *  corridor, each pickup and the landing zone. */
function keepClearZones() {
  const zones = [
    { x: 0, z: -3, r: 8 },          // camp clearing and tent
    { x: -26, z: -30, r: 6 },       // research station
    { x: 14, z: 30, r: 5 },         // southern cache
    { x: 40, z: -12, r: 4 },        // ravine component
    { x: -36, z: 32, r: 13 },       // landing zone
    { x: 34, z: -4, r: 3 },         // broken-branch evidence
    { x: -30, z: -8, r: 7 },        // mammoth clearing
    { x: -18, z: 22, r: 7 },        // grazing flats (kentrosaurs)
    { x: -1.3, z: -4.6, r: 2 },     // torn tent flap
  ];
  for (const t of TRAILS) {
    for (let i = 0; i < t.points.length - 1; i++) {
      const a = t.points[i], b = t.points[i + 1];
      const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 1.5));
      for (let k = 0; k <= n; k++) zones.push({ x: a.x + ((b.x - a.x) * k) / n, z: a.z + ((b.z - a.z) * k) / n, r: 2.2 });
    }
  }
  return zones;
}

export class Game {
  constructor({ renderer, scene, camera }) {
    this.renderer = renderer;
    this.scene = scene;
    this.camera = camera;
    this.mode = 'loading';       // loading | title | playing | paused | over | ended
    this.ready = false;
    this.xr = false;
    this.tool = 'none';          // none | scanner | revolver
    this.aiming = false;
    this.fieldKind = null;
    this.sfx = {};
    this.trails = {};
    this.stepTimer = 0;
    this._hudDirty = true;
    this._hudTimer = 0;
    this._mapTimer = 0;
    this._promptText = null;
    this._interactTarget = null;
    this._worldSignText = null;
    this._vrScanHeld = false;
    this._overlay = null;
    this._overlayStack = [];

    this.ui = new UI();
    this.state = new GameState();
    this.noise = new Noise();
    this.assets = new AssetManager({ onProgress: (f, url) => this.ui.setLoadingProgress(f, url) });
    this.audio = new AudioManager(camera);
    this.audio.setMasterVolume(settings.get('masterVolume'));
    this.player = new Player(camera);
    scene.add(this.player.dolly);

    this.survival = new Survival(this);
    this.combat = new Combat(this);
    this.scanner = new Scanner(this);
    this.echoes = new Echoes(this);
    this.extraction = new Extraction(this);
    this.worldPanel = new WorldPanel(scene);
    this.flashlight = new Flashlight(this);
    this.vrMenu = new VRMenu(scene);
    const aniso = renderer.capabilities.getMaxAnisotropy();
    this.vrMenu.texture.anisotropy = aniso;
    this.worldPanel.texture.anisotropy = aniso;
    this.collision = new Collision();

    this.desktop = new DesktopLocomotion(this.player, renderer.domElement, {
      onLockChange: (locked) => this._onLockChange(locked),
    });

    this.ui.onAction = (id) => this.onAction(id);
    this.ui.onSetting = (key, value) => settings.set(key, value);
    this.ui.worldToast = (text, kind, seconds) => this.worldPanel.show(text, kind, seconds);
    settings.on('change', ({ key, value }) => this._applySetting(key, value));
    this.state.on('change', () => { this._hudDirty = true; });
    this._bindInput();
  }

  // -------------------------------------------------------------- boot
  async boot() {
    const ui = this.ui;
    ui.setLoadingStage('Loading sound');
    const [ambient, roar, gun] = await Promise.all([
      this.assets.optionalAudio('rainforest ambience', './audio/rainforest-ambience.mp3'),
      this.assets.optionalAudio('T. rex roar', './audio/trex-roar.mp3'),
      this.assets.optionalAudio('revolver fire and reload', './audio/gun-reload-fire.mp3'),
    ]);
    this.sfx = {
      ambient,
      roar,
      fire: this.audio.slice(gun, 4.32, 5.2),     // the shot: sharp attack at ~4.34 s
      reload: this.audio.slice(gun, 1.7, 2.9),    // cylinder and ammunition clicks
      empty: this.audio.slice(gun, 2.56, 2.84),   // the dry click
    };

    ui.setLoadingStage('Building the forest');
    setKeepClear(keepClearZones());
    this.environment = new Environment(this.scene, this.assets);
    await this.environment.build();
    this.camp = await buildCamp(this.scene, this.assets);
    this.landmarks = buildLandmarks(this.scene);
    for (const def of TRAILS) {
      const trail = buildTrail(def);
      this.scene.add(trail.group);
      this.trails[def.id] = trail;
    }
    for (const a of [...this.camp.anchors, ...this.landmarks.anchors]) {
      a.userData.origInteract = a.userData.interact;
    }
    // Every scannable trace: footprint trails replay their animal; evidence replays the team.
    const SPECIES_FOR_TRAIL = { trex: 'trex', tarbo: 'tarbosaurus', cat: 'ice-age-big-cat' };
    const PACE = { trex: 1.6, tarbo: 1.4, cat: 1.5 };
    this.clueDefs = {};
    for (const t of Object.values(this.trails)) {
      this.clueDefs[t.id] = { id: t.id, label: t.label, actors: [{ type: 'rig', species: SPECIES_FOR_TRAIL[t.kind], path: t.centerline, pace: PACE[t.kind] }] };
    }
    this.evidenceAnchors = EVIDENCE.map((ev) => {
      const a = new THREE.Object3D();
      a.position.set(ev.at.x, ev.at.y, ev.at.z);
      a.userData.clue = { id: ev.id, kind: 'evidence', label: ev.label };
      this.scene.add(a);
      this.clueDefs[ev.id] = ev;
      return a;
    });
    // Solid things: trunks, rocks, boulders (environment) plus camp and landmark structures.
    for (const o of this.environment.occluders) this.collision.addCircle(o.x, o.z, o.r);
    for (const src of [this.camp.colliders, this.landmarks.colliders]) {
      for (const [x, z, r] of src.circles) this.collision.addCircle(x, z, r);
      for (const [ax, az, bx, bz] of src.segments) this.collision.addSegment(ax, az, bx, bz);
    }
    for (const [ax, az, bx, bz, r] of this.environment.logSegments || []) this.collision.addSegment(ax, az, bx, bz, r);
    this.combat.attachModels(await this.assets.optionalModel('revolver model', './models/revolver.glb'), this.camera);

    ui.setLoadingStage('Placing the wildlife');
    this.creatures = new CreatureManager({
      scene: this.scene,
      assets: this.assets,
      onEvent: (e) => this._onWorldEvent(e),
    });
    await this.creatures.build();

    this.focus = new Focus({
      creatures: this.creatures,
      lineOfSight: (a, b) => clearLine(a, b, this.environment.occluders),
    });
    this.focus.clues = [...Object.values(this.trails).map((t) => t.anchor), ...this.evidenceAnchors];
    this.dog = new Dog(this);
    this.focus.interactables = [...this.camp.anchors, ...this.landmarks.anchors, this.dog.anchor];
    this.identification = new Identification(this);

    this.vr = new VRInput(this.renderer, this.player, {
      onSelectStart: (hand) => this._onSelect(hand, true),
      onSelectEnd: (hand) => this._onSelect(hand, false),
      onSqueeze: (hand) => { if (this.mode === 'playing') this._interactFrom(hand); },
      onButton: (hand, name) => this._onButton(hand, name),
    });
    this.vrLoco = new VRLocomotion(this.player, { environment: this.environment, collision: this.collision });
    this.wrist = new WristDevice();
    this.wrist.texture.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
    this.scene.add(this.wrist.mesh);
    this.vr.setWrist(this.wrist.mesh);

    this.worldSign = createWorldSign('Wake up. Assess the situation.');
    this.worldSign.mesh.position.set(1.9, 1.55, -5.3);
    this.scene.add(this.worldSign.mesh);

    this._placeAtCamp();
    ui.setLoadingStage('Preparing the renderer');
    this.renderer.shadowMap.enabled = settings.get('shadows');
    this.renderer.compile(this.scene, this.camera);

    const vrButton = VRButton.createButton(this.renderer, { optionalFeatures: ['local-floor', 'bounded-floor'] });
    document.getElementById('vr-button-slot').appendChild(vrButton);
    this.renderer.xr.addEventListener('sessionstart', () => this._onXRStart());
    this.renderer.xr.addEventListener('sessionend', () => this._onXREnd());

    this.ready = true;
    this.mode = 'title';
    this._titleUpdate();
    this._debugHook();
  }

  _titleUpdate() {
    const failed = this.assets.failures.length;
    const note = failed
      ? `${failed} optional file${failed > 1 ? 's' : ''} fell back to placeholders. The console lists them.`
      : 'All assets loaded.';
    this.ui.showTitle({ note, continueAvailable: this.state.hasSave() });
  }

  // --------------------------------------------------------- lifecycle
  startNewGame() {
    this._stateReady = true;
    this.state.reset();
    this.extraction.reset();
    this._placeAtCamp();
    this._enterPlaying();
    this.ui.toast('Mission 1: Wake up', 'mission', 4);
    this.ui.caption(MISSIONS[0].summary, 6);
    // First time: explain how to play before anything else.
    let seen = false;
    try { seen = localStorage.getItem('the-last-era.howto-seen') === '1'; localStorage.setItem('the-last-era.howto-seen', '1'); } catch { /* storage blocked */ }
    if (!seen) {
      this.desktop.unlock();
      this._pushOverlay(this._howToSpec(true));
    }
  }

  startContinue() {
    if (!this.state.loadSave()) return this.ui.toast('No saved expedition in this browser.', 'warn');
    this._stateReady = true;
    this.extraction.reset();
    this._placeAtCamp();
    this._enterPlaying();
    const m = MISSIONS[this.state.missionIndex];
    this.ui.toast(`Resumed: mission ${this.state.missionIndex + 1}, ${m.title}`, 'mission', 4);
  }

  _enterPlaying() {
    this.ui.hideTitle();
    this.ui.setHudVisible(true);
    this.mode = 'playing';
    if (!this.xr) this.desktop.lock();
    this._startAudio();
    this._refreshHud();
  }

  async _startAudio() {
    const running = await this.audio.unlock();
    this.ui.setAudioGate(!running);
    if (running && this.sfx.ambient && !this.audio.ambient) this.audio.playAmbient(this.sfx.ambient, 0.35);
  }

  _placeAtCamp() {
    this.player.dolly.position.set(this.camp.startPosition.x, 0, this.camp.startPosition.z);
    this.player.dolly.rotation.y = 0;
    this.desktop.setLook(0);
    if (this.dog) this.dog.placeNear(this.camp.startPosition, 0);
    this._syncWorld();
  }

  /** Puts collected pickups and used-up props back in the state they were saved in. */
  _syncWorld() {
    const s = this.state;
    const taken = {
      'take-scanner': s.hasScanner,
      'take-revolver': s.hasRevolver,
      'take-medkit': s.flag('medkitTaken'),
      'take-flares': s.flag('flaresTaken'),
      'open-cache': s.flag('cacheOpened'),
      'pickup-component-station': s.components.includes('station'),
      'pickup-component-cache': s.components.includes('cache'),
      'pickup-component-ravine': s.components.includes('ravine'),
      'take-flashlight': s.hasFlashlight,
      'take-battery-camp': s.flag('battery:camp'),
      'take-battery-station': s.flag('battery:station'),
      'take-battery-cache': s.flag('battery:cache'),
    };
    for (const a of [...this.camp.anchors, ...this.landmarks.anchors]) {
      const id = a.userData.origInteract;
      a.userData.interact = id && taken[id] ? null : id;
      if (a.userData.mesh) a.userData.mesh.visible = !(id && taken[id]);
    }
    if (this.camp.props.scanner) this.camp.props.scanner.visible = !s.hasScanner;
    if (this.camp.props.revolver) this.camp.props.revolver.visible = !s.hasRevolver;
    if (this.landmarks.pickups) {
      this.landmarks.pickups.station.visible = !s.components.includes('station');
      this.landmarks.pickups.cache.visible = !s.components.includes('cache');
      this.landmarks.pickups.ravine.visible = !s.components.includes('ravine');
    }
  }

  pause(reason = 'menu') {
    if (this.mode !== 'playing') return;
    this.mode = 'paused';
    this.scanner.setHeld(false);
    this._vrScanHeld = false;
    this.vr.setRay('left', false);
    if (!this.xr) this.desktop.unlock();
    this.state.save();
    this._pushOverlay({
      id: 'pause',
      title: 'Paused',
      html: this.ui.pauseHtml(this.state),
      actions: [
        { id: 'resume', label: 'Resume', primary: true },
        { id: 'howto', label: 'How to play' },
        { id: 'research', label: 'Research database' },
        { id: 'controls', label: 'Controls' },
        { id: 'settings', label: 'Settings' },
        { id: 'title', label: 'Return to title' },
      ],
    });
    if (this.xr) this._openVRMenu('pause');
  }

  /** World-space menu in VR. Pages: pause, research, over, ended, withdrawn. */
  _openVRMenu(page) {
    const s = this.state;
    const m = MISSIONS[s.missionIndex];
    const open = m.objectives.find((o) => !s.hasObjective(o.id));
    const vol = Math.round(settings.get('masterVolume') * 100);
    const pages = {
      pause: ['Paused', `Mission ${s.missionIndex + 1}: ${m.title}\nNext: ${open ? this._objectiveText(open) : 'mission complete'}\nVolume ${vol}% · labels ${settings.get('showLabels') ? 'on' : 'off'}`,
        [['resume', 'Resume'], ['research', 'Research database'], ['vol-down', 'Volume −'], ['vol-up', 'Volume +'], ['labels', 'Toggle creature labels'], ['exit-vr', 'Save and exit VR']]],
      research: ['Research database', SPECIES_ORDER.map((id) => {
        const st = s.researchStatus(id);
        const sp = SPECIES[id];
        return `${sp.code}  ${st === 'undetected' ? 'no contact' : st === 'detected' ? 'unidentified' : sp.name} · ${st}${st === 'full' ? ' · threat ' + sp.threat : ''}`;
      }).join('\n'), [['back', 'Back']]],
      over: ['The expedition ends here', 'Killed in the forest. Mission progress and research are kept.', [['retry', 'Retry from camp'], ['exit-vr', 'Save and exit VR']]],
      withdrawn: ['Rescue withdrawn', 'The rescue team could not reach you in the clearing.', [['retry', 'Return to camp'], ['exit-vr', 'Save and exit VR']]],
      ended: ['Rescue confirmed', `You are on board. Time ${UI.formatTime(s.elapsed)} · research ${Object.values(s.research).filter((v) => v === 'full').length}/${SPECIES_ORDER.length} · echoes ${s.echoes}`, [['keep-playing', 'Keep exploring'], ['exit-vr', 'Save and exit VR']]],
    };
    const [title, body, items] = pages[page];
    this._vrMenuPage = page;
    this.vrMenu.open(title, body, items.map(([id, label]) => ({ id, label })), this.camera);
  }

  _vrMenuAction(id) {
    switch (id) {
      case 'resume': return this.resume();
      case 'research': return this._openVRMenu('research');
      case 'back': return this._openVRMenu('pause');
      case 'vol-down': settings.set('masterVolume', Math.max(0, Math.round((settings.get('masterVolume') - 0.1) * 10) / 10)); return this._openVRMenu('pause');
      case 'vol-up': settings.set('masterVolume', Math.min(1, Math.round((settings.get('masterVolume') + 0.1) * 10) / 10)); return this._openVRMenu('pause');
      case 'labels': settings.set('showLabels', !settings.get('showLabels')); return this._openVRMenu('pause');
      case 'retry': return this.respawnAtCamp();
      case 'keep-playing': return this.continueAfterRescue();
      case 'exit-vr': this.state.save(); return this.renderer.xr.getSession()?.end();
      default: return undefined;
    }
  }

  resume() {
    if (this.mode !== 'paused') return;
    this._overlayStack = [];
    this._overlay = null;
    this.ui.closeOverlay();
    this.vrMenu.close();
    this.mode = 'playing';
    if (!this.xr) this.desktop.lock();
    this._refreshHud();
  }

  returnToTitle() {
    this.state.save();
    this.extraction.reset();
    this.scanner.setHeld(false);
    this._overlayStack = [];
    this._overlay = null;
    this.ui.closeOverlay();
    this.closeField();
    this.ui.setHudVisible(false);
    if (!this.xr) this.desktop.unlock();
    this.mode = 'title';
    this._titleUpdate();
    if (this.xr) this.renderer.xr.getSession()?.end();
  }

  respawnAtCamp() {
    const s = this.state;
    s.dead = false;
    s.health = s.maxHealth;
    s.stamina = s.maxStamina;
    s.ended = null;
    s.touch('respawn');
    if (this.extraction.state === 'active' || this.extraction.state === 'failed') this.extraction.reset();
    this._placeAtCamp();
    this.vrMenu.close();
    this.mode = 'playing';
    this._overlayStack = [];
    this._overlay = null;
    this.ui.closeOverlay();
    if (!this.xr) this.desktop.lock();
    this.ui.toast('Back at camp. Mission progress is kept.', 'info', 4);
    this._refreshHud();
  }

  continueAfterRescue() {
    this.vrMenu.close();
    this.mode = 'playing';
    this._overlayStack = [];
    this._overlay = null;
    this.ui.closeOverlay();
    if (!this.xr) this.desktop.lock();
    this._refreshHud();
  }

  onPlayerDied(source) {
    if (this.mode !== 'playing') return;
    const s = this.state;
    s.dead = true;
    s.deaths++;
    s.touch('death');
    this.mode = 'over';
    this.scanner.setHeld(false);
    if (this.extraction.active) this.extraction.reset();
    if (!this.xr) this.desktop.unlock();
    this.state.save();
    const name = SPECIES[source]?.name ?? 'the forest';
    this._pushOverlay({
      id: 'over',
      closable: false,
      title: 'The expedition ends here',
      html: this.ui.gameOverHtml(`Killed by ${name}.`),
      actions: [{ id: 'retry', label: 'Retry from camp', primary: true }, { id: 'title', label: 'Return to title' }],
    });
    if (this.xr) { this.worldPanel.show(`Killed by ${name}.`, 'danger', 4, { title: 'Expedition ends' }); this._openVRMenu('over'); }
  }

  onRescued() {
    this.state.ended = 'rescued';
    this.state.setFlag('rescued');
    this.completeObjective('hold-lz');
    this.mode = 'ended';
    this.scanner.setHeld(false);
    if (!this.xr) this.desktop.unlock();
    this.state.save();
    const s = this.state;
    const research = Object.values(s.research).filter((v) => v === 'full').length;
    this._pushOverlay({
      id: 'ended',
      closable: false,
      title: 'Rescue confirmed',
      html: this.ui.endingHtml({
        time: UI.formatTime(s.elapsed),
        research,
        echoes: s.echoes,
        scares: s.scares,
        components: s.components.length,
      }),
      actions: [{ id: 'keep-playing', label: 'Keep exploring' }, { id: 'title', label: 'Return to title', primary: true }],
    });
    if (this.xr) this._openVRMenu('ended');
  }

  onRescueWithdrawn() {
    this.mode = 'over';
    this.state.save();
    this._pushOverlay({
      id: 'over',
      closable: false,
      title: 'Rescue withdrawn',
      html: this.ui.gameOverHtml('The rescue team could not reach you in the clearing and has left the area.'),
      actions: [{ id: 'retry', label: 'Return to camp', primary: true }, { id: 'title', label: 'Return to title' }],
    });
    if (this.xr) this._openVRMenu('withdrawn');
  }

  _onXRStart() {
    this.xr = true;
    this.ui.setXR(true);
    this.ui.hideTitle();
    this.ui.setHudVisible(false);
    this.desktop.unlock();
    if (!this._stateReady) {
      this._stateReady = true;
      if (this.state.hasSave()) this.state.loadSave();
    }
    this._placeAtCamp();
    this.mode = 'playing';
    this._handsAttached = false;
    this._startAudio();
    this.ui.toast('VR: left thumbstick cycles the wrist device. Right trigger teleports.', 'info', 5);
    this.worldPanel.show('Left trigger scans · right trigger teleports · grips use things · right A fires, B reloads · left X medkit, Y flare · push left stick forward for the flashlight · right stick press pauses.', 'info', 9, { title: 'Controls' });
    this._refreshHud();
  }

  _onXREnd() {
    this.xr = false;
    this.vrMenu.close();
    this.flashlight.attachDesktop();
    this._handsAttached = false;
    this.ui.setXR(false);
    this.vr.setRay('left', false);
    this.scanner.setHeld(false);
    this._vrScanHeld = false;
    this.state.save();
    this.mode = 'title';
    this.ui.setHudVisible(false);
    this._titleUpdate();
  }

  // ------------------------------------------------------------- input
  _bindInput() {
    const dom = this.renderer.domElement;
    document.addEventListener('keydown', (e) => this._keyDown(e));
    dom.addEventListener('mousedown', (e) => this._mouseDown(e));
    document.addEventListener('mouseup', (e) => this._mouseUp(e));
    dom.addEventListener('contextmenu', (e) => e.preventDefault());
    dom.addEventListener('click', () => {
      if (this.mode === 'playing' && !this.xr && !this.desktop.locked) this.desktop.lock();
    });
  }

  _onLockChange(locked) {
    if (this.xr) return;
    if (!locked && this.mode === 'playing') this.pause('pointer');
    this._hudDirty = true;
  }

  _keyDown(e) {
    if (e.code === 'Tab') e.preventDefault();
    if (this.mode === 'loading' || this.mode === 'title' || this.xr) return;
    if (e.code === 'Escape') return this._escape();
    if (this.mode !== 'playing' || e.repeat) return;
    switch (e.code) {
      case 'KeyE': if (this._interactTarget) this.interact(this._interactTarget); break;
      case 'KeyQ': this.toggleScanner(); break;
      case 'Digit1': this.equip('scanner'); break;
      case 'Digit2': this.equip('revolver'); break;
      case 'KeyR': this.combat.reload(); break;
      case 'KeyF': this.survival.throwFlare(this.camera.getWorldPosition(_eye), this._flatForward()); break;
      case 'KeyH': this.survival.useMedkit(); break;
      case 'KeyL': this.flashlight.toggle(); break;
      case 'KeyM': this._togglePanel('map'); break;
      case 'KeyI': this._togglePanel('inventory'); break;
      case 'Tab': this._togglePanel('objectives'); break;
      default: break;
    }
  }

  _mouseDown(e) {
    if (this.mode !== 'playing' || this.xr || !this.desktop.locked) return;
    if (e.button === 0) {
      if (this.tool === 'scanner') this.scanner.setHeld(true);
      else if (this.tool === 'revolver') this._fireDesktop();
    } else if (e.button === 2) {
      this.aiming = true;
    }
  }

  _mouseUp(e) {
    if (e.button === 0) this.scanner.setHeld(false);
    if (e.button === 2) this.aiming = false;
  }

  _escape() {
    if (this.fieldKind) return this.closeField();
    if (this.ui.overlayOpen()) {
      if (this._overlay?.id === 'pause') return this.resume();
      if (this._overlay?.closable === false) return;
      return this._closeOverlay();
    }
    if (this.mode === 'playing') return this.pause('menu');
    if (this.mode === 'paused') return this.resume();
    return undefined;
  }

  onAction(id) {
    switch (id) {
      case 'play': return this.startNewGame();
      case 'continue': return this.startContinue();
      case 'research': return this._openSpec(this._researchSpec());
      case 'howto': return this._openSpec(this._howToSpec());
      case 'howto-done': this._closeOverlay(); if (this.mode === 'playing' && !this.xr) this.desktop.lock(); return undefined;
      case 'controls': return this._openSpec(this._controlsSpec());
      case 'settings': return this._openSpec(this._settingsSpec());
      case 'resume': return this.resume();
      case 'title': return this.returnToTitle();
      case 'overlay-close':
        if (this._overlay?.id === 'pause') return this.resume();
        return this._closeOverlay();
      case 'retry': return this.respawnAtCamp();
      case 'keep-playing': return this.continueAfterRescue();
      case 'reload': return location.reload();
      case 'field-close': return this.closeField();
      case 'audio': return this._startAudio();
      default: return undefined;
    }
  }

  _applySetting(key, value) {
    if (key === 'quality') this.ui.toast(`Quality set to ${value}. Reload the page to apply it.`, 'info', 4);
    if (key === 'masterVolume') this.audio.setMasterVolume(value);
    if (key === 'sensitivity') this.desktop.sensitivity = value;
    if (key === 'shadows' && this.sun()) {
      this.renderer.shadowMap.enabled = value;
      this.environment.sun.castShadow = value;
      this.scene.traverse((o) => { if (o.material) o.material.needsUpdate = true; });
    }
  }

  sun() { return this.environment?.sun; }

  _flatForward() {
    const f = this._gazeDir().clone();
    f.y = 0;
    return f.normalize();
  }

  /** View direction. THREE.Camera overrides getWorldDirection() to return the
   *  direction the camera looks (-Z), so no negation here. Controllers are plain
   *  Object3Ds, whose getWorldDirection() is +Z, so those calls do negate. */
  _gazeDir() {
    return this.camera.getWorldDirection(_dir);
  }

  // ------------------------------------------------------- overlays
  _pushOverlay(spec) {
    if (this.ui.overlayOpen() && this._overlay) this._overlayStack.push(this._overlay);
    this._overlay = spec;
    this.ui.openOverlay({ ...spec });
  }

  _openSpec(spec) {
    this._pushOverlay(spec);
  }

  _closeOverlay() {
    const prev = this._overlayStack.pop();
    if (prev) {
      this._overlay = prev;
      this.ui.openOverlay({ ...prev });
      return;
    }
    this._overlay = null;
    this.ui.closeOverlay();
  }

  _researchSpec() {
    return { id: 'research', title: 'Research database', html: this.ui.researchHtml(this.state), actions: [{ id: 'overlay-close', label: 'Back', primary: true }] };
  }

  _howToSpec(first = false) {
    return { id: 'howto', title: 'How to play', html: this.ui.howToHtml(), actions: [{ id: 'howto-done', label: first ? 'Start' : 'Back', primary: true }] };
  }

  _controlsSpec() {
    return { id: 'controls', title: 'Controls', html: this.ui.controlsHtml(), actions: [{ id: 'overlay-close', label: 'Back', primary: true }] };
  }

  _settingsSpec() {
    return {
      id: 'settings',
      title: 'Settings',
      html: this.ui.settingsHtml(),
      bind: (body) => this.ui.bindSettings(body),
      actions: [{ id: 'overlay-close', label: 'Back', primary: true }],
    };
  }

  // ------------------------------------------------- field panels
  _togglePanel(kind) {
    if (this.fieldKind === kind) return this.closeField();
    this._openField(kind);
  }

  _openField(kind) {
    const s = this.state;
    if (kind === 'inventory') this.ui.openField({ title: 'Field inventory', html: this.ui.inventoryHtml(s) });
    else if (kind === 'objectives') this.ui.openField({ title: 'Objectives', html: this.ui.objectivesHtml(s) });
    else if (kind === 'map') {
      this.ui.openField({
        title: 'Map',
        html: '<canvas id="field-canvas" width="512" height="512"></canvas><p class="muted">Gold marker: current objective. Red dots: animals you have logged. Teal ring: extraction clearing once transmitting.</p>',
      });
      this._mapTimer = 0;
    }
    this.fieldKind = kind;
  }

  closeField() {
    this.ui.closeField();
    this.fieldKind = null;
  }

  // ------------------------------------------------------- tools
  equip(tool) {
    const s = this.state;
    if (tool === 'scanner' && !s.hasScanner) return this.ui.toast('You have not found the scanner yet.', 'muted');
    if (tool === 'revolver' && !s.hasRevolver) return this.ui.toast('You have no revolver yet.', 'muted');
    this.tool = tool;
    this.scanner.setHeld(false);
    this._refreshHud();
    return undefined;
  }

  toggleScanner() {
    this.equip(this.tool === 'scanner' ? 'none' : 'scanner');
  }

  _toolName() {
    if (this.tool === 'scanner') return 'Field scanner';
    if (this.tool === 'revolver') return 'Revolver (.357)';
    return 'Unarmed';
  }

  _toolDetail() {
    const s = this.state;
    if (this.tool === 'scanner') return 'Hold left mouse to scan';
    if (this.tool === 'revolver') return `${s.cylinder} of 6 loaded · ${s.reserve} spare`;
    if (s.hasScanner) return 'Press Q to equip the scanner';
    if (s.hasRevolver) return 'Press 2 to equip the revolver';
    return 'Nothing carried yet';
  }

  _fireDesktop() {
    const origin = this.camera.getWorldPosition(new THREE.Vector3());
    this.combat.fire(origin, this._gazeDir().clone(), { spread: this.aiming ? 0 : 0.05 });
  }

  kick(amount) {
    if (!this.xr) this.desktop.kick(amount);
  }

  // ---------------------------------------------------- VR input
  _onSelect(hand, down) {
    if (this.vrMenu.isOpen) {
      if (hand === 'right' && down) {
        const id = this.vrMenu.selected();
        if (id) this._vrMenuAction(id);
      }
      return;
    }
    if (this.mode !== 'playing') return;
    if (hand === 'right') {
      if (down) this.vrLoco.beginAim(this.vr.controllerFor('right'));
      else this.vrLoco.endAim();
    } else if (hand === 'left') {
      this._vrScanHeld = down;
      this.vr.setRay('left', down, 0x9fe8ff);
      this.scanner.setHeld(down);
    }
  }

  _onButton(hand, name) {
    if (hand === 'right' && name === 'stick-press') {
      if (this.mode === 'paused') return this.resume();
      if (this.mode === 'playing') return this.pause('menu');
      if (this.mode === 'over') return this.respawnAtCamp();
      if (this.mode === 'ended') return this.continueAfterRescue();
      return undefined;
    }
    if (this.mode !== 'playing') return undefined;
    if (hand === 'right' && name === 'A') return this._fireVR();
    if (hand === 'right' && name === 'B') return this.combat.reload();
    if (hand === 'left' && name === 'X') return this.survival.useMedkit();
    if (hand === 'left' && name === 'Y') return this.survival.throwFlare(this.camera.getWorldPosition(_eye), this._flatForward());
    if (hand === 'left' && name === 'stick-press') return this.wrist.next();
    if (hand === 'left' && name === 'stick-up') return this.flashlight.toggle();
    return undefined;
  }

  _fireVR() {
    const c = this.vr.controllerFor('right');
    const origin = c.getWorldPosition(new THREE.Vector3());
    const dir = c.getWorldDirection(new THREE.Vector3()).negate();
    this.combat.fire(origin, dir, { spread: 0.02 });
    this._haptic('right', 0.8, 60);
  }

  _haptic(hand, intensity, ms) {
    const session = this.renderer.xr.getSession();
    if (!session) return;
    for (const src of session.inputSources) {
      if (src.handedness === hand) src.gamepad?.hapticActuators?.[0]?.pulse?.(intensity, ms);
    }
  }

  _interactFrom(hand) {
    const c = this.vr.controllerFor(hand);
    if (!c) return;
    const origin = c.getWorldPosition(new THREE.Vector3());
    const dir = c.getWorldDirection(new THREE.Vector3()).negate();
    const f = this.focus.find({ origin, dir, maxDist: 2.6, cone: 0.3, kinds: ['interact'] });
    if (f) this.interact(f.target);
  }

  _vrLeftFocus() {
    const c = this.vr.controllerFor('left');
    if (!c) return null;
    const origin = c.getWorldPosition(new THREE.Vector3());
    const dir = c.getWorldDirection(new THREE.Vector3()).negate();
    return this.focus.find({ origin, dir, maxDist: 24, cone: 0.11, kinds: ['creature', 'clue'] });
  }

  // -------------------------------------------------- interactions
  interact(anchor) {
    const s = this.state;
    const id = anchor.userData.interact;
    if (!id) return;
    switch (id) {
      case 'read-log':
        s.setFlag('notesRead');
        this.ui.showNote(TEXT.log);
        this.completeObjective('read-log');
        break;
      case 'take-scanner':
        s.hasScanner = true;
        s.touch('scanner');
        this.ui.showNote('Field scanner recovered. Equip it with Q or 1. Hold the left mouse button on a creature or a trace to scan. In VR, hold the left trigger.', 10);
        this.completeObjective('take-scanner');
        this.equip('scanner');
        break;
      case 'take-revolver':
        s.hasRevolver = true;
        s.cylinder = 6;
        s.reserve = 6;
        s.touch('revolver');
        this.ui.showNote('Revolver recovered: six rounds loaded and six spare. It startles animals. It is a last resort, not a way to win a fight.', 10);
        this.completeObjective('take-revolver');
        break;
      case 'radio': this._useRadio(); break;
      case 'take-medkit':
        s.medkits += 1;
        s.setFlag('medkitTaken');
        this.ui.toast('Medkit added to your pack.', 'good');
        break;
      case 'take-flashlight':
        s.hasFlashlight = true;
        s.charge = Math.max(s.charge, 60);
        s.touch('flashlight');
        this.ui.showNote('Flashlight recovered, battery at 60%. Press L to switch it on (VR: push the left stick forward). Spare batteries are in camp, at the station and in the cache.', 10);
        this.completeObjective('take-flashlight');
        break;
      case 'take-battery-camp':
      case 'take-battery-station':
      case 'take-battery-cache':
        s.batteries += 1;
        s.setFlag('battery:' + id.split('-').pop());
        this.ui.toast(`Battery pack added (${s.batteries} spare).`, 'good');
        break;
      case 'pet-dog': this.dog.pet(); break;
      case 'take-flares':
        s.flares += 2;
        s.setFlag('flaresTaken');
        this.ui.toast('Two flares added to your pack.', 'good');
        break;
      case 'station-radio':
        s.setFlag('stationRead');
        this.ui.showNote(TEXT.station, 12);
        break;
      case 'open-cache':
        s.medkits += 2;
        s.reserve = Math.min(24, s.reserve + 12);
        s.setFlag('cacheOpened');
        this.ui.showNote(TEXT.cache, 10);
        this.completeObjective('reach-cache');
        break;
      case 'pickup-component-station': this._pickComponent('station'); break;
      case 'pickup-component-cache': this._pickComponent('cache'); break;
      case 'pickup-component-ravine': this._pickComponent('ravine'); break;
      default: break;
    }
    this._syncWorld();
    this._refreshHud();
  }

  _pickComponent(id) {
    if (!this.state.addComponent(id)) return;
    const n = this.state.components.length;
    this.ui.toast(`Signal component recovered (${n}/3).`, 'good', 4);
    if (n === 3) this.ui.caption('All three signal components recovered. Return to the camp radio.', 7);
    this.save();
  }

  _useRadio() {
    const s = this.state;
    if (this.extraction.active) return this.ui.toast('Distress signal transmitting. Hold the clearing.', 'warn');
    if (s.flag('beaconRepaired')) return this._transmit();
    if (s.components.length >= 3) {
      s.setFlag('beaconRepaired');
      this.completeObjective('repair-radio');
      this.audio.playStatic(1.6, 0.2);
      return this.ui.showNote('Beacon repaired. The set hums. Transmit the distress signal when you are ready.', 9);
    }
    if (!s.flag('radioChecked')) {
      s.setFlag('radioChecked');
      this.completeObjective('check-radio');
      this.audio.playStatic(1.4, 0.18);
      return this.ui.showNote(TEXT.radioCheck, 9);
    }
    return this.ui.toast(`Beacon offline. Signal components ${s.components.length}/3.`, 'warn');
  }

  _transmit() {
    this.state.setFlag('transmitted');
    this.completeObjective('transmit');
    this.extraction.start(this.landmarks.lz);
    this.audio.playStatic(2, 0.22);
    this.ui.showNote('Distress signal sent. Rescue is inbound. Reach the extraction clearing to the south-west and hold it until the team lands.', 12);
    this.save();
  }

  // --------------------------------------------------- objectives
  completeObjective(id) {
    const s = this.state;
    if (!s.completeObjective(id)) return;
    const obj = MISSIONS.flatMap((m) => m.objectives).find((o) => o.id === id);
    if (obj) this.ui.toast(`Objective complete: ${obj.text}`, 'good', 3.5);
    this._advanceMissions();
    this._hudDirty = true;
  }

  /** Moves to the next mission while the current one is complete. Objectives
   *  finished early (for example a component found before its mission) count,
   *  so progress can cascade through several missions at once. */
  _advanceMissions() {
    const s = this.state;
    let advanced = false;
    while (s.missionIndex < MISSIONS.length - 1 && MISSIONS[s.missionIndex].objectives.every((o) => s.hasObjective(o.id))) {
      s.missionIndex++;
      advanced = true;
    }
    if (!advanced) return;
    s.touch('mission');
    const next = MISSIONS[s.missionIndex];
    this.ui.toast(`Mission ${s.missionIndex + 1}: ${next.title}`, 'mission', 4.5);
    this.ui.caption(next.summary, 7);
    this.save();
  }

  _missionTriggers(eye) {
    const s = this.state;
    const idx = s.missionIndex;
    const zone = zoneAt(eye.x, eye.z);
    if (idx >= 1 && zone === 'station') this.completeObjective('reach-station');
    if (idx >= 2 && s.flag('trexNoticed') && !s.hasObjective('evade-trex')) {
      const trex = this.creatures.byId('trex')[0];
      if (trex && trex.position.distanceTo(eye) > 35) this.completeObjective('evade-trex');
    }
    if (s.components.length >= 3) this.completeObjective('components');
    if (s.flag('transmitted') && zone === 'lz') this.completeObjective('reach-lz');
  }

  _objectiveText(o) {
    if (o.id === 'components') return `Recover the three signal components (${this.state.components.length}/3)`;
    return o.text;
  }

  _objectiveTarget() {
    const s = this.state;
    const m = MISSIONS[s.missionIndex];
    const open = m.objectives.find((o) => !s.hasObjective(o.id));
    if (!open) return null;
    const id = open.id;
    if (['read-log', 'take-revolver', 'take-flashlight', 'check-radio', 'repair-radio', 'transmit'].includes(id)) return { x: 0.3, z: -6.2 };   // the tent table
    if (id === 'take-scanner') return { x: 1.2, z: -4.6 };                                                   // the crate
    if (id === 'scan-station-evidence') return POINTS.stationEvidence;
    if (id === 'scan-trex-trail') return POINTS.trexTrail;
    if (id === 'reach-station') return POINTS.station;
    if (id === 'reach-cache') return POINTS.cache;
    if (id === 'components') {
      const missing = ['station', 'cache', 'ravine'].filter((c) => !s.components.includes(c));
      return missing.length ? COMPONENT_AT[missing[0]] : POINTS.camp;
    }
    if (id === 'reach-lz' || id === 'hold-lz') return POINTS.lz;
    return null;
  }

  _refreshObjective() {
    const s = this.state;
    const idx = s.missionIndex;
    const m = MISSIONS[idx];
    const open = m.objectives.find((o) => !s.hasObjective(o.id));
    const text = s.ended === 'rescued'
      ? 'Rescue complete. You can keep exploring.'
      : open ? this._objectiveText(open) : 'Mission complete.';
    this.ui.setObjective({ kicker: `Mission ${idx + 1} of ${MISSIONS.length} · ${m.title}`, text });
    if (text !== this._worldSignText) {
      this._worldSignText = text;
      this.worldSign.setText(text);
    }
  }

  _refreshHud() {
    const s = this.state;
    this.ui.setVitals(s.health, s.maxHealth, s.stamina, s.maxStamina);
    this.ui.setCounts(s.medkits, s.flares, s.hasFlashlight ? `${Math.ceil(s.charge)}%${this.flashlight.on ? ' on' : ''} · ${s.batteries} spare` : '—');
    this.ui.setTool(this._toolName(), this._toolDetail());
    this._refreshObjective();
    this.ui.setTimer(this.extraction.active ? `Rescue in ${UI.formatTime(this.extraction.remaining)}` : null);
    this._hudDirty = false;
  }

  // ------------------------------------------------- research events
  onFirstDetection(animal) {
    if (this.state.upgradeResearch(animal.id, 'detected')) {
      this.ui.toast('New contact logged. Hold scan to classify it.', 'info', 3.5);
    }
  }

  onScanPartial(animal) {
    if (!this.state.upgradeResearch(animal.id, 'partial')) return;
    this.ui.toast(`Classified: ${SPECIES[animal.id].name}.`, 'good', 4);
    this.completeObjective('classify');
    this.save();
  }

  onScanFull(animal) {
    this.state.upgradeResearch(animal.id, 'full');
    this.ui.toast(`Research entry complete: ${SPECIES[animal.id].name}.`, 'good', 4);
    this.save();
  }

  onClueScanned(clue) {
    const s = this.state;
    if (s.clues[clue.id]) return;
    s.clues[clue.id] = true;
    s.touch('clue');
    if (clue.id === 'trex-trail') this.completeObjective('scan-trex-trail');
    if (clue.id === 'station-evidence') this.completeObjective('scan-station-evidence');
    this.echoes.play(this.clueDefs[clue.id]);
    this.ui.toast(`Trace read: ${clue.label}.`, 'good', 3.5);
    this.save();
  }

  onEchoFinished(trail, summary) {
    this.state.echoes++;
    this.state.touch('echo');
    this.ui.caption(summary, 6);
  }

  onShotHit() {}

  _onWorldEvent(e) {
    if (e.type === 'noise') {
      this.noise.emit(e.x, e.z, e.radius, e.kind, 0.8);
    } else if (e.type === 'state') {
      const { animal, state } = e;
      if (animal.id === 'trex' && (state === 'alert' || state === 'chase') && !this.state.flag('trexNoticed')) {
        this.state.setFlag('trexNoticed');
      }
      if (this.mode === 'playing' && state === 'chase') {
        this.ui.caption(`${SPECIES[animal.id]?.name ?? animal.id} is coming for you.`, 2.4);
      }
    }
  }

  _roar(animal) {
    if (this.mode !== 'playing') return;
    const pos = animal.root.position.clone();
    pos.y = 3;
    this.audio.playAt(this.scene, pos, this.sfx.roar, { volume: 1.2, refDistance: 18 });
  }

  _footsteps(dt, info) {
    if (!info.moving) {
      this.stepTimer = 0;
      return;
    }
    this.stepTimer -= dt;
    if (this.stepTimer > 0) return;
    this.stepTimer = info.sprinting ? 0.32 : info.sneaking ? 0.7 : 0.5;
    const p = this.player.dolly.position;
    const radius = info.sprinting ? 22 : info.sneaking ? 2.5 : 9;
    this.noise.emit(p.x, p.z, radius, info.sprinting ? 'sprint' : 'footstep', 0.5);
  }

  save() {
    this.state.save();
  }

  // --------------------------------------------------- simulation
  tick(rawDt) {
    const dt = Math.min(rawDt, 0.05);
    if (this.ready) {
      if (this.environment.sky) {
        this.environment.sky.material.uniforms.uTime.value += dt;
        this.camera.getWorldPosition(this.environment.sky.position);   // the sky moves with the viewer
      }
      if (this.mode === 'title') this._attract(dt);
      else if (this.mode === 'playing') this._simulate(dt);
      // Paused, dead or rescued in VR: keep polling controller buttons so the
      // right thumbstick press can resume, retry or keep exploring.
      else if (this.xr) this.vr.update(this.renderer.xr.getSession());
      if (this.xr && this.vrMenu.isOpen) this.vrMenu.update(this.vr.controllerFor('right'));
      this.worldPanel.update(dt, this.camera);
      if (this.xr) this.wrist.update(dt, this._wristData());
      if (this.fieldKind === 'map') this._drawFieldMap(dt);
      if (this.extraction.active) this._hudDirty = true;
      this._hudTimer -= dt;
      if (this.mode === 'playing' && !this.xr && this._hudTimer <= 0) this._updatePointer();
      if (this._hudDirty && this._hudTimer <= 0) {
        this._hudTimer = 0.1;
        this._refreshHud();
      }
    }
    if (this.ready) this.creatures.cull(this.renderer.xr.isPresenting ? this.renderer.xr.getCamera() : this.camera, this.camera.far * 0.6);
    this.renderer.render(this.scene, this.camera);
    if (this.ready && this.mode === 'playing' && !this.xr) this._adaptResolution(rawDt);
  }

  /**
   * Keeps desktop play smooth: measures the real frame rate over 2-second windows
   * and lowers the render resolution (then shadows) when it is low, raising it again
   * when there is headroom. Never touches gameplay.
   */
  _adaptResolution(rawDt) {
    const a = this._adapt || (this._adapt = { t: 0, frames: 0, good: 0, max: Math.min(window.devicePixelRatio, quality().pixelRatio) });
    a.t += rawDt;
    a.frames++;
    if (a.t < 2) return;
    const fps = a.frames / a.t;
    a.t = 0; a.frames = 0;
    this.fps = Math.round(fps);
    const pr = this.renderer.getPixelRatio();
    if (fps < 40) {
      a.good = 0;
      if (pr > 0.8) this.renderer.setPixelRatio(Math.max(0.75, pr - 0.1));   // never below 75 %: text and edges stay sharp
      else if (this.renderer.shadowMap.enabled) settings.set('shadows', false);
    } else if (fps > 57) {
      a.good++;
      if (a.good >= 3 && pr < a.max) { this.renderer.setPixelRatio(Math.min(a.max, pr + 0.1)); a.good = 0; }
    }
  }

  _attract(dt) {
    this.player.dolly.rotation.y += dt * 0.05;
    const eye = this.camera.getWorldPosition(_eye);
    this.creatures.update(dt * 0.6, {
      player: { pos: eye, visibility: 0.5, sneaking: true },
      lineOfSight: (a, b) => clearLine(a, b, this.environment.occluders),
      noises: [],
      focusedId: null,
      onAttack: () => {},
      onRoar: () => {},
    });
  }

  _simulate(dt) {
    const s = this.state;
    s.elapsed += dt;

    let info = IDLE;
    const session = this.xr ? this.renderer.xr.getSession() : null;
    if (this.xr) {
      this.vrLoco.update(dt, session);
      this.vr.update(session);
      this._attachHands();
    } else {
      info = this.desktop.update(dt, { canSprint: this.survival.canSprint() });
      if (info.moving) this.collision.resolve(this.player.dolly.position, 0.3);
    }
    this.survival.update(dt, info);
    this.flashlight.update(dt);
    this.noise.update(dt);
    this._footsteps(dt, info);

    const eye = this.camera.getWorldPosition(_eye);
    const gaze = this._gazeDir();
    const visibility = info.sprinting ? 1 : info.sneaking ? 0.45 : info.moving ? 0.8 : 0.55;

    const gazeFocus = this.focus.find({ origin: eye, dir: gaze, maxDist: 28, cone: 0.2, kinds: ['creature', 'clue'] });
    const scanFocus = this.xr ? this._vrLeftFocus() : gazeFocus;
    const idFocus = this.xr && this._vrScanHeld && scanFocus ? scanFocus : gazeFocus;

    this.creatures.update(dt, {
      player: { pos: eye, visibility, sneaking: info.sneaking },
      lineOfSight: (a, b) => clearLine(a, b, this.environment.occluders),
      noises: this.noise.list(),
      focusedId: idFocus && idFocus.kind === 'creature' ? idFocus.target.id : null,
      onAttack: (animal, amount) => this.survival.damage(amount, animal.id),
      onRoar: (animal) => this._roar(animal),
      collision: this.collision,
    });

    const fwd = this._gazeDir();
    this.dog.update(dt, eye, Math.atan2(-fwd.x, -fwd.z));
    this.identification.update(dt, idFocus);
    this.scanner.update(dt, scanFocus, eye);
    this.combat.update(dt);
    this.echoes.update(dt);
    this.extraction.update(dt, eye);
    this._missionTriggers(eye);
    this._updateInteractPrompt(eye, gaze);
  }

  _updateInteractPrompt(eye, dir) {
    let target = null;
    if (!this.xr && this.mode === 'playing' && !this.ui.overlayOpen()) {
      const f = this.focus.find({ origin: eye, dir, maxDist: 2.8, cone: 0.16, kinds: ['interact'] });
      target = f ? f.target : null;
    }
    this._interactTarget = target;
    const text = target ? target.userData.prompt : null;
    if (text !== this._promptText) {
      this._promptText = text;
      this.ui.setPrompt(text);
    }
  }

  _mapData() {
    const eye = this.camera.getWorldPosition(_eye);
    const f = this._gazeDir();
    const yaw = Math.atan2(-f.x, -f.z);
    const creatures = this.creatures.animals
      .filter((a) => this.state.researchStatus(a.id) !== 'undetected')
      .map((a) => ({ x: a.root.position.x, z: a.root.position.z, code: SPECIES[a.id].code }));
    return {
      anchors: [
        { x: POINTS.camp.x, z: POINTS.camp.z, label: 'Camp', color: '#9fb88a' },
        { x: POINTS.station.x, z: POINTS.station.z, label: 'Station', color: '#c9c4b5' },
        { x: POINTS.cache.x, z: POINTS.cache.z, label: 'Cache', color: '#c9c4b5' },
        { x: POINTS.ravine.x, z: POINTS.ravine.z, label: 'Ravine', color: '#c9c4b5' },
      ],
      creatures,
      objective: this._objectiveTarget(),
      player: { x: eye.x, z: eye.z, yaw },
      lz: { x: POINTS.lz.x, z: POINTS.lz.z, radius: 12, active: this.extraction.active },
    };
  }

  _drawFieldMap(dt) {
    this._mapTimer -= dt;
    if (this._mapTimer > 0) return;
    this._mapTimer = 0.25;
    const canvas = this.ui.fieldCanvas();
    if (!canvas) return;
    drawMap(canvas.getContext('2d'), 0, 0, canvas.width, this._mapData());
  }

  /** In VR: flashlight on the left controller, revolver in the right hand. */
  _attachHands() {
    if (this._handsAttached) return;
    const hands = this.vr.controllers.map((c) => c.userData.handedness);
    if (!hands.includes('left') || !hands.includes('right')) return;
    this.flashlight.attachTo(this.vr.controllerFor('left'));
    const right = this.vr.controllerFor('right');
    this.combat.holdInHand(this.vr.grips[this.vr.controllers.indexOf(right)]);
    this._handsAttached = true;
  }

  /** Gold arrow on the HUD: direction to the current objective relative to the view. */
  _updatePointer() {
    const target = this._objectiveTarget();
    if (!target || this.state.ended) return this.ui.setPointer(null);
    const eye = this.camera.getWorldPosition(_tmp);
    const dx = target.x - eye.x, dz = target.z - eye.z;
    const dist = Math.hypot(dx, dz);
    const f = this._gazeDir();
    const view = Math.atan2(f.x, -f.z);           // compass heading of the view
    const want = Math.atan2(dx, -dz);             // compass heading to the objective
    let rel = want - view;
    rel = Math.atan2(Math.sin(rel), Math.cos(rel));
    this.ui.setPointer(rel, dist);
  }

  _wristData() {
    const s = this.state;
    const m = MISSIONS[s.missionIndex];
    return {
      health: s.health,
      maxHealth: s.maxHealth,
      stamina: s.stamina,
      maxStamina: s.maxStamina,
      tool: `${this._toolName()} · ${this._toolDetail()}`,
      medkits: s.medkits,
      flares: s.flares,
      components: s.components.length,
      light: s.hasFlashlight ? `${Math.ceil(s.charge)}%${this.flashlight.on ? ' (on)' : ''}` : 'not found',
      batteries: s.batteries,
      ammo: s.hasRevolver ? `${s.cylinder}/6 · ${s.reserve} spare` : 'no revolver',
      missionTitle: `${s.missionIndex + 1}. ${m.title}`,
      objectives: m.objectives.map((o) => ({ text: this._objectiveText(o), done: s.hasObjective(o.id) })),
      research: SPECIES_ORDER.map((id) => {
        const st = s.researchStatus(id);
        const label = st === 'undetected' ? 'No contact' : st === 'detected' ? 'Unidentified' : SPECIES[id].name;
        return { code: SPECIES[id].code, status: st, label };
      }),
      map: this._mapData(),
    };
  }

  // ----------------------------------------------------- debug hooks
  _debugHook() {
    if (!(location.search.includes('debug') || import.meta.env?.DEV)) return;
    window.__LAST_ERA__ = {
      game: this,
      teleport: (x, z, yaw = 0) => {
        this.player.dolly.position.set(x, 0, z);
        this.player.dolly.rotation.y = yaw;
        this.desktop.setLook(yaw);
      },
      lookAt: (x, y, z) => {
        const p = this.camera.getWorldPosition(new THREE.Vector3());
        const dx = x - p.x, dy = y - p.y, dz = z - p.z;
        this.desktop.yaw = Math.atan2(-dx, -dz);
        this.desktop.pitch = Math.atan2(dy, Math.hypot(dx, dz));
      },
      advance: (seconds) => {
        for (let t = 0; t < seconds; t += 1 / 30) this._simulate(1 / 30);
      },
    };
  }
}
