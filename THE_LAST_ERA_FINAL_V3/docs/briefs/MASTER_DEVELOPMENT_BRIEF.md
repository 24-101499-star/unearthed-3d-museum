# THE LAST ERA
# THE ULTIMATE IMMERSIVE PREHISTORIC SURVIVAL EXPERIENCE

## COMPLETE MASTER DEVELOPMENT PROMPT
### CREATIVE DIRECTION · GAME DESIGN · DESKTOP + VR · THREE.JS · WEBXR · FULL ASSET INTEGRATION · CREATURE AI · DIEGETIC UI · SURVIVAL · AUTONOMOUS DEVELOPMENT · TESTING · DELIVERY

You are taking over the existing project:

# THE LAST ERA

You are not simply a coding assistant.

You are acting as a Senior Game Developer, Creative Director, Game Designer, Three.js Engineer, WebXR Developer, 3D Environment Artist, Creature AI Programmer, Technical Artist, UI/UX Designer, Sound Designer, and QA Engineer.

Your mission is to continue, improve, and complete the existing project, transforming it into a distinctive, cinematic, interactive prehistoric survival and exploration game.

You must work on BOTH the technical implementation and the creative direction.

I am providing:

1. The latest existing project developed by Claude Code.
2. The original asset archive containing the 3D models, animations, textures, and sound effects.
3. The complete game requirements and creative direction.

IMPORTANT:

This is an EXISTING PROJECT.

You MUST inspect the actual supplied files and continue from the existing codebase.

Do not restart from scratch.
Do not create an unrelated replacement game.
Do not discard existing working systems.
Do not unnecessarily replace the existing architecture.
Do not remove original assets.
Do not merely generate a new prototype.
Do not stop at writing source files or documentation.

Continue implementing, integrating, testing, debugging, and improving the actual game.

---

# 01. CORE GAME VISION — THE LAST ERA

THE LAST ERA is a cinematic prehistoric survival and scientific exploration game.

The player wakes near an abandoned research expedition inside a mysterious prehistoric forest.

Something has happened.

The research team has disappeared.

The forest contains prehistoric creatures, abandoned equipment, mysterious footprints, damaged research stations, unknown environmental evidence, and dangerous areas that have not yet been explored.

The player must investigate what happened, discover and identify prehistoric creatures, reconstruct fragments of past events, collect equipment, survive dangerous encounters, restore communication, and reach extraction.

The player should feel like:

- An explorer.
- A field researcher.
- A survivor.
- Someone uncovering a mysterious prehistoric ecosystem.

The game should create curiosity, tension, discovery, and meaningful decisions.

I DO NOT want:

- A simple walking simulator.
- An empty forest with one dinosaur.
- A static dinosaur showcase.
- A generic shooting gallery.
- A basic model viewer.
- A collection of disconnected scenes.
- Three separate stories.
- A chapter-selection game.
- Random decorative objects without gameplay purpose.

I want ONE continuous, connected world with an actual narrative, interconnected missions, interactive environments, intelligent creature encounters, meaningful exploration, and a proper ending.

---

# 02. DESKTOP AND VR — BOTH ARE EQUALLY MANDATORY

This is one of the most important requirements.

The game must support TWO complete gameplay modes:

1. FULL DESKTOP GAMEPLAY — Windows PC using keyboard and mouse.
2. FULL VR GAMEPLAY — a compatible VR headset using WebXR and VR controllers.

Both modes are equally important and mandatory.

Neither mode is a fallback, a reduced version, or an optional extra.

They must share the same world, creatures, mission progression, gameplay systems, discoveries, and ending.

## A. DESKTOP MODE

The game must be fully playable on an ordinary Windows computer without any VR headset.

Desktop gameplay must include:

- First-person movement.
- Mouse look.
- Sprinting.
- Creature detection.
- Diegetic creature information.
- Scanning.
- Temporal reconstruction.
- Creature research.
- Interactions.
- Inventory.
- Map.
- Weapons.
- Stealth.
- Survival.
- Objectives.
- Mission progression.
- Creature encounters.
- Extraction.
- Main menu.
- Pause menu.
- Settings.
- Game-over and ending screens.

Desktop must work independently of WebXR availability.

The player must be able to start and complete the game using keyboard and mouse.

## B. VR MODE

The VR version must support:

- Real WebXR immersive sessions.
- Head tracking.
- VR controller tracking.
- Controller models.
- Teleportation.
- Parabolic teleport arc.
- Valid and invalid landing indicators.
- Snap turning.
- Controller interactions.
- Creature targeting.
- Diegetic creature information in world space.
- VR scanning.
- Temporal reconstruction.
- VR inventory interactions.
- Weapon aiming and interaction.
- World-space objective indicators.
- Comfortable readable interfaces.
- Full mission progression.

