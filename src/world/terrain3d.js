/**
 * Campus Terrain 3D, Exact Analytical Heightfield, Sliding Collision & Walk Physics
 * BAPS Shri Swaminarayan Mandir (Aksharwadi), Bhavnagar — v2 3D Replica
 *
 * Coordinate convention (glTF Y-up, meters, front faces +Z, rear faces -Z):
 * - Outer road level (Aksharwadi Marg): Z > 66.5, Y = 0.0 (forecourt apron Z = 66.5..82 at Y = 0.0)
 * - Akshar Dwar steps: 4 broad steps (0.16m each) climbing Z = 66.5 (Y=0.0) -> Z = 64.5 (Y=0.64)
 * - Axial ceremonial walkway & gardens: Y = 0.64 across Z = 64.5 .. -58.0 (X: -43.5 .. +43.5)
 *     * Akshar Dwar centered at (0, 0.64, 59.5)
 *     * Golden Nilkanth Varni Murti at (0, 0.64, 30.0), solid circular pedestal radius 2.5m
 *     * 2 flanking water channels at X = ±7.2, Z = 25.0 .. 37.0 (width 2.2m)
 * - Mandir front broad marble steps: 8 steps (0.18m each) climbing Z = 22.2 (Y=0.64) -> Z = 19.0 (Y=2.08), width 11.2m
 * - Mandir marble apron terrace: Y = 2.08 across X: -19.5 .. +19.5, Z: -32.5 .. +19.0 (39.0m × 51.5m)
 * - Rear pradakshina steps: 8 steps (0.18m each) dropping Z = -32.5 (Y=2.08) -> Z = -35.7 (Y=0.64), width 5.6m
 * - Rear cream-tiled walkway: Y = 0.64 across Z = -35.7 .. -57.0 (compound minZ = -58.0)
 */
import * as THREE from 'three';
import {
  WALKWAY_Y,
  DECK_Y,
  REAR_SHIFT_Z,
  MANDIR_BOUNDS,
  AKSHAR_DWAR_POS,
  NILKANTH_VARNI_POS,
  FRONT_STEPS_RANGE,
  REAR_STEPS_RANGE,
  COMPOUND_BOUNDS,
  GARBHAGRUHA_BOUNDS,
} from '../templeLayout.js';

export const CAMPUS_CONSTANTS = Object.freeze({
  ROAD_Y: 0.0,
  WALKWAY_Y,
  TERRACE_Y: DECK_Y,
  REAR_SHIFT_Z,

  // Campus compound elevated perimeter (front gate steps drop to road at Z = 64.5)
  COMPOUND_MIN_X: COMPOUND_BOUNDS.minX,
  COMPOUND_MAX_X: COMPOUND_BOUNDS.maxX,
  COMPOUND_MIN_Z: COMPOUND_BOUNDS.minZ,
  COMPOUND_MAX_Z: 64.5,
  OUTER_FENCE_Z: COMPOUND_BOUNDS.maxZ,

  // Akshar Dwar steps & gate
  GATE_STEPS_START_Z: 66.5,
  GATE_STEPS_END_Z: 64.5,
  GATE_STEPS_COUNT: 4,
  GATE_STEPS_HALF_W: 20.0,
  GATE_OPENING_HALF_W: 8.8,
  AKSHAR_DWAR_Z: AKSHAR_DWAR_POS[2],

  // Nilkanth Varni Murti pedestal
  MURTI_X: NILKANTH_VARNI_POS[0],
  MURTI_Z: NILKANTH_VARNI_POS[2],
  MURTI_RADIUS: 2.5,

  // Flanking reflecting water channels
  CHANNEL_OFFSET_X: 7.2,
  CHANNEL_HALF_WIDTH: 1.1,
  CHANNEL_MIN_Z: 25.0,
  CHANNEL_MAX_Z: 37.0,

  // Mandir wide marble apron terrace & steps (derived from MANDIR_BOUNDS: 39.0m × 51.5m)
  TERRACE_MIN_X: MANDIR_BOUNDS.minX,
  TERRACE_MAX_X: MANDIR_BOUNDS.maxX,
  TERRACE_HALF_W: MANDIR_BOUNDS.maxX,
  TERRACE_MAX_Z: MANDIR_BOUNDS.maxZ,
  TERRACE_MIN_Z: MANDIR_BOUNDS.minZ,
  FRONT_STEPS_START_Z: FRONT_STEPS_RANGE.maxZ,
  FRONT_STEPS_END_Z: FRONT_STEPS_RANGE.minZ,
  FRONT_STEPS_HALF_W: FRONT_STEPS_RANGE.halfWidth,
  FRONT_STEPS_COUNT: FRONT_STEPS_RANGE.steps,
  REAR_STEPS_START_Z: REAR_STEPS_RANGE.maxZ,
  REAR_STEPS_END_Z: REAR_STEPS_RANGE.minZ,
  REAR_STEPS_HALF_W: REAR_STEPS_RANGE.halfWidth,
  REAR_STEPS_COUNT: REAR_STEPS_RANGE.steps,

  // Garbhagruha inner sanctum solid masonry footprint (synced to v4 GARBHAGRUHA_BOUNDS)
  SANCTUM_MIN_X: GARBHAGRUHA_BOUNDS.minX,
  SANCTUM_MAX_X: GARBHAGRUHA_BOUNDS.maxX,
  SANCTUM_MIN_Z: GARBHAGRUHA_BOUNDS.minZ,
  SANCTUM_MAX_Z: GARBHAGRUHA_BOUNDS.maxZ,
  SANCTUM_MAX_Y: GARBHAGRUHA_BOUNDS.maxY,

  // Surrounding Saurashtra / Bhavnagar terrain skirt (covers 500m aerial zoom seamlessly)
  TERRAIN_OUTER_RADIUS: 720.0,
});

