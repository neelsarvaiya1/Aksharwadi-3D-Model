/**
 * Aksharwadi BAPS Mandir — Bhavnagar 3D Replica v4 (100% Three.js)
 * Wires GPU detection, Adaptive Quality Governor, bilingual EN/GU i18n,
 * minimal mobile-first HUD, Settings (moods, sliders, modes, ghost),
 * 12 tap-to-learn 3D hotspots, Guided Darshan Tour, History modal & touch joystick.
 */
import './style.css';
import { detectGpuCapabilities, AdaptiveQualityGovernor } from './gpu/gpuEngine.js';
import { ThreeTempleEngine } from './engines/threeEngine.js';
import { CAMERA_PRESETS, HOTSPOT_ANCHORS, TOUR_WAYPOINTS } from './templeLayout.js';
import { createTourController } from './tourController.js';
import {
  getLang,
  setLang,
  t,
  getPresetText,
  getMoodText,
  getQualityText,
  getHotspotText,
  getTourStepText,
  getHistoryContent,
} from './i18n.js';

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
const cameraBarDrawer = document.getElementById('camera-bar-drawer');
const cameraBar = document.getElementById('camera-bar');

const settingsToggle = document.getElementById('btn-settings-toggle');
const settingsPanel = document.getElementById('settings-panel');
const viewsToggle = document.getElementById('btn-views-toggle');
const langToggle = document.getElementById('btn-lang-toggle');
const tourToggle = document.getElementById('btn-tour-toggle');
const labelsToggle = document.getElementById('btn-labels-toggle');
const historyToggle = document.getElementById('btn-history-toggle');

const orbitToggle = document.getElementById('btn-orbit-toggle');
const audioToggle = document.getElementById('btn-audio-toggle');
const devoteesToggle = document.getElementById('btn-devotees-toggle');
const ghostToggle = document.getElementById('btn-ghost-toggle');

const windSlider = document.getElementById('slider-wind');
const windVal = document.getElementById('val-wind');
const sunSlider = document.getElementById('slider-sun');
const sunVal = document.getElementById('val-sun');
const sunAutoBtn = document.getElementById('btn-sun-auto');

const hotspotsLayer = document.getElementById('hotspots-layer');
const hotspotCard = document.getElementById('hotspot-card');
const hotspotCardTitle = document.getElementById('hotspot-card-title');
const hotspotCardDesc = document.getElementById('hotspot-card-desc');
const hotspotZoomBtn = document.getElementById('btn-hotspot-zoom');
const hotspotCloseBtn = document.getElementById('btn-hotspot-close');

const tourBar = document.getElementById('tour-bar');
const tourCounter = document.getElementById('tour-step-counter');
const tourTitle = document.getElementById('tour-step-title');
const tourCaption = document.getElementById('tour-step-caption');
const tourPrevBtn = document.getElementById('btn-tour-prev');
const tourPlayBtn = document.getElementById('btn-tour-play');
const tourNextBtn = document.getElementById('btn-tour-next');
const tourCloseBtn = document.getElementById('btn-tour-close');

const historyModal = document.getElementById('history-modal');
const historyCloseBtn = document.getElementById('btn-history-close');
const historyTitle = document.getElementById('history-title');
const historySubtitle = document.getElementById('history-subtitle');
const historyIntro = document.getElementById('history-intro');
const historyMilestones = document.getElementById('history-milestones');
const historySpecsHeading = document.getElementById('history-specs-heading');
const historyStats = document.getElementById('history-stats');
const historyDeitiesHeading = document.getElementById('history-deities-heading');
const historyDeities = document.getElementById('history-deities');
const historyRecordNote = document.getElementById('history-record-note');
const historyDisclaimer = document.getElementById('history-disclaimer');

const joystick = document.getElementById('mobile-joystick');
const joystickKnob = document.getElementById('joystick-knob');

let gpuInfo = null;
let governor = null;
let engine = null;
let currentMood = 'sunny';
let currentPresetId = 'drone';
let audioEnabled = false;
let devoteesVisible = false;
let ghostMode = false;
let labelsVisible = false;
let activeHotspotId = null;
let sunOverrideActive = false;
let lastHudTick = 0;

const MOOD_IDS = ['sunny', 'overcast', 'sunset', 'twilight', 'night'];
const hotspotButtons = new Map();