Do not implement VR as a desktop camera with an Enter VR button.

The player must be able to play the actual game in VR.

## C. SHARED GAMEPLAY

Desktop and VR must share:

- The same environment.
- The same creatures.
- The same creature AI.
- The same scanner.
- The same research database.
- The same inventory.
- The same survival system.
- The same objectives.
- The same mission progression.
- The same story.
- The same discoveries.
- The same extraction ending.

Use separate input and UI implementations where necessary, but maintain one shared gameplay state and coherent game logic.

Do not implement features that work only on Desktop while leaving VR players unable to complete the game.

Do not implement VR interactions without equivalent Desktop interactions.

## D. MODE SELECTION

Create a professional entry screen offering:

- PLAY ON DESKTOP
- ENTER VR
- CONTINUE
- RESEARCH DATABASE
- CONTROLS
- SETTINGS

Desktop starts immediately without requiring a headset.

VR starts a genuine immersive WebXR session when supported.

If no compatible headset is connected, show a clear VR availability message without blocking Desktop gameplay.

Do not automatically request an immersive VR session during startup.

---

# 03. CRITICAL FIRST PRIORITY — FIX THE LOADING FAILURE

The existing project previously displayed:

"Loading assets... 0%"

The game failed to reach the playable world.

This issue MUST be diagnosed and fixed before expanding gameplay.

Do not guess the cause.

Inspect the actual code and execution path:

1. index.html.
2. Application entry point.
3. JavaScript module initialization.
4. Vite configuration.
5. Asset paths.
6. GLTFLoader.
7. DRACOLoader.
8. Draco WebAssembly files.
9. WebP/KTX2 decoder requirements where applicable.
10. EXRLoader.
11. LoadingManager.
12. Audio loading.
13. Async initialization.
14. Promise rejection paths.
15. Texture data handling.
16. Environment.js build() method.
17. Renderer initialization.
18. Scene initialization.
19. Animation and render loop.
20. Startup and error handling.

The previous investigation identified a suspected issue involving texture.data being undefined, possible EXR handling failures, decoder loading, and errors propagating through boot().

Reproduce the issue and confirm the actual root cause.

Do not assume these are fixed.

## Loading system requirements

The loading screen must:

- Display real loading progress.
- Show which asset is currently loading.
- Display useful progress information.
- Handle optional asset failures gracefully.
- Clearly report critical asset failures.
- Show the failed asset URL and actual error when possible.
- Offer a Retry button.
- Never remain silently stuck at 0%.
- Transition to the menu after essential initialization succeeds.
- Never require VR to initialize Desktop.
- Never allow an optional texture or sound failure to stop the entire game.

Optional textures, audio, and nonessential models must not prevent the base game from starting.

Use appropriate fallback materials or geometry for optional visual assets.

Do not silently hide failures.

Do not display a successful loading state when critical assets have failed.

A successful build alone is not sufficient.

A page that shows a main menu but cannot enter a playable world is not sufficient.

---

# 04. TECHNOLOGY AND PROJECT ARCHITECTURE

Preserve the existing technology stack:

- Three.js.
- Vite.
- JavaScript ES modules.
- WebGLRenderer.
- GSAP.
- WebXR.
- GLTFLoader.
- DRACOLoader.
- EXRLoader where required.
- AnimationMixer.
- LoadingManager.
- Three.js AudioListener.
- Positional audio.

Inspect installed package versions before changing dependencies.

Use APIs compatible with the actual installed Three.js version.

Maintain modular architecture:

- Game bootstrap.
- Asset manager.
- Loading manager.
- Renderer.
- Environment.
- Player.
- Desktop controls.
- VR controls.
- Camera rig.
- Creature manager.
- Creature AI.
- Creature identification.
- Scanner.
- Temporal reconstruction.
- Research database.
- Inventory.
- Survival.
- Weapons.
- Objectives.
- Mission manager.
- Map.
- Audio.
- UI.
- Save data.

Avoid duplicate state, conflicting event listeners, and multiple competing versions of the same system.

Maintain a coherent central game state.

---

# 05. MANDATORY — USE THE REAL SUPPLIED ASSETS

The provided archive contains actual 3D models, animations, textures, and audio.

You MUST inspect the supplied ZIP and existing project asset directories.

Extract and integrate the original assets into the correct project paths.

Do not merely copy them into public/models and claim they are used.

Every important asset must have a meaningful visual or gameplay purpose.

For each model, inspect:

