import { SPECIES, SPECIES_ORDER, ANOMALY_NOTE } from '../game/Species.js';
import { MISSIONS } from '../game/Missions.js';
import { settings } from '../core/Settings.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const RING = 2 * Math.PI * 28;

export const DESKTOP_CONTROLS = [
  ['W A S D', 'Move'],
  ['Mouse', 'Look'],
  ['Shift', 'Sprint (uses stamina)'],
  ['Ctrl', 'Sneak: slower and quieter'],
  ['E', 'Interact with the highlighted object'],
  ['Q or 1', 'Equip the field scanner'],
  ['2', 'Equip the revolver'],
  ['Left mouse', 'Hold to scan (scanner) · fire (revolver)'],
  ['Right mouse', 'Aim (tighter revolver spread)'],
  ['R', 'Reload'],
  ['F', 'Light a flare (draws predators toward it)'],
  ['L', 'Flashlight on/off (uses battery)'],
  ['H', 'Use a medkit'],
  ['I', 'Inventory'],
  ['M', 'Map'],
  ['Tab', 'Objectives'],
  ['Esc', 'Pause'],
];

export const VR_CONTROLS = [
  ['Left trigger (hold)', 'Scan what your left controller points at'],
  ['Right trigger (aim, release)', 'Teleport along the arc'],
  ['Right thumbstick left or right', 'Snap turn'],
  ['Grip (either hand)', 'Interact with the object in front of that hand'],
  ['Right A', 'Fire the revolver'],
  ['Right B', 'Reload'],
  ['Left X', 'Use a medkit'],
  ['Left Y', 'Light a flare'],
  ['Left thumbstick forward', 'Flashlight on/off (light follows the left controller)'],
  ['Left thumbstick press', 'Cycle the wrist device pages'],
  ['Right thumbstick press', 'Pause menu (point with the right controller, trigger to choose)'],
];

/**
 * DOM layer: loading, title, HUD, field panels (non-blocking), and overlays
 * (blocking menus). Gameplay decides what is shown; this class only renders.
 */
export class UI {
  constructor() {
    this.onAction = () => {};
    this.onSetting = () => {};
    this.worldToast = null;   // set in VR: toasts appear as world-space panels
    this.xr = false;
    this._overlayBind = null;
    this._timers = {};

    document.querySelectorAll('[data-action]').forEach((el) => {
      el.addEventListener('click', () => this.onAction(el.dataset.action));
    });
    $('overlay-close').addEventListener('click', () => this.onAction('overlay-close'));
    $('field-close').addEventListener('click', () => this.onAction('field-close'));
    $('audio-gate-btn').addEventListener('click', () => this.onAction('audio'));
  }

  // -------------------------------------------------------------- loading
  setLoadingProgress(fraction, url) {
    const pct = Math.round(Math.min(1, Math.max(0, fraction)) * 100);
    $('progress-bar').style.width = `${pct}%`;
    const name = url ? ` — ${String(url).split('/').pop()}` : '';
    $('progress-label').textContent = `Loading assets… ${pct}%${name}`;
  }

  setLoadingStage(text) {
    $('loading-stage').textContent = text;
  }

  showFatal(title, details) {
    $('loading-screen').classList.add('hidden');
    $('title-screen').classList.add('hidden');
    $('fatal-title').textContent = title;
    $('fatal-details').textContent = details;
    $('fatal-screen').classList.remove('hidden');
  }

  // ---------------------------------------------------------------- title
  showTitle({ note = '', continueAvailable = false } = {}) {
    $('loading-screen').classList.add('hidden');
    $('title-screen').classList.remove('hidden');
    $('title-note').textContent = note;
    $('btn-continue').disabled = !continueAvailable;
  }

  hideTitle() {
    $('title-screen').classList.add('hidden');
  }

  setHudVisible(visible) {
    $('hud').classList.toggle('hidden', !visible);
  }

  setXR(active) {
    this.xr = active;
    document.body.classList.toggle('xr', active);
  }

  setAudioGate(visible) {
    $('audio-gate').classList.toggle('hidden', !visible);
  }

  // ------------------------------------------------------------------ HUD
  setObjective({ kicker, text }) {
    $('objective-kicker').textContent = kicker;
    $('objective-text').textContent = text;
  }

  setVitals(health, maxHealth, stamina, maxStamina) {
    const hp = Math.max(0, health / maxHealth);
    $('health-fill').style.width = `${hp * 100}%`;
    $('health-fill').classList.toggle('low', hp < 0.3);
    $('health-text').textContent = `${Math.ceil(health)}`;
    $('stamina-fill').style.width = `${Math.max(0, stamina / maxStamina) * 100}%`;
  }

