// Desktop systems + creature integrity test (no screenshots, fixed-step simulation).
import { launch, BASE_URL } from './launch.mjs';
const t0 = Date.now(); const log = (s) => process.stdout.write(`[${((Date.now() - t0) / 1000).toFixed(0)}s] ${s}\n`);
const results = []; const check = (n, ok, d = '') => { results.push(!!ok); log(`${ok ? 'PASS' : 'FAIL'} ${n}${d ? ' :: ' + d : ''}`); };
const browser = await launch();
const page = await browser.newPage();
await page.evaluateOnNewDocument(() => { Element.prototype.requestPointerLock = function () { return Promise.resolve(); }; Document.prototype.exitPointerLock = function () {}; });   // headless has no real pointer lock: the tests set desktop.locked themselves
await page.evaluateOnNewDocument(() => localStorage.setItem('the-last-era.settings.v1', JSON.stringify({ shadows: false, masterVolume: 0.8, sensitivity: 1, showLabels: true, quality: 'low' })));
page.on('pageerror', (e) => log('PAGEERROR ' + String(e.stack || e.message).slice(0, 500)));
page.on('error', (e) => log('PAGE CRASH ' + e.message));
await page.goto(`${BASE_URL}/?debug&quality=low`, { waitUntil: 'domcontentloaded', timeout: 180000 });
for (let i = 0; i < 300; i++) { await new Promise((r) => setTimeout(r, 1000)); if (await page.evaluate(() => !document.getElementById('title-screen').classList.contains('hidden'))) break; }
await page.evaluate(() => { const g = window.__LAST_ERA__.game; g.renderer.setAnimationLoop(null); document.getElementById('btn-play').click(); [...document.querySelectorAll('#overlay-actions button')].find((b) => b.textContent === 'Start')?.click(); g.desktop.locked = true; window.__LAST_ERA__.advance(0.2); });
const G = (fn, ...a) => page.evaluate(fn, ...a);
const adv = (s) => G((s) => window.__LAST_ERA__.advance(s), s);

// --- creature integrity: real models, clips advancing, sizes, facing ---
const creatures = await G(() => {
  const g = window.__LAST_ERA__.game;
  return g.creatures.animals.map((a) => {
    const t0 = a.action ? a.action.time : null;
    a.mixer.update(0.25);
    const t1 = a.action ? a.action.time : null;
    let head = null;
    a.model.traverse((o) => { if (!head && o.isBone && /head|skull/i.test(o.name)) head = o; });
    let facing = null;
    if (head) {
      a.root.updateMatrixWorld(true);
      const hp = head.getWorldPosition(a.root.position.clone());
      const dx = hp.x - a.root.position.x, dz = hp.z - a.root.position.z;
      const len = Math.hypot(dx, dz) || 1;
      facing = +(((dx / len) * Math.sin(a.root.rotation.y) + (dz / len) * Math.cos(a.root.rotation.y))).toFixed(2);
    }
    return { id: a.id, clip: a.action ? a.action.getClip().name : null, advanced: t1 !== t0, placeholder: !a.action,
      size: [a.size.x, a.size.y, a.size.z].map((v) => +v.toFixed(2)), head: head && head.name, facing };
  });
});
for (const c of creatures) log(`  creature ${JSON.stringify(c)}`);
check('all 8 creature instances use a real model with an animation clip', creatures.length === 8 && creatures.every((c) => c.clip && !c.placeholder));
check('every creature animation advances', creatures.every((c) => c.advanced));