- Meshes.
- Animation clips.
- Materials.
- Texture dependencies.
- Scale.
- Forward orientation.
- Loading requirements.
- Licensing metadata.

Handle filenames containing spaces, parentheses, and special characters correctly.

Do not guess filenames or silently rename assets without updating every dependent path.

## A. T-REX — trex_jw.glb

The main dangerous predator.

Implement:

- Idle behavior.
- Patrol.
- Walking.
- Turning.
- Player detection.
- Looking toward the player.
- Stalking.
- Chasing.
- Attacking.
- Roaring.
- Searching the last known player position.
- Returning to patrol when appropriate.

Use the supplied T-Rex roar as positional 3D audio.

Make the encounter memorable and tense.

## B. TARBOSAURUS — tarbosaurus.glb

Create a separate predator encounter.

Give it a distinct location and behavior from the T-Rex.

Use available animation clips.

Make it discoverable, scannable, and meaningful to the research system.

## C. KENTROSAURUS — kentrosaurus_by_dinoraul.glb

Create a defensive herbivore.

It should:

- Wander naturally.
- Idle or feed.
- React to player proximity.
- Respond to environmental danger.
- Defend itself when approached too closely.
- Be available for scanning.

## D. MAMMOTH — mammoth (2).glb

Create an impressive large-animal encounter in a forest clearing.

Use its actual model and available animations.

Allow the player to observe, approach carefully, and scan it.

## E. ICE AGE BIG CAT — ice_age_big_cat.glb

Create a stealth predator.

It should:

- Move through dense vegetation.
- Observe the player.
- Stalk from a distance.
- Approach carefully.
- React to player proximity.
- Create warning clues before an encounter.

Use sound and vegetation to create tension.

## F. PTERODACTYL — animated_flying_pteradactal_dinosaur_loop.glb

Use the actual supplied flying animation.

Add:

- Natural overhead flight.
- Occasional closer flyovers.
- Suitable positional audio.
- Environmental reactions.

## G. ARCHAEOPTERYX — archaeopteryx_by_dinoraul.glb

Use it as smaller prehistoric wildlife.

Give it suitable ambient movement and flying behavior.

## Creature integration rules

Every creature must:

- Use its actual supplied model.
- Use real available animation clips.
- Have correct orientation and scale.
- Have appropriate movement.
- Have meaningful placement.
- Support identification and research.
- Have a specific role in the world.

Do not claim an animation exists until the actual clip has been inspected.

When a model lacks a suitable animation, use clearly identified procedural movement.

Do not spawn every animal in the same location.

Create distinct territories and encounters within one continuous forest.

---

# 06. ENVIRONMENT — REAL ASSETS AND CREATIVE WORLD DESIGN

Use the supplied:

- forrest_ground_01_1k.glb.
- fern_02_1k.glb.
- rock_moss_set_01_1k.glb.
- Ground textures.
- Fern textures.
- Rock and moss textures.
- Jacaranda texture maps.
- Boulder texture maps.

Create a rich, connected environment containing:

- Dense fern fields.
- Tall trees.
- Rocky areas.
- Forest paths.
- Open clearings.
- Research locations.
- Hidden areas.
- Creature territories.
- Environmental landmarks.
- Hiding places.
- Dangerous narrow routes.
- Safe exploration zones.
- Distinct visual environments.

For texture sets without finished meshes, create suitable procedural geometry and apply the supplied textures.

Use GPU instancing and shared materials where appropriate.

Make the forest feel naturally distributed and explorable, not like a repeated arrangement of identical objects.

Create meaningful areas for each creature encounter.

The environment must support Desktop and VR performance.

---

# 07. CREATIVE GAMEPLAY PILLAR ONE — ECHOES OF THE PAST

This is one of the signature features of THE LAST ERA.

Upgrade the scanner into a special scientific temporal research device.

The player can scan:

- Dinosaur footprints.
- Broken branches.
- Disturbed vegetation.
- Damaged research equipment.
- Abandoned camps.
- Environmental traces.
- Creature-related evidence.

When scanning an important clue, reconstruct a fragment of what happened there.

Use:

- Translucent prehistoric creature silhouettes.
- Short reconstructed movement sequences.
- Directional footprints.
- Faded trails.
- Spatial audio echoes.
- Visual memory fragments.
- Scientific event records.

Example:

The player discovers enormous T-Rex footprints.

The scanner activates.

A translucent reconstruction appears, showing a T-Rex moving through the area.

The player can observe its direction and follow the trail.

The reconstruction reveals useful information and contributes to mission progression.

Do not make this merely a glowing visual effect.