  setTool(name, detail) {
    $('tool-name').textContent = name;
    $('tool-detail').textContent = detail;
  }

  setCounts(medkits, flares, light = '—') {
    $('medkit-count').textContent = String(medkits);
    $('flare-count').textContent = String(flares);
    $('light-count').textContent = light;
  }

  setPrompt(text) {
    const el = $('interact-prompt');
    if (!text) return el.classList.add('hidden');
    el.innerHTML = `<kbd>E</kbd> ${esc(text)}`;
    el.classList.remove('hidden');
  }

  showNote(text, seconds = 9) {
    const el = $('note-display');
    el.textContent = text;
    el.classList.remove('hidden', 'fade');
    clearTimeout(this._timers.note);
    this._timers.note = setTimeout(() => {
      el.classList.add('fade');
      setTimeout(() => el.classList.add('hidden'), 500);
    }, seconds * 1000);
  }

  /** Arrow pointing to the current objective, relative to where the player looks. */
  setPointer(angleRad, metres) {
    const el = $('objective-pointer');
    if (angleRad === null) return el.classList.add('hidden');
    el.classList.remove('hidden');
    $('pointer-arrow').style.transform = `rotate(${angleRad}rad)`;
    $('pointer-dist').textContent = metres < 4 ? 'here' : `${Math.round(metres)} m`;
  }

  howToHtml() {
    return `<div class="howto">
      <p class="lede">The research team vanished. Find out what happened, learn what lives in this forest, and call a rescue.</p>
      <h3>How a mission works</h3>
      <ol>
        <li><b>Follow the objective</b> (top left) and the <b>gold arrow</b> (top centre). It points to where you need to go and shows the distance.</li>
        <li>Walk up to glowing or marked things. When a prompt like <kbd>E</kbd> <i>Take the scanner</i> appears, press <b>E</b>.</li>
        <li><b>Scan</b>: press <b>Q</b> to hold the scanner, look at footprints, evidence or an animal and <b>hold the left mouse button</b> until the ring fills. Footprints and evidence replay an <i>Echo</i>: a ghost of what happened there.</li>
        <li>Animals show an <b>information panel</b> in front of you when you look at them. Keep scanning to unlock their full profile.</li>
        <li><b>Stay alive</b>: predators hear you sprint and shoot. Hold <b>Ctrl</b> to sneak, hide behind trees and rocks, throw a <b>flare (F)</b> to lure them away. The revolver only scares animals off.</li>
      </ol>
      <h3>Controls</h3>
      <div class="two">
        <table class="keys"><tbody>
          <tr><th>W A S D · Mouse</th><td>Move · look</td></tr>
          <tr><th>Shift · Ctrl</th><td>Sprint · sneak</td></tr>
          <tr><th>E</th><td>Use / pick up</td></tr>
          <tr><th>Q (or 1)</th><td>Scanner</td></tr>
          <tr><th>Hold left mouse</th><td>Scan · fire</td></tr>
          <tr><th>2 · R</th><td>Revolver · reload</td></tr>
        </tbody></table>
        <table class="keys"><tbody>
          <tr><th>L</th><td>Flashlight</td></tr>
          <tr><th>F · H</th><td>Flare · medkit</td></tr>
          <tr><th>M</th><td>Map</td></tr>
          <tr><th>I · Tab</th><td>Inventory · objectives</td></tr>
          <tr><th>Esc</th><td>Pause (saves)</td></tr>
          <tr><th>Click the view</th><td>Capture the mouse again</td></tr>
        </tbody></table>
      </div>
      <h3>First steps</h3>
      <p>Walk into the tent ahead. Read the log on the table (E), take the revolver and the flashlight from the table, take the scanner from the crate outside, then check the radio.</p>
      <p class="muted">Game slow? Settings → Graphics quality: Low, Shadows off. The game also lowers its resolution by itself when needed.</p>
    </div>`;
  }