// ---------------------------------------------------------------------------
// Deterministic smooth 2D noise for Bhavnagar coastal plains & distant ridges
// ---------------------------------------------------------------------------
function hash2(ix, iz) {
  const n = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function smoothNoise2(x, z) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3.0 - 2.0 * fx);
  const uz = fz * fz * (3.0 - 2.0 * fz);

  const a = hash2(ix, iz);
  const b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1);
  const d = hash2(ix + 1, iz + 1);

  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

function fbm2(x, z, octaves = 4) {
  let sum = 0.0;
  let amp = 0.5;
  let freq = 1.0;
  let norm = 0.0;
  for (let i = 0; i < octaves; i++) {
    sum += amp * smoothNoise2(x * freq, z * freq);
    norm += amp;
    freq *= 2.03;
    amp *= 0.48;
  }
  return sum / norm;
}

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0.0, Math.min(1.0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3.0 - 2.0 * t);
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

/**
 * Signed distance from the outer rectangular compound perimeter (0 at wall, >0 outside).
 */
function distanceOutsideCampus(x, z) {
  const dx = Math.max(
    CAMPUS_CONSTANTS.COMPOUND_MIN_X - x,
    x - CAMPUS_CONSTANTS.COMPOUND_MAX_X,
    0.0
  );
  const dz = Math.max(
    CAMPUS_CONSTANTS.COMPOUND_MIN_Z - z,
    z - CAMPUS_CONSTANTS.GATE_STEPS_START_Z,
    0.0
  );
  return Math.hypot(dx, dz);
}

/**
 * Gentle real-world Bhavnagar coastal plains & distant undulating Saurashtra hills.
 * Stays flush at Y = 0.0 along the compound boundary and Aksharwadi Marg road corridor.
 */
export function getSurroundingTerrainHeight(x, z) {
  const distOut = distanceOutsideCampus(x, z);
  if (distOut <= 0.0) return 0.0;

  // Keep Aksharwadi Marg corridor flat for clean road & approach geometry
  const roadCorridorMask =
    (1.0 - smoothstep(74.0, 96.0, z)) *
    smoothstep(65.5, 67.5, z) *
    (1.0 - smoothstep(72.0, 118.0, Math.abs(x)));
  const edgeBlend = smoothstep(3.0, 58.0, distOut) * (1.0 - roadCorridorMask);
  if (edgeBlend <= 0.0001) return 0.0;

  const r = Math.hypot(x, z - 8.0);
  const broadRolling = (fbm2(x * 0.0085 + 11.4, z * 0.0085 - 5.2, 4) - 0.42) * 7.8;
  const fineDune = (fbm2(x * 0.028 - 3.7, z * 0.028 + 8.1, 3) - 0.5) * 1.45;

  // Subtle distant Saurashtra ridge ring rising softly (165m .. 460m), tapering gently to horizon (720m)
  const ridgeRise = smoothstep(155.0, 290.0, r) * (1.0 - 0.45 * smoothstep(490.0, 700.0, r));
  const ridgeWave =
    Math.pow(fbm2(x * 0.0064 + 24.0, z * 0.0064 + 19.0, 4), 1.35) * 18.0;

  // Slightly lower, flatter salt-pan / coastal plain feeling toward the East (+X)
  const coastalFlatten = 1.0 - 0.48 * smoothstep(75.0, 280.0, x);
  const horizonTaper = 1.0 - 0.35 * smoothstep(470.0, 710.0, r);

  const height =
    (broadRolling + fineDune) * edgeBlend * coastalFlatten * horizonTaper +
    ridgeWave * ridgeRise * (1.0 - roadCorridorMask * 0.85);
  // Prevent deep dips that would expose backfaces or drop harshly below road datum
  return Math.max(-0.35, height);
}

/**
 * Exact analytical walkable ground heightfield matching the real v4 Aksharwadi elevations & stairs.
 */
