# THE LAST ERA
# EMERGENCY BACKUP, COMPLETE PROJECT HANDOFF & AUTONOMOUS DEVELOPMENT MASTER PROMPT

You are currently developing my university project:

**THE LAST ERA — IMMERSIVE PREHISTORIC SURVIVAL & EXPLORATION GAME**

This is an urgent development situation. My university submission deadline is today at 7:00 PM.

I need you to protect ALL existing work, create a complete backup of the current project, document the original game vision, identify every unfinished feature, and prepare everything so another AI coding agent can continue immediately without losing progress.

You must work autonomously, inspect the actual files, and report honestly.

There are TWO equally important objectives:

1. Preserve the exact current development state so another AI can continue.
2. Continue developing the original project after the backup is safely created.

**THE IMMEDIATE BACKUP MUST HAPPEN FIRST. DO NOT WAIT FOR THE GAME TO BE COMPLETE.**

---

# PHASE 1 — IMMEDIATE CURRENT-STATE BACKUP

## 1.1 Save the entire current project

Immediately save all current changes to disk.

Include everything that currently exists, whether complete, incomplete, integrated, or broken.

Preserve:
- HTML files.
- CSS files.
- JavaScript files.
- Game modules.
- All implemented systems.
- Partially implemented systems.
- Original 3D models.
- Textures.
- Environment assets.
- Audio files.
- Fonts.
- Configuration files.
- package.json.
- Build scripts.
- Verification scripts.
- Documentation.
- Any additional files required to continue development.

Do not delete unfinished code.

Do not replace incomplete implementations with placeholders.

Do not start a new project.

Do not overwrite or damage the original working project.

## 1.2 Create the backup folder

Create:

`THE_LAST_ERA_CURRENT_STATE/`

It must contain the complete current project and all files required to continue development.

Preserve the existing folder structure wherever possible.

## 1.3 Create the immediate ZIP

Create:

`THE_LAST_ERA_CURRENT_STATE.zip`

This ZIP must represent the latest saved state of the project at the exact moment of backup.

The project does NOT need to be finished.

Even if:
- Game.js is incomplete.
- Some modules are not integrated.
- VR is not working yet.
- Some creatures are missing.
- The extraction sequence is incomplete.
- Some features have errors.
- Testing has not been performed.

I STILL NEED THE BACKUP.

Verify:
- The ZIP exists.
- Its size is non-zero.
- It can be opened.
- It contains the expected files.
- It contains the latest saved code.

Do not merely claim that you created it.

Report its exact location.

**After this backup is successfully created, continue working on the original project.**

---

# PHASE 2 — DOCUMENT THE COMPLETE ORIGINAL GAME IDEA

Create:

`GAME_DESIGN_AND_REMAINING_WORK.md`

This document must explain the original creative vision, gameplay, technical requirements, implemented features, and missing features.

The next AI must understand exactly what this project is supposed to become.

## 2.1 Original game concept

**THE LAST ERA** is an immersive, cinematic prehistoric survival and exploration game.

The player wakes up inside an abandoned research camp located in a mysterious prehistoric forest.

The research team has disappeared.

The environment contains evidence of previous events, abandoned equipment, footprints, dangerous creatures, and fragments of a forgotten research mission.

The player must:

- Explore the connected prehistoric world.
- Investigate environmental evidence.
- Discover what happened to the previous researchers.
- Scan and identify prehistoric creatures.
- Collect research data.
- Find equipment and supplies.
- Survive dangerous encounters.
- Restore emergency communication.
- Activate the rescue beacon.
- Survive the final extraction sequence.
- Reach the ending.

The experience should feel:
- Cinematic.
- Immersive.
- Atmospheric.
- Mysterious.
- Dangerous.
- Exploratory.
- Interactive.
- Emotionally engaging.

This is NOT:
- A static dinosaur museum.
- A dinosaur showcase.
- A basic walking simulator.
- A collection of disconnected levels.
- A menu with multiple unrelated stories.

It must be ONE continuous connected prehistoric world with a meaningful gameplay progression and an actual ending.

## 2.2 Creative direction

Maintain a cinematic field-research aesthetic.