  /** Sharp HTML identification panel beside the animal (desktop). `at` is the
   *  animal's position on screen as fractions (0..1). null hides it. */
  setIdPanel(data, at) {
    const panel = $('id-panel'), link = $('id-link'), dot = $('id-dot');
    if (!data || !at) { panel.classList.add('hidden'); link.classList.add('hidden'); dot.classList.add('hidden'); this._idKey = null; return; }
    const key = JSON.stringify(data);
    if (key !== this._idKey) {
      this._idKey = key;
      panel.querySelector('.id-head').textContent = data.header;
      panel.querySelector('.id-head').style.color = data.accent;
      panel.style.borderLeftColor = data.accent;
      panel.querySelector('.id-title').textContent = data.title;
      panel.querySelector('.id-rows').innerHTML = data.rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('');
    }
    panel.classList.remove('hidden'); link.classList.remove('hidden'); dot.classList.remove('hidden');
    const W = window.innerWidth, H = window.innerHeight;
    const ax = at.x * W, ay = at.y * H;
    const pw = panel.offsetWidth, ph = panel.offsetHeight;
    // Close to where the player is looking: right beside the crosshair (left of it
    // when the animal is on the right), large and readable, linked to the animal.
    const cx = W / 2, cy = H / 2;
    let px = ax >= cx ? cx - 40 - pw : cx + 40;
    px = Math.max(12, Math.min(W - pw - 12, px));
    const py = Math.max(60, Math.min(H - ph - 90, cy - ph / 2));
    panel.style.left = `${px}px`; panel.style.top = `${py}px`;
    dot.style.left = `${ax}px`; dot.style.top = `${ay}px`;
    const ex = px < ax ? px + pw : px, ey = py + Math.min(ph / 2, 30);
    const len = Math.hypot(ex - ax, ey - ay), ang = Math.atan2(ey - ay, ex - ax);
    link.style.left = `${ax}px`; link.style.top = `${ay}px`; link.style.width = `${len}px`; link.style.transform = `rotate(${ang}rad)`;
  }

  setTimer(text) {
    const el = $('mission-timer');
    if (!text) return el.classList.add('hidden');
    el.textContent = text;
    el.classList.remove('hidden');
  }

  setScanProgress(fraction, label) {
    const f = Math.max(0, Math.min(1, fraction));
    $('scan-arc').style.strokeDasharray = `${RING}`;
    $('scan-arc').style.strokeDashoffset = `${RING * (1 - f)}`;
    $('scan-ring').classList.toggle('active', f > 0);
    $('scan-label').textContent = f > 0 ? label : '';
  }

  hitMarker() {
    const el = $('crosshair');
    el.classList.add('hit');
    clearTimeout(this._timers.hit);
    this._timers.hit = setTimeout(() => el.classList.remove('hit'), 160);
  }

  damage(amount, source) {
    const el = $('damage-flash');
    el.classList.add('on');
    clearTimeout(this._timers.dmg);
    this._timers.dmg = setTimeout(() => el.classList.remove('on'), 380);
    const name = SPECIES[source]?.name ?? 'something in the ferns';
    this.toast(`Hit by ${name} (−${Math.round(amount)})`, 'danger', 3);
  }

  caption(text, seconds = 3) {
    const el = $('caption');
    el.textContent = text;
    el.classList.remove('hidden', 'fade');
    clearTimeout(this._timers.caption);
    this._timers.caption = setTimeout(() => {
      el.classList.add('fade');
      setTimeout(() => el.classList.add('hidden'), 500);
    }, seconds * 1000);
  }

  toast(text, kind = 'info', seconds = 3.2) {
    if (this.xr && this.worldToast) return this.worldToast(text, kind, seconds);
    const host = $('toasts');
    const el = document.createElement('div');
    el.className = `toast ${kind}`;
    el.textContent = text;
    host.appendChild(el);
    while (host.children.length > 4) host.firstElementChild.remove();
    setTimeout(() => {
      el.classList.add('out');
      setTimeout(() => el.remove(), 400);
    }, seconds * 1000);
  }

  // ----------------------------------------------------- field panels (non-blocking)
  openField({ title, html }) {
    $('field-title').textContent = title;
    $('field-body').innerHTML = html;
    $('field-panel').classList.remove('hidden');
  }

  closeField() {
    $('field-panel').classList.add('hidden');
  }

  fieldCanvas() {
    return document.getElementById('field-canvas');
  }

  // --------------------------------------------------- overlays (blocking)
  openOverlay({ title, html, actions = [], bind = null, closable = true }) {
    $('overlay-close').classList.toggle('hidden', !closable);
    $('overlay-title').textContent = title;
    $('overlay-body').innerHTML = html;
    const bar = $('overlay-actions');
    bar.innerHTML = '';
    for (const a of actions) {
      const b = document.createElement('button');
      b.className = `btn${a.primary ? ' primary' : ''}`;
      b.textContent = a.label;
      b.addEventListener('click', () => this.onAction(a.id));
      bar.appendChild(b);
    }
    this._overlayBind = bind;
    if (bind) bind($('overlay-body'));
    $('overlay').classList.remove('hidden');
    bar.querySelector('button')?.focus();
  }

