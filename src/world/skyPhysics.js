/**
 * Physical Rayleigh + Mie Atmospheric Sky Dome, Volumetric FBM Clouds,
 * Twinkling Stars & Diagonal Volumetric Sunbeam Shafts
 * BAPS Shri Swaminarayan Mandir (Aksharwadi), Bhavnagar — v2 3D Replica
 *
 * Supports all 5 real-photo lighting moods:
 *  - 'sunny'    (Photos 5-7: clear bright Bhavnagar blue + scattered cumulus)
 *  - 'overcast' (Photos 1-2: monsoon soft diffused grey-white cloud deck)
 *  - 'sunset'   (Photo 3: dramatic amber horizon glow behind Akshar Dwar)
 *  - 'twilight' (Photo 4: rose-indigo dusk sky with active pink/magenta LED cornice lights)
 *  - 'night'    (Sandhya Aarti starry deep indigo sky + golden architectural uplights)
 */
import * as THREE from 'three';

function sunDirectionFromAngles(elevationDeg, azimuthDeg) {
  const el = THREE.MathUtils.degToRad(elevationDeg);
  const az = THREE.MathUtils.degToRad(azimuthDeg);
  const cosEl = Math.cos(el);
  return new THREE.Vector3(Math.sin(az) * cosEl, Math.sin(el), Math.cos(az) * cosEl).normalize();
}