export function getWalkableGroundY(x, z) {
  const C = CAMPUS_CONSTANTS;

  // 1. Wide open Mandir marble apron terrace (X: -19.5..19.5, Z: -32.5..19.0, Y = 2.08)
  if (
    x >= C.TERRACE_MIN_X &&
    x <= C.TERRACE_MAX_X &&
    z <= C.TERRACE_MAX_Z &&
    z >= C.TERRACE_MIN_Z
  ) {
    return C.TERRACE_Y;
  }

  // 1b. Front 8 broad marble steps: Z = 22.2 (0.64) -> Z = 19.0 (2.08), width 11.2m (|X| <= 5.6)
  if (
    Math.abs(x) <= C.FRONT_STEPS_HALF_W &&
    z > C.FRONT_STEPS_END_Z &&
    z <= C.FRONT_STEPS_START_Z
  ) {
    const span = C.FRONT_STEPS_START_Z - C.FRONT_STEPS_END_Z; // 3.2m
    const t = clamp((C.FRONT_STEPS_START_Z - z) / span, 0.0, 1.0);
    const stepIdx = Math.max(0, Math.min(C.FRONT_STEPS_COUNT, Math.ceil(t * C.FRONT_STEPS_COUNT - 1e-6)));
    return C.WALKWAY_Y + stepIdx * ((C.TERRACE_Y - C.WALKWAY_Y) / C.FRONT_STEPS_COUNT);
  }

  // 1c. Rear pradakshina 8 steps: Z = -32.5 (2.08) -> Z = -35.7 (0.64), width 5.6m (|X| <= 2.8)
  if (
    Math.abs(x) <= C.REAR_STEPS_HALF_W &&
    z < C.REAR_STEPS_START_Z &&
    z >= C.REAR_STEPS_END_Z
  ) {
    const span = C.REAR_STEPS_START_Z - C.REAR_STEPS_END_Z; // 3.2m
    const t = clamp((z - C.REAR_STEPS_END_Z) / span, 0.0, 1.0);
    const stepIdx = Math.max(0, Math.min(C.REAR_STEPS_COUNT, Math.ceil(t * C.REAR_STEPS_COUNT - 1e-6)));
    return C.WALKWAY_Y + stepIdx * ((C.TERRACE_Y - C.WALKWAY_Y) / C.REAR_STEPS_COUNT);
  }

  // 2. Forecourt / Akshar Dwar 4 broad steps: Z = 66.5 (0.0) -> Z = 64.5 (0.64), 0.16m each
  if (z > C.GATE_STEPS_END_Z && z <= C.GATE_STEPS_START_Z && Math.abs(x) <= C.GATE_STEPS_HALF_W) {
    const span = C.GATE_STEPS_START_Z - C.GATE_STEPS_END_Z; // 2.0m
    const t = clamp((C.GATE_STEPS_START_Z - z) / span, 0.0, 1.0);
    const stepIdx = Math.max(0, Math.min(C.GATE_STEPS_COUNT, Math.ceil(t * C.GATE_STEPS_COUNT - 1e-6)));
    return C.ROAD_Y + stepIdx * ((C.WALKWAY_Y - C.ROAD_Y) / C.GATE_STEPS_COUNT);
  }

  // 3. Elevated campus walkway, gardens & rear cream-tiled walkway (Z = -58.0 .. 64.5)
  if (
    x >= C.COMPOUND_MIN_X &&
    x <= C.COMPOUND_MAX_X &&
    z >= C.COMPOUND_MIN_Z &&
    z <= C.COMPOUND_MAX_Z
  ) {
    return C.WALKWAY_Y;
  }

  // 4. Outer forecourt & Aksharwadi Marg (Z > 64.5)
  if (z > C.GATE_STEPS_START_Z && z <= 82.0 && Math.abs(x) <= 95.0) {
    return C.ROAD_Y;
  }

  // 5. Seamless surrounding Bhavnagar coastal plains terrain
  return getSurroundingTerrainHeight(x, z);
}

/**
 * Helper to create an efficient annular skirt mesh around the rectangular campus boundary
 * transitioning smoothly to a 720m circular horizon ring (zero abrupt slab edge at 500m zoom).
 */