// --- movement: hold W for 1 s ---
await G(() => window.__LAST_ERA__.teleport(0, 1.5, 0));
let p0 = await G(() => ({ ...window.__LAST_ERA__.game.player.dolly.position }));
await page.keyboard.down('KeyW'); await adv(1); await page.keyboard.up('KeyW');
let p1 = await G(() => ({ ...window.__LAST_ERA__.game.player.dolly.position }));
const walked = Math.hypot(p1.x - p0.x, p1.z - p0.z);
check('W walks forward (~2.4 m/s)', walked > 2 && walked < 2.8 && p1.z < p0.z, `moved ${walked.toFixed(2)} m, dz=${(p1.z - p0.z).toFixed(2)}`);
// sprint
const st0 = await G(() => window.__LAST_ERA__.game.state.stamina);
await page.keyboard.down('ShiftLeft'); await page.keyboard.down('KeyW'); await adv(1); await page.keyboard.up('KeyW'); await page.keyboard.up('ShiftLeft');
const p2 = await G(() => ({ ...window.__LAST_ERA__.game.player.dolly.position }));
const st1 = await G(() => window.__LAST_ERA__.game.state.stamina);
check('Shift sprints faster and drains stamina', Math.hypot(p2.x - p1.x, p2.z - p1.z) > 4 && st1 < st0, `moved ${Math.hypot(p2.x - p1.x, p2.z - p1.z).toFixed(2)} m, stamina ${st0.toFixed(0)}→${st1.toFixed(0)}`);
await adv(3);
const st2 = await G(() => window.__LAST_ERA__.game.state.stamina);
check('stamina regenerates at rest', st2 > st1, `${st1.toFixed(0)}→${st2.toFixed(0)}`);
// sneak
await page.keyboard.down('ControlLeft'); await page.keyboard.down('KeyD'); await adv(1);
const sneak = await G(() => window.__LAST_ERA__.game.desktop.info.sneaking);
await page.keyboard.up('KeyD'); await page.keyboard.up('ControlLeft');
check('Ctrl sneaks', sneak);
// mouse look (pointer-lock movement event)
const yaw0 = await G(() => window.__LAST_ERA__.game.desktop.yaw);
await G(() => document.dispatchEvent(new MouseEvent('mousemove', { movementX: 200, movementY: -50 })));
await adv(0.05);
const look = await G(() => ({ yaw: window.__LAST_ERA__.game.desktop.yaw, pitch: window.__LAST_ERA__.game.desktop.pitch, dolly: window.__LAST_ERA__.game.player.dolly.rotation.y }));
check('mouse look turns the view', look.yaw < yaw0 && look.pitch > 0 && Math.abs(look.dolly - look.yaw) < 1e-6, JSON.stringify(look));
// footsteps make noise
await page.keyboard.down('ShiftLeft'); await page.keyboard.down('KeyW');
const noise = await G(() => { window.__LAST_ERA__.advance(0.4); return window.__LAST_ERA__.game.noise.list().map((n) => n.kind); });
await page.keyboard.up('KeyW'); await page.keyboard.up('ShiftLeft');
check('sprinting emits noise events', noise.includes('sprint'), JSON.stringify(noise));

// --- revolver ---
await G(() => { const g = window.__LAST_ERA__.game; g.state.hasRevolver = true; g.state.cylinder = 6; g.state.reserve = 6; g.equip('revolver'); });
const fire = await G(() => {
  const g = window.__LAST_ERA__.game, d = window.__LAST_ERA__;
  const m = g.creatures.byId('mammoth')[0];
  d.teleport(m.root.position.x + 10, m.root.position.z, 0);
  d.lookAt(m.root.position.x, m.root.position.y + m.size.y * 0.5, m.root.position.z);
  g._simulate(1 / 30);
  return { stateBefore: m.state };
});
await page.mouse.click(320, 180);
await adv(0.1);
const after = await G(() => { const g = window.__LAST_ERA__.game; const m = g.creatures.byId('mammoth')[0]; return { cyl: g.state.cylinder, state: m.state, scares: g.state.scares, gunNoise: g.noise.list().some((n) => n.kind === 'gunshot') }; });
check('left click fires: one round spent, gunshot noise', after.cyl === 5 && after.gunNoise, JSON.stringify(after));
check('a hit makes the animal flee (defensive, not lethal)', after.state === 'flee' && after.scares === 1, JSON.stringify(after));
await page.keyboard.press('KeyR'); await adv(2);
const rl = await G(() => ({ cyl: window.__LAST_ERA__.game.state.cylinder, reserve: window.__LAST_ERA__.game.state.reserve }));
check('R reloads from spare rounds', rl.cyl === 6 && rl.reserve === 5, JSON.stringify(rl));
// empty gun
await G(() => { window.__LAST_ERA__.game.state.cylinder = 0; window.__LAST_ERA__.game.combat.cooldown = 0; });
await page.mouse.click(320, 180); await adv(0.1);
check('empty revolver does not fire', await G(() => window.__LAST_ERA__.game.state.cylinder === 0));