export const SKY_MOODS = Object.freeze({
  sunny: {
    id: 'sunny',
    label: 'Sunny Day',
    subtitle: 'Clear Bhavnagar sky & cumulus',
    sunElevationDeg: 47,
    sunAzimuthDeg: 38,
    sunDir: sunDirectionFromAngles(47, 38).toArray(),
    sunColor: 0xfff4df,
    sunIntensity: 3.15,
    zenithColor: 0x1d68c2,
    midSkyColor: 0x5ea5e6,
    horizonColor: 0xd9ebf8,
    groundColor: 0xc2b29b,
    mieColor: 0xfff0cc,
    mieStrength: 0.48,
    sunDiscIntensity: 1.5,
    cloudCoverage: 0.44,
    cloudDensity: 0.72,
    cloudColor: 0xfefefe,
    cloudShadowColor: 0x99b3cc,
    cloudSpeed: 0.011,
    starOpacity: 0.0,
    moonOpacity: 0.0,
    fogColor: 0xd4e5f4,
    fogDensity: 0.0019,
    hemiSky: 0x8cc2f2,
    hemiGround: 0xa6896d,
    hemiIntensity: 1.05,
    exposure: 1.02,
    bloomStrength: 0.06,
    ledAccentColor: 0xffb3c8,
    ledAccentIntensity: 0.0,
    uplightFactor: 0.0,
    sunbeamOpacity: 0.0,
    sunbeamColor: 0xfff1cf,
    dustOpacity: 0.14,
    emberOpacity: 0.02,
    mistOpacity: 0.26,
  },

  overcast: {
    id: 'overcast',
    label: 'Monsoon Overcast',
    subtitle: 'Soft diffused grey-white cloud deck',
    sunElevationDeg: 52,
    sunAzimuthDeg: 22,
    sunDir: sunDirectionFromAngles(52, 22).toArray(),
    sunColor: 0xe6ecf2,
    sunIntensity: 1.65,
    zenithColor: 0x7b8999,
    midSkyColor: 0xaab4bf,
    horizonColor: 0xd9dfe5,
    groundColor: 0x9c9d9a,
    mieColor: 0xeaf0f5,
    mieStrength: 0.22,
    sunDiscIntensity: 0.18,
    cloudCoverage: 0.86,
    cloudDensity: 0.92,
    cloudColor: 0xebeef2,
    cloudShadowColor: 0x8a95a2,
    cloudSpeed: 0.016,
    starOpacity: 0.0,
    moonOpacity: 0.0,
    fogColor: 0xd0d7de,
    fogDensity: 0.0033,
    hemiSky: 0xc8d2dc,
    hemiGround: 0x7f7d76,
    hemiIntensity: 1.28,
    exposure: 0.98,
    bloomStrength: 0.05,
    ledAccentColor: 0xffc6d6,
    ledAccentIntensity: 0.08,
    uplightFactor: 0.12,
    sunbeamOpacity: 0.0,
    sunbeamColor: 0xe8eff5,
    dustOpacity: 0.08,
    emberOpacity: 0.03,
    mistOpacity: 0.34,
  },

  sunset: {
    id: 'sunset',
    label: 'Akshar Sunset',
    subtitle: 'Amber glow behind Akshar Dwar',
    // Placed low behind Akshar Dwar (+Z) slightly off-axis so amber glow frames the gate
    sunElevationDeg: 8.5,
    sunAzimuthDeg: 19,
    sunDir: sunDirectionFromAngles(8.5, 19).toArray(),
    sunColor: 0xffa756,
    sunIntensity: 3.35,
    zenithColor: 0x22386b,
    midSkyColor: 0x985769,
    horizonColor: 0xf49d56,
    groundColor: 0x624334,
    mieColor: 0xffc56c,
    mieStrength: 1.38,
    sunDiscIntensity: 2.1,
    cloudCoverage: 0.56,
    cloudDensity: 0.82,
    cloudColor: 0xffc992,
    cloudShadowColor: 0x5c3e58,
    cloudSpeed: 0.013,
    starOpacity: 0.12,
    moonOpacity: 0.15,
    fogColor: 0xd99268,
    fogDensity: 0.0025,
    hemiSky: 0xb0828f,
    hemiGround: 0x6b4532,
    hemiIntensity: 0.86,
    exposure: 1.06,
    bloomStrength: 0.12,
    ledAccentColor: 0xff6da5,
    ledAccentIntensity: 0.32,
    uplightFactor: 0.52,
    sunbeamOpacity: 0.0,
    sunbeamColor: 0xffb869,
    dustOpacity: 0.18,
    emberOpacity: 0.10,
    mistOpacity: 0.28,
  },

  twilight: {
    id: 'twilight',
    label: 'Rose Twilight',
    subtitle: 'Dusk indigo & magenta cornice glow',
    sunElevationDeg: -2.0,
    sunAzimuthDeg: -24,
    sunDir: sunDirectionFromAngles(-2.0, -24).toArray(),
    sunColor: 0xd973a0,
    sunIntensity: 0.95,
    zenithColor: 0x131b45,
    midSkyColor: 0x45306b,
    horizonColor: 0xc96488,
    groundColor: 0x261d30,
    mieColor: 0xf27da2,
    mieStrength: 0.92,
    sunDiscIntensity: 0.15,
    cloudCoverage: 0.46,
    cloudDensity: 0.65,
    cloudColor: 0xe68da8,
    cloudShadowColor: 0x2d244d,
    cloudSpeed: 0.009,
    starOpacity: 0.62,
    moonOpacity: 0.55,
    fogColor: 0x4e355c,
    fogDensity: 0.0031,
    hemiSky: 0x5f4d87,
    hemiGround: 0x3b2730,
    hemiIntensity: 0.72,
    exposure: 1.08,
    bloomStrength: 0.20,
    ledAccentColor: 0xff3b9a,
    ledAccentIntensity: 1.0,
    uplightFactor: 0.88,
    sunbeamOpacity: 0.0,
    sunbeamColor: 0xf48fb1,
    dustOpacity: 0.10,
    emberOpacity: 0.22,
    mistOpacity: 0.26,
  },

  night: {
    id: 'night',
    label: 'Sandhya Aarti',
    subtitle: 'Starry deep indigo & golden uplights',
    sunElevationDeg: -24.0,
    sunAzimuthDeg: -35,
    sunDir: sunDirectionFromAngles(-24.0, -35).toArray(),
    sunColor: 0x8ea8dc,
    sunIntensity: 0.52,
    zenithColor: 0x050918,
    midSkyColor: 0x0c1532,
    horizonColor: 0x232a4f,
    groundColor: 0x16121b,
    mieColor: 0x5c5b8c,
    mieStrength: 0.28,
    sunDiscIntensity: 0.0,
    cloudCoverage: 0.26,
    cloudDensity: 0.42,
    cloudColor: 0x333f68,
    cloudShadowColor: 0x0b1024,
    cloudSpeed: 0.007,
    starOpacity: 1.0,
    moonOpacity: 1.0,
    fogColor: 0x131934,
    fogDensity: 0.0036,
    hemiSky: 0x324278,
    hemiGround: 0x3b2618,
    hemiIntensity: 0.54,
    exposure: 1.12,
    bloomStrength: 0.24,
    ledAccentColor: 0xff459f,
    ledAccentIntensity: 0.55,
    uplightFactor: 1.0,
    sunbeamOpacity: 0.0,
    sunbeamColor: 0xffc878,
    dustOpacity: 0.06,
    emberOpacity: 0.28,
    mistOpacity: 0.22,
  },
});

