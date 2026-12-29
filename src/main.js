/**
 * Aksharwadi BAPS Mandir — Bhavnagar 3D Replica v2
 * Wires GPU detection, Adaptive Quality Governor, Three.js / Babylon.js engines,
 * 5 photo-matched sky moods, 9 camera presets, audio bells, visitors toggle, and mobile joystick.
 */
import './style.css';
import { detectGpuCapabilities, AdaptiveQualityGovernor } from './gpu/gpuEngine.js';
import { ThreeTempleEngine } from './engines/threeEngine.js';
import { CAMERA_PRESETS } from './templeLayout.js';

const viewport = document.getElementById('viewport');
const overlay = document.getElementById('loading-overlay');
const loaderBar = document.getElementById('loader-bar');
const loaderStatus = document.getElementById('loader-status');
const gpuDot = document.getElementById('gpu-dot');
const gpuSummary = document.getElementById('gpu-summary');
const gpuDetail = document.getElementById('gpu-detail');
const apiDetail = document.getElementById('api-detail');
const viewToastTitle = document.getElementById('view-toast-title');
const viewToastHint = document.getElementById('view-toast-hint');
const cameraBar = document.getElementById('camera-bar');
const settingsToggle = document.getElementById('btn-settings-toggle');
const settingsPanel = document.getElementById('settings-panel');
const orbitToggle = document.getElementById('btn-orbit-toggle');
const audioToggle = document.getElementById('btn-audio-toggle');
const devoteesToggle = document.getElementById('btn-devotees-toggle');
const joystick = document.getElementById('mobile-joystick');
const joystickKnob = document.getElementById('joystick-knob');

let gpuInfo = null;
let governor = null;
let activeEngine = null;
let engineKind = 'three';
let currentMood = 'sunny';
let currentPresetId = 'drone';
let audioEnabled = false;
let devoteesVisible = false;
let lastHudTick = 0;

const MOOD_IDS = ['sunny', 'overcast', 'sunset', 'twilight', 'night'];

for (const preset of CAMERA_PRESETS) {
  const btn = document.createElement('button');
  btn.id = `btn-view-${preset.id}`;
  btn.type = 'button';
  btn.className = `cam-btn${preset.id === currentPresetId ? ' active' : ''}`;
  btn.textContent = preset.label;
  btn.title = preset.hint;
  btn.addEventListener('click', () => selectPreset(preset.id));
  cameraBar.appendChild(btn);
}

function setProgress(fraction, text) {
  loaderBar.style.width = `${Math.max(8, Math.round(fraction * 100))}%`;
  if (text) loaderStatus.textContent = text;
}

function selectPreset(id, instant = false) {
  const p = CAMERA_PRESETS.find((x) => x.id === id);
  if (!p) return;
  currentPresetId = id;
  document.querySelectorAll('.cam-btn').forEach((b) => b.classList.remove('active'));
  document.getElementById(`btn-view-${id}`)?.classList.add('active');
  viewToastTitle.textContent = p.label;
  viewToastHint.textContent = p.hint;
  orbitToggle.setAttribute('aria-pressed', 'false');
  activeEngine?.setCameraPreset(id, instant);
}

function selectMood(moodId) {
  currentMood = moodId;
  document.querySelectorAll('.mood-btn').forEach((b) => b.classList.remove('active'));
  document.getElementById(`btn-mood-${moodId}`)?.classList.add('active');
  const sunVal = document.getElementById('sun-val');
  if (sunVal) sunVal.textContent = 'Auto';
  activeEngine?.setSunElevationOverride?.(null);
  activeEngine?.setMood(moodId);
}

async function mountEngine(kind) {
  overlay.classList.remove('hidden');
  setProgress(0.1, kind === 'babylon' ? 'Loading Babylon.js 9 WebGPU engine…' : 'Initializing Three.js v3 engine…');

  try {
    if (activeEngine) {
      activeEngine.dispose();
      activeEngine = null;
    }
    viewport.innerHTML = '';

    let nextEngine;
    if (kind === 'babylon') {
      const { BabylonTempleEngine } = await import('./engines/babylonEngine.js');
      nextEngine = new BabylonTempleEngine(viewport, gpuInfo, governor);
    } else {
      nextEngine = new ThreeTempleEngine(viewport, gpuInfo, governor);
    }

    activeEngine = nextEngine;
    engineKind = kind;

    document.getElementById('btn-engine-three').classList.toggle('active', kind === 'three');
    document.getElementById('btn-engine-babylon').classList.toggle('active', kind === 'babylon');

    await activeEngine.load((p, msg) => setProgress(0.15 + p * 0.85, msg));
    if (activeEngine.mood !== currentMood) activeEngine.setMood(currentMood);
    activeEngine.setCameraPreset(currentPresetId, true);
    activeEngine.setDevoteesVisible?.(devoteesVisible);
    const windSlider = document.getElementById('slider-wind');
    if (windSlider) activeEngine.setWindMultiplier?.(Number(windSlider.value));
    const hwLabel = gpuInfo.isSoftware
      ? 'Software WebGL2 fallback'
      : gpuInfo.webgpuAvailable
        ? 'WebGPU adapter ready'
        : 'WebGL2 hardware path';
    apiDetail.textContent = `${activeEngine.getApiLabel()} · ${hwLabel}`;
    overlay.classList.add('hidden');
  } catch (err) {
    console.error(`Failed to mount ${kind} engine:`, err);
    apiDetail.textContent = `Could not load ${kind} (${err.message})`;
    if (kind === 'babylon' && !activeEngine) {
      await mountEngine('three');
      return;
    }
    if (activeEngine) {
      overlay.classList.add('hidden');
    } else {
      viewport.innerHTML = '';
      setProgress(1, `Error loading 3D scene: ${err.message}`);
    }
  }
}

