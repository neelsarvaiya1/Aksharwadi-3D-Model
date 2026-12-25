/**
 * Campus Terrain 3D, Exact Analytical Heightfield, Sliding Collision & Walk Physics
 * BAPS Shri Swaminarayan Mandir (Aksharwadi), Bhavnagar — v2 3D Replica
 *
 * Coordinate convention (glTF Y-up, meters, front faces +Z, rear faces -Z):
 * - Outer road level (Aksharwadi Marg): Z > 72, Y = 0.0 (forecourt apron Z = 66.5..72 at Y = 0.0)
 * - Akshar Dwar steps: 4 broad steps (0.16m each) climbing Z = 66.5 (Y=0.0) -> Z = 64.5 (Y=0.64)
 * - Axial ceremonial walkway & gardens: Y = 0.64 across Z = 64.5 .. 22.0 (X: -48 .. +48)
 *     * Akshar Dwar centered at (0, 0.64, 59.5)
 *     * Golden Nilkanth Varni Murti at (0, 0.64, 30.0), solid circular pedestal radius 2.5m
 *     * 2 flanking water channels at X = ±7.2, Z = 25.0 .. 37.0 (width 2.2m)
 * - Mandir front broad marble steps: 8 steps (0.18m each) climbing Z = 22.0 (Y=0.64) -> Z = 18.8 (Y=2.08)
 * - Mandir marble apron terrace: Y = 2.08 across X: -19 .. +19, Z: -21 .. +19
 * - Rear pradakshina steps: 8 steps (0.18m each) dropping Z = -21.0 (Y=2.08) -> Z = -24.0 (Y=0.64)
 * - Rear cream-tiled walkway: Y = 0.64 across Z = -24.0 .. -46.0
 */
import * as THREE from 'three';