const SKY_VERT = /* glsl */ `
  varying vec3 vWorldDir;
  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldDir = normalize(position);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const SKY_FRAG = /* glsl */ `
  precision highp float;

  varying vec3 vWorldDir;

  uniform vec3 uSunDir;
  uniform vec3 uMoonDir;
  uniform vec3 uZenithColor;
  uniform vec3 uMidSkyColor;
  uniform vec3 uHorizonColor;
  uniform vec3 uGroundColor;
  uniform vec3 uMieColor;
  uniform float uMieStrength;
  uniform float uSunDiscIntensity;

  uniform vec3 uCloudColor;
  uniform vec3 uCloudShadowColor;
  uniform float uCloudCoverage;
  uniform float uCloudDensity;
  uniform vec2 uCloudOffset;

  uniform float uStarOpacity;
  uniform float uMoonOpacity;
  uniform float uTime;

  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  float hash13(vec3 p3) {
    p3 = fract(p3 * 0.1031);
    p3 += dot(p3, p3.zyx + 31.32);
    return fract((p3.x + p3.y) * p3.z);
  }

  float valueNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);

    float a = hash12(i);
    float b = hash12(i + vec2(1.0, 0.0));
    float c = hash12(i + vec2(0.0, 1.0));
    float d = hash12(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  // 5-octave drifting FBM for realistic volumetric Bhavnagar cumulus & monsoon decks
  float fbmClouds(vec2 p) {
    float v = 0.0;
    float a = 0.52;
    mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
    for (int i = 0; i < 5; i++) {
      v += a * valueNoise(p);
      p = rot * p * 2.04 + vec2(17.1, 31.7);
      a *= 0.49;
    }
    return v;
  }

  vec3 computeStarfield(vec3 dir) {
    // Spherical grid projection for crisp twinkling stars with varied warmth
    vec3 stars = vec3(0.0);
    for (int layer = 0; layer < 2; layer++) {
      float scale = layer == 0 ? 150.0 : 250.0;
      vec3 sp = dir * scale;
      vec3 id = floor(sp);
      vec3 f = fract(sp) - 0.5;
      float rnd = hash13(id);
      if (rnd > 0.968) {
        vec3 jitter = vec3(
          hash13(id + 1.1) - 0.5,
          hash13(id + 2.3) - 0.5,
          hash13(id + 3.7) - 0.5
        ) * 0.42;
        float dist = length(f - jitter);
        float size = layer == 0 ? 0.14 : 0.10;
        float point = smoothstep(size, 0.01, dist);
        float twinkle = 0.68 + 0.32 * sin(uTime * (1.8 + rnd * 3.8) + rnd * 91.0);
        vec3 sCol = mix(vec3(0.76, 0.86, 1.0), vec3(1.0, 0.93, 0.80), hash13(id + 7.9));
        stars += sCol * point * twinkle * (layer == 0 ? 1.15 : 0.72);
      }
    }
    return stars;
  }

  void main() {
    vec3 dir = normalize(vWorldDir);
    vec3 sunDir = normalize(uSunDir);
    vec3 moonDir = normalize(uMoonDir);

    float elev = clamp(dir.y, -1.0, 1.0);
    float upFactor = max(elev, 0.0);

    // Rayleigh-inspired vertical gradient with crisp coastal horizon scattering band
    float midT = pow(upFactor, 0.42);
    float zenT = pow(upFactor, 0.88);
    vec3 sky = mix(uHorizonColor, uMidSkyColor, midT);
    sky = mix(sky, uZenithColor, zenT);

    // Subtle atmospheric Rayleigh optical-depth horizon brightening
    float horizonGlow = exp(-abs(elev) * 9.5);
    sky = mix(sky, uHorizonColor * 1.08, horizonGlow * 0.35);

    // Warm ground hemisphere bounce below the horizon
    if (elev < 0.0) {
      sky = mix(uHorizonColor * 0.92, uGroundColor, smoothstep(0.0, -0.35, elev));
    }

    // Mie forward scattering aureole around the solar direction
    float sunCos = max(dot(dir, sunDir), 0.0);
    float mieBroad = pow(sunCos, 5.0) * 0.45;
    float mieTight = pow(sunCos, 42.0) * 0.85;
    float mieHorizonBoost = 0.55 + 0.95 * exp(-upFactor * 4.2);
    sky += uMieColor * (mieBroad + mieTight) * uMieStrength * mieHorizonBoost * smoothstep(-0.22, 0.05, elev);

    // Subtle twilight/sunset opposite horizon pink-blue belt (Belt of Venus)
    float antiSun = max(dot(dir, -normalize(vec3(sunDir.x, 0.0, sunDir.z))), 0.0);
    sky += uMieColor * 0.14 * antiSun * exp(-abs(elev - 0.08) * 10.0) * min(uMieStrength, 1.0);

    // Twinkling stars (visible during twilight & Sandhya Aarti night)
    if (uStarOpacity > 0.005 && elev > 0.02) {
      vec3 stars = computeStarfield(dir) * uStarOpacity * smoothstep(0.02, 0.24, elev);
      sky += stars;
    }

    // Soft glowing moon at twilight & night
    if (uMoonOpacity > 0.005 && elev > -0.05) {
      float moonCos = dot(dir, moonDir);
      float moonDisc = smoothstep(0.99905, 0.99945, moonCos);
      float moonHalo = pow(max(moonCos, 0.0), 90.0) * 0.48 + pow(max(moonCos, 0.0), 12.0) * 0.12;
      sky += vec3(0.84, 0.90, 1.0) * (moonDisc * 1.45 + moonHalo) * uMoonOpacity * smoothstep(-0.04, 0.08, elev);
    }

    // Crisp solar disc with soft atmospheric limb darkening
    if (uSunDiscIntensity > 0.005 && elev > -0.08) {
      float disc = smoothstep(0.99915, 0.99958, sunCos);
      float corona = pow(sunCos, 380.0) * 1.25;
      sky += uMieColor * (disc * 2.8 + corona) * uSunDiscIntensity * smoothstep(-0.05, 0.04, elev);
    }

    // Animated drifting multi-octave FBM volumetric cumulus clouds
    if (elev > 0.005 && uCloudCoverage > 0.01) {
      // Curved sky shell projection prevents horizon stretching and polar pinching
      vec2 cloudUV = dir.xz / (elev + 0.17) * 1.15 + uCloudOffset;
      float nBase = fbmClouds(cloudUV);
      float nDetail = fbmClouds(cloudUV * 2.45 - uCloudOffset * 0.65);
      float rawCloud = mix(nBase, nDetail, 0.28);

      float thresh = mix(0.76, 0.22, uCloudCoverage);
      float alpha = smoothstep(thresh, thresh + 0.24, rawCloud) * uCloudDensity;

      // Approximate sunward self-shadowing / silver lining
      vec2 sunStep = normalize(sunDir.xz + vec2(0.0001)) * 0.16;
      float nSun = fbmClouds(cloudUV + sunStep);
      float selfLight = clamp(1.0 - (nSun - rawCloud) * 3.1, 0.15, 1.0);
      float silverLining = pow(sunCos, 8.0) * (1.0 - alpha * 0.55) * 0.65;

      vec3 cColor = mix(uCloudShadowColor, uCloudColor, selfLight * 0.85 + 0.12);
      cColor += uMieColor * silverLining * uMieStrength * 0.65;

      // Smooth atmospheric fade toward the horizon
      float horizonFade = smoothstep(0.005, 0.18, elev);
      alpha *= horizonFade;
      sky = mix(sky, cColor, alpha);
    }

    // Blend residual ground haze right at the horizon crease
    sky = mix(sky, mix(uHorizonColor, uGroundColor, 0.25), smoothstep(0.02, -0.08, elev) * 0.6);

    gl_FragColor = vec4(sky, 1.0);
  }
`;

/**
 * Custom GLSL Rayleigh + Mie atmospheric sky dome with animated FBM cumulus clouds & stars.
 */
export function createPhysicalSkyDome(initialMood = 'sunny') {
  const group = new THREE.Group();
  group.name = 'PhysicalSkyDome';

  const startCfg = SKY_MOODS[initialMood] || SKY_MOODS.sunny;
  const sunDirVec = new THREE.Vector3(...startCfg.sunDir).normalize();
  const moonDirVec = new THREE.Vector3(0.42, 0.54, -0.73).normalize();

  const uniforms = {
    uSunDir: { value: sunDirVec.clone() },
    uMoonDir: { value: moonDirVec.clone() },
    uZenithColor: { value: new THREE.Color(startCfg.zenithColor) },
    uMidSkyColor: { value: new THREE.Color(startCfg.midSkyColor) },
    uHorizonColor: { value: new THREE.Color(startCfg.horizonColor) },
    uGroundColor: { value: new THREE.Color(startCfg.groundColor) },
    uMieColor: { value: new THREE.Color(startCfg.mieColor) },
    uMieStrength: { value: startCfg.mieStrength },
    uSunDiscIntensity: { value: startCfg.sunDiscIntensity },
    uCloudColor: { value: new THREE.Color(startCfg.cloudColor) },
    uCloudShadowColor: { value: new THREE.Color(startCfg.cloudShadowColor) },
    uCloudCoverage: { value: startCfg.cloudCoverage },
    uCloudDensity: { value: startCfg.cloudDensity },
    uCloudOffset: { value: new THREE.Vector2(0, 0) },
    uStarOpacity: { value: startCfg.starOpacity },
    uMoonOpacity: { value: startCfg.moonOpacity },
    uTime: { value: 0 },
  };

  const geometry = new THREE.SphereGeometry(950, 48, 24);
  const material = new THREE.ShaderMaterial({
    vertexShader: SKY_VERT,
    fragmentShader: SKY_FRAG,
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'AtmosphericSkySphere';
  mesh.frustumCulled = false;
  mesh.renderOrder = -100;
  group.add(mesh);

  // Interpolation target colors/values for smooth mood cross-fades
  let currentMoodId = startCfg.id;
  let targetCfg = startCfg;
  let cloudSpeed = startCfg.cloudSpeed;
  let lastElapsed = 0;
  let hasSunOverride = false;
  const overrideSunDir = new THREE.Vector3();

  const targetSunDir = sunDirVec.clone();
  const targetZenith = new THREE.Color(startCfg.zenithColor);
  const targetMid = new THREE.Color(startCfg.midSkyColor);
  const targetHorizon = new THREE.Color(startCfg.horizonColor);
  const targetGround = new THREE.Color(startCfg.groundColor);
  const targetMie = new THREE.Color(startCfg.mieColor);
  const targetCloud = new THREE.Color(startCfg.cloudColor);
  const targetCloudShadow = new THREE.Color(startCfg.cloudShadowColor);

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
    targetSunDir.set(...targetCfg.sunDir).normalize();
  }

  function setMood(moodId, immediate = false) {
    const cfg = SKY_MOODS[moodId] || SKY_MOODS.sunny;
    currentMoodId = cfg.id;
    targetCfg = cfg;
    hasSunOverride = false;

    targetSunDir.set(...cfg.sunDir).normalize();
    targetZenith.setHex(cfg.zenithColor);
    targetMid.setHex(cfg.midSkyColor);
    targetHorizon.setHex(cfg.horizonColor);
    targetGround.setHex(cfg.groundColor);
    targetMie.setHex(cfg.mieColor);
    targetCloud.setHex(cfg.cloudColor);
    targetCloudShadow.setHex(cfg.cloudShadowColor);

    if (immediate) {
      uniforms.uSunDir.value.copy(targetSunDir);
      uniforms.uZenithColor.value.copy(targetZenith);
      uniforms.uMidSkyColor.value.copy(targetMid);
      uniforms.uHorizonColor.value.copy(targetHorizon);
      uniforms.uGroundColor.value.copy(targetGround);
      uniforms.uMieColor.value.copy(targetMie);
      uniforms.uMieStrength.value = cfg.mieStrength;
      uniforms.uSunDiscIntensity.value = cfg.sunDiscIntensity;
      uniforms.uCloudColor.value.copy(targetCloud);
      uniforms.uCloudShadowColor.value.copy(targetCloudShadow);
      uniforms.uCloudCoverage.value = cfg.cloudCoverage;
      uniforms.uCloudDensity.value = cfg.cloudDensity;
      uniforms.uStarOpacity.value = cfg.starOpacity;
      uniforms.uMoonOpacity.value = cfg.moonOpacity;
      cloudSpeed = cfg.cloudSpeed;
    }
    return cfg;
  }

  function update(elapsed = 0, windVec = { x: 0.65, z: 0.35, strength: 1.0 }) {
    const dt = Math.max(0.0, Math.min(elapsed - lastElapsed, 0.1));
    lastElapsed = elapsed;

    uniforms.uTime.value = elapsed;

    // Smooth atmospheric cross-fade when switching moods
    const blend = 1.0 - Math.exp(-3.2 * (dt > 0 ? dt : 0.016));
    if (hasSunOverride) {
      targetSunDir.copy(overrideSunDir);
      uniforms.uSunDir.value.copy(overrideSunDir);
    } else {
      uniforms.uSunDir.value.lerp(targetSunDir, blend).normalize();
    }
    uniforms.uZenithColor.value.lerp(targetZenith, blend);
    uniforms.uMidSkyColor.value.lerp(targetMid, blend);
    uniforms.uHorizonColor.value.lerp(targetHorizon, blend);
    uniforms.uGroundColor.value.lerp(targetGround, blend);
    uniforms.uMieColor.value.lerp(targetMie, blend);
    uniforms.uCloudColor.value.lerp(targetCloud, blend);
    uniforms.uCloudShadowColor.value.lerp(targetCloudShadow, blend);

    uniforms.uMieStrength.value += (targetCfg.mieStrength - uniforms.uMieStrength.value) * blend;
    uniforms.uSunDiscIntensity.value += (targetCfg.sunDiscIntensity - uniforms.uSunDiscIntensity.value) * blend;
    uniforms.uCloudCoverage.value += (targetCfg.cloudCoverage - uniforms.uCloudCoverage.value) * blend;
    uniforms.uCloudDensity.value += (targetCfg.cloudDensity - uniforms.uCloudDensity.value) * blend;
    uniforms.uStarOpacity.value += (targetCfg.starOpacity - uniforms.uStarOpacity.value) * blend;
    uniforms.uMoonOpacity.value += (targetCfg.moonOpacity - uniforms.uMoonOpacity.value) * blend;
    cloudSpeed += (targetCfg.cloudSpeed - cloudSpeed) * blend;

    // Drift volumetric FBM clouds gently with the coastal wind
    const wx = windVec && typeof windVec.x === 'number' ? windVec.x : 0.7;
    const wz = windVec && typeof windVec.z === 'number' ? windVec.z : 0.3;
    const stepDt = dt > 0 ? dt : 0.016;
    uniforms.uCloudOffset.value.x += (wx * 0.65 + 0.35) * cloudSpeed * stepDt;
    uniforms.uCloudOffset.value.y += (wz * 0.55 + 0.15) * cloudSpeed * stepDt;
  }

  return {
    group,
    mesh,
    uniforms,
    setMood,
    setSunDirectionOverride,
    clearSunDirectionOverride,
    isSunDirectionOverridden: () => hasSunOverride,
    update,
    getMood: () => currentMoodId,
    getSunDirection: () => uniforms.uSunDir.value.clone(),
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}

// ---------------------------------------------------------------------------
// Volumetric Diagonal Sunbeam Shafts across Forecourt & Rangamandap
// ---------------------------------------------------------------------------
const BEAM_VERT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalWorld;
  varying vec3 vViewDir;

  void main() {
    vUv = uv;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vNormalWorld = normalize(mat3(modelMatrix) * normal);
    vViewDir = normalize(cameraPosition - worldPos.xyz);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const BEAM_FRAG = /* glsl */ `
  precision highp float;

  varying vec2 vUv;
  varying vec3 vNormalWorld;
  varying vec3 vViewDir;

  uniform vec3 uColor;
  uniform float uOpacity;
  uniform float uTime;
  uniform float uPhase;

  void main() {
    // Soft feathered beam profile across width (vUv.x) and length (vUv.y)
    float lateral = sin(vUv.x * 3.14159265);
    lateral = pow(max(lateral, 0.0), 2.35);

    float verticalFade = smoothstep(0.0, 0.32, vUv.y) * smoothstep(1.0, 0.22, vUv.y);
    // Subtle shimmering streaks gliding down the light shaft
    float streak =
      0.72 +
      0.18 * sin(vUv.x * 19.0 + uPhase + uTime * 0.24) +
      0.10 * sin(vUv.x * 33.0 - uTime * 0.36 + vUv.y * 5.0);

    // Fade smoothly when viewed nearly edge-on so flat planes never create harsh lines
    float facing = pow(abs(dot(normalize(vNormalWorld), normalize(vViewDir))), 0.85);

    float alpha = lateral * verticalFade * streak * facing * uOpacity;
    if (alpha < 0.002) discard;

    gl_FragColor = vec4(uColor, alpha);
  }
`;

/**
 * Soft additive-blended diagonal light-shaft planes slanted from the sun direction
 * across the ceremonial forecourt walkway and Rangamandap bay.
 * Strongest in 'sunset' and 'sunny', softly faded out at 'night'.
 */
export function createVolumetricSunbeams(initialMood = 'sunny') {
  const group = new THREE.Group();
  group.name = 'VolumetricSunbeams';

  const cfg = SKY_MOODS[initialMood] || SKY_MOODS.sunny;
  const shaftSpecs = [
    // Forecourt & axial walkway shafts framing Nilkanth Varni & Akshar Dwar
    { x: -3.2, y: 11.5, z: 46.0, w: 6.5, h: 28.0, phase: 0.4, scale: 0.85 },
    { x: 2.8, y: 12.2, z: 38.0, w: 7.4, h: 30.0, phase: 1.7, scale: 0.92 },
    { x: -1.4, y: 13.0, z: 27.5, w: 8.2, h: 31.0, phase: 3.1, scale: 0.95 },
    // Mandir portico & marble terrace entrance shafts
    { x: 0.0, y: 11.2, z: 16.2, w: 6.4, h: 24.0, phase: 2.2, scale: 1.0 },
    { x: -5.4, y: 10.6, z: 12.0, w: 4.8, h: 22.0, phase: 4.6, scale: 0.72 },
    // Interior Rangamandap diagonal divine light shafts
    { x: 0.4, y: 9.0, z: 3.4, w: 4.8, h: 17.5, phase: 5.5, scale: 1.08 },
    { x: 3.8, y: 9.6, z: 1.2, w: 3.8, h: 16.5, phase: 0.9, scale: 0.74 },
  ];

  const baseGeo = new THREE.PlaneGeometry(1, 1);
  const shafts = [];
  const targetColor = new THREE.Color(cfg.sunbeamColor);
  let targetOpacity = cfg.sunbeamOpacity;
  let currentOpacity = cfg.sunbeamOpacity;
  const targetSunDir = new THREE.Vector3(...cfg.sunDir).normalize();
  const currentSunDir = targetSunDir.clone();

  const upVec = new THREE.Vector3(0, 1, 0);
  const slantQuat = new THREE.Quaternion();

  for (const spec of shaftSpecs) {
    const mat = new THREE.ShaderMaterial({
      vertexShader: BEAM_VERT,
      fragmentShader: BEAM_FRAG,
      uniforms: {
        uColor: { value: new THREE.Color(cfg.sunbeamColor) },
        uOpacity: { value: cfg.sunbeamOpacity * spec.scale },
        uTime: { value: 0 },
        uPhase: { value: spec.phase },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });

    const holder = new THREE.Group();
    holder.position.set(spec.x, spec.y, spec.z);

    // Crossed twin planes give soft volumetric presence from every orbit angle
    const pA = new THREE.Mesh(baseGeo, mat);
    pA.scale.set(spec.w, spec.h, 1);
    pA.renderOrder = 20;

    const pB = new THREE.Mesh(baseGeo, mat);
    pB.scale.set(spec.w, spec.h, 1);
    pB.rotation.y = Math.PI * 0.42;
    pB.renderOrder = 20;

    holder.add(pA, pB);
    group.add(holder);
    shafts.push({ holder, mat, scale: spec.scale });
  }

  function applySunSlant(dir) {
    // Tilt gently along solar vector (clamped so low sunset shafts stay gracefully angled)
    const clampedDir = dir.clone();
    clampedDir.y = Math.max(0.32, Math.abs(clampedDir.y));
    clampedDir.normalize();
    slantQuat.setFromUnitVectors(upVec, clampedDir);
    for (const s of shafts) {
      s.holder.quaternion.copy(slantQuat);
    }
  }

  applySunSlant(currentSunDir);
  group.visible = currentOpacity > 0.004;

  function setMood(moodId, immediate = false) {
    const nextCfg = SKY_MOODS[moodId] || SKY_MOODS.sunny;
    targetColor.setHex(nextCfg.sunbeamColor);
    targetOpacity = nextCfg.sunbeamOpacity;
    targetSunDir.set(...nextCfg.sunDir).normalize();

    if (immediate) {
      currentOpacity = targetOpacity;
      currentSunDir.copy(targetSunDir);
      applySunSlant(currentSunDir);
      for (const s of shafts) {
        s.mat.uniforms.uColor.value.copy(targetColor);
        s.mat.uniforms.uOpacity.value = currentOpacity * s.scale;
      }
      group.visible = currentOpacity > 0.004;
    }
  }

  let lastElapsed = 0;
  function update(elapsed = 0) {
    const dt = Math.max(0.0, Math.min(elapsed - lastElapsed, 0.1));
    lastElapsed = elapsed;
    const blend = 1.0 - Math.exp(-2.8 * (dt > 0 ? dt : 0.016));

    currentOpacity += (targetOpacity - currentOpacity) * blend;
    currentSunDir.lerp(targetSunDir, blend).normalize();
    applySunSlant(currentSunDir);

    group.visible = currentOpacity > 0.004;
    if (!group.visible) return;

    for (const s of shafts) {
      s.mat.uniforms.uTime.value = elapsed;
      s.mat.uniforms.uColor.value.lerp(targetColor, blend);
      s.mat.uniforms.uOpacity.value = currentOpacity * s.scale;
    }
  }

  return {
    group,
    setMood,
    update,
    dispose() {
      baseGeo.dispose();
      for (const s of shafts) {
        s.mat.dispose();
      }
    },
  };
}