// --- flare and medkit ---
const fl0 = await G(() => window.__LAST_ERA__.game.state.flares);
await page.keyboard.press('KeyF'); await adv(0.2);
const fl = await G(() => ({ flares: window.__LAST_ERA__.game.state.flares, active: window.__LAST_ERA__.game.survival.flares.length, lit: window.__LAST_ERA__.game.survival.lightPool.some((l) => l.intensity > 0) }));
check('F lights a flare (consumes one, light on)', fl.flares === fl0 - 1 && fl.active === 1 && fl.lit, JSON.stringify(fl));
await adv(23);
check('flare burns out and frees its light', await G(() => window.__LAST_ERA__.game.survival.flares.length === 0 && window.__LAST_ERA__.game.survival.lightPool.every((l) => l.intensity === 0)));
await G(() => { window.__LAST_ERA__.game.state.health = 40; window.__LAST_ERA__.game.state.medkits = 1; });
await page.keyboard.press('KeyH');
check('H uses a medkit (+40 health)', await G(() => window.__LAST_ERA__.game.state.health === 80 && window.__LAST_ERA__.game.state.medkits === 0));

// --- predator reacts to a flare: noise draws it in ---
const lure = await G(() => {
  const g = window.__LAST_ERA__.game, d = window.__LAST_ERA__;
  const t = g.creatures.byId('tarbosaurus')[0];
  d.teleport(-30, 30, 0);
  const p = t.root.position.clone();
  g.noise.emit(p.x + 12, p.z, 42, 'flare', 3);
  for (let i = 0; i < 30; i++) g._simulate(1 / 30);
  return { state: t.state };
});
check('a predator investigates a nearby flare', lure.state === 'investigate', JSON.stringify(lure));

// Test setup between sections: player alive, predators moved away (a real
// predator can and does kill the test player otherwise, which is correct gameplay).
const safe = (keepCat = false) => G((keepCat) => {
  const g = window.__LAST_ERA__.game;
  if (g.mode !== 'playing') g.respawnAtCamp();
  g.state.health = 100; g.state.dead = false; g.desktop.locked = true;
  const far = [...g.creatures.byId('trex'), ...g.creatures.byId('tarbosaurus'), ...(keepCat ? [] : g.creatures.byId('ice-age-big-cat'))];
  far.forEach((p, i) => { p.root.position.set(62, 0, 55 - i * 12); p.state = 'patrol'; p.stateTime = 0; });
}, keepCat);