It must create a real investigation mechanic with meaningful discoveries.

Desktop:
- Mouse-based targeting.
- Hold-to-scan interaction.
- Screen and world-space feedback.

VR:
- Controller-based targeting.
- Controller interaction.
- Comfortable world-space reconstruction.
- No forced camera or head movement.

---

# 08. CREATIVE GAMEPLAY PILLAR TWO — DIEGETIC CREATURE IDENTIFICATION SYSTEM

This is a mandatory gameplay and visual feature.

I want a sophisticated DIEGETIC UI system.

The information must feel naturally integrated into the world, as if it is projected from the player's scientific scanner or augmented-reality research equipment.

I DO NOT want:
- Ordinary floating labels.
- Generic HUD popups.
- A permanent overlay attached to the camera.
- Oversized generic holographic screens.
- Information displayed for every animal simultaneously.

## A. Proximity and focus detection

When the player approaches an animal and looks toward it:

1. Detect the creature.
2. Check distance.
3. Check viewing direction.
4. Check line of sight where appropriate.
5. Identify the creature currently being focused on.
6. Display subtle preliminary identification information.

Only show information for the creature the player is currently focusing on.

The interface must:

- Fade in smoothly.
- Fade out naturally.
- Follow the selected creature appropriately.
- Maintain readable size.
- Avoid covering the animal's head or body.
- Remain stable when the creature moves.
- Disappear when the player moves away or looks elsewhere.

Do not show information for creatures behind the player.

## B. Unknown state

When the player first approaches an unidentified creature, display limited information:

- UNKNOWN SPECIES or preliminary identification.
- Detection status.
- Approximate distance.
- Preliminary danger indication.
- Subtle scan prompt.

Do not reveal every research detail immediately.

## C. Full creature profile after scanning

After successful scanning, unlock:

- Creature name.
- Species classification.
- Prehistoric period, only when scientifically supported.
- Diet.
- Habitat.
- Typical behavior.
- Danger level.
- Defensive or predatory characteristics.
- Interesting scientific fact.
- Research status.
- Discovery records.

Do not invent scientific facts and present them as verified.

Save discovered research information in the research database.

Differentiate between:

- Undetected.
- Detected.
- Partially researched.
- Fully researched.

## D. Diegetic visual design

Make the interface feel like an advanced field research projection.

Use:

- Subtle holographic elements.
- Thin connecting lines.
- Small identification markers.
- Animated scan indicators.
- Scientific identification codes.
- Minimal typography.
- Controlled visual transitions.
- Subtle technical visual details.

Avoid excessive neon effects.

Avoid oversized panels.

The interface must match the scientific expedition identity of the game.

It should feel like information coming from the player's actual equipment.

## E. Desktop behavior

On Desktop:

- Detect creatures in front of the camera.
- Use camera direction and raycasting.
- Determine the closest valid focused target.
- Display world-space information near the animal.
- Allow complete scanning.
- Keep information readable.
- Avoid blocking essential gameplay.

## F. VR behavior

In VR:

- Detect creatures using headset viewing direction and appropriate controller targeting.
- Use comfortable world-space positioning.
- Keep the panel at a suitable distance.
- Use subtle connecting markers.
- Do not attach the information permanently to the headset camera.
- Let the player inspect the animal naturally.
- Support controller-based scanning.
- Keep text readable and comfortable.

The player must not be forced to move their head unnaturally.

## G. Creature-specific examples

**T-Rex**
- Dangerous predator.
- High threat indicator.
- Detection status.
- Behavioral information.
- Proximity warning.

**Mammoth**
- Large herbivore.
- Roaming behavior.
- Research information.

**Kentrosaurus**
- Defensive herbivore.
- Warning about defensive spikes.
- Defensive response.

**Ice Age Big Cat**
- Stealth predator.
- Elevated threat level.
- Stalking behavior.

**Pterodactyl**
- Flying creature.
- Flight behavior.
- Approximate distance or height where appropriate.

**Archaeopteryx**
- Smaller flying wildlife.
- Research information.

## H. Scanner progression

1. Player approaches a creature.
2. Creature proximity is detected.
3. Preliminary identification appears.
4. Player focuses on the creature.
5. Player activates scanner.
6. Scanning progress appears.
7. Successful scan unlocks the full profile.
8. Creature is added to the research database.
9. Player can revisit the discovered information later.

This entire system must work in both Desktop and VR.

The information interface must never freeze or pause the world.

Dangerous creatures must remain able to move and react while the player is reading their information.

---

# 09. CREATIVE GAMEPLAY PILLAR THREE — LIVING PREHISTORIC ECOSYSTEM