Visual direction:
- Dense prehistoric vegetation.
- Atmospheric fog.
- Natural lighting.
- Forest shadows.
- Abandoned research equipment.
- Research tents and field stations.
- Ancient environmental clues.
- Realistic environmental scale.
- Strong visual storytelling.

Interface direction:
- Field-journal aesthetic.
- Serif headings.
- Monospace scientific data.
- Muted moss-green and bone-colored palette.
- Immersive scanner interfaces.
- Minimal but informative HUD.
- Diegetic world-space interactions where appropriate.

Do not turn the game into a generic dashboard or ordinary FPS interface.

---

# PHASE 3 — TWO EQUALLY IMPORTANT GAME MODES

Both modes are mandatory.

They must share the same world, mission state, creatures, research progression, collected evidence, and ending.

## 3.1 Desktop mode

Target:
- Windows PC.
- Standard browser.
- Keyboard and mouse.
- Local development through Vite.

Required functionality:
- First-person movement.
- Mouse camera control.
- Object interaction.
- Sprinting.
- Scanning.
- Weapon handling.
- Creature encounters.
- Inventory.
- Research database.
- Mission progression.
- Extraction ending.

The game must run locally without requiring hosting or a purchased domain.

## 3.2 WebXR VR mode

Target:
- Real WebXR-compatible headset.
- Head tracking.
- Motion controllers.
- VR locomotion.
- Teleportation.
- Snap turning.
- VR interactions.
- VR-compatible scanner.
- VR-compatible weapon handling.
- Wrist-mounted interfaces.
- World-space messages and identification panels.

VR must be real WebXR functionality, not a fake VR button or simulated headset view.

Use secure-origin requirements correctly.

If testing without a physical headset is impossible, document that limitation honestly and verify everything that can be verified programmatically.

Do not claim that physical VR works unless it has actually been tested.

## 3.3 Shared gameplay

Desktop and VR must use the same gameplay logic.

Avoid creating two separate versions of the game.

---

# PHASE 4 — COMPLETE GAMEPLAY DESIGN

Document and inspect every system below.

For each one, identify its actual implementation status and remaining work.

## 4.1 Living prehistoric ecosystem

Creatures must feel like living animals.

They must react to:
- Player visibility.
- Player noise.
- Player proximity.
- Environmental obstacles.
- Other creatures where supported.

Required creatures:

**T-Rex**
- Patrol.
- Detect the player.
- Stalk.
- Chase.
- Attack.
- Roar.
- Search after losing the player.

**Tarbosaurus**
- Separate predator encounter.
- Distinct behavior from the T-Rex.

**Kentrosaurus**
- Defensive herbivore.
- Grazing.
- Reacting to danger.
- Defending itself when threatened.

**Mammoth**
- Large roaming herbivore.
- Natural movement.
- Environmental presence.

**Ice Age Big Cat**
- Stealth predator.
- Stalking behavior.
- Vegetation-based concealment.
- Player-awareness behavior.

**Pterodactyl**
- Overhead flying.
- Looping movement.
- Occasional close flyovers.

**Archaeopteryx**
- Smaller ambient flying wildlife.

Use the actual supplied models and animation clips wherever available.

Do not replace the supplied creatures with generic geometric placeholders unless an asset genuinely fails to load, and clearly document the fallback.

## 4.2 Echoes of the Past

This is a core gameplay mechanic.

The player uses the scanner to reconstruct fragments of previous events.

Possible evidence:
- Footprints.
- Broken branches.
- Damaged equipment.
- Directional clues.
- Environmental disturbances.
- Previous research activity.
- Translucent prehistoric creature silhouettes.

The player should discover clues and reconstruct what happened before arriving.

Echoes must be meaningful interactions, not just decorative particles.

Document:
- What is implemented.
- How the player activates an echo.
- How evidence is displayed.
- Whether audio and animation are connected.
- What remains unfinished.

## 4.3 Diegetic creature identification

When the player approaches and looks at a creature, a subtle in-world identification interface appears near that creature.

It should be visually connected to the animal through a marker or line.

Initial information:
- Preliminary identification.
- Distance.
- Threat indication.

