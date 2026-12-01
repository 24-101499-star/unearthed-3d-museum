import * as THREE from 'three';

/** Owns the AudioListener (attached to the camera) and every sound in the game.
 *  All methods are null-safe: a missing buffer simply produces no sound. */
export class AudioManager {
  constructor(camera) {
    this.listener = new THREE.AudioListener();
    camera.add(this.listener);
    this.ambient = null;
  }

  get context() { return this.listener.context; }
  get running() { return this.listener.context.state === 'running'; }

  setMasterVolume(v) { this.listener.setMasterVolume(v); }

  /** Must run inside a real user gesture. Returns true once the context runs. */
  async unlock() {
    const ctx = this.listener.context;
    if (ctx.state === 'suspended') {
      try { await ctx.resume(); } catch (e) { console.warn('[audio] resume failed', e); }
    }
    return ctx.state === 'running';
  }

  playAmbient(buffer, volume = 0.35) {
    if (!buffer) return null;
    if (this.ambient) this.ambient.stop();
    const audio = new THREE.Audio(this.listener);
    audio.setBuffer(buffer);
    audio.setLoop(true);
    audio.setVolume(volume);
    audio.play();
    this.ambient = audio;
    return audio;
  }

  playOneShot(buffer, { volume = 1, rate = 1 } = {}) {
    if (!buffer) return null;
    const audio = new THREE.Audio(this.listener);
    audio.setBuffer(buffer);
    audio.setVolume(volume);
    audio.setPlaybackRate(rate);
    audio.play();
    return audio;
  }

  /** A looping or one-shot 3D sound attached to a world object. */
  attachPositional(object3D, buffer, { loop = false, volume = 1, refDistance = 6 } = {}) {
    if (!buffer) return null;
    const audio = new THREE.PositionalAudio(this.listener);
    audio.setBuffer(buffer);
    audio.setLoop(loop);
    audio.setVolume(volume);
    audio.setRefDistance(refDistance);
    object3D.add(audio);
    return audio;
  }

  /** Fire-and-forget 3D sound at a world position. Cleans up its anchor. */
  playAt(scene, position, buffer, { volume = 1, refDistance = 8, rate = 1 } = {}) {
    if (!buffer) return null;
    const anchor = new THREE.Object3D();
    anchor.position.copy(position);
    scene.add(anchor);
    const audio = this.attachPositional(anchor, buffer, { volume, refDistance });
    audio.setPlaybackRate(rate);
    audio.play();
    setTimeout(() => scene.remove(anchor), ((buffer.duration / rate) + 0.5) * 1000);
    return audio;
  }

  /** Copies a time range out of a decoded buffer (used to split one clip into
   *  its fire and reload sounds). */
  slice(buffer, startSec, endSec) {
    if (!buffer) return null;
    const sr = buffer.sampleRate;
    const s0 = Math.max(0, Math.floor(startSec * sr));
    const s1 = Math.min(buffer.length, Math.floor(endSec * sr));
    const out = this.context.createBuffer(buffer.numberOfChannels, Math.max(1, s1 - s0), sr);
    for (let c = 0; c < buffer.numberOfChannels; c++) {
      out.copyToChannel(buffer.getChannelData(c).subarray(s0, s1), c);
    }
    return out;
  }

  /** Procedural radio static. Needs no asset, so it always works. */
  playStatic(duration = 1.2, volume = 0.18) {
    const ctx = this.context;
    const len = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.min(1, i / 2000, (len - i) / 3000);
      data[i] = (Math.random() * 2 - 1) * env * (0.55 + 0.45 * Math.sin(i / 700));
    }
    return this.playOneShot(buffer, { volume });
  }
}