// Build 11 camera preset buttons inside #camera-bar
for (const preset of CAMERA_PRESETS) {
  const btn = document.createElement('button');
  btn.id = `btn-view-${preset.id}`;
  btn.type = 'button';
  btn.className = `cam-btn${preset.id === currentPresetId ? ' active' : ''}`;
  btn.dataset.presetId = preset.id;
  btn.addEventListener('click', () => {
    tour.stop();
    selectPreset(preset.id);
    if (window.innerWidth <= 860) setViewsDrawerOpen(false);
  });
  cameraBar.appendChild(btn);
}

// Build 12 hotspot pin elements inside #hotspots-layer
for (const anchor of HOTSPOT_ANCHORS) {
  const pin = document.createElement('button');
  pin.id = `pin-hotspot-${anchor.id}`;
  pin.type = 'button';
  pin.className = 'hotspot-pin';
  pin.dataset.hotspotId = anchor.id;
  pin.hidden = true;
  pin.addEventListener('click', (e) => {
    e.stopPropagation();
    openHotspotCard(anchor.id);
  });
  hotspotsLayer.appendChild(pin);
  hotspotButtons.set(anchor.id, pin);
}

// Guided Darshan Tour controller
const tour = createTourController({
  waypoints: TOUR_WAYPOINTS,
  onStep: (waypoint, stepIndex, meta) => {
    renderTourBar(waypoint.id, stepIndex, meta.totalSteps);
  },
  onStateChange: ({ active, playing, stepIndex, totalSteps }) => {
    tourToggle?.setAttribute('aria-pressed', String(active));
    if (tourBar) tourBar.hidden = !active;
    document.body.classList.toggle('tour-open', active);
    if (active) {
      const wp = TOUR_WAYPOINTS[stepIndex];
      if (wp) renderTourBar(wp.id, stepIndex, totalSteps);
      if (tourPlayBtn) tourPlayBtn.textContent = playing ? t('tour.pause') : t('tour.play');
    }
  },
  flyToPose: (pose, onDone) => {
    engine?.flyToPose(pose, onDone);
  },
});

function setProgress(fraction, text) {
  if (loaderBar) loaderBar.style.width = `${Math.max(8, Math.round(fraction * 100))}%`;
  if (text && loaderStatus) loaderStatus.textContent = text;
}

function setViewsDrawerOpen(open) {
  if (cameraBarDrawer) cameraBarDrawer.hidden = !open;
  viewsToggle?.setAttribute('aria-expanded', String(open));
  document.body.classList.toggle('views-open', open);
}

function setSettingsOpen(open) {
  if (settingsPanel) settingsPanel.hidden = !open;
  settingsToggle?.setAttribute('aria-expanded', String(open));
}

function setHistoryOpen(open) {
  if (historyModal) historyModal.hidden = !open;
  document.body.classList.toggle('modal-open', open);
  if (open) {
    renderHistoryModal();
    historyCloseBtn?.focus();
  } else {
    historyToggle?.focus();
  }
}

function openHotspotCard(id) {
  activeHotspotId = id;
  const info = getHotspotText(id);
  if (hotspotCardTitle) hotspotCardTitle.textContent = info.label;
  if (hotspotCardDesc) hotspotCardDesc.textContent = info.description;
  if (hotspotCard) hotspotCard.hidden = false;
  for (const [hid, btn] of hotspotButtons.entries()) {
    btn.classList.toggle('active', hid === id);
  }
}

function closeHotspotCard() {
  activeHotspotId = null;
  if (hotspotCard) hotspotCard.hidden = true;
  for (const btn of hotspotButtons.values()) btn.classList.remove('active');
}

function renderTourBar(stepId, stepIndex, totalSteps) {
  const txt = getTourStepText(stepId);
  if (tourCounter) tourCounter.textContent = `${stepIndex + 1} / ${totalSteps}`;
  if (tourTitle) tourTitle.textContent = txt.title;
  if (tourCaption) tourCaption.textContent = txt.caption;
}