export const CAMPUS_CONSTANTS = Object.freeze({
  ROAD_Y: 0.0,
  WALKWAY_Y: 0.64,
  TERRACE_Y: 2.08,

  // Campus compound wall perimeter
  COMPOUND_MIN_X: -48.0,
  COMPOUND_MAX_X: 48.0,
  COMPOUND_MIN_Z: -46.0,
  COMPOUND_MAX_Z: 64.5,

  // Akshar Dwar steps & gate
  GATE_STEPS_START_Z: 66.5,
  GATE_STEPS_END_Z: 64.5,
  GATE_STEPS_COUNT: 4,
  GATE_STEPS_HALF_W: 20.0,
  GATE_OPENING_HALF_W: 8.8,
  AKSHAR_DWAR_Z: 59.5,

  // Nilkanth Varni Murti pedestal
  MURTI_X: 0.0,
  MURTI_Z: 30.0,
  MURTI_RADIUS: 2.5,

  // Flanking reflecting water channels
  CHANNEL_OFFSET_X: 7.2,
  CHANNEL_HALF_WIDTH: 1.1,
  CHANNEL_MIN_Z: 25.0,
  CHANNEL_MAX_Z: 37.0,

  // Mandir wide marble apron terrace & steps
  TERRACE_HALF_W: 19.0,
  TERRACE_MAX_Z: 19.0,
  TERRACE_MIN_Z: -21.0,
  FRONT_STEPS_START_Z: 22.0,
  FRONT_STEPS_END_Z: 18.8,
  FRONT_STEPS_COUNT: 8,
  REAR_STEPS_START_Z: -21.0,
  REAR_STEPS_END_Z: -24.0,
  REAR_STEPS_COUNT: 8,

  // Garbhagruha inner sanctum solid masonry footprint (leaves colonnade & rear pradakshina open)
  SANCTUM_MIN_X: -10.8,
  SANCTUM_MAX_X: 10.8,
  SANCTUM_MIN_Z: -18.2,
  SANCTUM_MAX_Z: -9.8,

  // Surrounding Saurashtra / Bhavnagar terrain skirt
  TERRAIN_OUTER_RADIUS: 270.0,
  WALK_WORLD_MAX_RADIUS: 135.0,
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

  // Subtle distant Saurashtra ridge ring rising softly toward the horizon (150m .. 270m)
  const ridgeMask = smoothstep(138.0, 238.0, r);
  const ridgeWave =
    Math.pow(fbm2(x * 0.0072 + 24.0, z * 0.0072 + 19.0, 4), 1.35) * 16.5;

  // Slightly lower, flatter salt-pan / coastal plain feeling toward the East (+X)
  const coastalFlatten = 1.0 - 0.48 * smoothstep(65.0, 185.0, x);

  const height = (broadRolling + fineDune) * edgeBlend * coastalFlatten + ridgeWave * ridgeMask * (1.0 - roadCorridorMask * 0.85);
  // Prevent deep dips that would expose backfaces or drop harshly below road datum
  return Math.max(-0.35, height);
}

/**
 * Exact analytical walkable ground heightfield matching the real Aksharwadi elevations & stairs.
 */
export function getWalkableGroundY(x, z) {
  const C = CAMPUS_CONSTANTS;

  // 1. Inside Mandir front-to-back marble terrace & step band (|X| <= 19.0)
  if (Math.abs(x) <= C.TERRACE_HALF_W) {
    // Wide open marble apron terrace (Y = 2.08)
    if (z <= C.TERRACE_MAX_Z && z >= C.TERRACE_MIN_Z) {
      return C.TERRACE_Y;
    }

    // Front 8 broad marble steps: Z = 22.0 (0.64) -> Z = 18.8 (2.08), 0.18m each
    if (z > C.TERRACE_MAX_Z && z <= C.FRONT_STEPS_START_Z) {
      const span = C.FRONT_STEPS_START_Z - C.FRONT_STEPS_END_Z; // 3.2m
      const t = clamp((C.FRONT_STEPS_START_Z - z) / span, 0.0, 1.0);
      const stepIdx = Math.max(0, Math.min(C.FRONT_STEPS_COUNT, Math.ceil(t * C.FRONT_STEPS_COUNT - 1e-6)));
      return C.WALKWAY_Y + stepIdx * ((C.TERRACE_Y - C.WALKWAY_Y) / C.FRONT_STEPS_COUNT);
    }

    // Rear pradakshina 8 steps: Z = -21.0 (2.08) -> Z = -24.0 (0.64), 0.18m each
    if (z < C.TERRACE_MIN_Z && z >= C.REAR_STEPS_END_Z) {
      const span = C.REAR_STEPS_START_Z - C.REAR_STEPS_END_Z; // 3.0m
      const t = clamp((z - C.REAR_STEPS_END_Z) / span, 0.0, 1.0);
      const stepIdx = Math.max(0, Math.min(C.REAR_STEPS_COUNT, Math.ceil(t * C.REAR_STEPS_COUNT - 1e-6)));
      return C.WALKWAY_Y + stepIdx * ((C.TERRACE_Y - C.WALKWAY_Y) / C.REAR_STEPS_COUNT);
    }
  }

  // 2. Forecourt / Akshar Dwar 4 broad steps: Z = 66.5 (0.0) -> Z = 64.5 (0.64), 0.16m each
  if (z > C.GATE_STEPS_END_Z && z <= C.GATE_STEPS_START_Z && Math.abs(x) <= C.GATE_STEPS_HALF_W) {
    const span = C.GATE_STEPS_START_Z - C.GATE_STEPS_END_Z; // 2.0m
    const t = clamp((C.GATE_STEPS_START_Z - z) / span, 0.0, 1.0);
    const stepIdx = Math.max(0, Math.min(C.GATE_STEPS_COUNT, Math.ceil(t * C.GATE_STEPS_COUNT - 1e-6)));
    return C.ROAD_Y + stepIdx * ((C.WALKWAY_Y - C.ROAD_Y) / C.GATE_STEPS_COUNT);
  }

  // 3. Elevated campus walkway, gardens & rear cream-tiled walkway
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
 * Helper to create an annular skirt mesh around the rectangular campus boundary
 * transitioning smoothly to a 270m circular horizon ring.
 */
function buildTerrainSkirtGeometry() {
  const C = CAMPUS_CONSTANTS;
  const centerX = 0.0;
  const centerZ = 10.0;
  const innerHalfX = C.COMPOUND_MAX_X - 1.2; // slight overlap tucked beneath wall
  const innerMinZ = C.COMPOUND_MIN_Z + 1.2;
  const innerMaxZ = C.GATE_STEPS_START_Z - 0.6;
  const outerR = C.TERRAIN_OUTER_RADIUS; // ~270m total -> ~220m beyond compound walls

  const radialSegs = 40;
  const angularSegs = 128;

  const vertCount = (radialSegs + 1) * (angularSegs + 1);
  const positions = new Float32Array(vertCount * 3);
  const colors = new Float32Array(vertCount * 3);
  const indices = [];

  // Palette for warm Bhavnagar sandstone-earth fading into muted Saurashtra scrub green
  const cSandstone = new THREE.Color(0xc2a47d);
  const cOchreEarth = new THREE.Color(0xb28f67);
  const cScrubGreen = new THREE.Color(0x6b7f54);
  const cOliveGrass = new THREE.Color(0x888a58);
  const cDistantRidge = new THREE.Color(0x8f927a);
  const cCoastalSilt = new THREE.Color(0xc7b99c);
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
    // Non-linear radial distribution for crisp detail near the campus walls
    const uLinear = ri / radialSegs;
    const u = Math.pow(uLinear, 1.55);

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
      const nPatch = fbm2(x * 0.022 + 5.1, z * 0.022 - 9.3, 3);
      const nFine = fbm2(x * 0.075 - 2.4, z * 0.075 + 4.7, 2);

      // Start with warm sandstone-earth near the compound perimeter
      tempColor.copy(cSandstone).lerp(cOchreEarth, smoothstep(0.32, 0.72, nFine));

      // Blend outward into muted Saurashtra scrub green & olive patches
      const greenMask = smoothstep(8.0, 56.0, distOut) * smoothstep(0.28, 0.68, nPatch);
      tempColor.lerp(cScrubGreen, greenMask * 0.78);

      const oliveMask = smoothstep(14.0, 75.0, distOut) * smoothstep(0.45, 0.85, nFine);
      tempColor.lerp(cOliveGrass, oliveMask * 0.42);

      // Subtle eastern coastal silt plain tint
      const siltMask = smoothstep(95.0, 230.0, x) * smoothstep(0.2, 0.8, 1.0 - nPatch);
      tempColor.lerp(cCoastalSilt, siltMask * 0.4);

      // Soft muted ridge haze color on elevated distant hills
      const ridgeColorMask = smoothstep(3.0, 14.0, y);
      tempColor.lerp(cDistantRidge, ridgeColorMask * 0.55);

      // Keep Aksharwadi Marg shoulder slightly warmer dusty sandstone
      if (z > 64.0 && z < 88.0 && Math.abs(x) < 120.0) {
        const verge = (1.0 - smoothstep(74.0, 88.0, z)) * (1.0 - smoothstep(78.0, 120.0, Math.abs(x)));
        tempColor.lerp(cOchreEarth, verge * 0.55);
      }

      colors[ptr * 3] = tempColor.r;
      colors[ptr * 3 + 1] = tempColor.g;
      colors[ptr * 3 + 2] = tempColor.b;
      ptr++;
    }
  }

  // Upward-facing CCW triangle winding (a -> d -> b / a -> c -> d verified for +Y normal)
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

  // Subtle distant soft low scrub tree-line tufts along outer horizon perimeter for scale depth
  const tuftGeo = new THREE.IcosahedronGeometry(1.0, 1);
  tuftGeo.scale(1.35, 0.72, 1.25);
  const tuftMat = new THREE.MeshStandardMaterial({
    color: 0x566944,
    roughness: 0.92,
    metalness: 0.0,
  });

  const tuftCount = 96;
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
    const rad = 76.0 + hash2(i * 3.11, 7.3) * 145.0;
    const x = Math.cos(angle) * rad;
    const z = 8.0 + Math.sin(angle) * rad;

    // Skip Aksharwadi Marg road corridor and inner campus
    if (z > 63.0 && z < 87.0 && Math.abs(x) < 120.0) continue;
    if (distanceOutsideCampus(x, z) < 14.0) continue;

    const y = getSurroundingTerrainHeight(x, z);
    const s = 1.8 + hash2(i * 5.3, 19.8) * 3.8;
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

  // Subtle flat verge extension carrying Aksharwadi Marg toward east/west horizons
  const vergeGeo = new THREE.PlaneGeometry(360, 20);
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
 * Keeps a walking player/camera from passing inside:
 * - Golden Nilkanth Varni pedestal (radius 2.5m at (0, 30.0))
 * - Akshar Dwar flanking gate piers (center gateway stays wide open)
 * - 2 flanking reflecting water channels (X = ±7.2, Z = 25..37, width = 2.2m)
 * - Outer compound walls (keeps grand front opening at |X| < 8.8 passable)
 * - Mandir Garbhagruha sanctum block (front Rangamandap & rear pradakshina stay open!)
 *
 * Uses smooth sliding collision response so motion glides cleanly along edges.
 */
export function resolveCampusCollision(pos, prevPos = null, radius = 0.7) {
  const C = CAMPUS_CONSTANTS;
  const prevX = prevPos ? prevPos.x : pos.x;
  const prevZ = prevPos ? prevPos.z : pos.z;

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

  // 3. Mandir inner Garbhagruha sanctum block (open Darshan bay & rear pradakshina around it)
  pushOutAABB(
    pos,
    C.SANCTUM_MIN_X,
    C.SANCTUM_MAX_X,
    C.SANCTUM_MIN_Z,
    C.SANCTUM_MAX_Z,
    radius
  );

  // 4. Akshar Dwar solid flanking piers (central grand arch |X| < 3.9 stays wide open)
  pushOutAABB(pos, -7.8, -3.9, C.AKSHAR_DWAR_Z - 1.9, C.AKSHAR_DWAR_Z + 1.9, radius);
  pushOutAABB(pos, 3.9, 7.8, C.AKSHAR_DWAR_Z - 1.9, C.AKSHAR_DWAR_Z + 1.9, radius);

  // 5. Outer compound walls (allow passage through grand front opening |X| < 8.8)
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
    // Left front wall wing
    pushOutAABB(
      pos,
      C.COMPOUND_MIN_X - 0.6,
      -C.GATE_OPENING_HALF_W,
      C.COMPOUND_MAX_Z - 0.5,
      C.COMPOUND_MAX_Z + 0.6,
      radius
    );
    // Right front wall wing
    pushOutAABB(
      pos,
      C.GATE_OPENING_HALF_W,
      C.COMPOUND_MAX_X + 0.6,
      C.COMPOUND_MAX_Z - 0.5,
      C.COMPOUND_MAX_Z + 0.6,
      radius
    );
    // West wall
    pushOutAABB(
      pos,
      C.COMPOUND_MIN_X - 0.6,
      C.COMPOUND_MIN_X + 0.5,
      C.COMPOUND_MIN_Z - 0.6,
      C.COMPOUND_MAX_Z + 0.6,
      radius
    );
    // East wall
    pushOutAABB(
      pos,
      C.COMPOUND_MAX_X - 0.5,
      C.COMPOUND_MAX_X + 0.6,
      C.COMPOUND_MIN_Z - 0.6,
      C.COMPOUND_MAX_Z + 0.6,
      radius
    );
    // Rear wall
    pushOutAABB(
      pos,
      C.COMPOUND_MIN_X - 0.6,
      C.COMPOUND_MAX_X + 0.6,
      C.COMPOUND_MIN_Z - 0.6,
      C.COMPOUND_MIN_Z + 0.5,
      radius
    );
  }

  // 6. Soft outer walkable world boundary so camera stays within detailed terrain skirt
  const worldR = Math.hypot(pos.x, pos.z - 10.0);
  if (worldR > C.WALK_WORLD_MAX_RADIUS) {
    const scale = C.WALK_WORLD_MAX_RADIUS / worldR;
    pos.x *= scale;
    pos.z = 10.0 + (pos.z - 10.0) * scale;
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
   * Snap physics state cleanly to an arbitrary position (e.g., after camera preset jump).
   */
  reset(pos) {
    this.velocity.set(0, 0, 0);
    this.verticalVel = 0.0;
    this.groundY = getWalkableGroundY(pos.x, pos.z);
    this.currentFeetY = pos.y - this.eyeHeight;
    if (Math.abs(this.currentFeetY - this.groundY) < 0.35) {
      this.currentFeetY = this.groundY;
      this.isGrounded = true;
    } else {
      this.isGrounded = this.currentFeetY <= this.groundY;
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
   */
  step(dt, pos, target, keys = {}, touchMoveVec = null) {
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
    resolveCampusCollision(pos, this._prevPos, this.radius);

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