After scanning:
- Species.
- Diet.
- Habitat.
- Behavior.
- Threat level.
- Scientific facts.
- Research status.

The system must:
- React to the player's focus.
- Fade smoothly.
- Avoid blocking the view.
- Work in Desktop.
- Work in VR.
- Store discoveries in the research database.

It must not simply be a permanent camera-fixed label.

## 4.4 Survival systems

Required:
- Health.
- Stamina.
- Sprinting.
- Damage.
- Medkits.
- Ammunition.
- Batteries.
- Flares.
- Inventory.
- Death/game-over state.
- Survival feedback.

## 4.5 Research camp and equipment

The research camp should contain meaningful interactive objects.

Examples:
- Radio.
- Research notes.
- Map.
- Scanner.
- Medical supplies.
- Batteries.
- Flashlight.
- Flares.
- Ammunition.
- Research equipment.
- Supply caches.

The player should have a reason to explore the camp.

## 4.6 Revolver system

Use the supplied revolver model.

Required:
- Aiming.
- Shooting.
- Reloading.
- Ammunition management.
- Audio feedback.
- Hit reactions where supported.
- Desktop input.
- VR controller interaction.

## 4.7 Dynamic extraction

The final sequence must create tension.

The player:
1. Restores communication.
2. Activates the extraction beacon.
3. Triggers a rescue sequence.
4. Survives the final danger.
5. Reaches the extraction area.
6. Completes the ending.

The game must have a genuine completed state, not an unfinished objective marker.

---

# PHASE 5 — ORIGINAL MISSION STRUCTURE

Preserve the following intended mission progression.

### MISSION 1 — WAKE UP
- Explore the abandoned research camp.
- Read notes.
- Discover the broken radio.
- Collect the scanner.
- Collect essential equipment.

### MISSION 2 — INVESTIGATE
- Follow footprints.
- Investigate environmental evidence.
- Scan creatures.
- Discover traces of the previous research team.

### MISSION 3 — SURVIVE
- Encounter the T-Rex.
- Hide and use terrain.
- Use flares and supplies strategically.
- Survive the predator encounter.

### MISSION 4 — RESTORE COMMUNICATION
- Find three signal components.
- Repair the communication system.
- Restore the emergency signal.

### MISSION 5 — EXTRACTION
- Activate the rescue beacon.
- Survive the final encounter.
- Reach the extraction area.
- Trigger the final ending.

If the current implementation differs, document the difference and preserve the original intention.

---

# PHASE 6 — ORIGINAL ASSET INVENTORY

Inspect the supplied original asset archive.

Do not assume an asset is integrated just because it exists in the folder.

Creature models:
- trex_jw.glb
- tarbosaurus.glb
- ice_age_big_cat.glb
- kentrosaurus_by_dinoraul.glb
- mammoth (2).glb
- animated_flying_pteradactal_dinosaur_loop.glb
- archaeopteryx_by_dinoraul.glb

Weapon:
- low_poly_revolver_.357_magnum_game_ready_2.glb

Environment:
- forrest_ground_01_1k.glb
- fern_02_1k.glb
- rock_moss_set_01_1k.glb

Audio:
- 1 Minute Of Tropical Rainforest - Soundscapes & Audio Spheres by SpheresUnlimited.mp3
- Gun Reload And Fire - Sound Effect (HD).mp3
- T.REX ROAR - Sound Design - Pierre Mendola.mp3

Also inspect all related textures, maps, and supporting assets.

For every asset document:

1. Is the file present?
2. Is it loaded by the code?
3. Is it visible in the game?
4. Is it animated?
5. Is it correctly scaled and oriented?
6. Has it been tested in the actual scene?

Preserve all original asset credits and licensing information.

Do not silently remove assets or change their licensing information.

---

# PHASE 7 — EXACT CURRENT IMPLEMENTATION AUDIT

Create a detailed implementation checklist based on the ACTUAL CODEBASE.

For every feature, use one of these statuses:

- COMPLETE AND TESTED.
- IMPLEMENTED BUT NOT TESTED.
- PARTIALLY IMPLEMENTED.
- NOT IMPLEMENTED.
- BROKEN / NEEDS FIXING.