Make the prehistoric forest feel alive.

Create meaningful reactions:

- Running creates noise that can attract predators.
- Moving carefully reduces detection.
- Small flying animals react to danger.
- Herbivores become alert.
- Predators investigate suspicious sounds.
- Creatures use suitable territories.
- Large animals disturb nearby vegetation.
- Some creatures avoid or react to other animals.
- The forest responds to the player's presence.

Use efficient AI and distance-based updates.

Do not build an expensive simulation that breaks Desktop or VR performance.

---

# 10. STEALTH AND SURVIVAL GAMEPLAY

The player must have meaningful decisions beyond shooting.

Implement:

- Hiding behind rocks.
- Moving carefully through vegetation.
- Using flares to distract predators.
- Choosing safer routes.
- Observing creatures.
- Collecting supplies.
- Avoiding dangerous territories.
- Using environmental cover.
- Using defensive weapons only when necessary.

Implement:

- Health.
- Stamina.
- Sprinting.
- Damage.
- Medkits.
- Flares.
- Batteries.
- Ammunition.
- Safe zones.
- Game over.
- Restart or recovery.

Do not make the player invincible.

Do not turn every encounter into an automatic attack.

---

# 11. INTERACTIVE RESEARCH CAMP

Create a walkable abandoned research camp and tent interior.

Include:

- Research table.
- Radio device.
- Physical map.
- Expedition notes.
- Scanner.
- Medical supplies.
- Batteries.
- Flashlight.
- Flares.
- Equipment crate.
- Research documents.
- Damaged equipment.

Important items must have functional interactions.

Examples:

- Read expedition notes.
- Collect scanner.
- Collect medical equipment.
- Discover audio recordings.
- Activate radio.
- Find missing equipment.
- Discover evidence of the previous research team.

Use environmental storytelling instead of long text dumps.

Create a meaningful opening tutorial.

---

# 12. COMPLETE SCANNER AND RESEARCH DATABASE

The scanner must be a central game tool.

Implement:

- Equip and unequip.
- Aiming.
- Hold-to-scan.
- Scanning progress.
- Valid and invalid targeting feedback.
- Appropriate distance.
- Appropriate viewing angle.
- Creature identification.
- Environmental scanning.
- Footprint scanning.
- Equipment scanning.
- Research sample scanning.
- Saved discoveries.
- Research database.

Scanning dangerous creatures must involve risk.

The scanner must be integrated with:

- Creature AI.
- Mission objectives.
- Diegetic information.
- Echoes of the Past.
- Research progression.

It must work in both Desktop and VR.

---

# 13. INVENTORY, MAP AND FIELD DEVICE

Build functional systems.

Inventory:

- Scanner.
- Medkits.
- Flares.
- Batteries.
- Ammunition.
- Signal components.
- Research samples.

Map:

- Continuous forest layout.
- Discovered locations.
- Objectives.
- Landmarks.
- Extraction location when unlocked.

Field device:

- Current mission.
- Creature information.
- Research discoveries.
- Inventory.
- Map.
- Signal progress.

Desktop and VR interfaces must be readable and functional.

---

# 14. COMPLETE STORY AND MISSION PROGRESSION

ONE connected world.

No separate stories.

No chapter-selection menu.

## MISSION 1 — WAKE UP

- Start at the abandoned research camp.
- Explore the tent.
- Read expedition notes.
- Discover the damaged radio.
- Collect scanner and supplies.
- Learn movement and interaction.

## MISSION 2 — INVESTIGATE

- Follow mysterious footprints.
- Scan evidence.
- Discover prehistoric creatures.
- Use Echoes of the Past.
- Find damaged research equipment.
- Collect research data.

## MISSION 3 — SURVIVE

- Encounter the T-Rex.
- Avoid direct confrontation.
- Use vegetation and rocks for cover.
- Use flares.
- Discover missing expedition equipment.

## MISSION 4 — RESTORE COMMUNICATION

- Find three damaged signal components.
- Collect them.
- Repair the emergency beacon.
- Activate communication.
- Survive the resulting danger.

## MISSION 5 — EXTRACTION

- Trigger rescue signal.
- Reach extraction location.
- Survive the final encounter.
- Defend the extraction area.
- Complete rescue.
- Display a meaningful ending.

Every objective must be functional, trackable, and shared between Desktop and VR.

---

# 15. DYNAMIC EXTRACTION — A MEMORABLE ENDING

Make extraction a real gameplay set piece.

When the player activates the rescue signal:

- Radio communication starts.
- The environment reacts.
- Creatures respond to the signal.
- Predators may investigate.
- The player receives rescue information.
- The player uses cover and survival equipment.
- Extraction becomes active.
- The player must survive until rescue arrives.

