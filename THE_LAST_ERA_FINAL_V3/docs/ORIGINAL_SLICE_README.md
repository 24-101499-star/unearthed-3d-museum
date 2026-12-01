# THE LAST ERA — first playable slice

This is **not** the complete game described in the original brief. That brief asks
for a fully-built, QA'd, VR-hardware-tested survival game (55 sections covering
full creature AI, inventory, scanner, extraction, menus, settings, and more) on a
same-day deadline. That is a multi-week, multi-person production in reality, and
no amount of working in a single sitting changes that — so rather than fake a
"complete" game, this is an honest **Phase 1 + first half of Phase 2** build (using
the brief's own phase numbering, §47): a real, running Vite/Three.js/WebXR
foundation with one genuine playable loop, built from your actual assets, with a
plain account of what still needs doing.

## ⚠️ Read before you publish or sell anything using this

Every `.glb` embeds its original Sketchfab author/license in its metadata. Here's
exactly what's in your pack:

| Asset | License | Commercial use? |
|---|---|---|
| `trex.glb` (trex_jw, by kenchoo) | **CC-BY-4.0** | Yes, with attribution |
| `pterodactyl.glb` (by LasquetiSpice) | **CC-BY-4.0** | Yes, with attribution |
| `revolver.glb` (by -Arthur-) | **CC-BY-4.0** | Yes, with attribution |
| `tarbosaurus.glb` (by kenchoo) | **CC-BY-NC-SA-4.0** | **No** — noncommercial only |
| `kentrosaurus.glb` (by kenchoo) | **CC-BY-NC-SA-4.0** | **No** — noncommercial only |
| `mammoth.glb` (by kenchoo) | **CC-BY-NC-SA-4.0** | **No** — noncommercial only |
| `ice-age-big-cat.glb` (by kenchoo) | **CC-BY-NC-SA-4.0** | **No** — noncommercial only |
| `archaeopteryx.glb` (by kenchoo) | **CC-BY-NC-SA-4.0** | **No** — noncommercial only |
| `fern.glb`, `ground-tile.glb`, `rock-moss.glb` | no license embedded | style suggests Poly Haven (CC0) — unverified, check polyhaven.com |
| all textures (ground/fern/rock-moss/boulder/jacaranda) | no license embedded | unverified |

**Five of your seven creature models are noncommercial-only.** If this is for a
class project, portfolio piece, or anything you won't sell/monetize, you're fine.
If you intend to publish, sell, or otherwise commercially release this, you'd need
to either get separate permission from "kenchoo" on Sketchfab or replace those five
models before release. (This is a factual read of the files' own metadata, not
legal advice.) The build currently only *uses* `trex.glb` and `pterodactyl.glb` in
the world (see below) — the NC-SA models are present in `public/models/` and
loadable, but not yet placed, so you're not currently shipping them either way.

## What's actually in this build

Built and working:
- Real Vite + Three.js r0.170 + WebXR project that **builds clean** (`npm run build`, verified)
- Every asset loads through a real `THREE.LoadingManager` with an honest progress bar (no fake timers)
- Draco + WebP decoding wired up correctly — **all 11 of your `.glb` files require `KHR_draco_mesh_compression`, and all require `EXT_texture_webp`** (verified by parsing each file's JSON chunk directly — see "Asset report" below). The Draco wasm decoder is vendored into `public/draco/`, so this works fully offline with no CDN dependency
- A continuous outdoor world: textured ground (diffuse/roughness/normal from your `forrest_ground_01` set), ~220 real instanced ferns (`fern.glb`, true `InstancedMesh`, one draw call per fern part no matter the count), 7 rock clusters (`rock-moss.glb`), 9 procedural jacaranda trees, 5 procedural boulders — see "Assets with no model" below for why the last two are procedural
- A camp clearing: procedural damaged tent, a crate, a revolver prop (`revolver.glb`, set dressing only), and one real interactable (expedition notes — environmental storytelling per §23)
- One fully-functional creature encounter: the T-Rex patrols four waypoints, notices the player within ~11m, turns to face them, roars (positional 3D audio, `trex-roar.mp3`), all debounced so it doesn't spam
- One ambient creature: the pterodactyl loops a flight path overhead for atmosphere, no interaction (§20/§21: "prioritize one or two functional creatures")
- VR: WebXR session via `VRButton`, controller models, controller-driven **parabolic-arc teleportation** (analytically solved against the flat ground plane, not approximated), a valid/invalid landing reticle, thumbstick **snap turning**, and a grip-button **interact** action that reaches the same notes prop as the desktop E key
- Desktop fallback: pointer-lock mouse look, WASD + sprint, E to interact
- A minimal real objective system: two states ("wake up" → "explore the forest"), advanced by either reading the notes or walking far enough from camp — shown on the DOM HUD *and* on a world-space sign (so VR players, who can't see the flat HUD, still have an objective)
- Gesture-gated ambient audio (browser autoplay rules — §31) with a visible fallback prompt if the context is still suspended after the main entry gesture

Deliberately **not** built yet (so the next pass starts from an honest baseline instead of papering over gaps):
- The rest of §13's tent interior (research table, radio, map, flashlight, scanner as a holdable device) — right now the tent is an exterior landmark, not a walkable interior
- Inventory system (§17), field device/tablet (§18), map UI (§19)
- Scanning mechanic (§22) — no scanner raycast/progress/reveal yet
- The other 5 creature models are loaded-and-animatable (verified, see below) but not placed or given behavior
- Extraction sequence, win/lose states, pause menu, main menu, settings (§26–§28, §37–§40)
- Any obstacle avoidance (the T-Rex's patrol path and the player's desktop movement don't check for collisions with trees/rocks — §08's "avoid teleporting into obstacles" is only handled for teleport-into-the-tent, nothing else)

## Asset report (verified by parsing each file, not assumed)

```
model                                    anims  meshes  notes
trex.glb                                   1      1     skinned; used (primary encounter)
pterodactyl.glb                            1      1     skinned; used (ambient flyer)
tarbosaurus.glb                            1      2     skinned; loadable, not yet placed
kentrosaurus.glb                           1      2     skinned; loadable, not yet placed
mammoth.glb                                1      1     skinned; loadable, not yet placed
ice-age-big-cat.glb                        1      7     skinned; loadable, not yet placed
archaeopteryx.glb                          1      10    skinned; loadable, not yet placed
revolver.glb                               0      29    static prop; set dressing only
fern.glb                                   0      4     static; real-instanced (see above)
ground-tile.glb                            0      2     static; scattered as surface detail
rock-moss.glb                              0      6     static; cloned per placement (see code comment in Vegetation.js for why not instanced)
```

All 11 require Draco + WebP (confirmed, not assumed). Every creature has exactly
one animation clip — there's no naming convention ("idle"/"walk") to tell what the
clip actually shows without rendering it, so it's just looped.

**Assets with no model** (`boulder_01_*` and `jacaranda_tree_*` textures): the pack
includes full PBR texture sets for a boulder and a jacaranda tree, but no `.glb`
for either. Per the brief's own fallback rule (§35 — "create simple but polished
geometry" rather than leave an asset unused), `Vegetation.js` builds a jittered
icosahedron for the boulder and a trunk+branches+leaf-card tree for the jacaranda,
textured with your real files. These are placeholders for a sculpted asset, not a
finished look.

**Normal/roughness maps are `.exr`**, not `.png`/`.jpg`, for the ground, fern,
rock-moss, and boulder sets. They're loaded with `THREE.EXRLoader` rather than
converted to a compressed format — correct, but heavier on VRAM than they need to
be. Converting them to KTX2/Basis is a good follow-up optimization (§36/§37) if
you hit performance limits on a standalone headset.

**No displacement.** `forrest_ground_01_disp_1k.png` is copied into
`public/textures/ground/` but not used — displacing the ground would need a much
higher-poly plane than is worth it for VR frame time; the normal map already
carries the bump detail. Reconsider only if you add physics/collision that needs
real geometric bumps.

## How to run

```bash
npm install
npm run dev
```

Open the printed `localhost` URL in a desktop browser for the desktop fallback.
`npm run build && npm run preview` produces/serves the production bundle the same
way; `npm run preview -- --host` exposes it on your LAN (see below).

## How to access this from an actual VR headset

WebXR requires a secure context: `https:`, or exactly `localhost` — **not** a LAN
IP like `192.168.x.x`, even on the same Wi-Fi. Three ways to get a headset onto it:

1. **USB + adb reverse (fastest for a Quest during development):** enable USB
   debugging on the headset, connect it to your dev machine, run
   `adb reverse tcp:5173 tcp:5173` (or whatever port Vite prints), then open
   `http://localhost:5173` in the headset's browser. It now looks like `localhost`
   to the headset.
2. **Deploy to any HTTPS static host** (Netlify, Vercel, GitHub Pages, Cloudflare
   Pages all work for free) and open that URL on the headset — `npm run build`
   produces a `dist/` folder you can upload as-is.
3. **A tunnel** (ngrok, Cloudflare Tunnel) pointed at your local dev server if you
   need headset testing before you're ready to deploy anywhere permanent.

This project does not assume any one of these — pick whichever fits your setup,
per §42's instruction not to assume plain HTTP/localhost works from a headset.

## Controls

**Desktop:** click the canvas to lock the mouse · WASD move · mouse look · Shift
sprint · E interact (a prompt appears when something's in range) · Esc releases
the mouse.

**VR:** trigger (either controller) to aim a teleport arc, release to teleport —
the reticle is accent-green on a valid landing spot and red on an invalid one
(outside the ground, or inside the tent) · grip/squeeze to interact with
whatever's in front of that controller · right-stick left/right to snap-turn
(35° per flick, tunable in `main.js`'s `VRLocomotion` options).

**Two things to verify the first time you put a headset on, because they
couldn't be tested without one** (see "Testing status"):
- If the T-Rex looks like it's walking or facing backwards along its patrol
  path, flip `facingOffset` from `Math.PI` to `0` in
  `CreatureManager.js` → `_buildTrex`.
- If snap-turn goes the opposite direction from what feels natural, flip the
  sign on the line in `VRLocomotion.js` → `_updateSnapTurn` (commented where it is).

## Testing status — read this before trusting anything above

Per §42/§48/§54's own instruction not to claim VR testing that didn't happen:

**Actually verified, in this environment:**
- `npm install` and `npm run build` complete with **zero errors** across all 25
  modules (confirms every import, module path, and piece of syntax is valid)
- Every nontrivial Three.js API used here (`VRButton`, `XRControllerModelFactory`,
  `EXRLoader`, `GLTFLoader` + `DRACOLoader`, color-space constants, `InstancedMesh`,
  `Audio`/`PositionalAudio`, `Object3D.getWorldDirection`'s exact axis convention)
  was checked against **this project's actual installed three.js source**
  (`node_modules/three@0.170.0`), not written from memory
- Every `.glb`'s JSON chunk was parsed directly (mesh/animation/material counts,
  Draco/WebP requirements, embedded license metadata) — the asset report and
  license table above are read from the files, not assumed from filenames
  or the brief's asset list
- The teleport arc's landing-time math (the quadratic solve in
  `VRLocomotion.js`) was numerically tested in Node against five aim angles and
  lands on exactly `y=0` in every case (to floating-point precision)
- The procedural generators (`createFernField`, `scatterClones`,
  `createJacarandaTree`, `createBoulder`) were run in Node against fake
  geometry/materials to confirm they produce the right instance counts and
  mesh counts — this is how a non-deterministic vertex-jitter bug that would
  have cracked the boulders' surface at every face seam got caught and fixed
  before you ever saw it

**Not verified, and can't be from here:**
- Actual WebGL rendering. This sandbox has no GPU and no browser — I could not
  confirm this renders, let alone what it looks like. (I attempted a headless-
  Chromium smoke test as a bonus check; Ubuntu 24.04 only offers `chromium` as a
  Snap-only transitional package here, which doesn't install in this container,
  so that path was a dead end rather than something I'm omitting results from.)
- Any actual WebXR session, controller input, or headset tracking
- Whether the creature "forward" axis assumptions are right (flagged above)
- Whether the snap-turn direction matches intuition (flagged above)
- Whether ambient audio reliably unlocks on VR session start across browsers —
  the gesture chain (button click → session promise → `sessionstart` event) is a
  pattern that works in most WebXR browsers' activation-tracking windows, but
  there's no VR-visible fallback control if it doesn't fire for you (the
  `#audio-gate` retry button is a flat DOM overlay, invisible inside a headset)
- Real-world VR comfort/frame rate on an actual standalone headset

In short: this is real, inspected, internally-consistent code that compiles
clean and whose trickiest math and generation logic were actually exercised —
but "builds and runs its own unit checks" is not the same claim as "works in a
headset," and the difference matters enough that it shouldn't be blurred.

## Suggested next pass, in priority order

Matches the brief's own P0 list (§52) for what's still outstanding:
1. Put a camera on a desktop browser and an actual headset and fix whatever's
   visually wrong (start here — everything below is more valuable once you can
   see it)
2. Scanner mechanic (§22) — the one P0 gameplay system with literally nothing
   built yet
3. Walkable tent interior with the objects from §13
4. Wire 1–2 more of the already-animatable creatures into `CreatureManager`
5. Extraction sequence + win state (§26) — there's currently no way to "win"
6. Pause/main menu (§38–§39) — there's currently no way to leave VR gracefully
   mid-session except the browser's own Exit VR button

## Project structure

```
src/
  main.js                 entry point — renderer/scene/camera, boot sequence, render loop
  core/AssetManager.js     GLTFLoader+DRACOLoader, TextureLoader, EXRLoader, AudioLoader, real LoadingManager
  core/AudioManager.js     ambient loop + positional audio, gesture-gated
  world/Environment.js     lighting/fog, ground, vegetation/rock placement
  world/Vegetation.js      fern instancing, rock cloning, procedural tree/boulder builders
  world/Camp.js            starting camp: tent, crate, notes, revolver prop
  creatures/Creature.js        base class + patrol/detect and flight-loop behaviors
  creatures/CreatureManager.js registers the T-Rex + pterodactyl
  player/Player.js          shared dolly rig (desktop + VR)
  player/DesktopLocomotion.js  pointer-lock WASD + E-interact raycast
  player/VRLocomotion.js    teleport arc, snap turn, grip-interact
  ui/UI.js                 DOM glue (loading bar, HUD, notes)
  ui/WorldSign.js          canvas-texture world-space objective sign
public/
  models/   the 11 renamed .glb files (original names had spaces/parens — see below)
  textures/ ground, fern, rock-moss, boulder, jacaranda PBR sets
  audio/    rainforest ambience, T-Rex roar, gun reload/fire (unused — no shooting system yet)
  draco/    vendored Draco wasm decoder (offline, no CDN)
```

Original asset filenames had spaces/parentheses (`mammoth (2).glb`,
`low_poly_revolver_.357_magnum_game_ready_2.glb`) — all renamed to clean
kebab-case on copy into `public/` per §32's note to "handle filenames containing
spaces, parentheses or unusual characters"; nothing was dropped.