  closeOverlay() {
    $('overlay').classList.add('hidden');
    this._overlayBind = null;
  }

  overlayOpen() {
    return !$('overlay').classList.contains('hidden');
  }

  // --------------------------------------------------------- content builders
  pauseHtml(state) {
    const m = MISSIONS[state.missionIndex];
    const open = m.objectives.find((o) => !state.hasObjective(o.id));
    return `
      <p class="kicker">Mission ${state.missionIndex + 1} of ${MISSIONS.length} · ${esc(m.title)}</p>
      <p class="lede">${esc(open ? open.text : 'Mission complete.')}</p>
      <p class="muted">Your progress is saved when you pause. Time is not counted while paused.</p>`;
  }

  researchHtml(state) {
    const entries = SPECIES_ORDER.map((id) => {
      const sp = SPECIES[id];
      const st = state.researchStatus(id);
      const badge = { undetected: 'Undetected', detected: 'Detected', partial: 'Partial', full: 'Full' }[st];
      let body;
      if (st === 'undetected') {
        body = '<p class="muted">Not yet observed.</p>';
      } else if (st === 'detected') {
        body = '<h3>Unidentified animal</h3><p class="muted">Hold the scanner on it to classify.</p>';
      } else if (st === 'partial') {
        body = `<h3>${esc(sp.name)}</h3>
          <dl><dt>Class</dt><dd>${esc(sp.kind)}</dd><dt>Period</dt><dd>${esc(sp.period)}</dd><dt>Threat</dt><dd>${esc(sp.threat)}</dd></dl>
          <p class="muted">Keep scanning for the full profile.</p>`;
      } else {
        body = `<h3>${esc(sp.name)}</h3>
          <dl><dt>Class</dt><dd>${esc(sp.kind)}</dd><dt>Period</dt><dd>${esc(sp.period)}</dd>
          <dt>Diet</dt><dd>${esc(sp.diet)}</dd><dt>Habitat</dt><dd>${esc(sp.habitat)}</dd>
          <dt>Behaviour</dt><dd>${esc(sp.behavior)}</dd><dt>Threat</dt><dd>${esc(sp.threat)}</dd>
          <dt>Fact</dt><dd>${esc(sp.fact)}</dd></dl>
          <p class="anomaly">${esc(ANOMALY_NOTE)}</p>`;
      }
      return `<article class="entry ${st}"><header><span class="badge">${badge}</span><span class="code">${sp ? esc(sp.code) : ''}</span></header>${body}</article>`;
    }).join('');
    const traces = Object.keys(state.clues).length
      ? `<p class="muted">Traces read: ${Object.keys(state.clues).length}. Echoes reconstructed: ${state.echoes}.</p>`
      : '<p class="muted">No traces read yet. Footprints can be scanned to reconstruct the animal that made them.</p>';
    return `${traces}<div class="entries">${entries}</div>`;
  }

  inventoryHtml(state) {
    const ammo = state.hasRevolver ? `${state.cylinder} of 6 loaded · ${state.reserve} spare` : 'Not found';
    const comps = [['station', 'Station'], ['cache', 'Southern cache'], ['ravine', 'Tarbosaurus ravine']]
      .map(([id, label]) => `<li class="${state.components.includes(id) ? 'got' : ''}">${label}: ${state.components.includes(id) ? 'recovered' : 'missing'}</li>`)
      .join('');
    return `
      <dl class="stats">
        <dt>Field scanner</dt><dd>${state.hasScanner ? 'Carried' : 'Not found'}</dd>
        <dt>Revolver (.357)</dt><dd>${esc(ammo)}</dd>
        <dt>Medkits</dt><dd>${state.medkits}</dd>
        <dt>Flares</dt><dd>${state.flares}</dd>
        <dt>Flashlight</dt><dd>${state.hasFlashlight ? `${Math.ceil(state.charge)}% charge` : 'Not found'}</dd>
        <dt>Spare batteries</dt><dd>${state.batteries}</dd>
        <dt>Echoes reconstructed</dt><dd>${state.echoes}</dd>
      </dl>
      <h3>Signal components</h3><ul class="checklist">${comps}</ul>`;
  }

