/**
 * Coastal Wind Field, GPU Temple Particles, Circling Shikhar Birds,
 * Procedural Web Audio Ambient Soundscape & Optional Devotee Silhouettes
 * BAPS Shri Swaminarayan Mandir (Aksharwadi), Bhavnagar — v2 3D Replica
 */
import * as THREE from 'three';
import { SKY_MOODS } from './skyPhysics.js';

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
    gl_PointSize = clamp(aSize * uPixelRatio * (180.0 / dist), 1.5, 28.0);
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

    float softDisc = pow(1.0 - d, 2.2);
    vec3 color;
    float roleOpacity;

    if (vType < 0.5) {
      color = vec3(1.0, 0.89, 0.64); // warm golden dust / incense mote
      roleOpacity = uDustOpacity;
    } else if (vType < 1.5) {
      color = mix(vec3(1.0, 0.46, 0.14), vec3(1.0, 0.84, 0.42), pow(1.0 - d, 1.6)); // saffron aarti ember
      roleOpacity = uEmberOpacity;
    } else {
      color = vec3(0.84, 0.94, 1.0); // soft cool-white water mist shimmer
      roleOpacity = uMistOpacity;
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
      positions[i * 3] = (r1 - 0.5) * 22.0; // X: -11 .. +11
      positions[i * 3 + 1] = 2.8 + r2 * 6.4; // Y: 2.8 .. 9.2
      positions[i * 3 + 2] = -9.5 + r3 * 27.0; // Z: -9.5 .. +17.5
      sizes[i] = 0.42 + r4 * 0.48;
    } else if (i < emberEnd) {
      // Type 1: warm rising aarti spark embers around Garbhagruha sanctum & chandelier
      types[i] = 1.0;
      const cluster = i % 4;
      if (cluster === 0) {
        // Central Rangamandap chandelier
        positions[i * 3] = (r1 - 0.5) * 6.2;
        positions[i * 3 + 1] = 4.6 + r2 * 1.4;
        positions[i * 3 + 2] = 3.2 + (r3 - 0.5) * 6.2;
      } else if (cluster === 1) {
        // Central Garbhagruha sanctum
        positions[i * 3] = (r1 - 0.5) * 5.4;
        positions[i * 3 + 1] = 2.6 + r2 * 1.6;
        positions[i * 3 + 2] = -10.8 + (r3 - 0.5) * 4.4;
      } else {
        // Left & right shrine bays
        const side = cluster === 2 ? -1 : 1;
        positions[i * 3] = side * 7.6 + (r1 - 0.5) * 3.8;
        positions[i * 3 + 1] = 2.6 + r2 * 1.4;
        positions[i * 3 + 2] = -11.0 + (r3 - 0.5) * 4.0;
      }
      sizes[i] = 0.36 + r4 * 0.46;
    } else {
      // Type 2: subtle water mist shimmer over the two flanking channels
      types[i] = 2.0;
      const side = i % 2 === 0 ? -1 : 1;
      positions[i * 3] = side * 7.2 + (r1 - 0.5) * 2.0;
      positions[i * 3 + 1] = 0.66 + r2 * 0.42;
      positions[i * 3 + 2] = 25.0 + r3 * 12.0; // exact channel Z span 25..37
      sizes[i] = 0.72 + r4 * 0.65;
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
      centerZ: -10.0 + (r2 - 0.5) * 18.0,
      radiusX: 16.0 + r1 * 24.0,
      radiusZ: 14.0 + r2 * 22.0,
      baseY: 23.0 + r3 * 21.0,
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
// 3. Procedural Web Audio Ambient Soundscape (Muted by default!)
// ---------------------------------------------------------------------------
/**
 * Web Audio API procedural soundscape:
 *  - Gentle resonant bronze temple bell harmonics chiming peacefully every 12-18s
 *  - Ultra-soft filtered coastal breeze pink noise
 * Muted by default and unlocked cleanly only on user gesture via start() / setMuted(false).
 */
export function createAmbientAudio() {
  let ctx = null;
  let masterGain = null;
  let windGain = null;
  let windSource = null;
  let lfoOsc = null;
  let bellTimer = null;
  let isPlaying = false;
  let muted = true;
  let bellToggle = 0;

  function buildPinkNoiseBuffer(audioCtx, seconds = 4.0) {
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

  function ensureContext() {
    if (ctx) return ctx;
    const AudioCtx =
      typeof window !== 'undefined' ? window.AudioContext || window.webkitAudioContext : null;
    if (!AudioCtx) return null;

    ctx = new AudioCtx();
    masterGain = ctx.createGain();
    masterGain.gain.value = 0.0;
    masterGain.connect(ctx.destination);

    // Ultra-soft filtered coastal breeze
    const pinkBuf = buildPinkNoiseBuffer(ctx, 4.5);
    windSource = ctx.createBufferSource();
    windSource.buffer = pinkBuf;
    windSource.loop = true;

    const bandFilter = ctx.createBiquadFilter();
    bandFilter.type = 'bandpass';
    bandFilter.frequency.value = 340;
    bandFilter.Q.value = 0.72;

    const lowFilter = ctx.createBiquadFilter();
    lowFilter.type = 'lowpass';
    lowFilter.frequency.value = 920;

    // Gentle swell LFO mimicking Gulf of Khambhat sea breeze gusts
    lfoOsc = ctx.createOscillator();
    lfoOsc.type = 'sine';
    lfoOsc.frequency.value = 0.095;
    const lfoDepth = ctx.createGain();
    lfoDepth.gain.value = 140;
    lfoOsc.connect(lfoDepth);
    lfoDepth.connect(bandFilter.frequency);

    windGain = ctx.createGain();
    windGain.gain.value = 0.22;

    windSource.connect(bandFilter);
    bandFilter.connect(lowFilter);
    lowFilter.connect(windGain);
    windGain.connect(masterGain);

    windSource.start();
    lfoOsc.start();
    return ctx;
  }

  function ringBell() {
    if (!ctx || muted || !isPlaying || ctx.state !== 'running') return;
    const now = ctx.currentTime;

    // Alternate softly between two serene bronze temple bell registers (D4 / G4-ish)
    const baseFreq = bellToggle % 2 === 0 ? 293.66 : 392.0;
    bellToggle++;

    // Authentic bronze temple bell harmonic ratios & relative decay times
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

  function scheduleNextBell() {
    clearTimeout(bellTimer);
    if (!isPlaying) return;
    // Peaceful irregular chime every 12 to 18 seconds
    const delayMs = 12000 + Math.random() * 6000;
    bellTimer = setTimeout(() => {
      ringBell();
      scheduleNextBell();
    }, delayMs);
  }

  function start() {
    const audioCtx = ensureContext();
    if (!audioCtx) return false;
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    isPlaying = true;
    const targetVol = muted ? 0.0 : 0.65;
    masterGain.gain.cancelScheduledValues(audioCtx.currentTime);
    masterGain.gain.setTargetAtTime(targetVol, audioCtx.currentTime, 0.25);

    if (!muted) {
      // Gentle welcome chime shortly after unmuting
      setTimeout(() => {
        if (!muted && isPlaying) ringBell();
      }, 650);
    }
    scheduleNextBell();
    return true;
  }

  function stop() {
    isPlaying = false;
    clearTimeout(bellTimer);
    bellTimer = null;
    if (ctx && masterGain) {
      masterGain.gain.cancelScheduledValues(ctx.currentTime);
      masterGain.gain.setTargetAtTime(0.0, ctx.currentTime, 0.18);
    }
  }

  function setMuted(flag) {
    muted = Boolean(flag);
    if (!muted && !isPlaying) {
      start();
      return;
    }
    if (ctx && masterGain) {
      if (!muted && ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      masterGain.gain.cancelScheduledValues(ctx.currentTime);
      masterGain.gain.setTargetAtTime(muted ? 0.0 : 0.65, ctx.currentTime, 0.22);
      if (!muted) {
        ringBell();
      }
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
    if (ctx) {
      ctx.close().catch(() => {});
      ctx = null;
    }
  }

  return {
    start,
    stop,
    setMuted,
    ringBell,
    isMuted: () => muted,
    isPlaying: () => isPlaying,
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
    // Rear cream-tiled garden path strolling
    { z: -28.5, xA: -18.0, xB: 18.0, axis: 'x', speed: 0.80, phase: 0.18, colorIdx: 0 },
    { z: -33.0, xA: -22.0, xB: 22.0, axis: 'x', speed: 0.74, phase: 0.68, colorIdx: 3 },
    { z: -37.5, xA: -16.0, xB: 16.0, axis: 'x', speed: 0.68, phase: 0.44, colorIdx: 1 },
    { z: -30.5, xA: -12.0, xB: 12.0, axis: 'x', speed: 0.86, phase: 0.91, colorIdx: 5 },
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
    fig.position.y = 0.64; // elevated campus walkway datum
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
      fig.position.y = 0.64 + Math.abs(Math.sin(elapsed * 4.4 + idx * 1.7)) * 0.022;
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