await safe();
// --- collision: crate outside the tent, tent side wall, a tree ---
const crate = await G(() => {
  const g = window.__LAST_ERA__.game, d = window.__LAST_ERA__;
  d.teleport(1.2, -2.6, 0);   // facing north (-z), the crate is 2 m ahead
  return true;
});
await page.keyboard.down('KeyW'); await adv(2); await page.keyboard.up('KeyW');
const cz = await G(() => window.__LAST_ERA__.game.player.dolly.position.z);
check('player cannot walk through the equipment crate', cz > -3.95, `stopped at z=${cz.toFixed(2)} (crate at -4.6, r 0.42)`);
await G(() => { const d = window.__LAST_ERA__; d.teleport(0.2, -6.6, -Math.PI / 2); });   // inside the tent, facing +x
await page.keyboard.down('KeyW'); await adv(2); await page.keyboard.up('KeyW');
const tx = await G(() => window.__LAST_ERA__.game.player.dolly.position.x);
check('tent side wall stops the player (tent stays walkable inside)', tx < 1.25 && tx > 0.5, `x=${tx.toFixed(2)} (wall at 1.6)`);
const tree = await G(() => {
  const g = window.__LAST_ERA__.game, d = window.__LAST_ERA__;
  const t = g.environment.occluders.find((o) => o.r < 0.5);   // a jacaranda trunk
  d.teleport(t.x, t.z + 3, 0);
  return t;
});
await page.keyboard.down('KeyW'); await adv(3); await page.keyboard.up('KeyW');
const tp = await G(() => ({ ...window.__LAST_ERA__.game.player.dolly.position }));
check('player slides around a tree trunk instead of passing through it', Math.hypot(tp.x - tree.x, tp.z - tree.z) >= tree.r + 0.29, `distance ${Math.hypot(tp.x - tree.x, tp.z - tree.z).toFixed(2)} ≥ ${(tree.r + 0.3).toFixed(2)}`);
const crea = await G(() => {
  const g = window.__LAST_ERA__.game;
  const m = g.creatures.byId('mammoth')[0];
  // A free-standing trunk: nothing else within 8 m, so the check measures steering around one obstacle.
  const occ = g.environment.occluders;
  const o = occ.find((q) => q.r < 0.6 && Math.hypot(q.x, q.z) < 50 && occ.every((w) => w === q || Math.hypot(w.x - q.x, w.z - q.z) > 8)) || occ.find((q) => q.r < 0.6);
  window.__LAST_ERA__.teleport(o.x + 40, o.z + 40, 0);        // player far away: no fleeing
  m.root.position.set(o.x + 6, 0, o.z); m.state = 'wander'; m.stateTime = 0; m.wanderTarget = { x: o.x - 6, z: o.z };
  let minD = 99, passed = false;
  for (let i = 0; i < 900; i++) {   // mammoths walk ~0.55 m/s: allow 30 s
    g.state.health = 100;
    g._simulate(1 / 30);
    minD = Math.min(minD, Math.hypot(m.root.position.x - o.x, m.root.position.z - o.z));
    if (i % 120 === 0) (window.__mtrace = window.__mtrace || []).push([+(m.root.position.x - o.x).toFixed(2), +(m.root.position.z - o.z).toFixed(2), m.state, !!m._collision]);
    if (m.root.position.x < o.x - 1) passed = true;
    if (m.state !== 'wander' || passed) break;
  }
  return { trace: window.__mtrace, minD: +minD.toFixed(2), r: o.r, body: +Math.max(0.3, Math.min(m.size.x, m.size.z) * 0.35).toFixed(2), passed, state: m.state };
});
check('a walking animal slides around a tree instead of through it', crea.passed && crea.minD >= crea.r + crea.body - 0.05 && crea.minD < crea.r + crea.body + 1.5, JSON.stringify(crea));

