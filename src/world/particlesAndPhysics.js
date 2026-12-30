/**
 * Coastal Wind Field, GPU Temple Particles, Circling Shikhar Birds,
 * Procedural Web Audio Ambient Soundscape & Optional Devotee Silhouettes
 * BAPS Shri Swaminarayan Mandir (Aksharwadi), Bhavnagar — v2 3D Replica
 */
import * as THREE from 'three';
import { SKY_MOODS } from './skyPhysics.js';
import { WALKWAY_Y, REAR_SHIFT_Z, GARBHAGRUHA_BOUNDS } from '../templeLayout.js';

/**
 * Smooth gusting coastal Bhavnagar breeze vector (Gulf of Khambhat S/SW sea breeze)
 * for synchronized cloth flags, palm sway, water ripples, clouds, and particle drift.
 *
 * @param {number} elapsed - elapsed time in seconds
 * @returns {{ x: number, z: number, strength: number }}
 */
export function getCoastalWind(elapsed = 0) {
  const baseAngle = 0.52 + Math.sin(elapsed * 0.17) * 0.24 + Math.cos(elapsed * 0.071) * 0.14;
  const gust =
    0.72 +
    0.26 * Math.sin(elapsed * 0.43) +
    0.16 * Math.sin(elapsed * 1.11 + 1.3) +
    0.09 * Math.cos(elapsed * 2.07 + 0.5);
  const strength = Math.max(0.28, Math.min(1.45, gust));
  return {
    x: Math.cos(baseAngle) * strength,
    z: Math.sin(baseAngle) * strength,
    strength,
  };
}

// ---------------------------------------------------------------------------
// 1. GPU Temple Particle System (Dust/Incense Motes + Aarti Embers + Water Mist)
// ---------------------------------------------------------------------------
const PARTICLE_VERT = /* glsl */ `
  attribute float aType;
  attribute float aSeed;
  attribute float aSize;

  uniform float uTime;
  uniform vec2 uWind;
  uniform float uPixelRatio;

  varying float vType;
  varying float vAlpha;

  void main() {
    vType = aType;
    vec3 p = position;
    float t = uTime;

    if (aType < 0.5) {
      // Golden sunlit dust & incense motes drifting peacefully inside Mandir
      p.x += sin(t * 0.28 + aSeed * 19.3) * 0.85 + uWind.x * sin(t * 0.19 + aSeed * 7.1) * 0.45;
      p.y += mod(t * (0.14 + aSeed * 0.12) + aSeed * 6.5, 6.2) - 3.1;
      p.z += cos(t * 0.24 + aSeed * 13.7) * 0.78 + uWind.y * cos(t * 0.16 + aSeed * 5.3) * 0.35;
      vAlpha = 0.55 + 0.45 * sin(t * 1.15 + aSeed * 41.0);
    } else if (aType < 1.5) {
      // Warm rising aarti spark embers near Garbhagruha sanctum & Rangamandap chandelier
      float cycle = fract(t * (0.13 + aSeed * 0.11) + aSeed);
      p.x += sin(cycle * 9.5 + aSeed * 29.0) * 0.48 + uWind.x * cycle * 0.65;
      p.y += cycle * 7.8;
      p.z += cos(cycle * 8.2 + aSeed * 17.0) * 0.42 + uWind.y * cycle * 0.45;
      vAlpha = smoothstep(0.0, 0.16, cycle) * smoothstep(1.0, 0.28, cycle);
      vAlpha *= 0.65 + 0.35 * sin(t * 6.5 + aSeed * 63.0);
    } else {
      // Subtle water mist shimmer hovering over the two flanking reflecting channels
      float cycle = fract(t * (0.16 + aSeed * 0.08) + aSeed);
      p.x += sin(t * 0.35 + aSeed * 23.0) * 0.36 + uWind.x * cycle * 0.9;
      p.y += cycle * 1.15;
      p.z += cos(t * 0.27 + aSeed * 11.0) * 0.45 + uWind.y * cycle * 0.9;
      vAlpha = smoothstep(0.0, 0.25, cycle) * smoothstep(1.0, 0.15, cycle) * 0.75;
    }

    vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
    float dist = max(-mvPos.z, 1.0);
    gl_PointSize = clamp(aSize * uPixelRatio * (112.0 / dist), 1.0, 12.5);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const PARTICLE_FRAG = /* glsl */ `
  precision highp float;

  varying float vType;
  varying float vAlpha;

  uniform float uDustOpacity;
  uniform float uEmberOpacity;
  uniform float uMistOpacity;

  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c) * 2.0;
    if (d > 1.0) discard;

    float softDisc = pow(1.0 - d, 2.85);
    vec3 color;
    float roleOpacity;

    if (vType < 0.5) {
      color = vec3(1.0, 0.90, 0.68); // delicate warm dust / incense mote
      roleOpacity = uDustOpacity * 0.55;
    } else if (vType < 1.5) {
      color = mix(vec3(0.95, 0.44, 0.16), vec3(1.0, 0.80, 0.42), pow(1.0 - d, 1.8)); // subtle saffron aarti ember
      roleOpacity = uEmberOpacity * 0.52;
    } else {
      color = vec3(0.84, 0.94, 1.0); // soft cool-white water mist shimmer
      roleOpacity = uMistOpacity * 0.72;
    }

    float alpha = softDisc * vAlpha * roleOpacity;
    if (alpha < 0.004) discard;
    gl_FragColor = vec4(color, alpha);
  }