Inspect the actual source files before assigning a status.

Include:
- Exact file names.
- Relevant modules.
- Dependencies.
- Connections to other systems.
- Missing integration points.
- Known errors.

Do not calculate completion based on the number of files or lines of code.

Do not claim a system is complete just because its module was written.

A system is complete only when its required behavior is integrated and verified.

---

# PHASE 8 — COMPLETE REMAINING-WORK REPORT

Create:

`REMAINING_WORK_CHECKLIST.md`

This must be one of the most detailed documents in the handoff package.

For EVERY unfinished feature, explain:

1. What the feature is supposed to do.
2. What currently exists.
3. What is missing.
4. Why it is not complete.
5. Which exact files need modification.
6. Which systems it depends on.
7. What the next AI must implement.
8. How the next AI should test it.
9. What counts as completion.

Organize the tasks into three priorities.

## CRITICAL — Required for a playable submission

Examples:
- Startup and loading.
- Main game loop.
- Player movement.
- World rendering.
- Creature loading.
- Creature AI.
- Interaction system.
- Scanner.
- Mission progression.
- Survival loop.
- Extraction ending.
- Desktop controls.
- Build process.

## IMPORTANT — Required for the intended experience

Examples:
- Echoes of the Past.
- Diegetic identification.
- Research database.
- Complete creature behaviors.
- VR wrist device.
- VR controller interactions.
- VR locomotion.
- Environmental audio.
- Interactive camp props.

## OPTIONAL — Polish

Examples:
- Extra visual effects.
- Advanced environmental details.
- Additional animations.
- Extra sound variations.
- UI refinements.
- Performance improvements beyond required stability.

Do not omit missing requirements.

---

# PHASE 9 — TECHNICAL PROJECT HANDOFF

Create:

`HANDOFF_FOR_NEXT_AI.md`

Include:

1. Complete folder structure.
2. Project architecture.
3. Entry points.
4. Module dependencies.
5. Game initialization flow.
6. Rendering setup.
7. Asset-loading architecture.
8. State management.
9. Input handling.
10. Desktop architecture.
11. WebXR architecture.
12. UI architecture.
13. Creature AI architecture.
14. Mission architecture.
15. Scanner architecture.
16. Echoes architecture.
17. Extraction architecture.
18. Audio architecture.
19. Persistence/save system.
20. Known bugs.
21. Current debugging results.
22. Required environment and dependencies.
23. Commands to run and build.
24. Exact files the next AI should inspect first.

Include actual filenames and paths.

Do not use vague descriptions such as "the scanner module" without specifying its real file location.

---

# PHASE 10 — NEXT AI CONTINUATION PROMPT

Create:

`NEXT_AI_CONTINUATION_PROMPT.md`

Write a complete prompt that can be copied and pasted into another AI coding agent.

The next AI must be instructed to:

1. Read README.md.
2. Read GAME_DESIGN_AND_REMAINING_WORK.md.
3. Read HANDOFF_FOR_NEXT_AI.md.
4. Read CURRENT_PROGRESS_REPORT.md.
5. Read REMAINING_WORK_CHECKLIST.md.
6. Inspect the actual source code.
7. Inspect the supplied assets.
8. Run the current project before making major changes.
9. Continue from the exact saved state.
10. Never restart the project from scratch.
11. Preserve all working systems.
12. Avoid unnecessary rewrites.
13. Prioritize critical missing features.
14. Integrate the existing modules.
15. Run the game in Chromium.
16. Fix runtime errors.
17. Verify Desktop functionality.
18. Verify WebXR functionality as far as the available environment allows.
19. Complete the gameplay loop.
20. Verify the extraction ending.
21. Create a final stable build.
22. Report any remaining limitations honestly.

The next AI must NOT ask the user to explain the original game concept again.

All creative direction and technical requirements must already be documented.

---

# PHASE 11 — VERIFY THE BACKUP AND HANDOFF

Before reporting completion:

- Confirm the current-state project folder exists.
- Confirm the current-state ZIP exists.
- Confirm all documentation files exist.
- Confirm the ZIP is readable.
- Confirm the latest source files are included.
- Confirm all required assets are included.
- Confirm the next AI prompt is included.
- Confirm the backup does not accidentally contain only empty folders or outdated code.