await safe();
log('  state before flashlight section: ' + JSON.stringify(await G(() => { const g = window.__LAST_ERA__.game; return { mode: g.mode, dead: g.state.dead, health: g.state.health, deaths: g.state.deaths, locked: g.desktop.locked }; })));
// --- flashlight and batteries ---
await G(() => { const g = window.__LAST_ERA__.game; const a = g.camp.anchors.find((x) => x.userData.origInteract === 'take-flashlight'); g.interact(a); });
await page.keyboard.press('KeyL'); await adv(0.2);
const fl1 = await G(() => { const g = window.__LAST_ERA__.game; return { on: g.flashlight.on, intensity: g.flashlight.light.intensity, charge: g.state.charge }; });
check('L switches the flashlight on (real spotlight)', fl1.on && fl1.intensity > 0, JSON.stringify(fl1));
await adv(10);
const fl2 = await G(() => window.__LAST_ERA__.game.state.charge);
check('the flashlight drains its battery', fl2 < fl1.charge - 8, `${fl1.charge.toFixed(1)} → ${fl2.toFixed(1)}`);
const batt = await G(() => { const g = window.__LAST_ERA__.game; const a = g.camp.anchors.find((x) => x.userData.origInteract === 'take-battery-camp'); const before = g.state.batteries; g.interact(a); return { before, after: g.state.batteries, hidden: !a.userData.mesh.visible, gone: a.userData.interact === null }; });
check('battery pickup adds a spare and disappears', batt.after === batt.before + 1 && batt.hidden && batt.gone, JSON.stringify(batt));
const swap = await G(() => { const g = window.__LAST_ERA__.game; g.state.charge = 0.5; window.__LAST_ERA__.advance(1); return { charge: g.state.charge, batteries: g.state.batteries, on: g.flashlight.on }; });
check('a dead battery is swapped for a spare automatically', swap.charge > 98 && swap.batteries === 0 && swap.on, JSON.stringify(swap));
const dead = await G(() => { const g = window.__LAST_ERA__.game; g.state.charge = 0.5; window.__LAST_ERA__.advance(1); return { on: g.flashlight.on, intensity: g.flashlight.light.intensity }; });
check('with no spares the flashlight dies', !dead.on && dead.intensity === 0, JSON.stringify(dead));

await safe();
// --- revolver in hand ---
const gun = await G(() => {
  const g = window.__LAST_ERA__.game, d = window.__LAST_ERA__;
  d.teleport(0, 1.5, 0); g.state.hasRevolver = true; g.state.cylinder = 6; g.state.reserve = 6; g.equip('revolver'); g.combat.cooldown = 0;
  g._simulate(1 / 30);
  const vis = g.combat.desktopGun.visible;
  g.combat.fire(g.camera.getWorldPosition(g.camera.position.clone()), g._gazeDir().clone());
  g.combat.update(0.001);
  const muzzle = g.combat.muzzleSprite.position.clone();
  const cam = g.camera.getWorldPosition(g.camera.position.clone());
  const kick = g.combat.desktopGun.rotation.x;
  g.equip('none'); g._simulate(1 / 30);
  const hidden = !g.combat.desktopGun.visible;
  g.equip('revolver'); g.combat.cooldown = 0; g.combat.reload(); window.__LAST_ERA__.advance(0.8);
  const reloadRoll = g.combat.desktopGun.rotation.z;
  window.__LAST_ERA__.advance(1.2);
  return { vis, flash: g.combat.muzzleSprite.visible, muzzleDist: +muzzle.distanceTo(cam).toFixed(2), kick: +kick.toFixed(2), hidden, reloadRoll: +reloadRoll.toFixed(2), cyl: g.state.cylinder };
});
check('the revolver model is held in view when equipped, hidden otherwise', gun.vis && gun.hidden, JSON.stringify(gun));
check('firing kicks the gun and flashes at its barrel', gun.kick > 0.2 && gun.muzzleDist > 0.2 && gun.muzzleDist < 0.7, JSON.stringify(gun));
check('reloading plays the reload motion and refills', gun.reloadRoll > 0.3 && gun.cyl === 6, JSON.stringify(gun));