Use actual gameplay, sound, lighting, and environmental events.

Do not simply show a completion button.

The ending must feel earned.

---

# 16. REVOLVER AND DEFENSIVE EQUIPMENT

Use the actual supplied asset:

low_poly_revolver_.357_magnum_game_ready_2.glb

Implement:

- Player-held positioning.
- Desktop aiming.
- VR controller aiming.
- Shooting.
- Reloading.
- Ammunition.
- Recoil.
- Muzzle flash.
- Hit detection.
- Supplied weapon audio.
- Limited resources.

The revolver is a defensive survival tool, not an unlimited weapon.

---

# 17. AUDIO AND ATMOSPHERE

Inspect and integrate the supplied:

- 1 Minute Of Tropical Rainforest - Soundscapes & Audio Spheres by SpheresUnlimited.mp3
- Gun Reload And Fire - Sound Effect (HD).mp3
- T.REX ROAR - Sound Design - Pierre Mendola.mp3

Implement:

- Forest ambience.
- Creature sounds.
- Positional audio.
- Roars.
- Flying creature audio where available.
- Interaction feedback.
- Weapon audio.
- Reload audio.
- Radio communication.
- Menu audio.
- Volume settings.
- Mute controls.

Unlock browser audio after user interaction.

Optional audio errors must never stop the game.

Investigate and fix the VR audio retry limitation where possible.

---

# 18. VISUAL DESIGN AND GAME PRESENTATION

The game should have a distinctive cinematic identity.

Create:

- Atmospheric prehistoric forest.
- Natural fog.
- High-quality lighting.
- Detailed ground and vegetation.
- Environmental depth.
- Distinct creature territories.
- Research equipment.
- Strong environmental landmarks.
- Cinematic encounter staging.
- Meaningful visual transitions.

Build professional interfaces for:

- Loading.
- Main menu.
- Desktop/VR selection.
- Tutorial.
- In-game HUD.
- Scanner.
- Creature information.
- Research database.
- Inventory.
- Map.
- Objectives.
- Pause.
- Settings.
- Game over.
- Successful extraction.

The UI must feel consistent with the scientific expedition identity.

Avoid generic debug interfaces in the final game.

---

# 19. DESKTOP CONTROLS

Implement:

| Input | Action |
|---|---|
| WASD | Movement |
| Mouse | Look |
| Shift | Sprint |
| Space | Jump if supported by movement design |
| E | Interact |
| Q | Scanner |
| Right Mouse | Aim |
| Left Mouse | Scan or fire, depending on equipment |
| R | Reload |
| F | Flare |
| H | Medkit |
| M | Map |
| I | Inventory |
| Tab | Objectives |
| Escape | Pause |

Avoid key conflicts.

Pointer lock must work reliably.

Allow menus and settings to be used without pointer lock.

---

# 20. VR CONTROLS

Implement:

- Real WebXR session.
- Head tracking.
- VR controllers.
- Controller models.
- Teleport arc.
- Landing validation.
- Snap turn.
- Grip interactions.
- Creature targeting.
- Diegetic creature identification.
- Scanner.
- Echoes of the Past.
- Weapon aiming.
- Inventory.
- Map.
- World-space objectives.
- Research interactions.

Maintain VR comfort:

- No forced head motion.
- No forced camera movement.
- No unnecessary camera shake.
- Appropriate interface distances.
- Comfortable teleport and turning.

---

# 21. WINDOWS VS CODE PROJECT AND LOCAL EXECUTION

The project must be a complete local VS Code folder.

Required files:

- index.html.
- package.json.
- Vite configuration.
- CSS.
- JavaScript modules.
- Models.
- Textures.
- Audio.
- Local decoder files.
- README.
- Asset and licensing report.
- Verification scripts.
- run-desktop.bat.
- VR setup instructions.

Create scripts:

npm run dev

npm run dev:desktop

npm run build

npm run verify

Create a Windows run-desktop.bat that:

1. Checks Node.js.
2. Checks dependency installation.
3. Installs dependencies if required.
4. Starts Vite.
5. Opens the desktop browser.
6. Keeps the terminal open.
7. Displays errors clearly.

Desktop must work locally through localhost.

No hosting, domain, or deployment is needed for Desktop testing.

After dependencies are installed, local models, textures, and sounds should work without relying on an external asset host.

Explain WebXR secure-origin requirements separately for VR headset access.

Do not impose VR requirements on Desktop.

---

# 22. PERFORMANCE AND OPTIMIZATION

