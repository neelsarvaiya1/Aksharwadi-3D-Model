/**
 * Biophilic Botanical Foliage & Manicured Parterre Gardens
 * BAPS Shri Swaminarayan Mandir (Aksharwadi), Bhavnagar.
 *
 * Zero bare SphereGeometry / DodecahedronGeometry tree canopies or shrubs!
 * All crowns, hedges, border shrubs, and palms use GPU-instanced alpha-cutout
 * twig cards (`leafClusterAlpha`), arched V-fold pinnate fronds (`palmFrondAlpha`),
 * and instanced marigold/rose blossom rosettes with lightweight coastal wind sway.
 *
 * Exports:
 *  - createBiophilicCampusFoliage(textures, layouts)
 *      returns { group, update(elapsed, wind), dispose(), stats }
 */
import * as THREE from 'three';

/* -------------------------------------------------------------------------- */
/*  Deterministic Seeded PRNG                                                 */
/* -------------------------------------------------------------------------- */

function makeRng(seed = 2026) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* -------------------------------------------------------------------------- */
/*  Default Campus Layout Fallbacks (aligned with templeLayout.js)            */
/* -------------------------------------------------------------------------- */

const DEFAULT_PALM_POSITIONS = [
  [-11.2, 58.0], [11.2, 58.0],
  [-30, 38], [30, 38], [-32, 24], [32, 24],
  [-30, 8], [30, 8], [-28, -8], [28, -8],
  [-9.8, -26.5], [9.8, -26.5], [-16.0, -30.5], [16.0, -30.5],
];

const DEFAULT_SPHERICAL_TREES = [
  [-11.5, -36.5, 1.35],
  [11.5, -36.5, 1.35],
];

const DEFAULT_CANOPY_TREES = [
  [-34, 42, 1.4], [-36, 26, 1.5], [-28, 14, 1.65],
  [34, 42, 1.2], [36, 18, 1.35], [31, 4, 1.3],
  [-36, -18, 1.45], [36, -18, 1.4],
  [-28, -32, 1.4], [28, -32, 1.35],
  [31, 64, 1.45],
];

/* -------------------------------------------------------------------------- */
/*  Procedural Blossom Rosette Alpha Texture (Marigold / Rose / Jasmine)      */
/* -------------------------------------------------------------------------- */

function createBlossomTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  const cx = size * 0.5;
  const cy = size * 0.5;

  // Cluster of 3 layered bright neutral-white blossoms (tinted via instanceColor!)
  const blooms = [
    [cx, cy * 0.86, 26],
    [cx - 24, cy + 16, 20],
    [cx + 24, cy + 14, 19],
  ];
  for (const [bx, by, br] of blooms) {
    // 7 rounded petals per rosette
    const petals = 7;
    for (let p = 0; p < petals; p++) {
      const a = (p / petals) * Math.PI * 2;
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(a);
      ctx.fillStyle = 'rgba(255,255,255,0.96)';
      ctx.beginPath();
      ctx.ellipse(br * 0.52, 0, br * 0.48, br * 0.30, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = 'rgba(225,212,186,0.98)';
    ctx.beginPath();
    ctx.arc(bx, by, br * 0.24, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/* -------------------------------------------------------------------------- */
/*  Lightweight GPU Coastal Wind Sway Shader Hook (Instanced-Safe)            */
/* -------------------------------------------------------------------------- */

function applyFoliageWindShader(material, uniforms, amplitude = 0.085, freq = 1.65, tag = 'leaf') {
  material.customProgramCacheKey = () => `aksharwadi-foliage-wind-v1-${tag}`;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.uniforms.uWind = uniforms.uWind;

    shader.vertexShader = shader.vertexShader.replace(
      '#include <common>',
      `#include <common>
uniform float uTime;
uniform float uWind;`,
    );

    const swayBlock = tag === 'palm'
      ? `
vec3 wOrigin = vec3( 0.0 );
#ifdef USE_INSTANCING
  wOrigin = instanceMatrix[3].xyz;
#endif
float tipWeight = uv.y * uv.y;
float pPhase = uTime * ${freq.toFixed(2)} + wOrigin.x * 0.37 + wOrigin.z * 0.29;
float gust = ( sin( pPhase ) + sin( pPhase * 2.13 + 1.4 ) * 0.35 ) * uWind;
transformed.x += gust * ${(amplitude * 1.15).toFixed(4)} * tipWeight;
transformed.y -= abs( gust ) * ${(amplitude * 0.42).toFixed(4)} * tipWeight;
transformed.z += cos( pPhase * 0.85 ) * ${(amplitude * 0.55).toFixed(4)} * tipWeight;`
      : `
vec3 wOrigin = vec3( 0.0 );
#ifdef USE_INSTANCING
  wOrigin = instanceMatrix[3].xyz;
#endif
float edgeWeight = clamp( uv.y, 0.0, 1.0 );
float lPhase = uTime * ${freq.toFixed(2)} + wOrigin.x * 0.71 + wOrigin.y * 0.53 + wOrigin.z * 0.63;
float flutter = ( sin( lPhase ) + sin( lPhase * 1.87 + 0.9 ) * 0.30 ) * uWind;
transformed.x += flutter * ${amplitude.toFixed(4)} * edgeWeight;
transformed.z += cos( lPhase * 1.12 ) * ${(amplitude * 0.65).toFixed(4)} * edgeWeight;`;

    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>${swayBlock}`,
    );
  };
  material.needsUpdate = true;
}

/* -------------------------------------------------------------------------- */
/*  Botanical BufferGeometries                                                */
/* -------------------------------------------------------------------------- */

/**
 * Arched, V-fold cupped pinnate palm frond extending from origin (stem base, v=0)
 * out along +Z with graceful upward launch and natural gravity droop (tip, v=1).
 */
function createCurvedPalmFrondGeometry(length = 3.8, maxWidth = 1.45, archHeight = 0.92, droop = 1.25) {
  const segs = 7;
  const cols = 3; // left edge, raised rachis spine, right edge
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const z = t * length;
    // Parabolic launch curving cleanly into natural downward droop
    const y = Math.sin(t * Math.PI * 0.78) * archHeight - Math.pow(t, 2.25) * droop;
    // Keep base slightly wider so UV edge stays unclipped, full width through middle
    const halfW = maxWidth * 0.5 * (0.65 + 0.35 * Math.sin(t * Math.PI * 0.85));
    const vFold = 0.08 + Math.sin(t * Math.PI) * 0.10;

    for (let j = 0; j < cols; j++) {
      const u = j / (cols - 1);
      const x = (u - 0.5) * 2 * halfW;
      const yOffset = j === 1 ? vFold : -vFold * 0.55;
      positions.push(x, y + yOffset, z);
      uvs.push(u, t);
    }
  }

  for (let i = 0; i < segs; i++) {
    const row0 = i * cols;
    const row1 = (i + 1) * cols;
    for (let j = 0; j < cols - 1; j++) {
      const a = row0 + j;
      const b = row0 + j + 1;
      const c = row1 + j;
      const d = row1 + j + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Voluminous 3D crossed-pair of gently domed leaf cluster cards.
 * Eliminates flat-card popping from any orbit or drone angle while staying ultra-light (24 tris).
 */
function createLeafClusterCardGeometry() {
  const positions = [];
  const uvs = [];
  const indices = [];
  let vertOffset = 0;

  const pushCuppedCard = (rotY, rotX, width, height, cup) => {
    const nx = 2; // 3 verts across
    const ny = 2; // 3 verts high
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rotX, rotY, 0, 'YXZ'));
    const v = new THREE.Vector3();

    for (let iy = 0; iy <= ny; iy++) {
      const tv = iy / ny;
      const ly = (tv - 0.5) * height;
      for (let ix = 0; ix <= nx; ix++) {
        const tu = ix / nx;
        const lx = (tu - 0.5) * width;
        // Soft dome curve so grazing light creates rich botanical self-shading
        const lz = -((tu - 0.5) * (tu - 0.5) + (tv - 0.5) * (tv - 0.5)) * cup;
        v.set(lx, ly, lz).applyQuaternion(q);
        positions.push(v.x, v.y, v.z);
        uvs.push(tu, tv);
      }
    }

    const row = nx + 1;
    for (let iy = 0; iy < ny; iy++) {
      for (let ix = 0; ix < nx; ix++) {
        const a = vertOffset + iy * row + ix;
        const b = a + 1;
        const c = a + row;
        const d = c + 1;
        indices.push(a, b, c, b, d, c);
      }
    }
    vertOffset += (nx + 1) * (ny + 1);
  };

  pushCuppedCard(0.0, 0.14, 1.0, 1.0, 0.42);
  pushCuppedCard(Math.PI * 0.46, -0.18, 0.96, 0.96, 0.38);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Crossed low rosette blossom card for marigold/rose/jasmine tufts.
 */
function createBlossomTuftGeometry() {
  const positions = [];
  const uvs = [];
  const indices = [];
  const addQuad = (rotY, tiltX) => {
    const base = positions.length / 3;
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(tiltX, rotY, 0, 'YXZ'));
    const corners = [
      [-0.22, 0.0, 0, 0, 0],
      [0.22, 0.0, 0, 1, 0],
      [-0.22, 0.30, 0, 0, 1],
      [0.22, 0.30, 0, 1, 1],
    ];
    const tmp = new THREE.Vector3();
    for (const [x, y, z, u, v] of corners) {
      tmp.set(x, y, z).applyQuaternion(q);
      positions.push(tmp.x, tmp.y, tmp.z);
      uvs.push(u, v);
    }
    indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
  };
  addQuad(0, -0.45);
  addQuad(Math.PI * 0.5, -0.38);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Curved tapered ringed palm trunk built along a smooth quadratic curve with subtle ring swells.
 */
function createCurvedPalmTrunkGeometry(height = 9.0, rBot = 0.30, rTop = 0.14, leanX = 0.55) {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(leanX * 0.25, height * 0.32, 0.08),
    new THREE.Vector3(leanX * 0.72, height * 0.68, -0.05),
    new THREE.Vector3(leanX, height, 0.0),
  ]);
  const radialSegs = 9;
  const heightSegs = 14;
  const pts = curve.getPoints(heightSegs);
  const frames = curve.computeFrenetFrames(heightSegs, false);

  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= heightSegs; i++) {
    const t = i / heightSegs;
    // Slight natural root flare at base + gentle annular leaf-scar bump rhythm
    const flare = Math.pow(1 - t, 6) * 0.09;
    const ring = 1.0 + Math.sin(t * Math.PI * 22) * 0.038;
    const r = (rBot * (1 - t) + rTop * t + flare) * ring;
    const p = pts[i];
    const N = frames.normals[i];
    const B = frames.binormals[i];

    for (let j = 0; j <= radialSegs; j++) {
      const u = j / radialSegs;
      const theta = u * Math.PI * 2;
      const cos = Math.cos(theta);
      const sin = Math.sin(theta);
      positions.push(
        p.x + r * (cos * N.x + sin * B.x),
        p.y + r * (cos * N.y + sin * B.y),
        p.z + r * (cos * N.z + sin * B.z),
      );
      uvs.push(u, t * (height / 2.8));
    }
  }

  const stride = radialSegs + 1;
  for (let i = 0; i < heightSegs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * stride + j;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices.push(a, b, c, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  return {
    geometry: geo,
    crownOffset: new THREE.Vector3(leanX, height, 0),
  };
}

/**
 * Ribbed conical dark nursery pot matching ropu7g.jpg & 8ekiki.jpg.
 */
function createRibbedPotGeometry(bottomR = 0.28, topR = 0.42, height = 0.62) {
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(bottomR, 0.0),
    new THREE.Vector2(bottomR * 1.04, height * 0.08),
    new THREE.Vector2(bottomR + (topR - bottomR) * 0.35, height * 0.35),
    new THREE.Vector2(bottomR + (topR - bottomR) * 0.39, height * 0.38),
    new THREE.Vector2(bottomR + (topR - bottomR) * 0.65, height * 0.65),
    new THREE.Vector2(bottomR + (topR - bottomR) * 0.69, height * 0.68),
    new THREE.Vector2(topR * 0.96, height * 0.88),
    new THREE.Vector2(topR * 1.08, height * 0.92),
    new THREE.Vector2(topR * 1.08, height * 1.0),
    new THREE.Vector2(topR * 0.91, height * 1.0),
    new THREE.Vector2(topR * 0.89, height * 0.86),
  ];
  return new THREE.LatheGeometry(pts, 14);
}

/**
 * Helper to create a normalized world-space UV extruded flat shape on XZ.
 * Note: THREE.Shape Y maps to -worldZ after rotateX(-Math.PI/2), so pass shapeY = -worldZ!
 */
function createExtrudedBedGeometry(shape, height = 0.14, uvScale = 0.085) {
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.025,
    bevelSegments: 2,
    curveSegments: 16,
  });
  geo.rotateX(-Math.PI / 2);

  // Normalize UVs cleanly in world meters so shared lawn/stone PBR maps tile accurately
  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    if (Math.abs(norm.getY(i)) > 0.5) {
      uvs[i * 2] = x * uvScale;
      uvs[i * 2 + 1] = z * uvScale;
    } else {
      uvs[i * 2] = (x + z) * uvScale;
      uvs[i * 2 + 1] = y * uvScale;
    }
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  return geo;
}

/**
 * Builds a realistic slatted teak-wood & cast-iron garden bench (matching d8nja6.jpg).
 */
function createBenchGeometries(trackGeo) {
  return {
    legFront: trackGeo(new THREE.BoxGeometry(0.055, 0.44, 0.055)),
    legMidFront: trackGeo(new THREE.BoxGeometry(0.055, 0.42, 0.055)),
    legBack: trackGeo(new THREE.BoxGeometry(0.055, 0.84, 0.055)),
    legMidBack: trackGeo(new THREE.BoxGeometry(0.055, 0.82, 0.055)),
    seatBar: trackGeo(new THREE.BoxGeometry(0.05, 0.05, 0.48)),
    armrest: trackGeo(new THREE.BoxGeometry(0.05, 0.045, 0.44)),
    armPost: trackGeo(new THREE.BoxGeometry(0.04, 0.20, 0.04)),
    seatSlat: trackGeo(new THREE.BoxGeometry(1.88, 0.036, 0.095)),
    backSlat: trackGeo(new THREE.BoxGeometry(1.88, 0.09, 0.032)),
  };
}

function createGardenBench(geos, woodMat, ironMat) {
  const bench = new THREE.Group();

  // Cast-iron arched side frames + center brace
  for (const lx of [-0.82, 0.0, 0.82]) {
    const isEnd = lx !== 0;
    const legH = isEnd ? 0.44 : 0.42;
    const legFront = new THREE.Mesh(isEnd ? geos.legFront : geos.legMidFront, ironMat);
    legFront.position.set(lx, legH / 2, 0.21);
    legFront.castShadow = isEnd;
    bench.add(legFront);

    const legBack = new THREE.Mesh(isEnd ? geos.legBack : geos.legMidBack, ironMat);
    legBack.position.set(lx, (legH + 0.40) / 2, -0.22);
    legBack.rotation.x = -0.16;
    legBack.castShadow = isEnd;
    bench.add(legBack);

    const seatBar = new THREE.Mesh(geos.seatBar, ironMat);
    seatBar.position.set(lx, 0.41, 0.0);
    bench.add(seatBar);

    if (isEnd) {
      const armrest = new THREE.Mesh(geos.armrest, ironMat);
      armrest.position.set(lx, 0.62, -0.01);
      bench.add(armrest);
      const armPost = new THREE.Mesh(geos.armPost, ironMat);
      armPost.position.set(lx, 0.52, 0.19);
      bench.add(armPost);
    }
  }

  // 4 oiled teak seat slats
  for (let s = 0; s < 4; s++) {
    const slat = new THREE.Mesh(geos.seatSlat, woodMat);
    slat.position.set(0, 0.45, -0.16 + s * 0.115);
    slat.castShadow = true;
    slat.receiveShadow = true;
    bench.add(slat);
  }

  // 3 tilted backrest slats
  for (let b = 0; b < 3; b++) {
    const slat = new THREE.Mesh(geos.backSlat, woodMat);
    slat.position.set(0, 0.58 + b * 0.115, -0.23 - b * 0.02);
    slat.rotation.x = -0.16;
    slat.castShadow = true;
    bench.add(slat);
  }

  return bench;
}

/* -------------------------------------------------------------------------- */
/*  Main Factory: createBiophilicCampusFoliage                                */
/* -------------------------------------------------------------------------- */

export function createBiophilicCampusFoliage(textures = {}, layouts = {}) {
  const walkwayY = layouts.walkwayY ?? 0.64;
  const palmPositions = layouts.palmPositions ?? DEFAULT_PALM_POSITIONS;
  const sphericalTrees = layouts.sphericalTrees ?? DEFAULT_SPHERICAL_TREES;
  const canopyTrees = layouts.canopyTrees ?? DEFAULT_CANOPY_TREES;
  const aksharDwarPos = layouts.aksharDwarPos ?? [0, walkwayY, 59.5];
  const leafScale = Math.max(0.25, Math.min(1.5, Number(layouts.leafScale ?? 1.0)));

  const group = new THREE.Group();
  group.name = 'BiophilicCampusFoliage';

  const rng = makeRng(199805);
  const ownedGeometries = [];
  const ownedMaterials = [];
  const ownedTextures = [];
  const windUniforms = {
    uTime: { value: 0 },
    uWind: { value: 1.0 },
  };

  const trackGeo = (g) => { ownedGeometries.push(g); return g; };
  const trackMat = (m) => { ownedMaterials.push(m); return m; };

  /* ---- Shared PBR Materials (NO vertexColors on setColorAt materials!) ---- */
  const barkTex = textures.bark || null;
  const barkMat = trackMat(new THREE.MeshStandardMaterial({
    color: barkTex?.map ? 0xffffff : 0x6f5946,
    map: barkTex?.map || null,
    normalMap: barkTex?.normalMap || null,
    normalScale: new THREE.Vector2(1.1, 1.1),
    roughnessMap: barkTex?.roughnessMap || null,
    bumpMap: barkTex?.bumpMap || null,
    bumpScale: 0.04,
    roughness: 1.0,
    metalness: 0.0,
  }));

  const leafTex = textures.leafClusterAlpha || null;
  const leafClusterMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: leafTex?.map || null,
    normalMap: leafTex?.normalMap || null,
    normalScale: new THREE.Vector2(0.55, 0.55),
    alphaTest: 0.36,
    roughness: 0.78,
    metalness: 0.02,
    side: THREE.DoubleSide,
  }));
  applyFoliageWindShader(leafClusterMat, windUniforms, 0.085, 1.75, 'leaf');

  const frondTex = textures.palmFrondAlpha || null;
  const palmFrondMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: frondTex?.map || null,
    normalMap: frondTex?.normalMap || null,
    normalScale: new THREE.Vector2(0.5, 0.5),
    alphaTest: 0.40,
    roughness: 0.68,
    metalness: 0.02,
    side: THREE.DoubleSide,
  }));
  applyFoliageWindShader(palmFrondMat, windUniforms, 0.24, 1.25, 'palm');

  const blossomTex = createBlossomTexture();
  ownedTextures.push(blossomTex);
  const blossomMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: blossomTex,
    alphaTest: 0.40,
    roughness: 0.72,
    metalness: 0.0,
    side: THREE.DoubleSide,
  }));
  applyFoliageWindShader(blossomMat, windUniforms, 0.045, 2.2, 'leaf');

  const stoneDark = textures.sandstoneDark || null;
  const brickMat = trackMat(new THREE.MeshStandardMaterial({
    color: stoneDark?.map ? 0xc08c76 : 0x7c4a38,
    map: stoneDark?.map || null,
    normalMap: stoneDark?.normalMap || null,
    roughnessMap: stoneDark?.roughnessMap || null,
    roughness: 0.88,
    metalness: 0.02,
  }));

  const lawnTex = textures.lawn || null;
  const lawnMat = trackMat(new THREE.MeshStandardMaterial({
    color: lawnTex?.map ? 0xf2f7ea : 0x3b7b30,
    map: lawnTex?.map || null,
    normalMap: lawnTex?.normalMap || null,
    normalScale: new THREE.Vector2(0.9, 0.9),
    roughnessMap: lawnTex?.roughnessMap || null,
    bumpMap: lawnTex?.bumpMap || null,
    bumpScale: 0.03,
    roughness: 0.95,
    metalness: 0.0,
  }));

  const potMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0x353739,
    roughness: 0.62,
    metalness: 0.08,
  }));

  const soilMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0x32251c,
    roughness: 0.96,
    metalness: 0.0,
  }));

  const benchWoodMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0x7d502e,
    roughness: 0.72,
    metalness: 0.02,
  }));

  const benchIronMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0x202326,
    roughness: 0.42,
    metalness: 0.78,
  }));

  /* ---- Global Instance Collectors (Minimal Draw Calls!) ---- */
  const leafInstances = [];     // { matrix, color }
  const frondInstances = [];    // { matrix, color }
  const blossomInstances = [];  // { matrix, color }

  const tmpPos = new THREE.Vector3();
  const tmpQuat = new THREE.Quaternion();
  const tmpScale = new THREE.Vector3();
  const tmpEuler = new THREE.Euler();

  const pushLeaf = (x, y, z, s, rx, ry, rz, colorHex) => {
    tmpPos.set(x, y, z);
    tmpEuler.set(rx, ry, rz, 'YXZ');
    tmpQuat.setFromEuler(tmpEuler);
    tmpScale.setScalar(s);
    const m = new THREE.Matrix4().compose(tmpPos, tmpQuat, tmpScale);
    leafInstances.push({ m, c: new THREE.Color(colorHex) });
  };

  const pushFrond = (x, y, z, sx, sy, sz, pitch, yaw, roll, colorHex) => {
    tmpPos.set(x, y, z);
    tmpEuler.set(pitch, yaw, roll, 'YXZ');
    tmpQuat.setFromEuler(tmpEuler);
    tmpScale.set(sx, sy, sz);
    const m = new THREE.Matrix4().compose(tmpPos, tmpQuat, tmpScale);
    frondInstances.push({ m, c: new THREE.Color(colorHex) });
  };

  const pushBlossom = (x, y, z, s, yaw, colorHex) => {
    tmpPos.set(x, y, z);
    tmpEuler.set((rng() - 0.5) * 0.25, yaw, (rng() - 0.5) * 0.25, 'YXZ');
    tmpQuat.setFromEuler(tmpEuler);
    tmpScale.setScalar(s);
    const m = new THREE.Matrix4().compose(tmpPos, tmpQuat, tmpScale);
    blossomInstances.push({ m, c: new THREE.Color(colorHex) });
  };

  // Foliage color helper (lerps from deep inner shade to warm sunlit tip)
  const colDeep = new THREE.Color(0x285620);
  const colMid = new THREE.Color(0x528f34);
  const colSun = new THREE.Color(0x91c244);
  const colWarm = new THREE.Color(0xa9cf4e);
  const pickCanopyTint = (sunFactor, shift = 0) => {
    const t = Math.max(0, Math.min(1, sunFactor + shift));
    const out = new THREE.Color();
    if (t < 0.5) {
      out.copy(colDeep).lerp(colMid, t * 2);
    } else if (t < 0.85) {
      out.copy(colMid).lerp(colSun, (t - 0.5) / 0.35);
    } else {
      out.copy(colSun).lerp(colWarm, (t - 0.85) / 0.15);
    }
    return out;
  };

  /* ---------------------------------------------------------------------- */
  /*  1. Royal & Young Fan Palms (Curved Ringed Trunks + 14–16 Fronds Each) */
  /* ---------------------------------------------------------------------- */

  const tallTrunkA = createCurvedPalmTrunkGeometry(9.8, 0.30, 0.14, 0.65);
  const tallTrunkB = createCurvedPalmTrunkGeometry(11.4, 0.33, 0.14, 0.85);
  const youngTrunk = createCurvedPalmTrunkGeometry(2.6, 0.26, 0.16, 0.18);
  trackGeo(tallTrunkA.geometry);
  trackGeo(tallTrunkB.geometry);
  trackGeo(youngTrunk.geometry);

  const trunksGroup = new THREE.Group();
  trunksGroup.name = 'PalmAndTreeTrunks';
  group.add(trunksGroup);

  const palmFrondGeo = trackGeo(createCurvedPalmFrondGeometry(3.8, 1.52, 0.92, 1.28));
  const palmColA = new THREE.Color(0x5c8f36);
  const palmColB = new THREE.Color(0x9dc24a);
  const palmColDark = new THREE.Color(0x3f6e27);

  for (let i = 0; i < palmPositions.length; i++) {
    const [px, pz] = palmPositions[i];
    const isYoung = pz < -20; // Rear Photo 5-7 young lush fan/pinnate palms!
    const arch = isYoung ? youngTrunk : (i % 2 === 0 ? tallTrunkA : tallTrunkB);
    const rotY = rng() * Math.PI * 2;
    const sc = isYoung ? (0.95 + (i % 2) * 0.22) : (0.90 + (i % 3) * 0.08);

    const trunkMesh = new THREE.Mesh(arch.geometry, barkMat);
    trunkMesh.position.set(px, walkwayY, pz);
    trunkMesh.rotation.y = rotY;
    trunkMesh.scale.setScalar(sc);
    trunkMesh.castShadow = true;
    trunkMesh.receiveShadow = true;
    trunksGroup.add(trunkMesh);

    // Compute exact world crown top matching rotated curved trunk
    const crownOff = arch.crownOffset.clone().multiplyScalar(sc).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY);
    const cx = px + crownOff.x;
    const cy = walkwayY + crownOff.y - 0.12;
    const cz = pz + crownOff.z;

    // 14 to 16 arched feathered pinnate fronds arranged in 3 phyllotaxis tiers
    const frondCount = isYoung ? 14 : 16;
    for (let f = 0; f < frondCount; f++) {
      const tier = f < 5 ? 0 : (f < 10 ? 1 : 2); // 0=upper sunlit spear, 1=mid arc, 2=lower mature droop
      const tierCount = tier === 2 ? frondCount - 10 : 5;
      const tierIdx = tier === 0 ? f : (tier === 1 ? f - 5 : f - 10);
      const yaw = (tierIdx / tierCount) * Math.PI * 2 + tier * 0.58 + (rng() - 0.5) * 0.24;
      const pitch = tier === 0
        ? (-0.72 - rng() * 0.22)
        : (tier === 1 ? (-0.24 - rng() * 0.16) : (0.14 + rng() * 0.18));
      const fScale = (isYoung ? 0.96 : 1.12) * (tier === 0 ? 0.78 : (tier === 1 ? 1.04 : 0.95));
      const tint = new THREE.Color().copy(tier === 2 ? palmColDark : palmColA).lerp(
        palmColB,
        tier === 0 ? (0.65 + rng() * 0.35) : (tier === 1 ? (0.28 + rng() * 0.32) : rng() * 0.2),
      );
      pushFrond(
        cx, cy + (tier === 0 ? 0.18 : 0.0), cz,
        fScale * (0.95 + rng() * 0.12), fScale, fScale * (0.96 + rng() * 0.18),
        pitch, yaw, (rng() - 0.5) * 0.22,
        tint.getHex(),
      );
    }
  }

  /* ---------------------------------------------------------------------- */
  /*  2. Twin Rear Spherical Clipped Trees (8ekiki.jpg & pt4ktx.jpg)          */
  /*     Organic dense layered twig-card clouds + multi-forked trunks         */
  /* ---------------------------------------------------------------------- */

  const trunkCylGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.34, 1.0, 9));
  const branchGeo = trackGeo(new THREE.CylinderGeometry(0.07, 0.15, 1.0, 7));

  const addBranchingTrunk = (bx, by, bz, trunkH, trunkScale, limbCount = 4, spread = 1.45) => {
    const main = new THREE.Mesh(trunkCylGeo, barkMat);
    main.position.set(bx, by + trunkH * 0.5, bz);
    main.scale.set(trunkScale, trunkH, trunkScale);
    main.castShadow = true;
    main.receiveShadow = true;
    trunksGroup.add(main);

    for (let k = 0; k < limbCount; k++) {
      const ang = (k / limbCount) * Math.PI * 2 + rng() * 0.4;
      const limbLen = trunkH * (0.58 + rng() * 0.22);
      const limb = new THREE.Mesh(branchGeo, barkMat);
      const tilt = 0.42 + rng() * 0.28;
      limb.position.set(
        bx + Math.cos(ang) * Math.sin(tilt) * limbLen * 0.42,
        by + trunkH * 0.72 + Math.cos(tilt) * limbLen * 0.42,
        bz + Math.sin(ang) * Math.sin(tilt) * limbLen * 0.42,
      );
      limb.scale.set(trunkScale * (spread / 1.4), limbLen, trunkScale * (spread / 1.4));
      limb.rotation.order = 'YXZ';
      limb.rotation.y = -ang + Math.PI * 0.5;
      limb.rotation.x = tilt;
      limb.castShadow = true;
      trunksGroup.add(limb);
    }
  };

  for (const [tx, tz, sc = 1.35] of sphericalTrees) {
    // Raised square terracotta-brown brick planter (8ekiki.jpg)
    const pBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.8, 0.65, 4.8)), brickMat);
    pBase.position.set(tx, walkwayY + 0.325, tz);
    pBase.castShadow = true;
    pBase.receiveShadow = true;
    group.add(pBase);

    const pRim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.1, 0.10, 5.1)), brickMat);
    pRim.position.set(tx, walkwayY + 0.64, tz);
    pRim.receiveShadow = true;
    group.add(pRim);

    const soil = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.3, 0.06, 4.3)), soilMat);
    soil.position.set(tx, walkwayY + 0.66, tz);
    group.add(soil);

    // Slender multi-forked trunk visible beneath lush rounded crown
    const baseY = walkwayY + 0.65;
    addBranchingTrunk(tx, baseY, tz, 2.35 * sc, 0.92 * sc, 5, 1.3);

    const crownCY = baseY + 3.6 * sc;
    const rx = 2.68 * sc;
    const ry = 2.15 * sc;
    const rz = 2.68 * sc;

    // Dense organic shell + shaded inner core using Fibonacci sphere + soft organic bumps
    const cardCount = Math.round(135 * leafScale);
    const golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < cardCount; i++) {
      const isInner = i < cardCount * 0.24;
      const u = (i + 0.5) / cardCount;
      const yNorm = 1 - 2 * u;
      const rRing = Math.sqrt(Math.max(0, 1 - yNorm * yNorm));
      const theta = golden * i + (rng() - 0.5) * 0.35;

      // Soft organic clipped silhouette variation (never a smooth ball!)
      const lobe = 1.0 + 0.10 * Math.sin(theta * 5 + yNorm * 3) + (rng() - 0.5) * 0.14;
      const rad = (isInner ? (0.48 + rng() * 0.24) : (0.86 + rng() * 0.16)) * lobe;

      const lx = tx + Math.cos(theta) * rRing * rx * rad;
      const ly = crownCY + yNorm * ry * rad;
      const lz = tz + Math.sin(theta) * rRing * rz * rad;

      const sunFac = isInner
        ? 0.08 + rng() * 0.14
        : 0.22 + (yNorm * 0.5 + 0.5) * 0.62 + (Math.cos(theta - 0.9) * 0.5 + 0.5) * 0.14;
      const cSize = (isInner ? 1.55 : (1.18 + rng() * 0.38)) * sc * (leafScale < 0.7 ? 1.2 : 1.0);
      pushLeaf(
        lx, ly, lz, cSize,
        (rng() - 0.5) * 1.4, rng() * Math.PI * 2, (rng() - 0.5) * 1.2,
        pickCanopyTint(sunFac, (rng() - 0.5) * 0.16).getHex(),
      );
    }
  }

  /* ---------------------------------------------------------------------- */
  /*  3. Large Banyan / Neem Canopy Groves (n4s8oo.jpg, d8nja6.jpg)           */
  /* ---------------------------------------------------------------------- */

  for (let i = 0; i < canopyTrees.length; i++) {
    const [tx, tz, sc = 1.4] = canopyTrees[i];
    addBranchingTrunk(tx, walkwayY, tz, 3.2 * sc, 1.38 * sc, 5, 1.85);

    // 7 overlapping billowing organic sub-crown lobes per neem/banyan tree
    const lobes = [
      [0.0, 5.2, 0.0, 2.55],
      [1.75, 4.45, 0.95, 1.85],
      [-1.70, 4.55, 0.85, 1.90],
      [0.95, 4.65, -1.65, 1.80],
      [-1.15, 4.35, -1.45, 1.75],
      [0.25, 6.25, 0.20, 1.75],
      [-0.65, 5.75, 1.15, 1.55],
    ];
    const perLobe = Math.max(8, Math.round(18 * leafScale));
    const golden = Math.PI * (3 - Math.sqrt(5));

    for (let l = 0; l < lobes.length; l++) {
      const [ox, oy, oz, lr] = lobes[l];
      const lcx = tx + ox * sc;
      const lcy = walkwayY + oy * sc;
      const lcz = tz + oz * sc;

      for (let k = 0; k < perLobe; k++) {
        const yN = 1 - 2 * ((k + 0.5) / perLobe);
        const rr = Math.sqrt(Math.max(0, 1 - yN * yN));
        const th = golden * k + l * 1.1 + (rng() - 0.5) * 0.4;
        const rad = lr * sc * (0.62 + rng() * 0.44);

        const lx = lcx + Math.cos(th) * rr * rad;
        const ly = lcy + yN * rad * 0.72;
        const lz = lcz + Math.sin(th) * rr * rad;

        const sunFac = 0.14 + (yN * 0.5 + 0.5) * 0.58 + (l >= 5 ? 0.18 : 0.0) + (Math.cos(th - 0.7) * 0.12);
        const cSize = (1.68 + rng() * 0.58) * sc * (leafScale < 0.7 ? 1.22 : 1.0);
        pushLeaf(
          lx, ly, lz, cSize,
          (rng() - 0.5) * 1.6, rng() * Math.PI * 2, (rng() - 0.5) * 1.6,
          pickCanopyTint(sunFac, (rng() - 0.5) * 0.22).getHex(),
        );
      }
    }
  }

  /* ---------------------------------------------------------------------- */
  /*  4. Potted Nursery Palms (Akshar Dwar Piers + Rear Axial Walkway)        */
  /*     Matched directly to ropu7g.jpg & 8ekiki.jpg                          */
  /* ---------------------------------------------------------------------- */

  const largePotGeo = trackGeo(createRibbedPotGeometry(0.28, 0.44, 0.64));
  const smallPotGeo = trackGeo(createRibbedPotGeometry(0.18, 0.29, 0.42));
  const largeSoilGeo = trackGeo(new THREE.CircleGeometry(0.39, 12));
  const smallSoilGeo = trackGeo(new THREE.CircleGeometry(0.25, 10));
  largeSoilGeo.rotateX(-Math.PI / 2);
  smallSoilGeo.rotateX(-Math.PI / 2);

  const potPositions = [
    // Flanking Akshar Dwar outer archway piers (ropu7g.jpg!)
    { x: aksharDwarPos[0] - 8.9, y: walkwayY, z: aksharDwarPos[2] + 1.5, large: true },
    { x: aksharDwarPos[0] - 6.3, y: walkwayY, z: aksharDwarPos[2] + 1.6, large: true },
    { x: aksharDwarPos[0] + 6.3, y: walkwayY, z: aksharDwarPos[2] + 1.6, large: true },
    { x: aksharDwarPos[0] + 8.9, y: walkwayY, z: aksharDwarPos[2] + 1.5, large: true },
  ];

  // Lining the rear cream-tiled axial walkway (8ekiki.jpg!)
  for (const side of [-1, 1]) {
    for (const pz of [-26.2, -28.9, -31.6, -34.3, -37.0, -39.7, -42.4]) {
      potPositions.push({
        x: side * 4.55 + (rng() - 0.5) * 0.14,
        y: walkwayY,
        z: pz,
        large: false,
      });
    }
  }

  const potsGroup = new THREE.Group();
  potsGroup.name = 'NurseryPottedPalms';
  group.add(potsGroup);

  for (let i = 0; i < potPositions.length; i++) {
    const p = potPositions[i];
    const potH = p.large ? 0.64 : 0.42;
    const pot = new THREE.Mesh(p.large ? largePotGeo : smallPotGeo, potMat);
    pot.position.set(p.x, p.y, p.z);
    pot.castShadow = true;
    pot.receiveShadow = true;
    potsGroup.add(pot);

    const soil = new THREE.Mesh(p.large ? largeSoilGeo : smallSoilGeo, soilMat);
    soil.position.set(p.x, p.y + potH * 0.90, p.z);
    potsGroup.add(soil);

    // Feathered miniature palm fronds arching gracefully out of pot
    const fronds = p.large ? 8 : 6;
    const fSc = p.large ? 0.52 : 0.34;
    for (let f = 0; f < fronds; f++) {
      const yaw = (f / fronds) * Math.PI * 2 + rng() * 0.35;
      const pitch = -0.78 + (f % 2) * 0.28 + (rng() - 0.5) * 0.18;
      const tint = new THREE.Color(0x4b872e).lerp(new THREE.Color(0x8bb83d), rng() * 0.65);
      pushFrond(
        p.x, p.y + potH * 0.92, p.z,
        fSc * (0.9 + rng() * 0.2), fSc, fSc * (0.88 + rng() * 0.28),
        pitch, yaw, (rng() - 0.5) * 0.25,
        tint.getHex(),
      );
    }
  }

  /* ---------------------------------------------------------------------- */
  /*  5. Sculpted Curved Topiary Parterre Gardens (n4s8oo.jpg, d8nja6.jpg)    */
  /*     Raised curved lawn beds + instanced 3-tone hedges + blossoms +       */
  /*     square brick planters + slatted teak & cast-iron benches             */
  /* ---------------------------------------------------------------------- */

  const parterreGroup = new THREE.Group();
  parterreGroup.name = 'TopiaryParterreGardens';
  group.add(parterreGroup);

  // Palette matching real Bhavnagar parterres (emerald, chartreuse lime, burgundy Alternanthera)
  const emeraldCols = [0x215221, 0x2c6827, 0x3b7d31];
  const limeCols = [0x74a622, 0x89ba2a, 0xa2cc3b];
  const burgundyCols = [0x52212d, 0x6b2a38, 0x7f3444];
  const blossomCols = [0xf2aa1c, 0xe86c1f, 0xc83244, 0xf6ebd4];

  const pickHex = (arr) => arr[Math.floor(rng() * arr.length)];

  const scatterHedgeArc = (cx, cz, radius, startAng, endAng, yBase, height, cardSize, palette, densityPerM = 2.4) => {
    const arcLen = Math.abs(endAng - startAng) * radius;
    const count = Math.max(4, Math.round(arcLen * densityPerM * leafScale));
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0.5 : i / (count - 1);
      const ang = startAng + (endAng - startAng) * t;
      const hx = cx + Math.cos(ang) * radius + (rng() - 0.5) * 0.12;
      const hz = cz + Math.sin(ang) * radius + (rng() - 0.5) * 0.12;
      const layers = Math.max(1, Math.round(height / 0.35));
      for (let ly = 0; ly < layers; ly++) {
        const yOff = yBase + 0.18 + (ly / layers) * (height * 0.72) + rng() * 0.08;
        pushLeaf(
          hx, yOff, hz,
          cardSize * (0.85 + rng() * 0.32),
          (rng() - 0.5) * 0.7, ang + rng() * 1.4, (rng() - 0.5) * 0.6,
          pickHex(palette),
        );
      }
      // Delicate scattered flowering tufts along border edges
      if (rng() < 0.22 * leafScale) {
        pushBlossom(
          hx + (rng() - 0.5) * 0.28,
          yBase + height * 0.78,
          hz + (rng() - 0.5) * 0.28,
          0.75 + rng() * 0.35,
          rng() * Math.PI * 2,
          pickHex(blossomCols),
        );
      }
    }
  };

  const scatterShrubDome = (cx, yBase, cz, rx, ry, countBase, palette, addFlowers = true) => {
    const count = Math.max(5, Math.round(countBase * leafScale));
    const golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < count; i++) {
      const yN = 0.05 + 0.92 * ((i + 0.5) / count);
      const rr = Math.sqrt(Math.max(0, 1 - yN * yN));
      const th = golden * i + rng() * 0.3;
      const rad = 0.65 + rng() * 0.42;
      const sx = cx + Math.cos(th) * rr * rx * rad;
      const sy = yBase + yN * ry * (0.82 + rng() * 0.28);
      const sz = cz + Math.sin(th) * rr * rx * rad;
      pushLeaf(
        sx, sy, sz,
        Math.max(0.46, rx * 0.58) * (0.82 + rng() * 0.34),
        (rng() - 0.5) * 1.1, rng() * Math.PI * 2, (rng() - 0.5) * 1.1,
        pickHex(palette),
      );
      if (addFlowers && rng() < 0.20) {
        pushBlossom(sx, sy + 0.14, sz, 0.7 + rng() * 0.35, rng() * Math.PI * 2, pickHex(blossomCols));
      }
    }
  };

  const squarePlanterGeo = trackGeo(new THREE.BoxGeometry(2.1, 0.42, 2.1));
  const squarePlanterRimGeo = trackGeo(new THREE.BoxGeometry(2.26, 0.08, 2.26));
  const squareSoilGeo = trackGeo(new THREE.BoxGeometry(1.78, 0.05, 1.78));
  const benchGeos = createBenchGeometries(trackGeo);

  for (const side of [-1, 1]) {
    // Sweeping curved ExtrudeGeometry raised lawn bed (matching n4s8oo.jpg & d8nja6.jpg)
    // Remember: shapeY = -worldZ before rotateX(-Math.PI/2)
    const xInner = side * 12.2;
    const xOuter = side * 29.6;
    const zFront = 48.2;
    const zRear = 26.8;

    const makeParterreShape = (pad = 0) => {
      const sh = new THREE.Shape();
      const sIn = xInner - side * pad;
      const sOut = xOuter + side * pad;
      const sMidX = (sIn + sOut) * 0.5;
      const zF = zFront + pad;
      const zR = zRear - pad;

      // Mirror CCW/CW cleanly via signed coordinates
      sh.moveTo(sIn, -(zF - 2.6));
      sh.quadraticCurveTo(sIn - side * 1.4, -((zF + zR) * 0.5), sIn, -(zR + 2.6));
      sh.quadraticCurveTo(sIn + side * 0.8, -zR, sMidX, -zR);
      sh.quadraticCurveTo(sOut - side * 0.6, -zR, sOut, -(zR + 4.4));
      sh.quadraticCurveTo(sOut + side * 1.1, -((zF + zR) * 0.5), sOut, -(zF - 4.4));
      sh.quadraticCurveTo(sOut - side * 0.8, -zF, sMidX, -zF);
      sh.quadraticCurveTo(sIn + side * 0.8, -zF, sIn, -(zF - 2.6));
      return sh;
    };

    // Terracotta-brick curb base slightly wider than lush turf top
    const curbGeo = trackGeo(createExtrudedBedGeometry(makeParterreShape(0.26), 0.16, 0.18));
    const curbMesh = new THREE.Mesh(curbGeo, brickMat);
    curbMesh.position.y = walkwayY;
    curbMesh.receiveShadow = true;
    curbMesh.castShadow = true;
    parterreGroup.add(curbMesh);

    const lawnGeo = trackGeo(createExtrudedBedGeometry(makeParterreShape(0.0), 0.14, 0.095));
    const lawnMesh = new THREE.Mesh(lawnGeo, lawnMat);
    lawnMesh.position.y = walkwayY + 0.08;
    lawnMesh.receiveShadow = true;
    parterreGroup.add(lawnMesh);

    const bedTopY = walkwayY + 0.24;

    // Sweeping curved swirl topiary ribbons (emerald, lime, burgundy) inside main parterre!
    const swirlX = side * 20.6;
    const swirlZ = 37.5;
    scatterHedgeArc(swirlX, swirlZ, 6.2, 0, Math.PI * 2, bedTopY, 0.52, 0.56, emeraldCols, 2.3);
    scatterHedgeArc(swirlX, swirlZ, 4.7, 0.2, Math.PI * 1.9, bedTopY, 0.46, 0.50, burgundyCols, 2.4);
    scatterHedgeArc(swirlX, swirlZ, 3.2, 0, Math.PI * 2, bedTopY, 0.42, 0.46, limeCols, 2.5);
    scatterHedgeArc(swirlX - side * 1.6, swirlZ - 4.2, 3.6, Math.PI * 0.15, Math.PI * 0.95, bedTopY, 0.45, 0.48, burgundyCols, 2.1);
    scatterHedgeArc(swirlX + side * 1.8, swirlZ + 4.3, 3.6, Math.PI * 1.15, Math.PI * 1.95, bedTopY, 0.45, 0.48, limeCols, 2.1);

    // 3 Circular specimen rings with concentric hedges + woody-stem mini-tree
    const rings = [
      [side * 16.5, 30.0, 2.9],
      [side * 22.8, 42.2, 3.2],
      [side * 16.8, 46.8, 2.5],
    ];
    for (let rIdx = 0; rIdx < rings.length; rIdx++) {
      const [rx, rz, rad] = rings[rIdx];
      // Low brick ring border
      const ringCurb = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(rad + 0.12, 0.11, 7, 28)),
        brickMat,
      );
      ringCurb.rotation.x = Math.PI / 2;
      ringCurb.position.set(rx, bedTopY + 0.04, rz);
      ringCurb.receiveShadow = true;
      parterreGroup.add(ringCurb);

      scatterHedgeArc(rx, rz, rad * 0.92, 0, Math.PI * 2, bedTopY, 0.46, 0.48, emeraldCols, 2.4);
      scatterHedgeArc(rx, rz, rad * 0.56, 0, Math.PI * 2, bedTopY, 0.40, 0.44, rIdx % 2 === 0 ? limeCols : burgundyCols, 2.5);

      // Multi-stem miniature woody specimen tree (100% leaf cards!)
      const stem = new THREE.Mesh(trunkCylGeo, barkMat);
      stem.position.set(rx, bedTopY + 0.55, rz);
      stem.scale.set(0.32, 1.1, 0.32);
      stem.castShadow = true;
      parterreGroup.add(stem);

      scatterShrubDome(
        rx, bedTopY + 0.78, rz,
        rad * 0.40, rad * 0.34,
        24,
        rIdx === 1 ? emeraldCols : (side > 0 ? emeraldCols : burgundyCols),
        rIdx !== 0,
      );
    }

    // Square terracotta-brick-bordered planters along walkway edges (d8nja6.jpg!)
    for (const pz of [28, 35, 42, 49, 55]) {
      const px = side * 10.6;
      const box = new THREE.Mesh(squarePlanterGeo, brickMat);
      box.position.set(px, walkwayY + 0.21, pz);
      box.castShadow = true;
      box.receiveShadow = true;
      parterreGroup.add(box);

      const rim = new THREE.Mesh(squarePlanterRimGeo, brickMat);
      rim.position.set(px, walkwayY + 0.42, pz);
      rim.receiveShadow = true;
      parterreGroup.add(rim);

      const soil = new THREE.Mesh(squareSoilGeo, soilMat);
      soil.position.set(px, walkwayY + 0.44, pz);
      parterreGroup.add(soil);

      scatterShrubDome(
        px, walkwayY + 0.46, pz,
        0.78, 0.62,
        16,
        ((pz + side) % 2 === 0) ? emeraldCols : burgundyCols,
        true,
      );
    }

    // Slatted wooden & cast-iron garden benches lining outer walkway edges (d8nja6.jpg!)
    for (const bz of [31.5, 38.5, 45.5, 52.0]) {
      const bench = createGardenBench(benchGeos, benchWoodMat, benchIronMat);
      bench.position.set(side * 11.4, walkwayY, bz);
      bench.rotation.y = side > 0 ? -Math.PI * 0.5 : Math.PI * 0.5;
      parterreGroup.add(bench);
    }
  }

  /* ---------------------------------------------------------------------- */
  /*  6. Rear Linear Shrub Beds Flanking Axial Walkway (8ekiki.jpg)           */
  /* ---------------------------------------------------------------------- */

  const rearCurbGeo = trackGeo(new THREE.BoxGeometry(1.75, 0.24, 18.6));
  const rearSoilGeo = trackGeo(new THREE.BoxGeometry(1.48, 0.08, 18.2));

  for (const side of [-1, 1]) {
    const rx = side * 3.4;
    const rz = -34.5;
    const curb = new THREE.Mesh(rearCurbGeo, brickMat);
    curb.position.set(rx, walkwayY + 0.12, rz);
    curb.castShadow = true;
    curb.receiveShadow = true;
    parterreGroup.add(curb);

    const soil = new THREE.Mesh(rearSoilGeo, soilMat);
    soil.position.set(rx, walkwayY + 0.24, rz);
    parterreGroup.add(soil);

    // Dense organic border shrubs + warm flowering tufts along rear walkway
    const shrubSteps = 10;
    for (let s = 0; s < shrubSteps; s++) {
      const sz = -25.9 - s * 1.9;
      scatterShrubDome(
        rx + (rng() - 0.5) * 0.22,
        walkwayY + 0.22,
        sz,
        0.64 + rng() * 0.16,
        0.56 + rng() * 0.24,
        13,
        s % 3 === 1 ? limeCols : emeraldCols,
        true,
      );
    }
  }

  /* ---------------------------------------------------------------------- */
  /*  Build Globally Batched GPU InstancedMeshes (Ultra-Low Draw Calls!)      */
  /* ---------------------------------------------------------------------- */

  const leafCardGeo = trackGeo(createLeafClusterCardGeometry());
  const leafInstanced = new THREE.InstancedMesh(leafCardGeo, leafClusterMat, Math.max(1, leafInstances.length));
  leafInstanced.name = 'InstancedLeafClusters';
  leafInstanced.castShadow = true;
  leafInstanced.receiveShadow = true;
  for (let i = 0; i < leafInstances.length; i++) {
    leafInstanced.setMatrixAt(i, leafInstances[i].m);
    leafInstanced.setColorAt(i, leafInstances[i].c);
  }
  leafInstanced.instanceMatrix.needsUpdate = true;
  if (leafInstanced.instanceColor) leafInstanced.instanceColor.needsUpdate = true;
  group.add(leafInstanced);

  const frondInstanced = new THREE.InstancedMesh(palmFrondGeo, palmFrondMat, Math.max(1, frondInstances.length));
  frondInstanced.name = 'InstancedPalmFronds';
  frondInstanced.castShadow = true;
  frondInstanced.receiveShadow = true;
  for (let i = 0; i < frondInstances.length; i++) {
    frondInstanced.setMatrixAt(i, frondInstances[i].m);
    frondInstanced.setColorAt(i, frondInstances[i].c);
  }
  frondInstanced.instanceMatrix.needsUpdate = true;
  if (frondInstanced.instanceColor) frondInstanced.instanceColor.needsUpdate = true;
  group.add(frondInstanced);

  const blossomGeo = trackGeo(createBlossomTuftGeometry());
  const blossomInstanced = new THREE.InstancedMesh(blossomGeo, blossomMat, Math.max(1, blossomInstances.length));
  blossomInstanced.name = 'InstancedParterreBlossoms';
  blossomInstanced.castShadow = false;
  blossomInstanced.receiveShadow = true;
  for (let i = 0; i < blossomInstances.length; i++) {
    blossomInstanced.setMatrixAt(i, blossomInstances[i].m);
    blossomInstanced.setColorAt(i, blossomInstances[i].c);
  }
  blossomInstanced.instanceMatrix.needsUpdate = true;
  if (blossomInstanced.instanceColor) blossomInstanced.instanceColor.needsUpdate = true;
  group.add(blossomInstanced);

  const stats = {
    leafClusterCount: leafInstances.length,
    palmFrondCount: frondInstances.length,
    blossomTuftCount: blossomInstances.length,
    pottedPalmCount: potPositions.length,
    benchCount: 8,
  };

  /* ---------------------------------------------------------------------- */
  /*  Public API: update(elapsed, wind) & dispose()                           */
  /* ---------------------------------------------------------------------- */

  const update = (elapsed = 0, wind = 1.0) => {
    const strength = (wind && typeof wind === 'object') ? Number(wind.strength ?? 1.0) : Number(wind ?? 1.0);
    windUniforms.uTime.value = elapsed;
    windUniforms.uWind.value = Number.isFinite(strength) ? strength : 1.0;
  };

  const dispose = () => {
    for (const g of ownedGeometries) {
      if (g && typeof g.dispose === 'function') g.dispose();
    }
    for (const m of ownedMaterials) {
      if (m && typeof m.dispose === 'function') m.dispose();
    }
    for (const t of ownedTextures) {
      if (t && typeof t.dispose === 'function') t.dispose();
    }
  };

  return { group, update, dispose, stats };
}