function renderHistoryModal() {
  const h = getHistoryContent();
  if (historyTitle) historyTitle.textContent = h.title;
  if (historySubtitle) historySubtitle.textContent = h.subtitle;
  if (historyIntro) historyIntro.textContent = h.intro;
  if (historySpecsHeading) historySpecsHeading.textContent = h.specsTitle;
  if (historyDeitiesHeading) historyDeitiesHeading.textContent = h.deitiesTitle;
  if (historyRecordNote) historyRecordNote.textContent = h.recordNote;
  if (historyDisclaimer) historyDisclaimer.textContent = h.disclaimer;

  if (historyMilestones) {
    historyMilestones.innerHTML = '';
    for (const m of h.milestones) {
      const box = document.createElement('div');
      box.className = 'history-milestone';
      const st = document.createElement('strong');
      st.textContent = m.label;
      const dt = document.createElement('span');
      dt.className = 'history-date';
      dt.textContent = m.value;
      const p = document.createElement('p');
      p.textContent = m.detail;
      box.append(st, dt, p);
      historyMilestones.appendChild(box);
    }
  }

  if (historyStats) {
    historyStats.innerHTML = '';
    for (const s of h.stats) {
      const div = document.createElement('div');
      const dt = document.createElement('dt');
      dt.textContent = s.label;
      const dd = document.createElement('dd');
      dd.textContent = s.value;
      div.append(dt, dd);
      historyStats.appendChild(div);
    }
  }

  if (historyDeities) {
    historyDeities.innerHTML = '';
    for (const d of h.deities) {
      const li = document.createElement('li');
      li.textContent = d;
      historyDeities.appendChild(li);
    }
  }
}

function updateGpuHud() {
  if (!governor || !gpuInfo) return;
  const qTxt = getQualityText(governor.preset.id).label;
  if (gpuSummary) gpuSummary.textContent = `${qTxt} · ${governor.fps} FPS`;
  if (gpuDetail) {
    gpuDetail.textContent = `${gpuInfo.shortLabel} · ${gpuInfo.hardwareThreads} threads · Max tex ${gpuInfo.maxTextureSize}`;
  }
}

function applyLanguage(lang) {
  const activeLang = setLang(lang);

  // All declarative [data-i18n] nodes
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (key) el.textContent = t(key, activeLang);
  });

  if (langToggle) {
    langToggle.textContent = t('btn.langSwitch', activeLang);
    langToggle.setAttribute('aria-label', t('btn.langSwitchAria', activeLang));
  }
  if (audioToggle) {
    audioToggle.textContent = audioEnabled ? t('btn.audioOn', activeLang) : t('btn.audioOff', activeLang);
  }
  if (tourPlayBtn) {
    tourPlayBtn.textContent = tour.isPlaying() ? t('tour.pause', activeLang) : t('tour.play', activeLang);
  }
  if (sunVal && !sunOverrideActive) {
    sunVal.textContent = t('btn.auto', activeLang);
  }

  // Lighting moods
  for (const m of MOOD_IDS) {
    const btn = document.getElementById(`btn-mood-${m}`);
    const mt = getMoodText(m, activeLang);
    if (btn) {
      btn.textContent = mt.label;
      btn.title = mt.subtitle;
    }
  }

  // GPU quality buttons
  for (const q of ['auto', 'ultra', 'high', 'balanced']) {
    const btn = document.getElementById(`btn-q-${q}`);
    if (btn) btn.textContent = getQualityText(q, activeLang).label;
  }

  // Camera presets & active view toast
  for (const preset of CAMERA_PRESETS) {
    const btn = document.getElementById(`btn-view-${preset.id}`);
    const pt = getPresetText(preset.id, activeLang);
    if (btn) {
      btn.textContent = pt.label;
      btn.title = pt.hint;
    }
  }
  const activeP = getPresetText(currentPresetId, activeLang);
  if (viewToastTitle) viewToastTitle.textContent = activeP.label;
  if (viewToastHint) viewToastHint.textContent = activeP.hint;

  // Hotspot pin labels & open popup card
  for (const [id, pin] of hotspotButtons.entries()) {
    pin.textContent = getHotspotText(id, activeLang).label;
  }
  if (activeHotspotId) openHotspotCard(activeHotspotId);

  // Tour bar
  if (tour.isActive()) {
    const idx = tour.getStepIndex();
    const wp = TOUR_WAYPOINTS[idx];
    if (wp) renderTourBar(wp.id, idx, TOUR_WAYPOINTS.length);
  }

  // History modal & GPU label
  if (historyModal && !historyModal.hidden) renderHistoryModal();
  updateGpuHud();
}

function selectPreset(id, instant = false) {
  const p = CAMERA_PRESETS.find((x) => x.id === id);
  if (!p) return;
  currentPresetId = id;
  document.querySelectorAll('.cam-btn').forEach((b) => b.classList.remove('active'));
  document.getElementById(`btn-view-${id}`)?.classList.add('active');
  const pt = getPresetText(id);
  if (viewToastTitle) viewToastTitle.textContent = pt.label;
  if (viewToastHint) viewToastHint.textContent = pt.hint;
  orbitToggle?.setAttribute('aria-pressed', 'false');
  engine?.setCameraPreset(id, instant);
}

