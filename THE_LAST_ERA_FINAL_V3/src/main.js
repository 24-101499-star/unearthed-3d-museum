import * as THREE from 'three';
import { Game } from './game/Game.js';
import { quality } from './core/Quality.js';

window.__LAST_ERA_STARTED__ = true;   // tells the start-up watchdog in index.html that the code is running

const renderer = new THREE.WebGLRenderer({ antialias: quality().antialias, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, quality().pixelRatio));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.xr.enabled = true;
renderer.xr.setFramebufferScaleFactor(quality().xrScale);   // lighter VR render target on low quality
renderer.xr.setFoveation(1);
renderer.shadowMap.enabled = false;   // Game enables it only if the Shadows setting is on
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.getElementById('scene-container').appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.05, quality().viewDistance);

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

const game = new Game({ renderer, scene, camera });
const clock = new THREE.Clock();
renderer.setAnimationLoop(() => game.tick(clock.getDelta()));

game.boot().catch((err) => {
  // Never leave the player on a silent loading screen: show what failed and how to retry.
  console.error('[boot] failed', err);
  game.ui.showFatal('The expedition could not start', `${err?.message ?? err}\n\nOpen the browser console for the full stack trace. Retry reloads the page.`);
});