await safe();
// --- kentrosaurus defence ---
const kd = await G(() => {
  const g = window.__LAST_ERA__.game, d = window.__LAST_ERA__;
  for (const p of [...g.creatures.byId('trex'), ...g.creatures.byId('tarbosaurus'), ...g.creatures.byId('ice-age-big-cat')]) { p.root.position.set(60, 0, 60); p.routeIndex = 0; }
  const k = g.creatures.byId('kentrosaurus')[0];
  k.state = 'graze'; k.stateTime = 0; k.cooldown = 0;
  d.teleport(k.root.position.x + 2.8, k.root.position.z, -Math.PI / 2);
  k.root.rotation.y = Math.PI / 2;   // facing the player
  g.state.health = 100;
  const seen = new Set();
  for (let i = 0; i < 150; i++) { g._simulate(1 / 30); seen.add(k.state); if (g.state.health < 100) break; }
  return { states: [...seen], health: g.state.health };
});
check('kentrosaurus defends itself when approached without sneaking', kd.states.includes('defend') && kd.health < 100, JSON.stringify(kd));
const ks = await G(() => {
  const g = window.__LAST_ERA__.game, d = window.__LAST_ERA__;
  const k = g.creatures.byId('kentrosaurus')[1];
  const other = g.creatures.byId('kentrosaurus')[0];          // the one that just charged: move it away
  other.root.position.set(k.root.position.x - 25, 0, k.root.position.z); other.state = 'graze'; other.stateTime = 0;
  k.state = 'graze'; k.stateTime = 0; k.cooldown = 0;
  d.teleport(k.root.position.x + 2.8, k.root.position.z, -Math.PI / 2);
  k.root.rotation.y = Math.PI / 2;
  g.state.health = 100;
  g.desktop.keys.ControlLeft = true;    // sneaking
  const seen = new Set();
  for (let i = 0; i < 90; i++) { g._simulate(1 / 30); seen.add(k.state); }
  g.desktop.keys.ControlLeft = false;
  return { states: [...seen], health: g.state.health };
});
check('a sneaking player is not charged (the animal flees instead)', !ks.states.includes('defend') && ks.health === 100, JSON.stringify(ks));

await safe(true);
// --- big cat: stalk, retreat under eye contact, pounce ---
const cat = await G(() => {
  const g = window.__LAST_ERA__.game, d = window.__LAST_ERA__;
  const c = g.creatures.byId('ice-age-big-cat')[0];
  c.root.position.set(28, 0, 8);
  let spot = null;
  for (let k = 0; k < 16 && !spot; k++) {
    const a = (k / 16) * Math.PI * 2, px = 28 + Math.cos(a) * 10, pz = 8 + Math.sin(a) * 10;
    if (g.focus.lineOfSight(new c.root.position.constructor(28, 1, 8), new c.root.position.constructor(px, 1.65, pz))) spot = { px, pz };
  }
  const face = (fromX, fromZ, toX, toZ) => Math.atan2(toX - fromX, toZ - fromZ);
  // 1) player visible, looking away: the cat stalks
  d.teleport(spot.px, spot.pz, 0);
  const awayYaw = Math.atan2(-(28 - spot.px), -(8 - spot.pz)) + Math.PI;   // look away from the cat
  g.desktop.setLook(awayYaw);
  c.state = 'wander'; c.stateTime = 0; c.cooldown = 0; c.lookTimer = 0;
  c.root.rotation.y = face(28, 8, spot.px, spot.pz);
  const s1 = new Set();
  for (let i = 0; i < 60; i++) { g._simulate(1 / 30); s1.add(c.state); }
  // 2) eye contact: the cat backs off
  d.lookAt(c.root.position.x, 1.0, c.root.position.z);
  const s2 = new Set();
  for (let i = 0; i < 60; i++) { g._simulate(1 / 30); s2.add(c.state); }
  // 3) look away and step close: it pounces
  c.state = 'stalk'; c.stateTime = 0; c.lookTimer = 0; c.cooldown = 0;
  const px = c.root.position.x, pz = c.root.position.z;
  d.teleport(px + 3.6, pz, 0);
  g.desktop.setLook(-Math.PI / 2);   // facing +x, away from the cat
  c.root.rotation.y = face(px, pz, px + 3.6, pz);
  g.state.health = 100;
  const s3 = new Set();
  for (let i = 0; i < 60; i++) { g._simulate(1 / 30); s3.add(c.state); if (g.state.health < 100) break; }
  return { spot: !!spot, stalk: [...s1], gaze: [...s2], pounce: [...s3], health: g.state.health };
});
check('big cat stalks a visible player', cat.stalk.includes('stalk'), JSON.stringify(cat.stalk));
check('big cat backs off under eye contact', cat.gaze.includes('retreat'), JSON.stringify(cat.gaze));
check('big cat pounces when you turn your back close by', cat.pounce.includes('pounce') && cat.health < 100, JSON.stringify({ states: cat.pounce, health: cat.health }));