function updateGpuHud() {
  if (!governor || !gpuInfo) return;
  gpuSummary.textContent = `${governor.preset.label} · ${governor.fps} FPS`;
  gpuDetail.textContent = `${gpuInfo.shortLabel} · ${gpuInfo.hardwareThreads} threads · Max tex ${gpuInfo.maxTextureSize}`;
}

function startLoop() {
  const tick = (now) => {
    requestAnimationFrame(tick);
    activeEngine?.update();
    if (now - lastHudTick > 500) {
      updateGpuHud();
      lastHudTick = now;
    }
  };
  requestAnimationFrame(tick);
}

// Controls
settingsToggle.addEventListener('click', () => {
  const open = settingsPanel.hasAttribute('hidden');
  if (open) settingsPanel.removeAttribute('hidden');
  else settingsPanel.setAttribute('hidden', '');
  settingsToggle.setAttribute('aria-expanded', String(open));
});

orbitToggle.addEventListener('click', () => {
  const next = orbitToggle.getAttribute('aria-pressed') !== 'true';
  orbitToggle.setAttribute('aria-pressed', String(next));
  activeEngine?.setAutoOrbit(next);
});

audioToggle.addEventListener('click', () => {
  audioEnabled = !audioEnabled;
  audioToggle.setAttribute('aria-pressed', String(audioEnabled));
  audioToggle.textContent = audioEnabled ? 'Bells On' : 'Bells Off';
  activeEngine?.setAudioMuted?.(!audioEnabled);
});

devoteesToggle.addEventListener('click', () => {
  devoteesVisible = !devoteesVisible;
  devoteesToggle.setAttribute('aria-pressed', String(devoteesVisible));
  activeEngine?.setDevoteesVisible?.(devoteesVisible);
});

for (const m of MOOD_IDS) {
  document.getElementById(`btn-mood-${m}`)?.addEventListener('click', () => selectMood(m));
}

// Live physics sliders (Wind Speed & Sun Elevation)
const windSlider = document.getElementById('slider-wind');
const windVal = document.getElementById('wind-val');
windSlider?.addEventListener('input', () => {
  const v = Number(windSlider.value);
  if (windVal) windVal.textContent = `${v.toFixed(1)}×`;
  activeEngine?.setWindMultiplier?.(v);
});

const sunSlider = document.getElementById('slider-sun');
const sunVal = document.getElementById('sun-val');
sunSlider?.addEventListener('input', () => {
  const deg = Number(sunSlider.value);
  if (sunVal) sunVal.textContent = `${deg}°`;
  activeEngine?.setSunElevationOverride?.(deg);
});

document.getElementById('btn-engine-three').addEventListener('click', () => {
  if (engineKind !== 'three') mountEngine('three');
});
document.getElementById('btn-engine-babylon').addEventListener('click', () => {
  if (engineKind !== 'babylon') mountEngine('babylon');
});

for (const q of ['auto', 'ultra', 'high', 'balanced']) {
  document.getElementById(`btn-q-${q}`).addEventListener('click', () => {
    document.querySelectorAll('#settings-panel [id^="btn-q-"]').forEach((b) => b.classList.remove('active'));
    document.getElementById(`btn-q-${q}`).classList.add('active');
    if (q === 'auto') governor.setAuto(true);
    else {
      governor.setManualTier(q);
      activeEngine?.applyQuality(governor.preset);
    }
    updateGpuHud();
  });
}

// Mobile virtual walk joystick
if (joystick && joystickKnob) {
  let activeId = null;
  let originX = 0;
  let originY = 0;
  const maxR = 28;
  joystick.addEventListener('pointerdown', (e) => {
    activeId = e.pointerId;
    const rect = joystick.getBoundingClientRect();
    originX = rect.left + rect.width / 2;
    originY = rect.top + rect.height / 2;
    joystick.setPointerCapture(activeId);
  });
  joystick.addEventListener('pointermove', (e) => {
    if (e.pointerId !== activeId) return;
    const dx = e.clientX - originX;
    const dy = e.clientY - originY;
    const len = Math.hypot(dx, dy);
    const scale = len > maxR ? maxR / len : 1;
    const cx = dx * scale;
    const cy = dy * scale;
    joystickKnob.style.transform = `translate(${cx}px, ${cy}px)`;
    activeEngine?.setTouchMove?.(cx / maxR, -cy / maxR);
  });
  const resetStick = () => {
    activeId = null;
    joystickKnob.style.transform = 'translate(0px, 0px)';
    activeEngine?.setTouchMove?.(0, 0);
  };
  joystick.addEventListener('pointerup', resetStick);
  joystick.addEventListener('pointercancel', resetStick);
}

// Keyboard shortcuts: 1-9 camera views, O orbit
window.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
  const num = Number(e.key);
  if (num >= 1 && num <= Math.min(9, CAMERA_PRESETS.length)) selectPreset(CAMERA_PRESETS[num - 1].id);
  else if (e.code === 'KeyO') orbitToggle.click();
});

async function bootstrap() {
  gpuInfo = await detectGpuCapabilities();
  if (gpuInfo.isSoftware) gpuDot.classList.add('software');
  governor = new AdaptiveQualityGovernor(gpuInfo.recommendedTier, (newPreset) => {
    activeEngine?.applyQuality(newPreset);
    updateGpuHud();
  });
  await mountEngine('three');
  updateGpuHud();
  startLoop();
}

bootstrap().catch((err) => {
  console.error('Failed to launch Aksharwadi v3 replica:', err);
  loaderStatus.textContent = `Error: ${err.message}`;
});
