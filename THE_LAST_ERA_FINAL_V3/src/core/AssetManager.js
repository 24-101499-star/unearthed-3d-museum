import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { EXRLoader } from 'three/examples/jsm/loaders/EXRLoader.js';

/**
 * Single entry point for every file read from /public.
 *
 * Two rules stop the game from ever sitting at "Loading assets… 0%" again:
 *
 *  1. Optional assets go through optional*() / attempt(). A failure is recorded
 *     (label + message) and the caller receives null, so it can use a fallback.
 *     A bad texture or sound can never reject boot().
 *
 *  2. three.js calls itemError() for a failed item but never itemEnd(), so its
 *     LoadingManager would never finish. We close the item ourselves so the
 *     progress count still reaches the total.
 */
export class AssetManager {
  constructor({ onProgress = null } = {}) {
    this.failures = [];
    this.manager = new THREE.LoadingManager();
    this.manager.onProgress = (url, loaded, total) => {
      if (onProgress) onProgress(total > 0 ? loaded / total : 0, url);
    };
    this.manager.itemError = (url) => this.manager.itemEnd(url);

    this.dracoLoader = new DRACOLoader(this.manager);
    this.dracoLoader.setDecoderPath('./draco/');
    this.gltfLoader = new GLTFLoader(this.manager);
    this.gltfLoader.setDRACOLoader(this.dracoLoader);
    this.textureLoader = new THREE.TextureLoader(this.manager);
    this.exrLoader = new EXRLoader(this.manager);
    this.audioLoader = new THREE.AudioLoader(this.manager);

    this._cache = new Map();
  }

  _cached(key, factory) {
    if (!this._cache.has(key)) {
      const promise = factory();
      this._cache.set(key, promise);
      // Forget failures so a Retry can request the file again.
      promise.catch(() => this._cache.delete(key));
    }
    return this._cache.get(key);
  }

  loadModel(url) {
    return this._cached('model:' + url, () => new Promise((resolve, reject) => {
      this.gltfLoader.load(url, resolve, undefined, (err) => reject(asError(err, url)));
    }));
  }

  loadTexture(url, { srgb = false, repeat = null, anisotropy = 4 } = {}) {
    return new Promise((resolve, reject) => {
      this.textureLoader.load(url, (tex) => {
        if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
        if (repeat) {
          tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
          tex.repeat.set(repeat[0], repeat[1]);
        }
        tex.anisotropy = anisotropy;
        resolve(tex);
      }, undefined, (err) => reject(asError(err, url)));
    });
  }

  /** Linear-data EXR (normal / roughness). Note: three r170 cannot decode
   *  single-channel DWAA EXR files; those are shipped as PNG instead. */
  loadEXR(url, { repeat = null } = {}) {
    return new Promise((resolve, reject) => {
      this.exrLoader.load(url, (tex) => {
        if (repeat) {
          tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
          tex.repeat.set(repeat[0], repeat[1]);
        }
        resolve(tex);
      }, undefined, (err) => reject(asError(err, url)));
    });
  }

  loadAudio(url) {
    return this._cached('audio:' + url, () => new Promise((resolve, reject) => {
      this.audioLoader.load(url, resolve, undefined, (err) => reject(asError(err, url)));
    }));
  }

  /** Resolves to the loaded value, or to `fallback` after recording the failure. */
  async attempt(label, promise, fallback = null) {
    try {
      return await promise;
    } catch (err) {
      this.failures.push({ label, message: err.message });
      console.warn(`[assets] ${label} failed: ${err.message}. Using a fallback.`);
      return fallback;
    }
  }

  optionalModel(label, url) { return this.attempt(label, this.loadModel(url)); }
  optionalTexture(label, url, opts) { return this.attempt(label, this.loadTexture(url, opts)); }
  optionalEXR(label, url, opts) { return this.attempt(label, this.loadEXR(url, opts)); }
  optionalAudio(label, url) { return this.attempt(label, this.loadAudio(url)); }
}

function asError(err, url) {
  const detail = (err && (err.message || err.type)) || 'unknown error';
  return new Error(`${url} (${detail})`);
}