`;

function pseudoRand(seed) {
  const s = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return s - Math.floor(s);
}

/**
 * GPU point particle system combining:
 *  - Golden sunlit dust / incense motes inside the Mandir
 *  - Rising warm aarti spark embers around the sanctum (strong at twilight & night)
 *  - Subtle water mist shimmer over the two flanking reflecting channels (X = ±7.2, Z = 25..37)
 */
export function createTempleParticles(maxCount = 900, initialMood = 'sunny') {
  const group = new THREE.Group();
  group.name = 'TempleParticles';

  const count = Math.max(120, Math.floor(maxCount));
  const positions = new Float32Array(count * 3);
  const types = new Float32Array(count);
  const seeds = new Float32Array(count);
  const sizes = new Float32Array(count);

  const dustEnd = Math.floor(count * 0.52);
  const emberEnd = Math.floor(count * 0.76);

  for (let i = 0; i < count; i++) {
    const r1 = pseudoRand(i * 3.1 + 1.0);
    const r2 = pseudoRand(i * 5.7 + 2.3);
    const r3 = pseudoRand(i * 7.9 + 4.1);
    const r4 = pseudoRand(i * 11.3 + 5.7);

    seeds[i] = r4;

    if (i < dustEnd) {
      // Type 0: golden sunlit dust / incense motes inside Mukhamandap & Rangamandap
      types[i] = 0.0;
      positions[i * 3] = (r1 - 0.5) * 28.0; // X: -14 .. +14 (inside +-17.6 colonnade)
      positions[i * 3 + 1] = 2.8 + r2 * 6.4; // Y: 2.8 .. 9.2
      positions[i * 3 + 2] = -13.2 + r3 * 28.0; // Z: -13.2 .. +14.8 (darshan row to front porch)
      sizes[i] = 0.28 + r4 * 0.30;
    } else if (i < emberEnd) {
      // Type 1: warm rising aarti spark embers around v4 Garbhagruha sanctum & Main Ghummat
      types[i] = 1.0;
      const cluster = i % 4;
      const shrineZ = GARBHAGRUHA_BOUNDS.maxZ - 2.8; // -17.6, matching SANCTUM_LIGHTS
      if (cluster === 0) {
        // Central Rangamandap under Main Ghummat (Z = -2.1)
        positions[i * 3] = (r1 - 0.5) * 6.6;
        positions[i * 3 + 1] = 4.6 + r2 * 1.4;
        positions[i * 3 + 2] = -2.1 + (r3 - 0.5) * 6.6;
      } else if (cluster === 1) {
        // Central Garbhagruha sanctum
        positions[i * 3] = (r1 - 0.5) * 5.4;
        positions[i * 3 + 1] = 2.6 + r2 * 1.6;
        positions[i * 3 + 2] = shrineZ + (r3 - 0.5) * 4.4;
      } else {
        // Left & right shrine bays (X = ±9.0)
        const side = cluster === 2 ? -1 : 1;
        positions[i * 3] = side * 9.0 + (r1 - 0.5) * 3.8;
        positions[i * 3 + 1] = 2.6 + r2 * 1.4;
        positions[i * 3 + 2] = shrineZ + (r3 - 0.5) * 4.0;
      }
      sizes[i] = 0.24 + r4 * 0.28;
    } else {
      // Type 2: subtle water mist shimmer over the two flanking channels
      types[i] = 2.0;
      const side = i % 2 === 0 ? -1 : 1;
      positions[i * 3] = side * 7.2 + (r1 - 0.5) * 2.0;
      positions[i * 3 + 1] = WALKWAY_Y + 0.02 + r2 * 0.42;
      positions[i * 3 + 2] = 25.0 + r3 * 12.0; // exact channel Z span 25..37
      sizes[i] = 0.56 + r4 * 0.48;
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aType', new THREE.BufferAttribute(types, 1));
  geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
  geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

  const cfg = SKY_MOODS[initialMood] || SKY_MOODS.sunny;
  const uniforms = {
    uTime: { value: 0 },
    uWind: { value: new THREE.Vector2(0.5, 0.2) },
    uPixelRatio: { value: Math.min(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1, 2) },
    uDustOpacity: { value: cfg.dustOpacity },
    uEmberOpacity: { value: cfg.emberOpacity },
    uMistOpacity: { value: cfg.mistOpacity },
  };

  const material = new THREE.ShaderMaterial({
    vertexShader: PARTICLE_VERT,
    fragmentShader: PARTICLE_FRAG,
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const points = new THREE.Points(geometry, material);
  points.name = 'TempleGPUParticles';
  points.frustumCulled = false;
  points.renderOrder = 25;
  group.add(points);

  let targetDust = cfg.dustOpacity;
  let targetEmber = cfg.emberOpacity;
  let targetMist = cfg.mistOpacity;
  let lastElapsed = 0;

  function setMood(moodId, immediate = false) {
    const next = SKY_MOODS[moodId] || SKY_MOODS.sunny;
    targetDust = next.dustOpacity;
    targetEmber = next.emberOpacity;
    targetMist = next.mistOpacity;
    if (immediate) {
      uniforms.uDustOpacity.value = targetDust;
      uniforms.uEmberOpacity.value = targetEmber;
      uniforms.uMistOpacity.value = targetMist;
    }
  }

  function update(elapsed = 0, windVec = { x: 0.5, z: 0.2, strength: 1.0 }) {
    const dt = Math.max(0.0, Math.min(elapsed - lastElapsed, 0.1));
    lastElapsed = elapsed;
    const blend = 1.0 - Math.exp(-3.0 * (dt > 0 ? dt : 0.016));

    uniforms.uTime.value = elapsed;
    uniforms.uWind.value.set(windVec.x || 0, windVec.z || 0);
    uniforms.uDustOpacity.value += (targetDust - uniforms.uDustOpacity.value) * blend;
    uniforms.uEmberOpacity.value += (targetEmber - uniforms.uEmberOpacity.value) * blend;
    uniforms.uMistOpacity.value += (targetMist - uniforms.uMistOpacity.value) * blend;
  }

  return {
    group,
    points,
    uniforms,
    setMood,
    update,
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}

// ---------------------------------------------------------------------------
// 2. Graceful Circling Birds around the 5 Shikhars
// ---------------------------------------------------------------------------
function buildBirdWingGeometry(sideSign) {
  const geo = new THREE.BufferGeometry();
  // Clean curved swept wing triangle fan anchored at shoulder (0,0,0)
  const verts = new Float32Array([
    0.0, 0.0, 0.16,
    sideSign * 0.48, 0.04, 0.03,
    0.0, 0.0, -0.14,

    sideSign * 0.48, 0.04, 0.03,
    sideSign * 0.92, -0.02, -0.18,
    sideSign * 0.36, 0.01, -0.14,
  ]);
  geo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Graceful animated flapping V-wing bird silhouettes soaring lazily in wide thermals
 * high around the 5 Shikhars.
 */
export function createCirclingBirds(count = 14) {
  const group = new THREE.Group();
  group.name = 'CirclingShikharBirds';

  const leftWingGeo = buildBirdWingGeometry(-1);
  const rightWingGeo = buildBirdWingGeometry(1);
  const bodyGeo = new THREE.ConeGeometry(0.055, 0.42, 4);
  bodyGeo.rotateX(Math.PI / 2);

  const material = new THREE.MeshBasicMaterial({
    color: 0x26201f,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.88,
  });

  const birds = [];
  for (let i = 0; i < count; i++) {
    const r1 = pseudoRand(i * 4.3 + 2.1);
    const r2 = pseudoRand(i * 7.1 + 5.3);
    const r3 = pseudoRand(i * 9.7 + 1.9);

    const root = new THREE.Group();
    const body = new THREE.Mesh(bodyGeo, material);
    const leftWing = new THREE.Mesh(leftWingGeo, material);
    const rightWing = new THREE.Mesh(rightWingGeo, material);
    root.add(body, leftWing, rightWing);

    const scale = 0.62 + r3 * 0.54;
    root.scale.setScalar(scale);
    group.add(root);

    birds.push({
      root,
      leftWing,
      rightWing,
      centerX: (r1 - 0.5) * 14.0,
      centerZ: -12.0 + (r2 - 0.5) * 20.0,
      radiusX: 20.0 + r1 * 24.0,
      radiusZ: 18.0 + r2 * 24.0,
      baseY: 27.5 + r3 * 18.0, // clears 26.32m Mula-Shikhar brass mast
      bobAmp: 1.2 + r1 * 2.4,
      speed: (0.14 + r2 * 0.14) * (i % 2 === 0 ? 1 : -1),
      angleOffset: r3 * Math.PI * 2.0,
      flapFreq: 4.8 + r1 * 2.4,
      flapPhase: r2 * Math.PI * 2.0,
      glideOffset: r3 * Math.PI * 2.0,
    });
  }

  let targetOpacity = 0.88;
  let lastElapsed = 0;

  function setMood(moodId, immediate = false) {
    if (moodId === 'night') {
      targetOpacity = 0.24;
      material.color.setHex(0x141826);
    } else if (moodId === 'twilight') {
      targetOpacity = 0.65;
      material.color.setHex(0x211b2a);
    } else if (moodId === 'sunset') {
      targetOpacity = 0.92;
      material.color.setHex(0x2d1e1c);
    } else {
      targetOpacity = 0.86;
      material.color.setHex(0x2b2827);
    }
    if (immediate) material.opacity = targetOpacity;
  }

  function update(elapsed = 0) {
    const dt = Math.max(0.0, Math.min(elapsed - lastElapsed, 0.1));
    lastElapsed = elapsed;
    const blend = 1.0 - Math.exp(-2.5 * (dt > 0 ? dt : 0.016));
    material.opacity += (targetOpacity - material.opacity) * blend;

    for (const b of birds) {
      const a = b.angleOffset + elapsed * b.speed;
      const x = b.centerX + Math.cos(a) * b.radiusX;
      const z = b.centerZ + Math.sin(a) * b.radiusZ;
      const y = b.baseY + Math.sin(elapsed * 0.38 + b.angleOffset) * b.bobAmp;

      // Tangent direction for realistic nose-forward soaring alignment
      const dx = -Math.sin(a) * b.radiusX * Math.sign(b.speed);
      const dz = Math.cos(a) * b.radiusZ * Math.sign(b.speed);
      const yaw = Math.atan2(dx, dz);

      b.root.position.set(x, y, z);
      b.root.rotation.set(0, yaw, b.speed > 0 ? 0.22 : -0.22);

      // Alternate smoothly between calm soaring glides and rhythmic wing flaps
      const glideCycle = Math.sin(elapsed * 0.42 + b.glideOffset);
      const flapEnvelope = glideCycle > 0.15 ? 1.0 : 0.14;
      const flapAngle =
        0.16 + Math.sin(elapsed * b.flapFreq + b.flapPhase) * 0.56 * flapEnvelope;
      b.leftWing.rotation.z = -flapAngle;
      b.rightWing.rotation.z = flapAngle;
    }
  }

  // Position cleanly at frame 0
  update(0);

  return {
    group,
    birds,
    setMood,
    update,
    dispose() {
      leftWingGeo.dispose();
      rightWingGeo.dispose();
      bodyGeo.dispose();
      material.dispose();
    },
  };
}

// ---------------------------------------------------------------------------
// 3. Procedural Web Audio Ambient & Aarti Soundscape (Muted by default!)
// ---------------------------------------------------------------------------
/**
 * Zero-asset Web Audio API procedural soundscape:
 *  - Ultra-soft filtered coastal breeze pink noise coupled via setWindStrength(mult)
 *  - Resonant bronze temple bell harmonics (6 inharmonic partials) every 12-18s
 *  - Mood-aware procedural conch (shankh) swell in twilight / night
 *  - Mood-aware gentle rhythmic manjra brass-cymbal pulse in Aarti night (~100 BPM)
 *  - DynamicsCompressorNode limiter stage before destination to prevent clipping
 *
 * Call contract:
 *  - Prefer calling `setMuted(false)` directly on user gesture (lazy-starts + single 650ms chime).
 *  - Calling `start()` while muted and then `setMuted(false)` also rings only ONCE (no double bell).
 */
export function createAmbientAudio() {
  let ctx = null;
  let masterGain = null;
  let compressor = null;
  let windGain = null;
  let windBandFilter = null;
  let windSource = null;
  let lfoOsc = null;
  let lfoDepth = null;
  let manjraFilter = null;
  let pinkNoiseBuf = null;

  let bellTimer = null;
  let welcomeBellTimer = null;
  let shankhTimer = null;
  let manjraTimer = null;

  let isPlaying = false;
  let muted = true;
  let currentMood = 'sunny';
  let windMultiplier = 1.0;
  let bellToggle = 0;
  let manjraBeat = 0;

  function buildPinkNoiseBuffer(audioCtx, seconds = 4.5) {
    const sampleRate = audioCtx.sampleRate;
    const len = Math.floor(sampleRate * seconds);
    const buffer = audioCtx.createBuffer(1, len, sampleRate);
    const data = buffer.getChannelData(0);

    // Paul Kellet's warm pink-noise filter approximation
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
      b6 = white * 0.115926;
    }

    // Soft crossfade ends so the buffer loops seamlessly without clicks
    const fade = Math.floor(sampleRate * 0.25);
    for (let i = 0; i < fade; i++) {
      const w = i / fade;
      data[len - 1 - i] = data[len - 1 - i] * w + data[i] * (1.0 - w);
    }
    return buffer;
  }

  function applyWindAudioLevel() {
    if (!ctx || !windGain) return;
    const clamped = Math.max(0.25, Math.min(2.5, windMultiplier));
    // Smooth coastal breeze scaling: 0.14 at 1.0x up to ~0.31 at 2.5x
    const targetGain = 0.14 * (0.45 + 0.55 * clamped);
    windGain.gain.cancelScheduledValues(ctx.currentTime);
    windGain.gain.setTargetAtTime(Math.min(0.34, targetGain), ctx.currentTime, 0.25);
    if (windBandFilter) {
      windBandFilter.frequency.setTargetAtTime(290 + clamped * 65, ctx.currentTime, 0.35);
    }
  }

  function clearMoodTimers() {
    if (shankhTimer !== null) {
      clearTimeout(shankhTimer);
      shankhTimer = null;
    }
    if (manjraTimer !== null) {
      clearTimeout(manjraTimer);
      manjraTimer = null;
    }
  }

  function clearAllTimers() {
    if (bellTimer !== null) {
      clearTimeout(bellTimer);
      bellTimer = null;
    }
    if (welcomeBellTimer !== null) {
      clearTimeout(welcomeBellTimer);
      welcomeBellTimer = null;
    }
    clearMoodTimers();
  }

  function ensureContext() {
    if (ctx) return ctx;
    const AudioCtx =
      typeof window !== 'undefined' ? window.AudioContext || window.webkitAudioContext : null;
    if (!AudioCtx) return null;

    ctx = new AudioCtx();
    masterGain = ctx.createGain();
    masterGain.gain.value = 0.0;

    // DynamicsCompressorNode prevents clipping when bells, conch & manjra overlap
    compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -18;
    compressor.knee.value = 16;
    compressor.ratio.value = 4;
    compressor.attack.value = 0.012;
    compressor.release.value = 0.24;

    masterGain.connect(compressor);
    compressor.connect(ctx.destination);

    // Gentle lowpass bus so metallic manjra harmonics stay warm & bronze-like
    manjraFilter = ctx.createBiquadFilter();
    manjraFilter.type = 'lowpass';
    manjraFilter.frequency.value = 6200;
    manjraFilter.Q.value = 0.6;
    manjraFilter.connect(masterGain);

    // Ultra-soft filtered coastal breeze
    pinkNoiseBuf = buildPinkNoiseBuffer(ctx, 4.5);
    windSource = ctx.createBufferSource();
    windSource.buffer = pinkNoiseBuf;
    windSource.loop = true;

    windBandFilter = ctx.createBiquadFilter();
    windBandFilter.type = 'bandpass';
    windBandFilter.frequency.value = 340;
    windBandFilter.Q.value = 0.72;

    const lowFilter = ctx.createBiquadFilter();
    lowFilter.type = 'lowpass';
    lowFilter.frequency.value = 920;

    // Gentle swell LFO mimicking Gulf of Khambhat sea breeze gusts
    lfoOsc = ctx.createOscillator();
    lfoOsc.type = 'sine';
    lfoOsc.frequency.value = 0.095;
    lfoDepth = ctx.createGain();
    lfoDepth.gain.value = 140;
    lfoOsc.connect(lfoDepth);
    lfoDepth.connect(windBandFilter.frequency);

    windGain = ctx.createGain();
    windGain.gain.value = 0.14;

    windSource.connect(windBandFilter);
    windBandFilter.connect(lowFilter);
    lowFilter.connect(windGain);
    windGain.connect(masterGain);

    windSource.start();
    lfoOsc.start();
    applyWindAudioLevel();
    return ctx;
  }

  function triggerBell() {
    if (!ctx || muted || !isPlaying || ctx.state !== 'running') return;
    const now = ctx.currentTime;

    // Alternate softly between two serene bronze temple bell registers (D4 / G4-ish)
    const baseFreq = bellToggle % 2 === 0 ? 293.66 : 392.0;
    bellToggle++;

    // Authentic bronze temple bell harmonic ratios & relative decay times (6 inharmonic partials)
    const partials = [
      { ratio: 0.5, amp: 0.06, decay: 6.8 },
      { ratio: 1.0, amp: 0.14, decay: 6.2 },
      { ratio: 2.0, amp: 0.075, decay: 4.5 },
      { ratio: 2.756, amp: 0.042, decay: 3.2 },
      { ratio: 4.07, amp: 0.022, decay: 2.1 },
      { ratio: 5.404, amp: 0.012, decay: 1.5 },
    ];

    const bellBus = ctx.createGain();
    bellBus.gain.setValueAtTime(0.0001, now);
    bellBus.gain.linearRampToValueAtTime(0.45, now + 0.018);
    bellBus.gain.exponentialRampToValueAtTime(0.0001, now + 7.2);
    bellBus.connect(masterGain);

    for (const p of partials) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq * p.ratio, now);

      const g = ctx.createGain();
      g.gain.setValueAtTime(p.amp, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + p.decay);

      osc.connect(g);
      g.connect(bellBus);
      osc.start(now);
      osc.stop(now + p.decay + 0.1);
    }
  }

  /**
   * Procedural conch (shankh) swell: detuned low harmonics routed through a slowly rising
   * narrow resonant bandpass formant + gentle breath noise (calm A/S/R envelope).
   */
  function playShankhSwell() {
    if (!ctx || muted || !isPlaying || ctx.state !== 'running') return;
    if (currentMood !== 'night' && currentMood !== 'twilight') return;
    const now = ctx.currentTime;
    const attack = 1.4;
    const sustain = 3.0;
    const release = 2.6;
    const total = attack + sustain + release;

    const shankhBus = ctx.createGain();
    shankhBus.gain.setValueAtTime(0.0001, now);
    shankhBus.gain.exponentialRampToValueAtTime(0.11, now + attack);
    shankhBus.gain.setValueAtTime(0.105, now + attack + sustain);
    shankhBus.gain.exponentialRampToValueAtTime(0.0001, now + total);
    shankhBus.connect(masterGain);

    const formant = ctx.createBiquadFilter();
    formant.type = 'bandpass';
    formant.Q.value = 5.5;
    formant.frequency.setValueAtTime(420, now);
    formant.frequency.exponentialRampToValueAtTime(680, now + attack + sustain * 0.65);
    formant.frequency.exponentialRampToValueAtTime(560, now + total);
    formant.connect(shankhBus);

    // Subtle human-blown vibrato
    const vibOsc = ctx.createOscillator();
    const vibGain = ctx.createGain();
    vibOsc.type = 'sine';
    vibOsc.frequency.value = 4.4;
    vibGain.gain.setValueAtTime(0.0, now);
    vibGain.gain.linearRampToValueAtTime(2.2, now + attack + 0.5);
    vibOsc.connect(vibGain);

    const voices = [
      { type: 'sawtooth', freq: 233.08, gain: 0.48 },
      { type: 'triangle', freq: 234.15, gain: 0.40 },
      { type: 'sine', freq: 466.16, gain: 0.24 },
    ];
    for (const v of voices) {
      const osc = ctx.createOscillator();
      osc.type = v.type;
      osc.frequency.setValueAtTime(v.freq * 0.96, now);
      osc.frequency.exponentialRampToValueAtTime(v.freq, now + attack * 0.9);
      osc.frequency.setValueAtTime(v.freq * 1.01, now + attack + sustain);
      osc.frequency.exponentialRampToValueAtTime(v.freq * 0.97, now + total);
      vibGain.connect(osc.frequency);

      const vg = ctx.createGain();
      vg.gain.value = v.gain;
      osc.connect(vg);
      vg.connect(formant);
      osc.start(now);
      osc.stop(now + total + 0.15);
    }
    vibOsc.start(now);
    vibOsc.stop(now + total + 0.15);

    // Gentle filtered breath noise layer
    if (pinkNoiseBuf) {
      const breath = ctx.createBufferSource();
      breath.buffer = pinkNoiseBuf;
      breath.loop = true;
      const breathBp = ctx.createBiquadFilter();
      breathBp.type = 'bandpass';
      breathBp.frequency.setValueAtTime(980, now);
      breathBp.frequency.linearRampToValueAtTime(1260, now + attack + sustain * 0.5);
      breathBp.Q.value = 2.4;
      const breathGain = ctx.createGain();
      breathGain.gain.value = 0.036;
      breath.connect(breathBp);
      breathBp.connect(breathGain);
      breathGain.connect(shankhBus);
      breath.start(now);
      breath.stop(now + total + 0.15);
    }
  }

  /**
   * Procedural rhythmic manjra (soft brass aarti hand-cymbals): high metallic inharmonic
   * chime cluster in a calm ~100 BPM cadence, active exclusively in 'night' mood.
   */
  function playManjraStrike(accent = 1.0) {
    if (!ctx || muted || !isPlaying || ctx.state !== 'running') return;
    if (currentMood !== 'night' || !manjraFilter) return;
    const now = ctx.currentTime;

    const partials = [
      { freq: 2400, amp: 0.30, decay: 0.32 },
      { freq: 3850, amp: 0.24, decay: 0.26 },
      { freq: 5100, amp: 0.18, decay: 0.21 },
      { freq: 6700, amp: 0.12, decay: 0.16 },
    ];

    const bus = ctx.createGain();
    const peak = Math.max(0.008, 0.028 * accent);
    bus.gain.setValueAtTime(0.0001, now);
    bus.gain.linearRampToValueAtTime(peak, now + 0.006);
    bus.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);
    bus.connect(manjraFilter);

    for (const p of partials) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(p.freq, now);
      const pg = ctx.createGain();
      pg.gain.setValueAtTime(p.amp, now);
      pg.gain.exponentialRampToValueAtTime(0.0001, now + p.decay);
      osc.connect(pg);
      pg.connect(bus);
      osc.start(now);
      osc.stop(now + p.decay + 0.05);
    }
  }

  function scheduleNextBell() {
    if (bellTimer !== null) clearTimeout(bellTimer);
    bellTimer = null;
    if (!isPlaying || muted) return;
    // Peaceful irregular chime every 12 to 18 seconds
    const delayMs = 12000 + Math.random() * 6000;
    bellTimer = setTimeout(() => {
      bellTimer = null;
      triggerBell();
      scheduleNextBell();
    }, delayMs);
  }

  function scheduleNextShankh(initialDelayMs = null) {
    if (shankhTimer !== null) clearTimeout(shankhTimer);
    shankhTimer = null;
    if (!isPlaying || muted) return;
    if (currentMood !== 'night' && currentMood !== 'twilight') return;
    // Spaced tastefully every ~28-40 seconds (shorter intro on mood entry)
    const delayMs = initialDelayMs !== null ? initialDelayMs : 28000 + Math.random() * 12000;
    shankhTimer = setTimeout(() => {
      shankhTimer = null;
      playShankhSwell();
      scheduleNextShankh();
    }, delayMs);
  }

  function scheduleNextManjra(initialDelayMs = null) {
    if (manjraTimer !== null) clearTimeout(manjraTimer);
    manjraTimer = null;
    if (!isPlaying || muted || currentMood !== 'night') return;
    // Calm aarti cadence (~100 BPM => 600 ms per beat) with subtle 4-beat accents
    const accents = [1.0, 0.45, 0.72, 0.50];
    const delayMs = initialDelayMs !== null ? initialDelayMs : 600;
    manjraTimer = setTimeout(() => {
      manjraTimer = null;
      const accent = accents[manjraBeat % accents.length];
      manjraBeat++;
      playManjraStrike(accent);
      scheduleNextManjra(600);
    }, delayMs);
  }

  function startActiveSchedulers(introMoodDelay = false) {
    scheduleNextBell();
    clearMoodTimers();
    if (currentMood === 'night' || currentMood === 'twilight') {
      scheduleNextShankh(introMoodDelay ? 2400 + Math.random() * 1200 : null);
    }
    if (currentMood === 'night') {
      manjraBeat = 0;
      scheduleNextManjra(introMoodDelay ? 1200 : null);
    }
  }

  function setMood(moodId) {
    const nextMood = typeof moodId === 'string' && moodId.length > 0 ? moodId : 'sunny';
    const changed = nextMood !== currentMood;
    currentMood = nextMood;
    if (!isPlaying || muted) return;
    if (changed) {
      clearMoodTimers();
      if (currentMood === 'night' || currentMood === 'twilight') {
        scheduleNextShankh(2400 + Math.random() * 1200);
      }
      if (currentMood === 'night') {
        manjraBeat = 0;
        scheduleNextManjra(1200);
      }
    }
  }

  function setWindStrength(mult) {
    const num = Number(mult);
    if (!Number.isFinite(num)) return;
    windMultiplier = Math.max(0.15, Math.min(3.0, num));
    applyWindAudioLevel();
  }

  function start() {
    const audioCtx = ensureContext();
    if (!audioCtx) return false;
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    const wasPlaying = isPlaying;
    isPlaying = true;
    const targetVol = muted ? 0.0 : 0.65;
    masterGain.gain.cancelScheduledValues(audioCtx.currentTime);
    masterGain.gain.setTargetAtTime(targetVol, audioCtx.currentTime, 0.25);

    if (welcomeBellTimer !== null) {
      clearTimeout(welcomeBellTimer);
      welcomeBellTimer = null;
    }

    if (!muted) {
      if (!wasPlaying) {
        // Store 650ms welcome chime timer so stop()/dispose()/mute clear it cleanly
        welcomeBellTimer = setTimeout(() => {
          welcomeBellTimer = null;
          if (!muted && isPlaying) triggerBell();
        }, 650);
      }
      startActiveSchedulers(true);
    }
    return true;
  }

  function stop() {
    isPlaying = false;
    clearAllTimers();
    if (ctx && masterGain) {
      masterGain.gain.cancelScheduledValues(ctx.currentTime);
      masterGain.gain.setTargetAtTime(0.0, ctx.currentTime, 0.18);
    }
  }

  function setMuted(flag) {
    const nextMuted = Boolean(flag);
    const wasMuted = muted;
    muted = nextMuted;

    if (!muted && !isPlaying) {
      // Lazy start handles welcome bell once at 650ms — avoids double bell!
      start();
      return;
    }
    if (muted) {
      clearAllTimers();
      if (ctx && masterGain) {
        masterGain.gain.cancelScheduledValues(ctx.currentTime);
        masterGain.gain.setTargetAtTime(0.0, ctx.currentTime, 0.22);
      }
      return;
    }
    if (ctx && masterGain && wasMuted) {
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      masterGain.gain.cancelScheduledValues(ctx.currentTime);
      masterGain.gain.setTargetAtTime(0.65, ctx.currentTime, 0.22);
      if (welcomeBellTimer !== null) {
        clearTimeout(welcomeBellTimer);
        welcomeBellTimer = null;
      }
      welcomeBellTimer = setTimeout(() => {
        welcomeBellTimer = null;
        if (!muted && isPlaying) triggerBell();
      }, ctx.state === 'running' ? 40 : 280);
      startActiveSchedulers(true);
    }
  }

  function dispose() {
    stop();
    if (windSource) {
      try { windSource.stop(); } catch (_) {}
      windSource.disconnect();
      windSource = null;
    }
    if (lfoOsc) {
      try { lfoOsc.stop(); } catch (_) {}
      lfoOsc.disconnect();
      lfoOsc = null;
    }
    if (lfoDepth) {
      lfoDepth.disconnect();
      lfoDepth = null;
    }
    if (windBandFilter) {
      windBandFilter.disconnect();
      windBandFilter = null;
    }
    if (windGain) {
      windGain.disconnect();
      windGain = null;
    }
    if (manjraFilter) {
      manjraFilter.disconnect();
      manjraFilter = null;
    }
    if (masterGain) {
      masterGain.disconnect();
      masterGain = null;
    }
    if (compressor) {
      compressor.disconnect();
      compressor = null;
    }
    pinkNoiseBuf = null;
    if (ctx) {
      ctx.close().catch(() => {});
      ctx = null;
    }
  }

  return {
    start,
    stop,
    setMuted,
    isMuted: () => muted,
    isPlaying: () => isPlaying,
    setMood,
    setWindStrength,
    triggerBell,
    ringBell: triggerBell,
    dispose,
  };
}

// ---------------------------------------------------------------------------
// 4. Optional Respectful Stylized Devotee Silhouettes (Hidden by Default!)
// ---------------------------------------------------------------------------
/**
 * Subtle, respectful, minimal stylized devotee silhouettes gently strolling along
 * the long axial walkway & rear garden path.
 * Hidden by default (`group.visible = false`) so the user can toggle them on.
 */
export function createOptionalDevotees() {
  const group = new THREE.Group();
  group.name = 'OptionalDevotees';
  group.visible = false; // strictly hidden by default

  // Clean serene draped silhouette geometry
  const robeGeo = new THREE.CylinderGeometry(0.14, 0.24, 1.18, 10);
  robeGeo.translate(0, 0.59, 0);
  const torsoGeo = new THREE.CylinderGeometry(0.16, 0.14, 0.34, 10);
  torsoGeo.translate(0, 1.28, 0);
  const headGeo = new THREE.SphereGeometry(0.115, 10, 8);
  headGeo.translate(0, 1.56, 0);
  const shadowGeo = new THREE.CircleGeometry(0.28, 12);
  shadowGeo.rotateX(-Math.PI / 2);

  const shadowMat = new THREE.MeshBasicMaterial({
    color: 0x1a1510,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  });

  // Respectful muted temple attire palette (white, ivory, soft saffron, pale rose, muted sage)
  const robeColors = [0xeeeae2, 0xe8d9c4, 0xdca56c, 0xcf9b93, 0x9aa99b, 0xf2f0eb];
  const createdMats = [shadowMat];

  const walkerSpecs = [
    // Long axial walkway edges (avoiding Nilkanth Varni pedestal & water channels!)
    { x: -3.2, zA: 24.5, zB: 53.5, axis: 'z', speed: 0.92, phase: 0.12, colorIdx: 0 },
    { x: 3.1, zA: 26.0, zB: 54.0, axis: 'z', speed: 0.84, phase: 0.64, colorIdx: 2 },
    { x: -2.6, zA: 34.5, zB: 55.5, axis: 'z', speed: 0.78, phase: 0.38, colorIdx: 1 },
    { x: 3.8, zA: 23.5, zB: 48.0, axis: 'z', speed: 0.88, phase: 0.85, colorIdx: 3 },
    { x: -3.7, zA: 27.5, zB: 44.0, axis: 'z', speed: 0.72, phase: 0.51, colorIdx: 4 },
    { x: 2.5, zA: 38.0, zB: 56.0, axis: 'z', speed: 0.95, phase: 0.22, colorIdx: 5 },
    // Rear cream-tiled axial walkway & wide open interlocking aprons (clear of mandir -32.5, steps -35.7, beds & planters!)
    { x: -1.15, zA: -42.0 + REAR_SHIFT_Z, zB: -24.8 + REAR_SHIFT_Z, axis: 'z', speed: 0.78, phase: 0.18, colorIdx: 0 },
    { x: 1.15, zA: -41.5 + REAR_SHIFT_Z, zB: -25.2 + REAR_SHIFT_Z, axis: 'z', speed: 0.74, phase: 0.68, colorIdx: 3 },
    { z: -41.5 + REAR_SHIFT_Z, xA: -20.0, xB: -6.5, axis: 'x', speed: 0.68, phase: 0.44, colorIdx: 1 },
    { z: -41.5 + REAR_SHIFT_Z, xA: 6.5, xB: 20.0, axis: 'x', speed: 0.82, phase: 0.91, colorIdx: 5 },
  ];

  const walkers = walkerSpecs.map((spec, idx) => {
    const mat = new THREE.MeshStandardMaterial({
      color: robeColors[spec.colorIdx % robeColors.length],
      roughness: 0.88,
      metalness: 0.0,
    });
    createdMats.push(mat);

    const fig = new THREE.Group();
    const robe = new THREE.Mesh(robeGeo, mat);
    const torso = new THREE.Mesh(torsoGeo, mat);
    const head = new THREE.Mesh(headGeo, mat);
    const shadow = new THREE.Mesh(shadowGeo, shadowMat);
    shadow.position.y = 0.02;

    const heightScale = 0.93 + pseudoRand(idx * 3.9 + 1.1) * 0.13;
    robe.scale.y = heightScale;
    torso.scale.y = heightScale;
    head.position.y = 1.56 * heightScale;

    fig.add(shadow, robe, torso, head);
    fig.position.y = WALKWAY_Y; // elevated campus walkway datum
    group.add(fig);

    return { fig, spec, idx };
  });

  function update(elapsed = 0) {
    if (!group.visible) return;
    for (const { fig, spec, idx } of walkers) {
      if (spec.axis === 'z') {
        const span = spec.zB - spec.zA;
        const cycle = (elapsed * spec.speed / span + spec.phase) % 2.0;
        const goingForward = cycle <= 1.0;
        const t = goingForward ? cycle : 2.0 - cycle;
        // Smooth ease near turnaround points
        const eased = t * t * (3.0 - 2.0 * t);
        fig.position.x = spec.x;
        fig.position.z = spec.zA + span * eased;
        fig.rotation.y = goingForward ? 0.0 : Math.PI;
      } else {
        const span = spec.xB - spec.xA;
        const cycle = (elapsed * spec.speed / span + spec.phase) % 2.0;
        const goingRight = cycle <= 1.0;
        const t = goingRight ? cycle : 2.0 - cycle;
        const eased = t * t * (3.0 - 2.0 * t);
        fig.position.x = spec.xA + span * eased;
        fig.position.z = spec.z;
        fig.rotation.y = goingRight ? Math.PI * 0.5 : -Math.PI * 0.5;
      }
      // Gentle natural strolling bob
      fig.position.y = WALKWAY_Y + Math.abs(Math.sin(elapsed * 4.4 + idx * 1.7)) * 0.022;
    }
  }

  return {
    group,
    setVisible(visible) {
      group.visible = Boolean(visible);
    },
    isVisible: () => group.visible,
    update,
    dispose() {
      robeGeo.dispose();
      torsoGeo.dispose();
      headGeo.dispose();
      shadowGeo.dispose();
      for (const m of createdMats) {
        m.dispose();
      }
    },
  };
}

// ---------------------------------------------------------------------------
// 5. Realistic Animated Reflecting-Channel Water Surface (Custom GLSL)
// ---------------------------------------------------------------------------
const WATER_VERT = /* glsl */ `
  uniform float uTime;
  uniform vec2 uWind;

  varying vec3 vWorldPos;
  varying vec2 vUv;
  varying float vElevation;

  void main() {
    vUv = uv;
    vec3 pos = position;
    vec4 worldPos = modelMatrix * vec4(pos, 1.0);

    // Subtle traveling physical surface displacement driven by coastal wind
    vec2 wDir = normalize(uWind + vec2(0.35, 0.18));
    float d1 = dot(worldPos.xz, wDir) * 1.65 - uTime * 1.45;
    float d2 = dot(worldPos.xz, vec2(-wDir.y, wDir.x)) * 2.10 - uTime * 1.15;
    float d3 = dot(worldPos.xz, vec2(0.62, -0.78)) * 3.15 + uTime * 1.85;
    float elev = (sin(d1) * 0.0085 + sin(d2) * 0.006 + sin(d3) * 0.0038) * (0.65 + 0.35 * length(uWind));

    pos.y += elev;
    worldPos = modelMatrix * vec4(pos, 1.0);
    vWorldPos = worldPos.xyz;
    vElevation = elev;

    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const WATER_FRAG = /* glsl */ `
  precision highp float;

  varying vec3 vWorldPos;
  varying vec2 vUv;
  varying float vElevation;

  uniform float uTime;
  uniform vec2 uWind;
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  uniform vec3 uSkyZenith;
  uniform vec3 uSkyHorizon;
  uniform vec3 uDeepColor;
  uniform vec3 uShallowColor;
  uniform float uGlintStrength;
  uniform float uCloudFactor;

  float waveHeight(vec2 p, float t, vec2 wind) {
    vec2 wDir = normalize(wind + vec2(0.35, 0.18));
    vec2 wPerp = vec2(-wDir.y, wDir.x);
    float windBoost = 0.68 + 0.34 * length(wind);

    // Multi-directional traveling wind ripples (capillary + gentle gravity waves)
    float h = 0.0;
    h += sin(dot(p, wDir) * 2.1 - t * 1.65) * 0.018;
    h += sin(dot(p, wPerp) * 3.4 - t * 1.25 + 1.1) * 0.012;
    h += sin(dot(p, normalize(vec2(0.76, 0.65))) * 5.8 - t * 2.15 + 2.4) * 0.0065;
    h += sin(dot(p, normalize(vec2(-0.54, 0.84))) * 8.4 + t * 2.55 + 0.7) * 0.0042;
    h += sin(dot(p, normalize(vec2(0.91, -0.41))) * 12.6 - t * 3.20 + 3.6) * 0.0024;
    h *= windBoost;

    // Soft concentric expanding breeze rings drifting across the pool
    vec2 uvCentered = vUv - vec2(0.5, 0.5);
    float cycle1 = fract(t * 0.14);
    float r1 = length(uvCentered - vec2(0.18 * sin(t * 0.08), -0.22 * cos(t * 0.07)));
    float ring1 = sin((r1 - cycle1 * 0.65) * 48.0) * exp(-abs(r1 - cycle1 * 0.65) * 16.0) * (1.0 - cycle1);

    float cycle2 = fract(t * 0.11 + 0.47);
    float r2 = length(uvCentered - vec2(-0.16 * cos(t * 0.09), 0.24 * sin(t * 0.06)));
    float ring2 = sin((r2 - cycle2 * 0.62) * 44.0) * exp(-abs(r2 - cycle2 * 0.62) * 18.0) * (1.0 - cycle2);

    h += (ring1 + ring2) * 0.0085;
    return h;
  }

  void main() {
    vec2 p = vWorldPos.xz;
    float eps = 0.045;
    float hC = waveHeight(p, uTime, uWind);
    float hX = waveHeight(p + vec2(eps, 0.0), uTime, uWind);
    float hZ = waveHeight(p + vec2(0.0, eps), uTime, uWind);

    vec3 N = normalize(vec3((hC - hX) / eps, 1.0, (hC - hZ) / eps));
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 L = normalize(uSunDir);

    // Physical Schlick Fresnel sky-to-deep-teal blend
    float NdotV = max(dot(N, V), 0.001);
    float fresnel = 0.03 + 0.97 * pow(1.0 - NdotV, 4.2);

    // Reflected sky gradient along perturbed normal
    vec3 R = reflect(-V, N);
    float reflElev = clamp(R.y, 0.0, 1.0);
    vec3 skyRefl = mix(uSkyHorizon, uSkyZenith, pow(reflElev, 0.55));
    // Subtle shimmering cloud-band reflection modulation
    float reflWave = 0.92 + 0.08 * sin(R.x * 9.0 + R.z * 7.0 + uTime * 0.12);
    skyRefl *= mix(1.0, reflWave, uCloudFactor);

    // Shallow-to-deep turquoise-teal absorption tint with gentle rim highlight
    float edgeDist = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y));
    float shallowFactor = 1.0 - smoothstep(0.0, 0.16, edgeDist);
    vec3 waterBody = mix(uDeepColor, uShallowColor, shallowFactor * 0.72 + (vElevation * 18.0 + 0.5) * 0.14);

    // Subtle animated floor caustic shimmer near edges and crests
    float caustic = pow(max(0.0, sin(p.x * 7.5 + hC * 32.0 + uTime * 0.9) * cos(p.y * 6.8 - hC * 28.0 - uTime * 0.7)), 3.0);
    waterBody += uShallowColor * caustic * (0.14 + shallowFactor * 0.16);

    vec3 color = mix(waterBody, skyRefl, clamp(fresnel * 0.92, 0.08, 0.92));

    // Crisp microfacet solar / lunar specular glints on ripple facets
    vec3 H = normalize(L + V);
    float NdotH = max(dot(N, H), 0.0);
    float specBroad = pow(NdotH, 64.0) * 0.28;
    float specSharp = pow(NdotH, 360.0) * 2.15;
    float specSparkle = pow(NdotH, 920.0) * 3.40;
    float sunVis = smoothstep(-0.18, 0.12, L.y);
    color += uSunColor * (specBroad + specSharp + specSparkle) * uGlintStrength * sunVis;

    // Gentle foamless stone-lip meniscus brightness right at basin border
    float rim = (1.0 - smoothstep(0.0, 0.025, edgeDist)) * 0.10;
    color += uSkyHorizon * rim;

    float alpha = mix(0.76, 0.94, fresnel);
    gl_FragColor = vec4(color, alpha);
  }
`;

function getWaterPaletteForMood(moodId) {
  const cfg = SKY_MOODS[moodId] || SKY_MOODS.sunny;
  switch (cfg.id) {
    case 'overcast':
      return {
        deep: 0x0d363e,
        shallow: 0x265f68,
        glint: 0.35,
        cloud: 0.65,
      };
    case 'sunset':
      return {
        deep: 0x0a2936,
        shallow: 0x255360,
        glint: 1.05,
        cloud: 0.55,
      };
    case 'twilight':
      return {
        deep: 0x0b1c30,
        shallow: 0x223e57,
        glint: 0.55,
        cloud: 0.45,
      };
    case 'night':
      return {
        deep: 0x050e1c,
        shallow: 0x11253a,
        glint: 0.28,
        cloud: 0.25,
      };
    case 'sunny':
    default:
      return {
        deep: 0x083847,
        shallow: 0x1b6d7c,
        glint: 0.95,
        cloud: 0.42,
      };
  }
}

/**
 * Custom GLSL animated reflecting-channel water surface with traveling wind ripples,
 * expanding breeze rings, Fresnel sky-to-deep-teal reflection, and crisp solar glints.
 *
 * @param {number} width - channel width along X (meters)
 * @param {number} depth - channel length along Z (meters)
 * @param {string} moodId - initial SKY_MOODS key
 * @returns {{ mesh: THREE.Mesh, material: THREE.ShaderMaterial, setMood: Function, update: Function, dispose: Function }}
 */
export function createRealisticWaterSurface(width = 2.6, depth = 12.0, moodId = 'sunny') {
  const cfg = SKY_MOODS[moodId] || SKY_MOODS.sunny;
  const pal = getWaterPaletteForMood(cfg.id);

  const segX = Math.max(24, Math.min(64, Math.round(width * 8)));
  const segZ = Math.max(32, Math.min(96, Math.round(depth * 5)));
  const geometry = new THREE.PlaneGeometry(width, depth, segX, segZ);
  geometry.rotateX(-Math.PI / 2);

  const sunDir = new THREE.Vector3(...cfg.sunDir).normalize();
  const uniforms = {
    uTime: { value: 0 },
    uWind: { value: new THREE.Vector2(0.5, 0.2) },
    uSunDir: { value: sunDir.clone() },
    uSunColor: { value: new THREE.Color(cfg.sunColor) },
    uSkyZenith: { value: new THREE.Color(cfg.zenithColor) },
    uSkyHorizon: { value: new THREE.Color(cfg.horizonColor) },
    uDeepColor: { value: new THREE.Color(pal.deep) },
    uShallowColor: { value: new THREE.Color(pal.shallow) },
    uGlintStrength: { value: pal.glint },
    uCloudFactor: { value: pal.cloud },
  };

  const material = new THREE.ShaderMaterial({
    vertexShader: WATER_VERT,
    fragmentShader: WATER_FRAG,
    uniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'RealisticWaterSurface';
  mesh.receiveShadow = true;
  mesh.renderOrder = 4;

  // Smooth cross-fade target state
  const targetSunDir = sunDir.clone();
  const targetSunColor = new THREE.Color(cfg.sunColor);
  const targetSkyZenith = new THREE.Color(cfg.zenithColor);
  const targetSkyHorizon = new THREE.Color(cfg.horizonColor);
  const targetDeep = new THREE.Color(pal.deep);
  const targetShallow = new THREE.Color(pal.shallow);
  let targetGlint = pal.glint;
  let targetCloud = pal.cloud;
  let lastElapsed = 0;
  let hasSunOverride = false;
  const overrideSunDir = new THREE.Vector3();

  function setSunDirectionOverride(dir) {
    if (!dir) {
      clearSunDirectionOverride();
      return;
    }
    if (Array.isArray(dir)) {
      overrideSunDir.set(dir[0], dir[1], dir[2]);
    } else {
      overrideSunDir.copy(dir);
    }
    if (overrideSunDir.lengthSq() < 1e-8) return;
    overrideSunDir.normalize();
    hasSunOverride = true;
    targetSunDir.copy(overrideSunDir);
    uniforms.uSunDir.value.copy(overrideSunDir);
  }

  function clearSunDirectionOverride() {
    hasSunOverride = false;
  }

  function setMood(nextMoodId, immediate = false) {
    const nextCfg = SKY_MOODS[nextMoodId] || SKY_MOODS.sunny;
    const nextPal = getWaterPaletteForMood(nextCfg.id);

    hasSunOverride = false;
    targetSunDir.set(...nextCfg.sunDir).normalize();
    targetSunColor.setHex(nextCfg.sunColor);
    targetSkyZenith.setHex(nextCfg.zenithColor);
    targetSkyHorizon.setHex(nextCfg.horizonColor);
    targetDeep.setHex(nextPal.deep);
    targetShallow.setHex(nextPal.shallow);
    targetGlint = nextPal.glint;
    targetCloud = nextPal.cloud;

    if (immediate) {
      uniforms.uSunDir.value.copy(targetSunDir);
      uniforms.uSunColor.value.copy(targetSunColor);
      uniforms.uSkyZenith.value.copy(targetSkyZenith);
      uniforms.uSkyHorizon.value.copy(targetSkyHorizon);
      uniforms.uDeepColor.value.copy(targetDeep);
      uniforms.uShallowColor.value.copy(targetShallow);
      uniforms.uGlintStrength.value = targetGlint;
      uniforms.uCloudFactor.value = targetCloud;
    }
  }

  function update(elapsed = 0, wind = { x: 0.5, z: 0.2, strength: 1.0 }) {
    const dt = Math.max(0.0, Math.min(elapsed - lastElapsed, 0.1));
    lastElapsed = elapsed;
    const blend = 1.0 - Math.exp(-3.0 * (dt > 0 ? dt : 0.016));

    uniforms.uTime.value = elapsed;
    if (wind && typeof wind.x === 'number' && typeof wind.z === 'number') {
      uniforms.uWind.value.set(wind.x, wind.z);
    }

    if (hasSunOverride) {
      targetSunDir.copy(overrideSunDir);
      uniforms.uSunDir.value.copy(overrideSunDir);
    } else {
      uniforms.uSunDir.value.lerp(targetSunDir, blend).normalize();
    }
    uniforms.uSunColor.value.lerp(targetSunColor, blend);
    uniforms.uSkyZenith.value.lerp(targetSkyZenith, blend);
    uniforms.uSkyHorizon.value.lerp(targetSkyHorizon, blend);
    uniforms.uDeepColor.value.lerp(targetDeep, blend);
    uniforms.uShallowColor.value.lerp(targetShallow, blend);
    uniforms.uGlintStrength.value += (targetGlint - uniforms.uGlintStrength.value) * blend;
    uniforms.uCloudFactor.value += (targetCloud - uniforms.uCloudFactor.value) * blend;
  }

  return {
    mesh,
    material,
    setMood,
    setSunDirectionOverride,
    clearSunDirectionOverride,
    update,
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}

// ---------------------------------------------------------------------------
// 6. Subtle Falling Marigold / Bougainvillea Petals & Tiny Leaves in Coastal Breeze
// ---------------------------------------------------------------------------
function createCurvedPetalGeometry() {
  // Organic cupped teardrop blossom petal / small leaf centered at origin
  const shape = new THREE.Shape();
  shape.moveTo(0.0, -0.055);
  shape.bezierCurveTo(0.036, -0.035, 0.042, 0.018, 0.0, 0.058);
  shape.bezierCurveTo(-0.042, 0.018, -0.036, -0.035, 0.0, -0.055);

  const geo = new THREE.ShapeGeometry(shape, 4);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    // Gentle organic cup & longitudinal flutter arch
    const cup = (x * x) * 14.0 - (y * y) * 5.2;
    pos.setZ(i, cup);
  }
  geo.rotateX(-Math.PI * 0.5);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Subtle drifting marigold/bougainvillea blossom petals and tiny garden leaves
 * gently tumbling along the coastal wind vector across the flanking temple gardens.
 *
 * @param {number} count - number of instanced petals/leaves
 * @returns {{ group: THREE.Group, update: Function, dispose: Function }}
 */
export function createFallingPetals(count = 64) {
  const group = new THREE.Group();
  group.name = 'FallingGardenPetals';

  const n = Math.max(8, Math.floor(count));
  const petalGeo = createCurvedPetalGeometry();
  const petalMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.72,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });

  const mesh = new THREE.InstancedMesh(petalGeo, petalMat, n);
  mesh.name = 'GardenPetalsInstanced';
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  mesh.receiveShadow = false;

  // Marigold saffron, bright yellow marigold, bougainvillea magenta/rose, ivory mogra, fresh leaf green
  const palette = [
    0xf59e1b,
    0xf8c630,
    0xd93870,
    0xe6658c,
    0xf7efe0,
    0x4a8238,
    0x619944,
  ];
  const colorTmp = new THREE.Color();
  const dummy = new THREE.Object3D();

  const petals = [];
  for (let i = 0; i < n; i++) {
    const r1 = pseudoRand(i * 3.7 + 0.5);
    const r2 = pseudoRand(i * 6.1 + 1.7);
    const r3 = pseudoRand(i * 9.3 + 2.9);
    const r4 = pseudoRand(i * 12.7 + 4.3);
    const r5 = pseudoRand(i * 15.1 + 6.1);

    // Distribute gracefully across flanking garden zones & rear courtyard (clear of inner darshan!)
    let baseX;
    let baseZ;
    if (i % 4 === 0) {
      // Rear lush garden lawn (shifted by REAR_SHIFT_Z to [-38 .. -56], clear of v4 mandir & steps!)
      baseX = (r1 - 0.5) * 44.0;
      baseZ = -26.0 + REAR_SHIFT_Z - r2 * 18.0;
    } else {
      // Left & right flanking forecourt gardens beside walkway & reflecting channels (clear of front terrace!)
      const side = i % 2 === 0 ? -1 : 1;
      baseX = side * (6.8 + r1 * 18.0);
      baseZ = 20.0 + r2 * 32.0;
    }

    const isLeaf = i % 7 === 5 || i % 7 === 6;
    const scaleX = isLeaf ? 0.95 + r3 * 0.55 : 0.72 + r3 * 0.55;
    const scaleZ = isLeaf ? 1.35 + r4 * 0.65 : 0.85 + r4 * 0.45;
    colorTmp.setHex(palette[i % palette.length]);
    mesh.setColorAt(i, colorTmp);

    petals.push({
      baseX,
      baseZ,
      maxHeight: 9.5 + r3 * 6.5,
      fallSpeed: 0.42 + r4 * 0.34,
      driftAmp: 1.4 + r5 * 2.2,
      swayFreq: 0.75 + r1 * 0.85,
      tumbleFreq: 1.2 + r2 * 1.6,
      phase: r5 * Math.PI * 2.0,
      scaleX,
      scaleZ,
    });
  }
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  group.add(mesh);

  function update(elapsed = 0, wind = { x: 0.5, z: 0.2, strength: 1.0 }) {
    const wx = wind && typeof wind.x === 'number' ? wind.x : 0.5;
    const wz = wind && typeof wind.z === 'number' ? wind.z : 0.2;
    const wStr = wind && typeof wind.strength === 'number' ? wind.strength : 1.0;

    for (let i = 0; i < n; i++) {
      const p = petals[i];
      const cycle = ((elapsed * p.fallSpeed) / p.maxHeight + p.phase / (Math.PI * 2.0)) % 1.0;
      const y = WALKWAY_Y + 0.04 + (1.0 - cycle) * p.maxHeight;

      const windDrift = cycle * 4.5 * (0.65 + 0.5 * wStr);
      const swayX = Math.sin(elapsed * p.swayFreq + p.phase) * p.driftAmp * 0.55;
      const swayZ = Math.cos(elapsed * (p.swayFreq * 0.83) + p.phase * 1.3) * p.driftAmp * 0.45;

      dummy.position.set(
        p.baseX + wx * windDrift + swayX,
        y,
        p.baseZ + wz * windDrift + swayZ,
      );
      dummy.rotation.set(
        Math.sin(elapsed * p.tumbleFreq + p.phase) * 1.15,
        elapsed * (0.55 + (i % 5) * 0.14) + p.phase,
        Math.cos(elapsed * (p.tumbleFreq * 0.92) + p.phase * 1.7) * 0.95,
      );
      dummy.scale.set(p.scaleX, 1.0, p.scaleZ);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }

  // Initialize cleanly at frame 0
  update(0, { x: 0.5, z: 0.2, strength: 1.0 });

  return {
    group,
    update,
    dispose() {
      petalGeo.dispose();
      petalMat.dispose();
    },
  };
}