Do not waste time attempting to make incomplete code look finished.

The purpose is to preserve the actual state.

---

# PHASE 12 — RESUME DEVELOPMENT AFTER BACKUP

Once the backup is safely created, continue developing the ORIGINAL PROJECT.

Do not stop after creating the handoff.

Follow this order:

1. Finish the existing Game.js and main.js integration.
2. Complete the HTML and CSS.
3. Fix startup and loading errors.
4. Launch the game in Chromium.
5. Verify player movement and world rendering.
6. Verify actual creature models and animations.
7. Verify creature AI and detection.
8. Verify object interaction.
9. Verify scanner and identification.
10. Verify Echoes of the Past.
11. Verify inventory and survival.
12. Verify weapon behavior.
13. Verify mission progression.
14. Verify radio repair and signal transmission.
15. Verify extraction and ending.
16. Verify Desktop controls.
17. Verify WebXR/VR controls and interactions.
18. Fix critical bugs.
19. Run build and verification.
20. Prepare final delivery.

Do not add optional features before the core gameplay works.

Do not spend excessive time polishing a system that is not functional.

---

# PHASE 13 — FINAL PROJECT DELIVERY

When the project is ready, create:

`THE_LAST_ERA_FINAL.zip`

Include:
- Full project source.
- All required original assets.
- All required textures.
- Audio.
- Configuration.
- package.json.
- README.
- Credits and licenses.
- Desktop launch script.
- Build scripts.
- Verification scripts.
- Technical documentation.

The project should support:

`npm install`

`npm run dev`

`npm run dev:desktop`

`npm run build`

`npm run verify`

Only report successful commands if you actually executed and verified them.

Desktop must be runnable locally.

Document the HTTPS/secure-origin requirement for WebXR accurately.

---

# PHASE 14 — FINAL REPORT TO THE USER

At the end, provide a clear report with:

### Backup
- Current backup folder path.
- Current ZIP path.
- ZIP verification result.

### Development
- Estimated completion percentage.
- Fully implemented systems.
- Partially implemented systems.
- Missing systems.
- Known bugs.

### Testing
- Desktop test result.
- Chromium test result.
- VR test result.
- Physical headset test result, if performed.
- Build and verification result.

### Handoff
- Location of every handoff document.
- The exact first task for the next AI.
- Any required additional files.

### Final delivery
- Final project folder.
- Final ZIP path, if available.

Be completely honest.

Never invent a test result.

Never claim that VR was tested on a physical headset if it was not.

Never claim that the game is complete merely because the source code exists.

---

# NON-NEGOTIABLE RULES

1. CREATE THE CURRENT-STATE BACKUP FIRST.
2. DO NOT WAIT FOR COMPLETION TO BACK UP THE PROJECT.
3. PRESERVE ALL CURRENT WORK.
4. DO NOT START FROM SCRATCH.
5. DO NOT DELETE UNFINISHED CODE.
6. DOCUMENT THE ORIGINAL GAME IDEA IN DETAIL.
7. DOCUMENT EVERY FEATURE THAT IS STILL MISSING.
8. GIVE THE NEXT AI EXACT FILE PATHS AND NEXT ACTIONS.
9. DISTINGUISH IMPLEMENTATION FROM TESTED FUNCTIONALITY.
10. PRESERVE ORIGINAL ASSETS AND LICENSE INFORMATION.
11. DESKTOP AND VR ARE BOTH REQUIRED.
12. PRIORITIZE PLAYABLE GAMEPLAY OVER OPTIONAL POLISH.
13. SAVE CHANGES FREQUENTLY.
14. KEEP THE BACKUP SEPARATE FROM THE ORIGINAL WORKING PROJECT.
15. DO NOT WAIT FOR MY PERMISSION TO CREATE THE BACKUP.

**DEADLINE: TODAY AT 7:00 PM.**

My highest priority is to have the latest project files safely preserved and transferable to another AI agent, even if the game is still incomplete.

Create the backup immediately, verify it, document the exact remaining work, and then continue development.

START NOW.