function selectMood(moodId) {
  currentMood = moodId;
  sunOverrideActive = false;
  document.querySelectorAll('.mood-btn').forEach((b) => b.classList.remove('active'));
  document.getElementById(`btn-mood-${moodId}`)?.classList.add('active');
  if (sunVal) sunVal.textContent = t('btn.auto');
  engine?.setSunElevationOverride(null);
  engine?.setMood(moodId);
}

function updateHotspotProjections() {
  if (!labelsVisible || !engine) return;
  const projected = engine.getProjectedHotspots();
  for (const p of projected) {
    const pin = hotspotButtons.get(p.id);
    if (!pin) continue;
    if (!p.visible) {
      pin.hidden = true;
    } else {
      pin.hidden = false;
      pin.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0) translate(-50%, -50%)`;
    }
  }
}

function startLoop() {
  const tick = (now) => {
    requestAnimationFrame(tick);
    engine?.update();
    if (labelsVisible) updateHotspotProjections();
    if (now - lastHudTick > 500) {
      updateGpuHud();
      lastHudTick = now;
    }
  };
  requestAnimationFrame(tick);
}

// Primary HUD controls
settingsToggle?.addEventListener('click', () => {
  const open = settingsPanel.hasAttribute('hidden');
  setSettingsOpen(open);
});

viewsToggle?.addEventListener('click', () => {
  const open = cameraBarDrawer.hasAttribute('hidden');
  setViewsDrawerOpen(open);
});

langToggle?.addEventListener('click', () => {
  applyLanguage(getLang() === 'en' ? 'gu' : 'en');
});

tourToggle?.addEventListener('click', () => {
  if (tour.isActive()) tour.stop();
  else {
    setViewsDrawerOpen(false);
    setSettingsOpen(false);
    tour.start(0);
  }
});

labelsToggle?.addEventListener('click', () => {
  labelsVisible = !labelsVisible;
  labelsToggle.setAttribute('aria-pressed', String(labelsVisible));
  if (hotspotsLayer) hotspotsLayer.hidden = !labelsVisible;
  engine?.setHotspotsVisible(labelsVisible);
  if (labelsVisible) updateHotspotProjections();
  else closeHotspotCard();
});

historyToggle?.addEventListener('click', () => setHistoryOpen(true));
historyCloseBtn?.addEventListener('click', () => setHistoryOpen(false));
historyModal?.addEventListener('click', (e) => {
  if (e.target.dataset?.closeHistory === 'true') setHistoryOpen(false);
});

// Hotspot card actions
hotspotCloseBtn?.addEventListener('click', () => closeHotspotCard());
hotspotZoomBtn?.addEventListener('click', () => {
  if (!activeHotspotId) return;
  const anchor = HOTSPOT_ANCHORS.find((a) => a.id === activeHotspotId);
  if (anchor?.camera) {
    tour.stop();
    engine?.flyToPose({ ...anchor.camera, dur: 1.0 });
  }
});

// Guided Tour bar actions
tourPrevBtn?.addEventListener('click', () => tour.prev());
tourNextBtn?.addEventListener('click', () => tour.next());
tourPlayBtn?.addEventListener('click', () => tour.togglePlayPause());
tourCloseBtn?.addEventListener('click', () => tour.stop());

// Settings controls
orbitToggle?.addEventListener('click', () => {
  tour.stop();
  const next = orbitToggle.getAttribute('aria-pressed') !== 'true';
  orbitToggle.setAttribute('aria-pressed', String(next));
  engine?.setAutoOrbit(next);
});

audioToggle?.addEventListener('click', () => {
  audioEnabled = !audioEnabled;
  audioToggle.setAttribute('aria-pressed', String(audioEnabled));
  audioToggle.textContent = audioEnabled ? t('btn.audioOn') : t('btn.audioOff');
  engine?.setAudioMuted(!audioEnabled);
});

devoteesToggle?.addEventListener('click', () => {
  devoteesVisible = !devoteesVisible;
  devoteesToggle.setAttribute('aria-pressed', String(devoteesVisible));
  engine?.setDevoteesVisible(devoteesVisible);
});

ghostToggle?.addEventListener('click', () => {
  ghostMode = !ghostMode;
  ghostToggle.setAttribute('aria-pressed', String(ghostMode));
  engine?.setGhostMode(ghostMode);
});

for (const m of MOOD_IDS) {
  document.getElementById(`btn-mood-${m}`)?.addEventListener('click', () => selectMood(m));
}

for (const q of ['auto', 'ultra', 'high', 'balanced']) {
  document.getElementById(`btn-q-${q}`)?.addEventListener('click', () => {
    document.querySelectorAll('#settings-panel [data-quality]').forEach((b) => b.classList.remove('active'));
    document.getElementById(`btn-q-${q}`)?.classList.add('active');
    if (q === 'auto') governor?.setAuto(true);
    else {
      governor?.setManualTier(q);
      engine?.setQualityPreset(governor.preset);
    }
    updateGpuHud();
  });
}

windSlider?.addEventListener('input', () => {
  const v = Number(windSlider.value);
  if (windVal) windVal.textContent = `${v.toFixed(1)}×`;
  engine?.setWindStrength(v);
});

sunSlider?.addEventListener('input', () => {
  const deg = Number(sunSlider.value);
  sunOverrideActive = true;
  if (sunVal) sunVal.textContent = `${deg}°`;
  engine?.setSunElevationOverride(deg);
});

sunAutoBtn?.addEventListener('click', () => {
  sunOverrideActive = false;
  if (sunVal) sunVal.textContent = t('btn.auto');
  engine?.setSunElevationOverride(null);
});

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
    engine?.setTouchMove(cx / maxR, -cy / maxR);
  });
  const resetStick = () => {
    activeId = null;
    joystickKnob.style.transform = 'translate(0px, 0px)';
    engine?.setTouchMove(0, 0);
  };
  joystick.addEventListener('pointerup', resetStick);
  joystick.addEventListener('pointercancel', resetStick);
}

// Keyboard shortcuts: 1-9, 0, - views; O orbit; Escape closes modals/cards
window.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
  if (e.key === 'Escape') {
    if (historyModal && !historyModal.hidden) setHistoryOpen(false);
    else if (activeHotspotId) closeHotspotCard();
    else if (settingsPanel && !settingsPanel.hidden) setSettingsOpen(false);
    else if (cameraBarDrawer && !cameraBarDrawer.hidden) setViewsDrawerOpen(false);
    return;
  }
  const num = Number(e.key);
  if (e.key >= '1' && e.key <= '9' && CAMERA_PRESETS[num - 1]) {
    tour.stop();
    selectPreset(CAMERA_PRESETS[num - 1].id);
  } else if (e.key === '0' && CAMERA_PRESETS[9]) {
    tour.stop();
    selectPreset(CAMERA_PRESETS[9].id);
  } else if (e.key === '-' && CAMERA_PRESETS[10]) {
    tour.stop();
    selectPreset(CAMERA_PRESETS[10].id);
  } else if (e.code === 'KeyO') {
    orbitToggle?.click();
  }
});

async function bootstrap() {
  applyLanguage('en');
  gpuInfo = await detectGpuCapabilities();
  if (gpuInfo.isSoftware) gpuDot?.classList.add('software');
  governor = new AdaptiveQualityGovernor(gpuInfo.recommendedTier, (newPreset) => {
    engine?.setQualityPreset(newPreset);
    updateGpuHud();
  });

  overlay?.classList.remove('hidden');
  setProgress(0.08, t('loader.status'));

  try {
    engine = new ThreeTempleEngine(viewport, gpuInfo, governor);
    engine.onUserControlStart = () => {
      if (tour.isPlaying()) tour.togglePlayPause();
      orbitToggle?.setAttribute('aria-pressed', 'false');
    };
    await engine.load((p, msg) => setProgress(0.12 + p * 0.88, msg));
    if (engine.mood !== currentMood) engine.setMood(currentMood);
    engine.setCameraPreset(currentPresetId, true);
    engine.setDevoteesVisible(devoteesVisible);
    if (windSlider) engine.setWindStrength(Number(windSlider.value));

    const hwLabel = gpuInfo.isSoftware
      ? 'Software WebGL2 fallback'
      : gpuInfo.webgpuAvailable
        ? 'WebGPU adapter ready'
        : 'WebGL2 hardware path';
    if (apiDetail) apiDetail.textContent = `${engine.getApiLabel()} · ${hwLabel}`;
    overlay?.classList.add('hidden');
    updateGpuHud();
    startLoop();
  } catch (err) {
    console.error('Failed to mount Aksharwadi v4 Three.js engine:', err);
    viewport.innerHTML = '';
    setProgress(1, `Error loading 3D scene: ${err.message}`);
    if (apiDetail) apiDetail.textContent = `Could not load scene (${err.message})`;
  }
}

bootstrap().catch((err) => {
  console.error('Failed to launch Aksharwadi v4 replica:', err);
  if (loaderStatus) loaderStatus.textContent = `Error: ${err.message}`;
});