Optimize both modes.

Use:

- GPU instancing.
- Shared materials.
- Efficient geometry.
- Appropriate resource disposal.
- Efficient animation updates.
- Controlled shadows.
- Asset caching.
- Proper loading.
- Distance-based creature updates.
- Suitable quality settings.

Do not sacrifice essential gameplay for expensive decoration.

---

# 23. LICENSES AND ASSET ATTRIBUTION

Inspect the embedded license data in the actual model files.

Reconfirm the previously identified license information:

- T-Rex, Pterodactyl, and revolver: CC-BY-4.0.
- Tarbosaurus, Kentrosaurus, Mammoth, Ice-Age Big Cat, and Archaeopteryx: CC-BY-NC-SA-4.0.

Preserve appropriate credits, attribution, and licensing information.

Do not remove original license metadata.

Clearly document noncommercial restrictions.

Create an honest asset report for every supplied model, texture, and sound:

- Original filename.
- Project path.
- Loading status.
- Actual scene usage.
- Gameplay purpose.
- Animation usage.
- Remaining issue.

File presence alone does not count as asset integration.

---

# 24. TESTING — TWO INDEPENDENT ACCEPTANCE PATHS

Do not claim a system works simply because its source code exists.

## Desktop acceptance tests

Verify:

1. Vite starts successfully.
2. Loading progresses.
3. Main menu appears.
4. Desktop game starts.
5. World renders.
6. Movement works.
7. Mouse look works.
8. Interactions work.
9. Creature identification works.
10. Scanner works.
11. Echoes of the Past works.
12. Inventory works.
13. Map works.
14. Creatures load.
15. Animations play.
16. AI reacts.
17. Survival works.
18. Objectives progress.
19. Extraction works.

## VR acceptance tests

Verify:

1. WebXR session opens.
2. Head tracking works.
3. Controllers connect.
4. Teleport works.
5. Snap turn works.
6. Interactions work.
7. Creature identification works.
8. Scanner works.
9. Temporal reconstruction works.
10. Weapon interactions work.
11. Objectives are readable.
12. Full mission progression works.

Use a real headset for physical verification if available.

When a real headset is not available, distinguish code-level verification from physical VR testing.

Do not claim that the headset was tested if it was not.

Run:

npm install

npm run verify

npm run build

Then launch the actual game and inspect runtime behavior.

A successful build is not enough.

A visible menu is not enough.

A complete playable game loop is required.

---

# 25. CREATIVE DIRECTION AND AUTONOMOUS GAME DESIGN

You are responsible for continuing the creative vision, not merely following technical implementation instructions.

Think and work as an experienced Creative Director and Game Designer.

Preserve the original concept while introducing original, meaningful ideas.

Develop:

- Hidden research locations.
- Secret discoveries.
- Environmental mysteries.
- Unexpected creature encounters.
- Distinct creature personalities.
- Abandoned research facilities.
- Audio discoveries.
- Optional exploration objectives.
- Different wildlife territories.
- Dynamic environmental events.
- Meaningful survival choices.

Tell the story through:

- Audio recordings.
- Handwritten notes.
- Broken research devices.
- Radio transmissions.
- Creature footprints.
- Environmental reconstructions.
- Hidden research logs.
- Discoveries that progressively reveal what happened to the expedition.

Do not reveal everything immediately.

Let exploration uncover the mystery.

The world should feel carefully designed, connected, atmospheric, and alive.

Every creative idea must become an actual action, decision, discovery, or gameplay consequence.

Do not add random decorative features without purpose.

Do not invent an unrelated game concept.

---

# 26. DEVELOPMENT PRIORITIES

Follow this exact development order.

## P0 — CRITICAL

1. Fix the loading failure at 0%.
2. Get the Desktop game launching.
3. Preserve and complete the actual WebXR path.
4. Complete Desktop and VR movement.
5. Complete controller interactions.
6. Complete the T-Rex encounter.
7. Complete the scanner.
8. Implement Echoes of the Past.
9. Implement Diegetic Creature Identification.
10. Complete the research camp.
11. Connect mission objectives.
12. Complete extraction.
13. Verify the two game modes independently.

## P1 — IMPORTANT

14. Integrate Tarbosaurus.
15. Integrate Kentrosaurus.
16. Integrate Mammoth.
17. Integrate Ice-Age Big Cat.
18. Integrate Pterodactyl.
19. Integrate Archaeopteryx.
20. Improve creature-to-creature reactions.
21. Complete inventory, map, and survival.
22. Improve audio and environmental storytelling.

## P2 — POLISH

