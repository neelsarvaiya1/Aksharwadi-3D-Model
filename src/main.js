/**
 * Aksharwadi BAPS Mandir — Bhavnagar 3D Replica
 * Orchestrates universal GPU detection, Adaptive Quality Governor,
 * Three.js primary PBR engine, lazy Babylon.js 9 WebGPU/WebGL2 engine switcher,
 * camera presets, lighting moods, and keyboard shortcuts.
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

let gpuInfo = null;
let governor = null;
let activeEngine = null;
let engineKind = 'three';
let currentMood = 'golden';
let currentPresetId = 'drone';
let rafId = 0;
let lastHudTick = 0;

// Populate camera preset buttons
for (const preset of CAMERA_PRESETS) {
  const btn = document.createElement('button');
  btn.id = `btn-view-${preset.id}`;
  btn.type = 'button';
  btn.className = `cam-btn${preset.id === currentPresetId ? ' active' : ''}`;
  btn.textContent = preset.label;
  btn.title = `${preset.hint}`;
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
  activeEngine?.setMood(moodId);
}

async function mountEngine(kind) {
  overlay.classList.remove('hidden');
  setProgress(0.1, kind === 'babylon' ? 'Loading Babylon.js 9 WebGPU engine…' : 'Initializing Three.js PBR engine…');

  try {
    let nextEngine;
    if (kind === 'babylon') {
      const { BabylonTempleEngine } = await import('./engines/babylonEngine.js');
      nextEngine = new BabylonTempleEngine(viewport, gpuInfo, governor);
    } else {
      nextEngine = new ThreeTempleEngine(viewport, gpuInfo, governor);
    }

    if (activeEngine) {
      activeEngine.dispose();
      activeEngine = null;
    }
    activeEngine = nextEngine;
    engineKind = kind;

    document.getElementById('btn-engine-three').classList.toggle('active', kind === 'three');
    document.getElementById('btn-engine-babylon').classList.toggle('active', kind === 'babylon');

    await activeEngine.load((p, msg) => setProgress(0.15 + p * 0.85, msg));
    activeEngine.setMood(currentMood);
    activeEngine.setCameraPreset(currentPresetId, true);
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
    overlay.classList.add('hidden');
    if (kind === 'babylon' && !activeEngine) {
      await mountEngine('three');
    }
  }
}

function updateGpuHud() {
  if (!governor || !gpuInfo) return;
  const tierLabel = governor.preset.label;
  gpuSummary.textContent = `${tierLabel} · ${governor.fps} FPS`;
  gpuDetail.textContent = `${gpuInfo.shortLabel} · ${gpuInfo.hardwareThreads} threads · Max tex ${gpuInfo.maxTextureSize}`;
}

function startLoop() {
  const tick = (now) => {
    rafId = requestAnimationFrame(tick);
    activeEngine?.update();
    if (now - lastHudTick > 500) {
      updateGpuHud();
      lastHudTick = now;
    }
  };
  rafId = requestAnimationFrame(tick);
}

// Wire controls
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

document.getElementById('btn-mood-morning').addEventListener('click', () => selectMood('morning'));
document.getElementById('btn-mood-golden').addEventListener('click', () => selectMood('golden'));
document.getElementById('btn-mood-night').addEventListener('click', () => selectMood('night'));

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
    if (q === 'auto') {
      governor.setAuto(true);
    } else {
      governor.setManualTier(q);
      activeEngine?.applyQuality(governor.preset);
    }
    updateGpuHud();
  });
}

// Keyboard shortcuts: 1-8 views, M/G/N moods, O orbit
window.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
  const num = Number(e.key);
  if (num >= 1 && num <= CAMERA_PRESETS.length) {
    selectPreset(CAMERA_PRESETS[num - 1].id);
  } else if (e.code === 'KeyM') selectMood('morning');
  else if (e.code === 'KeyG') selectMood('golden');
  else if (e.code === 'KeyN') selectMood('night');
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
  console.error('Failed to launch Aksharwadi 3D replica:', err);
  loaderStatus.textContent = `Error: ${err.message}`;
});