// --- Scout, the dog companion ---
await safe();
const dog1 = await G(() => {
  const g = window.__LAST_ERA__.game, d = window.__LAST_ERA__;
  d.teleport(0, 1.5, 0); g.dog.placeNear({ x: 0, z: 1.5 }, 0); window.__LAST_ERA__.advance(0.5);
  d.teleport(0, -6, 0);                                  // walk-length move: the dog trots after you
  let maxSpeed = 0;
  for (let i = 0; i < 150; i++) { g._simulate(1 / 30); maxSpeed = Math.max(maxSpeed, g.dog.speed); }
  const p = g.dog.root.position, e = g.player.dolly.position;
  return { dist: +Math.hypot(p.x - e.x, p.z - e.z).toFixed(2), maxSpeed: +maxSpeed.toFixed(2), sit: +g.dog.sit.toFixed(2) };
});
check('Scout follows the player and sits beside them', dog1.dist < 2.2 && dog1.maxSpeed > 1 && dog1.sit > 0.5, JSON.stringify(dog1));
const dog2 = await G(() => {
  const g = window.__LAST_ERA__.game, d = window.__LAST_ERA__;
  d.teleport(-36, 32, 0); g._simulate(1 / 30);                 // like a VR teleport across the map
  const p = g.dog.root.position;
  return +Math.hypot(p.x + 36, p.z - 32).toFixed(2);
});
check('Scout catches up after a long teleport', dog2 < 2.5, `distance ${dog2} m`);
const dog3 = await G(() => {
  const g = window.__LAST_ERA__.game, d = window.__LAST_ERA__;
  d.teleport(0, 1.5, 0); for (let i = 0; i < 30; i++) g._simulate(1 / 30);
  const t = g.creatures.byId('tarbosaurus')[0];
  const dp = g.dog.root.position;
  t.root.position.set(dp.x + 14, 0, dp.z); t.state = 'patrol';
  document.getElementById('toasts').innerHTML = '';   // drop messages left from earlier sections
  g.dog.warnTimer = 0; g.dog.barkTimer = 0;
  let alert = false;
  for (let i = 0; i < 20; i++) { g._simulate(1 / 30); alert = alert || g.dog.alertOn === t; }
  const msg = [...document.querySelectorAll('#toasts .toast')].map((x) => x.textContent).find((x) => x.startsWith('Scout is barking')) || null;
  t.root.position.set(62, 0, 40);
  return { alert, msg };
});
check('Scout barks and says where a predator is', dog3.alert && dog3.msg && /to the (east|north-east|south-east)/.test(dog3.msg), JSON.stringify(dog3));
const dog4 = await G(() => {
  const g = window.__LAST_ERA__.game, d = window.__LAST_ERA__;
  for (let i = 0; i < 60; i++) g._simulate(1 / 30);
  const a = g.dog.anchor.getWorldPosition(g.dog.root.position.clone());
  d.teleport(a.x, a.z + 1.4, 0); d.lookAt(a.x, a.y, a.z); g._simulate(1 / 30);
  return { prompt: g._interactTarget?.userData?.interact || null };
});
await page.keyboard.press('KeyE');
const petted = await G(() => window.__LAST_ERA__.game.dog.happy > 0);
check('E pets Scout', dog4.prompt === 'pet-dog' && petted, JSON.stringify({ ...dog4, petted }));

// --- save / continue ---
const saved = await G(() => { const g = window.__LAST_ERA__.game; g.state.save(); return g.state.hasSave(); });
check('progress saves to this browser', saved);

log(`SUMMARY ${results.filter(Boolean).length}/${results.length} checks passed`);
await browser.close();