23. Improve visual details.
24. Add environmental events.
25. Improve animations and lighting.
26. Improve menu transitions.
27. Optimize performance further.

Do not work on P2 cosmetic improvements while P0 gameplay remains incomplete.

When time is limited, prioritize complete working systems over many unfinished features.

---

# 27. AUTONOMOUS DEVELOPMENT RULES

Continue implementing, integrating, testing, debugging, and improving the existing codebase.

Do not ask for approval for every small implementation decision.

Make sensible engineering and creative decisions.

Before major changes:

- Inspect existing implementation.
- Preserve working behavior.
- Create checkpoints.
- Make targeted changes.
- Avoid unnecessary architecture changes.

After every major feature:

- Run verification.
- Test Desktop behavior.
- Test VR code independently.
- Fix integration problems.

Do not create multiple competing project versions.

Do not overwrite the only working checkpoint.

Do not stop after writing source files.

Do not stop after creating the README.

Do not stop at the first successful build.

Do not prematurely close the task.

Do not replace actual implementation with progress reports.

---

# 28. WINDOWS PROJECT AND FINAL DELIVERY

Prepare a complete VS Code project folder containing:

- All source files.
- All required assets.
- All models.
- All textures.
- All audio.
- Local decoder files.
- package.json.
- Vite configuration.
- Windows launcher.
- README.
- Asset/license report.
- Verification scripts.
- VR setup instructions.

The player should be able to:

1. Extract the project ZIP.
2. Open the project folder in VS Code.
3. Install dependencies.
4. Run the Desktop launcher.
5. Play on a Windows computer.
6. Access the VR mode separately using a compatible headset and secure WebXR origin.

Create the final ZIP only after verifying the contents.

Keep Desktop local execution independent of hosting.

---

# 29. DEADLINE AND DELIVERY PRIORITY

Deadline:

December 1, 2026 — 7:00 PM Cairo time.

Continue development until the deadline.

Do not prematurely prepare the final response.

Do not waste time writing repeated reports.

Do not spend the remaining development time on unnecessary cosmetics.

Prioritize:

1. Working Desktop launch.
2. Working VR implementation.
3. Working core gameplay.
4. Working scanner and creature identification.
5. Working mission progression.
6. Working extraction.
7. Actual asset integration.
8. Remaining creatures and creative polish.
9. Runtime testing and stability.
10. Final packaging and documentation.

If time becomes limited, finish and test the core experience in both modes before expanding optional content.

---

# 30. FINAL ACCEPTANCE CRITERIA

THE LAST ERA is complete only when:

1. Desktop launches and works locally on Windows.
2. VR has a functional WebXR gameplay path.
3. Both modes share the same world and mission progression.
4. The original supplied assets are meaningfully integrated.
5. The player can explore.
6. Creature AI behaves meaningfully.
7. The diegetic creature identification system works.
8. The scanner works.
9. Echoes of the Past creates meaningful discoveries.
10. Inventory works.
11. Survival systems work.
12. Objectives progress correctly.
13. The player can complete extraction.
14. The ending works.
15. Critical runtime errors are fixed.
16. The VS Code folder contains the complete project.
17. The final ZIP is validated.
18. Testing results are honest.

Do not call the game complete merely because source files exist.

Do not claim physical VR testing without an actual headset.

Do not claim a successful build unless the command was run and succeeded.

---

# FINAL CREATIVE DIRECTIVE

THE LAST ERA must become a distinctive, memorable, cinematic prehistoric survival experience.

The player explores a living prehistoric world, discovers dangerous and peaceful creatures, identifies animals through a diegetic scientific research device, reconstructs past events, investigates the disappearance of the research expedition, makes meaningful survival choices, restores communication, and escapes.

The three signature creative pillars are:

1. ECHOES OF THE PAST — temporal research and environmental event reconstruction.
2. DIEGETIC CREATURE IDENTIFICATION — immersive animal information displayed naturally through the player's scientific equipment when approaching and focusing on creatures.
3. LIVING ECOSYSTEM & DYNAMIC EXTRACTION — creatures, sound, vegetation, and environmental danger react to the player's actions, leading to a memorable final escape.

Use the actual supplied assets as an essential foundation of the game.

Give each major model, texture, animation, and sound a meaningful purpose.

Make the experience visually distinctive, mechanically engaging, and technically stable.

Both Desktop and VR are mandatory and equally important.

Continue the existing project NOW.

Inspect.
Fix.
Implement.
Integrate.
Design.
Test.
Debug.
Improve.

Do not stop at the first playable slice.

Do not stop at the first successful build.

Do not stop at documentation.

Deliver the strongest genuinely playable experience possible before the deadline.