  objectivesHtml(state) {
    return MISSIONS.map((m, i) => {
      const current = i === state.missionIndex;
      const items = m.objectives.map((o) => {
        const done = state.hasObjective(o.id);
        return `<li class="${done ? 'done' : ''}">${done ? '✓' : '○'} ${esc(o.text)}</li>`;
      }).join('');
      const status = i < state.missionIndex ? 'Complete' : current ? 'Current' : 'Locked';
      return `<section class="mission ${current ? 'current' : ''}"><header><h3>${i + 1}. ${esc(m.title)}</h3><span class="badge">${status}</span></header><ul class="checklist">${items}</ul></section>`;
    }).join('');
  }

  controlsHtml() {
    const rows = (list) => list.map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join('');
    return `<h3>Desktop</h3><table class="keys"><tbody>${rows(DESKTOP_CONTROLS)}</tbody></table>
      <h3>VR</h3><table class="keys"><tbody>${rows(VR_CONTROLS)}</tbody></table>
      <p class="muted">VR needs a WebXR-capable headset and a secure origin (localhost or https). See VR_SETUP.md.</p>`;
  }

  settingsHtml() {
    const vol = Math.round(settings.get('masterVolume') * 100);
    const sens = Math.round(settings.get('sensitivity') * 100);
    return `
      <div class="setting"><label for="set-volume">Master volume <output id="out-volume">${vol}%</output></label>
        <input id="set-volume" type="range" min="0" max="100" value="${vol}" data-setting="masterVolume"></div>
      <div class="setting"><label for="set-sens">Mouse sensitivity <output id="out-sens">${sens}%</output></label>
        <input id="set-sens" type="range" min="40" max="200" value="${sens}" data-setting="sensitivity"></div>
      <div class="setting"><label><input type="checkbox" data-setting="showLabels" ${settings.get('showLabels') ? 'checked' : ''}> Creature identification panels</label></div>
      <div class="setting"><label><input type="checkbox" data-setting="shadows" ${settings.get('shadows') ? 'checked' : ''}> Real-time shadows (costly; off by default)</label></div>
      <div class="setting"><label for="set-quality">Graphics quality</label>
        <select id="set-quality" data-setting="quality">
          ${['low', 'medium', 'high'].map((q) => `<option value="${q}" ${settings.get('quality') === q ? 'selected' : ''}>${q[0].toUpperCase() + q.slice(1)}${q === 'low' ? ' (smoothest)' : ''}</option>`).join('')}
        </select>
        <span class="muted">Applies after reloading the page. Resolution also adjusts itself while you play.</span></div>
      <p class="muted">Settings are saved in this browser.</p>`;
  }

  bindSettings(body) {
    body.querySelectorAll('[data-setting]').forEach((input) => {
      input.addEventListener(input.tagName === 'SELECT' ? 'change' : 'input', () => {
        const key = input.dataset.setting;
        let value;
        if (input.type === 'checkbox') value = input.checked;
        else if (input.tagName === 'SELECT') value = input.value;
        else if (key === 'masterVolume') value = Number(input.value) / 100;
        else if (key === 'sensitivity') value = Number(input.value) / 100;
        else value = Number(input.value);
        if (key === 'masterVolume') body.querySelector('#out-volume').textContent = `${input.value}%`;
        if (key === 'sensitivity') body.querySelector('#out-sens').textContent = `${input.value}%`;
        this.onSetting(key, value);
      });
    });
  }

  gameOverHtml(reason) {
    return `<p class="lede">${esc(reason)}</p>
      <p class="muted">The team’s radio is still transmitting from the camp. You will restart at camp with full health. Mission progress and research are kept.</p>`;
  }

  endingHtml(stats) {
    return `<p class="lede">The rescue team has you on board.</p>
      <dl class="stats">
        <dt>Time in the forest</dt><dd>${stats.time}</dd>
        <dt>Research entries completed</dt><dd>${stats.research} of ${SPECIES_ORDER.length}</dd>
        <dt>Echoes reconstructed</dt><dd>${stats.echoes}</dd>
        <dt>Creatures made to flee</dt><dd>${stats.scares}</dd>
        <dt>Signal components</dt><dd>${stats.components} of 3</dd>
      </dl>
      <p class="muted">You can keep exploring this forest, or return to the title screen.</p>`;
  }

  /** Helper for the HUD objective line. */
  static formatTime(seconds) {
    const s = Math.max(0, Math.ceil(seconds));
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  }
}