function buildTerrainSkirtGeometry() {
  const C = CAMPUS_CONSTANTS;
  const centerX = 0.0;
  const centerZ = 0.5 * (C.COMPOUND_MIN_Z + C.GATE_STEPS_START_Z);
  const innerHalfX = C.COMPOUND_MAX_X - 1.2; // slight overlap tucked beneath wall
  const innerMinZ = C.COMPOUND_MIN_Z + 1.2;
  const innerMaxZ = C.GATE_STEPS_START_Z - 0.6;
  const outerR = C.TERRAIN_OUTER_RADIUS; // 720m total -> ~670m beyond compound walls

  const radialSegs = 42;
  const angularSegs = 128;

  const vertCount = (radialSegs + 1) * (angularSegs + 1);
  const positions = new Float32Array(vertCount * 3);
  const colors = new Float32Array(vertCount * 3);
  const indices = [];

  // Palette for warm Bhavnagar sandstone-earth fading into muted Saurashtra scrub green & horizon haze
  const cSandstone = new THREE.Color(0xc2a47d);
  const cOchreEarth = new THREE.Color(0xb28f67);
  const cScrubGreen = new THREE.Color(0x6b7f54);
  const cOliveGrass = new THREE.Color(0x888a58);
  const cDistantRidge = new THREE.Color(0x8f927a);
  const cCoastalSilt = new THREE.Color(0xc7b99c);
  const cHorizonHaze = new THREE.Color(0xc8bfa8);
  const tempColor = new THREE.Color();

  // Compute rectangular perimeter ray intersection from (centerX, centerZ)
  function rectEdgePoint(dx, dz) {
    const tRight = dx > 1e-6 ? (innerHalfX - centerX) / dx : Infinity;
    const tLeft = dx < -1e-6 ? (-innerHalfX - centerX) / dx : Infinity;
    const tFront = dz > 1e-6 ? (innerMaxZ - centerZ) / dz : Infinity;
    const tBack = dz < -1e-6 ? (innerMinZ - centerZ) / dz : Infinity;
    const t = Math.min(tRight, tLeft, tFront, tBack);
    return { x: centerX + dx * t, z: centerZ + dz * t };
  }

  let ptr = 0;
  for (let ri = 0; ri <= radialSegs; ri++) {
    // Non-linear radial distribution keeps crisp detail near walls while spanning 720m efficiently
    const uLinear = ri / radialSegs;
    const u = Math.pow(uLinear, 1.95);

    for (let ai = 0; ai <= angularSegs; ai++) {
      const theta = (ai / angularSegs) * Math.PI * 2.0;
      const dx = Math.cos(theta);
      const dz = Math.sin(theta);

      const inner = rectEdgePoint(dx, dz);
      const ox = centerX + dx * outerR;
      const oz = centerZ + dz * outerR;

      const x = inner.x + (ox - inner.x) * u;
      const z = inner.z + (oz - inner.z) * u;

      let y = ri === 0 ? -0.06 : getSurroundingTerrainHeight(x, z);
      // Slight dip tucked beneath campus edges so no crack ever shows from low angles
      if (ri === 1) {
        y = Math.min(y, -0.02);
      }

      positions[ptr * 3] = x;
      positions[ptr * 3 + 1] = y;
      positions[ptr * 3 + 2] = z;

      // Smooth biome & elevation vertex coloring
      const distOut = distanceOutsideCampus(x, z);
      const nPatch = fbm2(x * 0.018 + 5.1, z * 0.018 - 9.3, 3);
      const nFine = fbm2(x * 0.065 - 2.4, z * 0.065 + 4.7, 2);

      // Start with warm sandstone-earth near the compound perimeter
      tempColor.copy(cSandstone).lerp(cOchreEarth, smoothstep(0.32, 0.72, nFine));

      // Blend outward into muted Saurashtra scrub green & olive patches
      const greenMask = smoothstep(8.0, 62.0, distOut) * smoothstep(0.28, 0.68, nPatch);
      tempColor.lerp(cScrubGreen, greenMask * 0.78);

      const oliveMask = smoothstep(14.0, 88.0, distOut) * smoothstep(0.45, 0.85, nFine);
      tempColor.lerp(cOliveGrass, oliveMask * 0.42);

      // Subtle eastern coastal silt plain tint (Gulf of Khambhat direction)
      const siltMask = smoothstep(105.0, 420.0, x) * smoothstep(0.2, 0.8, 1.0 - nPatch);
      tempColor.lerp(cCoastalSilt, siltMask * 0.45);

      // Soft muted ridge haze color on elevated distant hills
      const ridgeColorMask = smoothstep(3.0, 14.0, y);
      tempColor.lerp(cDistantRidge, ridgeColorMask * 0.55);

      // Gentle horizon-skirt blend so outer edge dissolves naturally into atmospheric fog at 500m zoom
      const horizonFade = smoothstep(380.0, outerR, Math.hypot(x - centerX, z - centerZ));
      tempColor.lerp(cHorizonHaze, horizonFade * 0.58);

      // Keep Aksharwadi Marg shoulder slightly warmer dusty sandstone
      if (z > 64.0 && z < 88.0 && Math.abs(x) < 260.0) {
        const verge = (1.0 - smoothstep(74.0, 88.0, z)) * (1.0 - smoothstep(140.0, 260.0, Math.abs(x)));
        tempColor.lerp(cOchreEarth, verge * 0.52);
      }

      colors[ptr * 3] = tempColor.r;
      colors[ptr * 3 + 1] = tempColor.g;
      colors[ptr * 3 + 2] = tempColor.b;
      ptr++;
    }
  }

  // Upward-facing CCW triangle winding (a -> b -> d / a -> d -> c verified for +Y normal)
  const stride = angularSegs + 1;
  for (let ri = 0; ri < radialSegs; ri++) {
    for (let ai = 0; ai < angularSegs; ai++) {
      const a = ri * stride + ai;
      const b = a + 1;
      const c = (ri + 1) * stride + ai;
      const d = c + 1;
      indices.push(a, b, d);
      indices.push(a, d, c);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Builds the seamless surrounding Bhavnagar coastal plains & gentle distant Saurashtra terrain skirt.
 * Returns a THREE.Group ready to add to the scene.
 */
export function createSurroundingTerrain() {
  const group = new THREE.Group();
  group.name = 'SurroundingTerrain';

  const geometry = buildTerrainSkirtGeometry();
  const material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.94,
    metalness: 0.0,
    envMapIntensity: 0.55,
  });

  const terrainMesh = new THREE.Mesh(geometry, material);
  terrainMesh.name = 'BhavnagarCoastalPlains';
  terrainMesh.receiveShadow = true;
  terrainMesh.castShadow = false;
  group.add(terrainMesh);

  // Subtle distant soft low scrub tree-line tufts along outer perimeter for aerial scale depth
  const tuftGeo = new THREE.IcosahedronGeometry(1.0, 1);
  tuftGeo.scale(1.35, 0.72, 1.25);
  const tuftMat = new THREE.MeshStandardMaterial({
    color: 0x566944,
    roughness: 0.92,
    metalness: 0.0,
  });

  const tuftCount = 120;
  const tufts = new THREE.InstancedMesh(tuftGeo, tuftMat, tuftCount);
  tufts.name = 'DistantScrubGroves';
  tufts.receiveShadow = false;
  tufts.castShadow = false;

  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();
  let placed = 0;
  for (let i = 0; i < tuftCount * 3 && placed < tuftCount; i++) {
    const seed = hash2(i * 1.73, 42.19);
    const angle = (i / tuftCount) * Math.PI * 2.0 + (seed - 0.5) * 0.25;
    const rad = 82.0 + hash2(i * 3.11, 7.3) * 265.0;
    const x = Math.cos(angle) * rad;
    const z = 4.0 + Math.sin(angle) * rad;

    // Skip Aksharwadi Marg road corridor and inner campus
    if (z > 63.0 && z < 87.0 && Math.abs(x) < 220.0) continue;
    if (distanceOutsideCampus(x, z) < 16.0) continue;

    const y = getSurroundingTerrainHeight(x, z);
    const s = 1.9 + hash2(i * 5.3, 19.8) * 4.2;
    dummy.position.set(x, y + s * 0.35, z);
    dummy.rotation.set(0, seed * Math.PI * 2.0, 0);
    dummy.scale.set(s * (0.9 + seed * 0.4), s * (0.75 + hash2(i, 99.1) * 0.55), s);
    dummy.updateMatrix();
    tufts.setMatrixAt(placed, dummy.matrix);

    const gShift = hash2(i * 2.3, 12.7);
    tint.setHSL(0.24 + (gShift - 0.5) * 0.05, 0.22 + gShift * 0.08, 0.30 + gShift * 0.09);
    tufts.setColorAt(placed, tint);
    placed++;
  }
  tufts.count = placed;
  tufts.instanceMatrix.needsUpdate = true;
  if (tufts.instanceColor) tufts.instanceColor.needsUpdate = true;
  group.add(tufts);

  // Extended flat verge carrying Aksharwadi Marg smoothly toward east/west horizons
  const vergeGeo = new THREE.PlaneGeometry(760, 20);
  vergeGeo.rotateX(-Math.PI / 2);
  const vergeMat = new THREE.MeshStandardMaterial({
    color: 0x9c8e78,
    roughness: 0.96,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: 2,
    polygonOffsetUnits: 2,
  });
  const verge = new THREE.Mesh(vergeGeo, vergeMat);
  verge.name = 'AksharwadiMargVerge';
  verge.position.set(0, -0.025, 76.0);
  verge.receiveShadow = true;
  group.add(verge);

  group.userData = {
    getHeight: getSurroundingTerrainHeight,
    dispose() {
      geometry.dispose();
      material.dispose();
      tuftGeo.dispose();
      tuftMat.dispose();
      vergeGeo.dispose();
      vergeMat.dispose();
    },
  };

  return group;
}

// ---------------------------------------------------------------------------
// Sliding collision helpers
// ---------------------------------------------------------------------------
function pushOutCircle(pos, cx, cz, obstacleRadius, playerRadius) {
  const minDist = obstacleRadius + playerRadius;
  const dx = pos.x - cx;
  const dz = pos.z - cz;
  const dSq = dx * dx + dz * dz;
  if (dSq >= minDist * minDist) return false;

  const d = Math.sqrt(dSq);
  if (d < 1e-5) {
    pos.z = cz + minDist;
  } else {
    const scale = minDist / d;
    pos.x = cx + dx * scale;
    pos.z = cz + dz * scale;
  }
  return true;
}

/**
 * Smooth sliding push-out against an axis-aligned rectangle (AABB) expanded by playerRadius.
 */
function pushOutAABB(pos, minX, maxX, minZ, maxZ, radius) {
  const eMinX = minX - radius;
  const eMaxX = maxX + radius;
  const eMinZ = minZ - radius;
  const eMaxZ = maxZ + radius;

  if (pos.x <= eMinX || pos.x >= eMaxX || pos.z <= eMinZ || pos.z >= eMaxZ) {
    return false;
  }

  const penLeft = pos.x - eMinX;
  const penRight = eMaxX - pos.x;
  const penBack = pos.z - eMinZ;
  const penFront = eMaxZ - pos.z;

  const minPen = Math.min(penLeft, penRight, penBack, penFront);
  if (minPen === penLeft) {
    pos.x = eMinX;
  } else if (minPen === penRight) {
    pos.x = eMaxX;
  } else if (minPen === penBack) {
    pos.z = eMinZ;
  } else {
    pos.z = eMaxZ;
  }
  return true;
}

/**
 * Returns synced v4 campus obstacle geometry (circles & AABBs) for collision/debug tooling.
 */
export function getCampusObstacleBounds() {
  const C = CAMPUS_CONSTANTS;
  return {
    murtiPedestal: { x: C.MURTI_X, z: C.MURTI_Z, radius: C.MURTI_RADIUS },
    waterChannels: [
      {
        minX: -C.CHANNEL_OFFSET_X - C.CHANNEL_HALF_WIDTH,
        maxX: -C.CHANNEL_OFFSET_X + C.CHANNEL_HALF_WIDTH,
        minZ: C.CHANNEL_MIN_Z,
        maxZ: C.CHANNEL_MAX_Z,
      },
      {
        minX: C.CHANNEL_OFFSET_X - C.CHANNEL_HALF_WIDTH,
        maxX: C.CHANNEL_OFFSET_X + C.CHANNEL_HALF_WIDTH,
        minZ: C.CHANNEL_MIN_Z,
        maxZ: C.CHANNEL_MAX_Z,
      },
    ],
    garbhagruha: {
      minX: C.SANCTUM_MIN_X,
      maxX: C.SANCTUM_MAX_X,
      minZ: C.SANCTUM_MIN_Z,
      maxZ: C.SANCTUM_MAX_Z,
      maxY: C.SANCTUM_MAX_Y,
    },
    aksharDwarPiers: [
      { minX: -7.8, maxX: -3.9, minZ: C.AKSHAR_DWAR_Z - 1.9, maxZ: C.AKSHAR_DWAR_Z + 1.9 },
      { minX: 3.9, maxX: 7.8, minZ: C.AKSHAR_DWAR_Z - 1.9, maxZ: C.AKSHAR_DWAR_Z + 1.9 },
    ],
    compoundWalls: {
      minX: C.COMPOUND_MIN_X,
      maxX: C.COMPOUND_MAX_X,
      minZ: C.COMPOUND_MIN_Z,
      maxZ: C.COMPOUND_MAX_Z,
      gateOpeningHalfW: C.GATE_OPENING_HALF_W,
    },
  };
}

/**
 * Keeps a walking player/camera from passing inside solid campus structures:
 * - Golden Nilkanth Varni pedestal (radius 2.5m at (0, 30.0))
 * - Akshar Dwar flanking gate piers (center gateway stays wide open)
 * - 2 flanking reflecting water channels (X = ±7.2, Z = 25..37, width = 2.2m)
 * - Outer compound walls (keeps grand front opening at |X| < 8.8 passable)
 * - Mandir Garbhagruha sanctum block (synced to v4 GARBHAGRUHA_BOUNDS; Darshan & pradakshina stay open!)
 *
 * No outer world radius clamp — visitors can walk freely past Akshar Dwar and beyond 500m.
 * Pass `{ collideWalls: false, collideObstacles: false }` (or skip in Ghost mode) for unrestricted flight.
 */
export function resolveCampusCollision(pos, prevPos = null, radius = 0.7, options = {}) {
  const { collideObstacles = true, collideWalls = true } = options;
  if (!collideObstacles && !collideWalls) return pos;

  const C = CAMPUS_CONSTANTS;
  const prevX = prevPos ? prevPos.x : pos.x;
  const prevZ = prevPos ? prevPos.z : pos.z;

  if (collideObstacles) {
    // 1. Nilkanth Varni circular pedestal (smooth radial slide)
    pushOutCircle(pos, C.MURTI_X, C.MURTI_Z, C.MURTI_RADIUS, radius);

    // 2. Flanking water channels
    const chHW = C.CHANNEL_HALF_WIDTH;
    pushOutAABB(
      pos,
      -C.CHANNEL_OFFSET_X - chHW,
      -C.CHANNEL_OFFSET_X + chHW,
      C.CHANNEL_MIN_Z,
      C.CHANNEL_MAX_Z,
      radius
    );
    pushOutAABB(
      pos,
      C.CHANNEL_OFFSET_X - chHW,
      C.CHANNEL_OFFSET_X + chHW,
      C.CHANNEL_MIN_Z,
      C.CHANNEL_MAX_Z,
      radius
    );

    // 3. Mandir inner Garbhagruha sanctum block (skip when elevated above sanctum roof)
    if (typeof pos.y !== 'number' || pos.y < C.SANCTUM_MAX_Y) {
      pushOutAABB(
        pos,
        C.SANCTUM_MIN_X,
        C.SANCTUM_MAX_X,
        C.SANCTUM_MIN_Z,
        C.SANCTUM_MAX_Z,
        radius
      );
    }

    // 4. Akshar Dwar solid flanking piers (central grand arch |X| < 3.9 stays wide open)
    pushOutAABB(pos, -7.8, -3.9, C.AKSHAR_DWAR_Z - 1.9, C.AKSHAR_DWAR_Z + 1.9, radius);
    pushOutAABB(pos, 3.9, 7.8, C.AKSHAR_DWAR_Z - 1.9, C.AKSHAR_DWAR_Z + 1.9, radius);
  }

  if (collideWalls) {
    // 5. Outer compound walls (allow free passage through grand front opening |X| < 8.8)
    const wasInside =
      prevX > C.COMPOUND_MIN_X + radius &&
      prevX < C.COMPOUND_MAX_X - radius &&
      prevZ > C.COMPOUND_MIN_Z + radius &&
      prevZ < C.COMPOUND_MAX_Z - radius;

    if (wasInside) {
      // Keep inside East, West, and North (rear) walls
      if (pos.x < C.COMPOUND_MIN_X + radius) pos.x = C.COMPOUND_MIN_X + radius;
      if (pos.x > C.COMPOUND_MAX_X - radius) pos.x = C.COMPOUND_MAX_X - radius;
      if (pos.z < C.COMPOUND_MIN_Z + radius) pos.z = C.COMPOUND_MIN_Z + radius;

      // Front wall has wide ceremonial opening aligned with Akshar Dwar steps
      if (pos.z > C.COMPOUND_MAX_Z - radius && Math.abs(pos.x) > C.GATE_OPENING_HALF_W - radius) {
        pos.z = C.COMPOUND_MAX_Z - radius;
      }
    } else {
      // Outside campus: collide smoothly against compound wall exterior segments
      pushOutAABB(
        pos,
        C.COMPOUND_MIN_X - 0.6,
        -C.GATE_OPENING_HALF_W,
        C.COMPOUND_MAX_Z - 0.5,
        C.COMPOUND_MAX_Z + 0.6,
        radius
      );
      pushOutAABB(
        pos,
        C.GATE_OPENING_HALF_W,
        C.COMPOUND_MAX_X + 0.6,
        C.COMPOUND_MAX_Z - 0.5,
        C.COMPOUND_MAX_Z + 0.6,
        radius
      );
      pushOutAABB(
        pos,
        C.COMPOUND_MIN_X - 0.6,
        C.COMPOUND_MIN_X + 0.5,
        C.COMPOUND_MIN_Z - 0.6,
        C.COMPOUND_MAX_Z + 0.6,
        radius
      );
      pushOutAABB(
        pos,
        C.COMPOUND_MAX_X - 0.5,
        C.COMPOUND_MAX_X + 0.6,
        C.COMPOUND_MIN_Z - 0.6,
        C.COMPOUND_MAX_Z + 0.6,
        radius
      );
      pushOutAABB(
        pos,
        C.COMPOUND_MIN_X - 0.6,
        C.COMPOUND_MAX_X + 0.6,
        C.COMPOUND_MIN_Z - 0.6,
        C.COMPOUND_MIN_Z + 0.5,
        radius
      );
    }
  }

  return pos;
}

/**
 * Smooth gravity, step-climbing & head-bob spring-damper controller
 * usable by both desktop WASD/Arrow keys and mobile virtual joystick (`touchMoveVec`).
 */
export class WalkPhysicsController {
  constructor(options = {}) {
    this.eyeHeight = options.eyeHeight ?? 1.72;
    this.walkSpeed = options.walkSpeed ?? 6.2;
    this.sprintMultiplier = options.sprintMultiplier ?? 1.65;
    this.radius = options.radius ?? 0.7;
    this.gravity = options.gravity ?? 24.0;
    this.maxStepHeight = options.maxStepHeight ?? 0.45;
    this.accelRate = options.accelRate ?? 11.5;
    this.dampingRate = options.dampingRate ?? 10.0;
    this.bobAmplitude = options.bobAmplitude ?? 0.042;
    this.bobFrequency = options.bobFrequency ?? 9.0;

    // Spring-damper state for smooth stair climbing & natural head bob
    this.velocity = new THREE.Vector3();
    this.groundY = CAMPUS_CONSTANTS.WALKWAY_Y;
    this.currentFeetY = CAMPUS_CONSTANTS.WALKWAY_Y;
    this.verticalVel = 0.0;
    this.isGrounded = true;

    this.bobPhase = 0.0;
    this.bobOffset = 0.0;
    this.bobVel = 0.0;
    this.landingDip = 0.0;

    // Scratch vectors (zero per-frame allocations)
    this._forward = new THREE.Vector3();
    this._right = new THREE.Vector3();
    this._wishDir = new THREE.Vector3();
    this._prevPos = new THREE.Vector3();
    this._up = new THREE.Vector3(0, 1, 0);
  }

  /**
   * Snap physics state cleanly to an arbitrary position (e.g., after camera preset jump
   * or switching from Q/E aerial flight back down to ground walking).
   */
  reset(pos) {
    if (!pos) return;
    this.velocity.set(0, 0, 0);
    this.verticalVel = 0.0;
    this.groundY = getWalkableGroundY(pos.x, pos.z);
    const feetFromEye = pos.y - this.eyeHeight;
    if (feetFromEye <= this.groundY || Math.abs(feetFromEye - this.groundY) < 0.35) {
      this.currentFeetY = this.groundY;
      this.isGrounded = true;
    } else {
      this.currentFeetY = feetFromEye;
      this.isGrounded = false;
    }
    this.bobPhase = 0.0;
    this.bobOffset = 0.0;
    this.bobVel = 0.0;
    this.landingDip = 0.0;
  }

  /**
   * Advance walking physics by `dt` seconds, moving both `pos` and `target` cleanly.
   *
   * @param {number} dt - frame delta time in seconds
   * @param {THREE.Vector3} pos - camera/player eye position (mutated in place)
   * @param {THREE.Vector3} target - OrbitControls/look target (mutated by same delta)
   * @param {object} keys - keyboard state map (supports KeyW/w/ArrowUp, etc.)
   * @param {{x:number, y:number}|null} touchMoveVec - optional mobile joystick vector (x=strafe, y=forward)
   * @param {{collideWalls?:boolean, collideObstacles?:boolean}} collisionOptions - optional collision toggles
   */
  step(dt, pos, target, keys = {}, touchMoveVec = null, collisionOptions = {}) {
    const safeDt = clamp(dt || 0.016, 0.001, 0.05);
    this._prevPos.copy(pos);

    // Derive horizontal basis from look direction
    this._forward.subVectors(target, pos);
    this._forward.y = 0.0;
    if (this._forward.lengthSq() < 1e-6) {
      this._forward.set(0, 0, -1);
    } else {
      this._forward.normalize();
    }
    this._right.crossVectors(this._forward, this._up).normalize();

    // Gather input axes (supports both Set and plain key-state object)
    const hasKey = (k) => Boolean(k && (keys instanceof Set ? keys.has(k) : keys[k]));
    const isPressed = (a, b, c) => hasKey(a) || hasKey(b) || hasKey(c);
    let moveFwd = 0.0;
    let moveRight = 0.0;

    if (isPressed('KeyW', 'w', 'ArrowUp')) moveFwd += 1.0;
    if (isPressed('KeyS', 's', 'ArrowDown')) moveFwd -= 1.0;
    if (isPressed('KeyD', 'd', 'ArrowRight')) moveRight += 1.0;
    if (isPressed('KeyA', 'a', 'ArrowLeft')) moveRight -= 1.0;

    if (touchMoveVec) {
      moveRight += touchMoveVec.x || 0.0;
      moveFwd += touchMoveVec.y || 0.0;
    }

    const inputMag = Math.hypot(moveRight, moveFwd);
    const hasInput = inputMag > 0.01;
    const isSprinting = hasKey('ShiftLeft') || hasKey('ShiftRight') || hasKey('shift');
    const speedLimit = this.walkSpeed * (isSprinting ? this.sprintMultiplier : 1.0);

    if (hasInput) {
      const clampedMag = Math.min(1.0, inputMag);
      this._wishDir
        .set(0, 0, 0)
        .addScaledVector(this._forward, moveFwd / inputMag)
        .addScaledVector(this._right, moveRight / inputMag)
        .multiplyScalar(speedLimit * clampedMag);

      const blend = 1.0 - Math.exp(-this.accelRate * safeDt);
      this.velocity.x += (this._wishDir.x - this.velocity.x) * blend;
      this.velocity.z += (this._wishDir.z - this.velocity.z) * blend;
    } else {
      const damp = Math.exp(-this.dampingRate * safeDt);
      this.velocity.x *= damp;
      this.velocity.z *= damp;
      if (Math.hypot(this.velocity.x, this.velocity.z) < 0.015) {
        this.velocity.x = 0.0;
        this.velocity.z = 0.0;
      }
    }

    // Apply horizontal motion + smooth sliding collision response
    pos.x += this.velocity.x * safeDt;
    pos.z += this.velocity.z * safeDt;
    resolveCampusCollision(pos, this._prevPos, this.radius, collisionOptions);

    // Sample exact analytical heightfield under resolved position
    const targetGroundY = getWalkableGroundY(pos.x, pos.z);
    const heightDelta = targetGroundY - this.currentFeetY;
    this.groundY = targetGroundY;

    // Smooth step-climbing vs. gravity fall
    if (heightDelta >= -this.maxStepHeight && heightDelta <= this.maxStepHeight) {
      // Critically-damped spring follow over stair risers & gentle ground contour
      const stiffness = 140.0;
      const damping = 2.0 * Math.sqrt(stiffness);
      const springForce = heightDelta * stiffness - this.verticalVel * damping;
      this.verticalVel += springForce * safeDt;
      this.currentFeetY += this.verticalVel * safeDt;
      if (Math.abs(targetGroundY - this.currentFeetY) < 0.002 && Math.abs(this.verticalVel) < 0.01) {
        this.currentFeetY = targetGroundY;
        this.verticalVel = 0.0;
      }
      this.isGrounded = true;
    } else if (heightDelta < -this.maxStepHeight) {
      // Falling down off a raised edge under gravity
      this.isGrounded = false;
      this.verticalVel -= this.gravity * safeDt;
      this.currentFeetY += this.verticalVel * safeDt;
      if (this.currentFeetY <= targetGroundY) {
        const impactSpeed = Math.abs(this.verticalVel);
        this.currentFeetY = targetGroundY;
        this.verticalVel = 0.0;
        this.isGrounded = true;
        // Soft natural knee absorption dip on landing
        this.landingDip = Math.min(0.14, impactSpeed * 0.018);
      }
    } else {
      // Large upward jump (teleport recovery / steep curb) smoothly glides up
      const lift = 1.0 - Math.exp(-10.0 * safeDt);
      this.currentFeetY += heightDelta * lift;
      this.verticalVel = 0.0;
      this.isGrounded = true;
    }

    // Spring-damper head-bob driven by real horizontal speed
    const horizSpeed = Math.hypot(
      (pos.x - this._prevPos.x) / safeDt,
      (pos.z - this._prevPos.z) / safeDt
    );
    const speedRatio = clamp(horizSpeed / this.walkSpeed, 0.0, 1.35);

    if (speedRatio > 0.05 && this.isGrounded) {
      this.bobPhase += safeDt * this.bobFrequency * (0.72 + speedRatio * 0.32);
    }
    const bobTarget =
      (speedRatio > 0.05 && this.isGrounded
        ? Math.sin(this.bobPhase) * this.bobAmplitude * Math.min(speedRatio, 1.1)
        : 0.0) - this.landingDip;

    // Decay soft landing dip
    this.landingDip *= Math.exp(-9.0 * safeDt);

    const bobStiff = 120.0;
    const bobDamp = 2.0 * Math.sqrt(bobStiff) * 0.85;
    this.bobVel += ((bobTarget - this.bobOffset) * bobStiff - this.bobVel * bobDamp) * safeDt;
    this.bobOffset += this.bobVel * safeDt;

    // Final eye height & target sync
    pos.y = this.currentFeetY + this.eyeHeight + this.bobOffset;

    const dx = pos.x - this._prevPos.x;
    const dy = pos.y - this._prevPos.y;
    const dz = pos.z - this._prevPos.z;
    target.x += dx;
    target.y += dy;
    target.z += dz;

    return {
      moved: Math.hypot(dx, dz) > 1e-4,
      speed: horizSpeed,
      groundY: this.groundY,
      isGrounded: this.isGrounded,
      bobOffset: this.bobOffset,
    };
  }
}
