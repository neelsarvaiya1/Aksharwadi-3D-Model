/**
 * Hero Sculptures for BAPS Shri Swaminarayan Mandir (Aksharwadi), Bhavnagar.
 * Coordinate system: glTF Y-up, meters. Front faces +Z. Local y = 0 is ground.
 *
 * Exports:
 *  - createNilkanthVarniGroup(goldMaterial, darkStoneMat)
 *  - createBronzeSaintStatue(bronzeMat, darkStoneMat)
 */
import * as THREE from 'three';

/* -------------------------------------------------------------------------- */
/*  Smooth Organic Geometry Helpers                                           */
/* -------------------------------------------------------------------------- */

function makeFallbackGold() {
  return new THREE.MeshPhysicalMaterial({
    color: 0xeec458,
    metalness: 0.96,
    roughness: 0.20,
    clearcoat: 0.25,
    clearcoatRoughness: 0.18,
  });
}

function makeFallbackDarkStone() {
  return new THREE.MeshStandardMaterial({
    color: 0x3a3b3e,
    roughness: 0.78,
    metalness: 0.08,
  });
}

function makeFallbackBronze() {
  return new THREE.MeshStandardMaterial({
    color: 0x6f5132,
    metalness: 0.88,
    roughness: 0.28,
    emissive: 0x160c04,
    emissiveIntensity: 0.04,
  });
}

/**
 * Pure Three.js geometry merger (no addon import) producing a clean indexed-free
 * BufferGeometry with position, normal, and uv attributes.
 */
function mergeSimpleGeometries(geometries) {
  const positions = [];
  const normals = [];
  const uvs = [];
  for (const raw of geometries) {
    const g = raw.index ? raw.toNonIndexed() : raw;
    if (!g.attributes.normal) g.computeVertexNormals();
    const pos = g.attributes.position;
    const nrm = g.attributes.normal;
    const uv = g.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      positions.push(pos.getX(i), pos.getY(i), pos.getZ(i));
      normals.push(nrm.getX(i), nrm.getY(i), nrm.getZ(i));
      if (uv) uvs.push(uv.getX(i), uv.getY(i));
      else uvs.push(0, 0);
    }
    if (g !== raw) g.dispose();
  }
  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  merged.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  return merged;
}

/**
 * Builds a single tapered, arched botanical leaf with a crisp central midrib fold.
 */
function createSingleLeafGeo(length = 0.22, width = 0.075, arch = 0.045) {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(width * 0.65, length * 0.22, width * 0.58, length * 0.72, 0, length);
  shape.bezierCurveTo(-width * 0.58, length * 0.72, -width * 0.65, length * 0.22, 0, 0);
  const geo = new THREE.ShapeGeometry(shape, 5);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const t = THREE.MathUtils.clamp(y / length, 0, 1);
    // Gentle outward arch + crisp V-fold along midrib
    const z = Math.sin(t * Math.PI * 0.85) * arch - t * t * arch * 0.8 + Math.abs(x) * 0.24;
    pos.setZ(i, z);
  }
  geo.rotateX(-Math.PI * 0.34);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Lush multi-layered botanical twig cluster (7 fanning arched leaves around a tiny stem)
 * for InstancedMesh pedestal foliage.
 */
function createLeafTwigGeometry() {
  const parts = [];
  const leafSpecs = [
    { rotY: 0.0, pitch: 0.18, len: 0.24, w: 0.088, arch: 0.052, y: 0.02 },
    { rotY: 1.05, pitch: 0.28, len: 0.21, w: 0.080, arch: 0.046, y: 0.03 },
    { rotY: 2.15, pitch: 0.34, len: 0.22, w: 0.082, arch: 0.048, y: 0.025 },
    { rotY: 3.18, pitch: 0.22, len: 0.25, w: 0.088, arch: 0.054, y: 0.015 },
    { rotY: 4.25, pitch: 0.32, len: 0.20, w: 0.076, arch: 0.044, y: 0.035 },
    { rotY: 5.32, pitch: 0.24, len: 0.22, w: 0.084, arch: 0.048, y: 0.02 },
    { rotY: 0.55, pitch: -0.22, len: 0.17, w: 0.068, arch: 0.038, y: 0.065 },
  ];
  for (const spec of leafSpecs) {
    const g = createSingleLeafGeo(spec.len, spec.w, spec.arch);
    g.rotateX(spec.pitch);
    g.rotateY(spec.rotY);
    g.translate(0, spec.y, 0);
    parts.push(g);
  }
  const merged = mergeSimpleGeometries(parts);
  for (const p of parts) p.dispose();
  return merged;
}

/**
 * Crisp multi-petal rosette blossom geometry (outer ring of 7 cupped petals +
 * staggered inner ring of 5 cupped petals + raised center tuft).
 */
function createRosetteBlossomGeometry(radius = 0.062) {
  const parts = [];
  const makePetal = (len, w, cup) => {
    const sh = new THREE.Shape();
    sh.moveTo(0, 0);
    sh.bezierCurveTo(w * 0.72, len * 0.30, w * 0.62, len * 0.88, 0, len);
    sh.bezierCurveTo(-w * 0.62, len * 0.88, -w * 0.72, len * 0.30, 0, 0);
    const g = new THREE.ShapeGeometry(sh, 3);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const t = THREE.MathUtils.clamp(y / len, 0, 1);
      pos.setZ(i, Math.sin(t * Math.PI) * cup + (x * x) * 1.4);
    }
    g.rotateX(-Math.PI * 0.44);
    g.computeVertexNormals();
    return g;
  };
  for (let i = 0; i < 7; i++) {
    const p = makePetal(radius, radius * 0.56, radius * 0.22);
    p.rotateY((i / 7) * Math.PI * 2);
    parts.push(p);
  }
  for (let i = 0; i < 5; i++) {
    const p = makePetal(radius * 0.72, radius * 0.46, radius * 0.24);
    p.rotateX(-0.28);
    p.rotateY(((i + 0.5) / 5) * Math.PI * 2);
    p.translate(0, radius * 0.14, 0);
    parts.push(p);
  }
  const core = new THREE.SphereGeometry(radius * 0.28, 7, 5);
  core.scale(1, 0.55, 1);
  core.translate(0, radius * 0.22, 0);
  parts.push(core);

  const merged = mergeSimpleGeometries(parts);
  for (const p of parts) p.dispose();
  return merged;
}

/**
 * Sweeps a smoothly varying elliptical cross-section along a 3D CatmullRomCurve3
 * using parallel transport frames (avoids Frenet flipping!) with rounded caps.
 * radiusFn(t, theta) -> { rx, ry } or scalar number.
 */
function createLoftedLimbGeometry(curve, radiusFn, tubularSegs = 28, radialSegs = 16, capEnds = true) {
  const pts = curve.getPoints(tubularSegs);
  const tangents = [];
  for (let i = 0; i <= tubularSegs; i++) {
    tangents.push(curve.getTangentAt(i / tubularSegs).normalize());
  }

  // Parallel transport frames so cross-sections never twist abruptly
  const normals = new Array(tubularSegs + 1);
  const binormals = new Array(tubularSegs + 1);
  const ref = Math.abs(tangents[0].y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(0, 0, 1);
  normals[0] = new THREE.Vector3().crossVectors(tangents[0], ref).normalize();
  binormals[0] = new THREE.Vector3().crossVectors(tangents[0], normals[0]).normalize();

  const axis = new THREE.Vector3();
  for (let i = 1; i <= tubularSegs; i++) {
    normals[i] = normals[i - 1].clone();
    axis.crossVectors(tangents[i - 1], tangents[i]);
    const sinA = axis.length();
    if (sinA > 1e-5) {
      axis.divideScalar(sinA);
      const cosA = THREE.MathUtils.clamp(tangents[i - 1].dot(tangents[i]), -1, 1);
      const angle = Math.atan2(sinA, cosA);
      normals[i].applyAxisAngle(axis, angle).normalize();
    }
    binormals[i] = new THREE.Vector3().crossVectors(tangents[i], normals[i]).normalize();
  }

  const ringCount = radialSegs + 1;
  const positions = [];
  const uvs = [];
  const indices = [];

  const vTmp = new THREE.Vector3();
  for (let i = 0; i <= tubularSegs; i++) {
    const t = i / tubularSegs;
    const p = pts[i];
    const N = normals[i];
    const B = binormals[i];
    for (let j = 0; j <= radialSegs; j++) {
      const u = j / radialSegs;
      const theta = u * Math.PI * 2;
      const rSpec = radiusFn(t, theta);
      const rx = typeof rSpec === 'number' ? rSpec : rSpec.rx;
      const ry = typeof rSpec === 'number' ? rSpec : rSpec.ry;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      vTmp.copy(p).addScaledVector(N, cosT * rx).addScaledVector(B, sinT * ry);
      positions.push(vTmp.x, vTmp.y, vTmp.z);
      uvs.push(u, t);
    }
  }

  for (let i = 0; i < tubularSegs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * ringCount + j;
      const b = (i + 1) * ringCount + j;
      const c = (i + 1) * ringCount + (j + 1);
      const d = i * ringCount + (j + 1);
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  if (capEnds) {
    // Start cap
    const sIdx = positions.length / 3;
    const r0 = radiusFn(0, 0);
    const rs0 = typeof r0 === 'number' ? r0 : (r0.rx + r0.ry) * 0.5;
    const pStart = pts[0].clone().addScaledVector(tangents[0], -rs0 * 0.35);
    positions.push(pStart.x, pStart.y, pStart.z);
    uvs.push(0.5, 0);
    for (let j = 0; j < radialSegs; j++) {
      indices.push(sIdx, j, j + 1);
    }
    // End cap
    const eIdx = positions.length / 3;
    const r1 = radiusFn(1, 0);
    const rs1 = typeof r1 === 'number' ? r1 : (r1.rx + r1.ry) * 0.5;
    const pEnd = pts[tubularSegs].clone().addScaledVector(tangents[tubularSegs], rs1 * 0.35);
    positions.push(pEnd.x, pEnd.y, pEnd.z);
    uvs.push(0.5, 1);
    const base = tubularSegs * ringCount;
    for (let j = 0; j < radialSegs; j++) {
      indices.push(eIdx, base + j + 1, base + j);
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
 * Smooth sculpted lotus petal geometry oriented outward (+Z) and curving up (+Y).
 */
function createLotusPetalGeometry(width = 0.22, height = 0.22, curveOut = 0.08, thickness = 0.032) {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(width * 0.62, height * 0.14, width * 0.56, height * 0.68, 0, height);
  shape.bezierCurveTo(-width * 0.56, height * 0.68, -width * 0.62, height * 0.14, 0, 0);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 4,
    bevelSize: 0.012,
    bevelThickness: 0.012,
  });
  geo.translate(0, 0, -thickness * 0.5);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const t = THREE.MathUtils.clamp(y / height, 0, 1);
    const bend = Math.sin(t * Math.PI * 0.85) * curveOut - t * t * curveOut * 0.25;
    const cup = -((x / (width * 0.6)) ** 2) * 0.018 * (1 - t * 0.3);
    pos.setZ(i, z + bend + cup);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Smooth sculpted human foot with arched instep, heel, ball of foot, and 5 toes.
 * Local origin: heel-to-mid sole center at y = 0, toes pointing +Z.
 */
function createSculptedFoot(material, scale = 1.0) {
  const g = new THREE.Group();

  // Sole & arch body
  const footCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.06, -0.14),
    new THREE.Vector3(0, 0.075, -0.05),
    new THREE.Vector3(0, 0.062, 0.07),
    new THREE.Vector3(0, 0.045, 0.19),
    new THREE.Vector3(0, 0.032, 0.24),
  ]);
  const footGeo = createLoftedLimbGeometry(
    footCurve,
    (t, theta) => {
      const arch = Math.sin(t * Math.PI) * 0.018;
      const w = THREE.MathUtils.lerp(0.064, 0.088, Math.pow(t, 0.65)) * (1 - 0.18 * Math.pow(Math.max(0, t - 0.72) / 0.28, 1.8));
      const h = THREE.MathUtils.lerp(0.068, 0.034, Math.pow(t, 0.9)) + arch * 0.65;
      // Flatten bottom contact
      const flatten = Math.sin(theta) < 0 ? 0.62 : 1.0;
      return { rx: w, ry: h * flatten };
    },
    18,
    14,
    true,
  );
  const footMesh = new THREE.Mesh(footGeo, material);
  footMesh.castShadow = true;
  footMesh.receiveShadow = true;
  g.add(footMesh);

  // Subtle ankle malleolus contour
  const ankle = new THREE.Mesh(new THREE.SphereGeometry(0.064, 14, 12), material);
  ankle.scale.set(0.95, 1.25, 1.05);
  ankle.position.set(0, 0.115, -0.095);
  g.add(ankle);

  // 5 sculpted toes (big toe on inner -X by default; caller mirrors if needed)
  const toeSpecs = [
    { x: -0.056, z: 0.248, len: 0.076, r: 0.022 },
    { x: -0.026, z: 0.256, len: 0.072, r: 0.018 },
    { x: 0.002, z: 0.250, len: 0.066, r: 0.0165 },
    { x: 0.028, z: 0.239, len: 0.058, r: 0.015 },
    { x: 0.052, z: 0.224, len: 0.048, r: 0.0135 },
  ];
  for (const ts of toeSpecs) {
    const tc = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ts.x, 0.030, ts.z - 0.035),
      new THREE.Vector3(ts.x * 1.04, 0.025, ts.z + ts.len * 0.42),
      new THREE.Vector3(ts.x * 1.06, 0.019, ts.z + ts.len * 0.72),
    ]);
    const tGeo = createLoftedLimbGeometry(
      tc,
      (t) => ts.r * (1.0 - t * 0.25),
      6,
      8,
      true,
    );
    const tMesh = new THREE.Mesh(tGeo, material);
    tMesh.castShadow = true;
    g.add(tMesh);
  }

  g.scale.setScalar(scale);
  return g;
}

/**
 * Graceful sculpted hand reaching upward (+Y), palm facing inward.
 * side = +1 (left hand, palm faces -X), side = -1 (right hand, palm faces +X).
 * curlForMala = true curls fingers gracefully to hold the vertical gold mala (matches photo).
 */
function createSculptedHand(material, side = 1, scale = 1.0, curlForMala = false) {
  const g = new THREE.Group();

  // Wrist-to-palm sculpted wedge (smooth high tessellation)
  const palmCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.0, 0),
    new THREE.Vector3(side * 0.008, 0.08, 0.006),
    new THREE.Vector3(side * 0.010, 0.165, 0.012),
    new THREE.Vector3(side * 0.004, 0.21, 0.014),
  ]);
  const palmGeo = createLoftedLimbGeometry(
    palmCurve,
    (t) => ({
      rx: THREE.MathUtils.lerp(0.032, 0.025, t),
      ry: THREE.MathUtils.lerp(0.044, 0.068, Math.sin(t * Math.PI * 0.65)),
    }),
    14,
    16,
    true,
  );
  const palm = new THREE.Mesh(palmGeo, material);
  palm.castShadow = true;
  g.add(palm);

  if (curlForMala) {
    // Photo-accurate curled right hand holding the gold mala:
    // Index finger raised & gracefully arched inward; middle/ring/pinky gently curled
    const fingers = [
      { z: 0.048, len: 0.195, r: 0.0165, curlX: 0.042, archY: 0.08, midLift: 0.115 }, // index
      { z: 0.017, len: 0.175, r: 0.0168, curlX: 0.072, archY: 0.015, midLift: 0.085 }, // middle
      { z: -0.016, len: 0.158, r: 0.0155, curlX: 0.068, archY: 0.00, midLift: 0.072 }, // ring
      { z: -0.046, len: 0.132, r: 0.0135, curlX: 0.056, archY: -0.01, midLift: 0.058 }, // pinky
    ];
    for (const f of fingers) {
      const fc = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.004, 0.195, f.z),
        new THREE.Vector3(-side * f.curlX * 0.48, 0.195 + f.midLift, f.z * 0.96),
        new THREE.Vector3(-side * f.curlX, 0.195 + f.archY + f.len * 0.36, f.z * 0.90),
      ]);
      const fg = createLoftedLimbGeometry(
        fc,
        (t) => f.r * (1.0 - t * 0.34),
        12,
        12,
        true,
      );
      const fm = new THREE.Mesh(fg, material);
      fm.castShadow = true;
      g.add(fm);
    }

    // Thumb poised forward/inward meeting the gold mala bead strand
    const thumbCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-side * 0.008, 0.068, 0.045),
      new THREE.Vector3(-side * 0.032, 0.132, 0.088),
      new THREE.Vector3(-side * 0.052, 0.188, 0.095),
    ]);
    const thumbGeo = createLoftedLimbGeometry(thumbCurve, (t) => 0.0185 * (1.0 - t * 0.32), 10, 12, true);
    const thumb = new THREE.Mesh(thumbGeo, material);
    thumb.castShadow = true;
    g.add(thumb);
  } else {
    // Graceful upright mudra fingers (index, middle, ring, pinky) gently curved inward
    const fingers = [
      { z: 0.048, len: 0.180, r: 0.0162, arch: -0.022 },
      { z: 0.017, len: 0.198, r: 0.0168, arch: -0.028 },
      { z: -0.016, len: 0.182, r: 0.0155, arch: -0.026 },
      { z: -0.046, len: 0.146, r: 0.0135, arch: -0.020 },
    ];
    for (const f of fingers) {
      const fc = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.004, 0.195, f.z),
        new THREE.Vector3(side * (0.004 + f.arch * 0.45), 0.195 + f.len * 0.52, f.z * 0.96),
        new THREE.Vector3(side * (0.004 + f.arch), 0.195 + f.len, f.z * 0.88),
      ]);
      const fg = createLoftedLimbGeometry(
        fc,
        (t) => f.r * (1.0 - t * 0.36),
        12,
        10,
        true,
      );
      const fm = new THREE.Mesh(fg, material);
      fm.castShadow = true;
      g.add(fm);
    }

    // Graceful thumb curving slightly forward & inward
    const thumbCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-side * 0.006, 0.065, 0.045),
      new THREE.Vector3(-side * 0.020, 0.128, 0.088),
      new THREE.Vector3(-side * 0.028, 0.186, 0.102),
    ]);
    const thumbGeo = createLoftedLimbGeometry(thumbCurve, (t) => 0.0185 * (1.0 - t * 0.34), 10, 10, true);
    const thumb = new THREE.Mesh(thumbGeo, material);
    thumb.castShadow = true;
    g.add(thumb);
  }

  g.scale.setScalar(scale);
  return g;
}

/**
 * Custom vertex-sculpted lean yogic torso from lower hips (y=0) to neck base (y=1.64).
 */
function createSculptedTorsoGeometry() {
  const segY = 44;
  const segR = 48;
  const height = 1.62;
  const positions = [];
  const uvs = [];
  const indices = [];

  // Anatomical width (rx), depth (rz), and slight front-back shift (cz) keyframes
  const lerpProfile = (t) => {
    const keys = [
      // [t, rx, rz, cz]
      [0.00, 0.252, 0.184, 0.00],  // pelvis lower
      [0.14, 0.282, 0.202, 0.01],  // hip crest
      [0.32, 0.222, 0.168, 0.018], // lean tapasvi waist matching gokqqb.jpg
      [0.48, 0.256, 0.188, 0.025], // lower ribcage
      [0.64, 0.322, 0.228, 0.032], // broad upper ribs
      [0.78, 0.380, 0.238, 0.022], // chest / pecs
      [0.88, 0.432, 0.214, 0.006], // shoulders / deltoid ridge
      [0.95, 0.222, 0.154, -0.002],// trapezius slope
      [1.00, 0.124, 0.118, 0.00],  // neck root
    ];
    for (let i = 0; i < keys.length - 1; i++) {
      if (t >= keys[i][0] && t <= keys[i + 1][0]) {
        const u = (t - keys[i][0]) / (keys[i + 1][0] - keys[i][0]);
        const s = u * u * (3 - 2 * u);
        return {
          rx: THREE.MathUtils.lerp(keys[i][1], keys[i + 1][1], s),
          rz: THREE.MathUtils.lerp(keys[i][2], keys[i + 1][2], s),
          cz: THREE.MathUtils.lerp(keys[i][3], keys[i + 1][3], s),
        };
      }
    }
    return { rx: 0.124, rz: 0.118, cz: 0 };
  };

  for (let iy = 0; iy <= segY; iy++) {
    const t = iy / segY;
    const y = t * height;
    const { rx, rz, cz } = lerpProfile(t);

    for (let ir = 0; ir <= segR; ir++) {
      const u = ir / segR;
      const theta = u * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      let localRx = rx;
      let localRz = rz;

      // Subtle anatomical chest / sternum / ribcage / clavicle / back spine relief
      const frontMask = Math.max(0, sinT);
      const backMask = Math.max(0, -sinT);

      // Pectoral relief on front upper chest
      const pecBand = Math.exp(-(((t - 0.745) / 0.095) ** 2));
      const pecLobes = Math.pow(Math.abs(cosT), 0.72) * Math.exp(-(((Math.abs(cosT) - 0.56) / 0.34) ** 2));
      localRz += frontMask * pecBand * pecLobes * 0.044;
      // Distinct sternum & suprasternal notch hollows
      localRz -= frontMask * pecBand * Math.exp(-((cosT / 0.14) ** 2)) * 0.022;
      const throatHollow = Math.exp(-(((t - 0.90) / 0.026) ** 2)) * Math.exp(-((cosT / 0.14) ** 2));
      localRz -= frontMask * throatHollow * 0.018;

      // Sculpted collarbones (clavicles) sweeping gracefully outward from throat pit
      const clavTargetT = 0.875 + Math.abs(cosT) * 0.025;
      const clavBand = Math.exp(-(((t - clavTargetT) / 0.021) ** 2));
      const clavSpan = Math.exp(-(((Math.abs(cosT) - 0.42) / 0.30) ** 2));
      localRz += frontMask * clavBand * clavSpan * 0.022;

      // Lean ascetic ribcage contour (3 subtle angled rib arcs visible on gokqqb.jpg)
      const ribMask = Math.exp(-(((t - 0.55) / 0.105) ** 2)) * Math.exp(-(((Math.abs(cosT) - 0.54) / 0.28) ** 2));
      const ribWave = Math.sin((t + Math.abs(cosT) * 0.095) * 98.0);
      localRz += frontMask * ribMask * (0.012 + ribWave * 0.0085);
      // Gentle epigastric costal-arch hollow right below sternum
      const costalHollow = Math.exp(-(((t - 0.50) / 0.068) ** 2)) * Math.exp(-((cosT / 0.26) ** 2));
      localRz -= frontMask * costalHollow * 0.020;

      // Subtle navel dimple
      const navel = Math.exp(-(((t - 0.275) / 0.036) ** 2)) * Math.exp(-((cosT / 0.11) ** 2));
      localRz -= frontMask * navel * 0.023;

      // Graceful spinal groove & shoulder blade fullness on back
      const spineGroove = Math.exp(-((cosT / 0.16) ** 2)) * Math.sin(t * Math.PI);
      localRz -= backMask * spineGroove * 0.024;
      const scapulaBand = Math.exp(-(((t - 0.72) / 0.14) ** 2));
      const scapula = Math.exp(-(((Math.abs(cosT) - 0.45) / 0.28) ** 2));
      localRz += backMask * scapulaBand * scapula * 0.028;

      // Slight graceful hip-to-shoulder flare smoothness
      if (t > 0.78 && t < 0.92) {
        localRx += Math.abs(cosT) * 0.014 * Math.sin(((t - 0.78) / 0.14) * Math.PI);
      }

      const x = cosT * localRx;
      const z = cz + sinT * localRz;
      positions.push(x, y, z);
      uvs.push(u, t);
    }
  }

  const row = segR + 1;
  for (let iy = 0; iy < segY; iy++) {
    for (let ir = 0; ir < segR; ir++) {
      const a = iy * row + ir;
      const b = (iy + 1) * row + ir;
      const c = (iy + 1) * row + (ir + 1);
      const d = iy * row + (ir + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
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
 * High-tessellation serene youthful head matching gokqqb.jpg:
 * oval face, calm closed meditative eyelids, bow-arched brows, defined nose bridge
 * with nostril wings, gentle serene smile, crisp tilak-chandlo forehead relief,
 * sculpted ears with natural lobes, striated swept-back hair, and coiled jata topknot.
 * No cross/T-bar finial on Nilkanth Varni's head (that bar in photos is the rear dhwaja mast!).
 * Center of head is roughly at y = 0, facing +Z.
 */
function createSculptedHead(material, includeShikha = true, includeFinial = false) {
  const g = new THREE.Group();

  // Base sculpted oval head (high tessellation for liquid-smooth gold reflections)
  const headGeo = new THREE.SphereGeometry(0.245, 56, 44);
  const pos = headGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    // Youthful balanced sacred sculpture proportions matching gokqqb.jpg
    x *= 0.88;
    y *= 1.12;
    z *= 0.96;

    // Gentle soft jaw & rounded youthful chin taper below mid-face
    if (y < 0) {
      const yn = Math.min(1, -y / 0.275);
      x *= 1.0 - 0.30 * Math.pow(yn, 1.55);
      if (z > 0) z *= 1.0 - 0.12 * Math.pow(yn, 1.75);
      // Soft rounded chin projection
      if (z > 0.08 && y < -0.15) {
        z += Math.exp(-(((x / 0.068) ** 2) + ((y + 0.232) / 0.048) ** 2)) * 0.026;
      }
      // Subtle lower cheek fullness giving a gentle youthful smile
      if (z > 0.07) {
        const lowerCheek = Math.exp(-(((Math.abs(x) - 0.088) / 0.052) ** 2 + ((y + 0.068) / 0.052) ** 2));
        z += lowerCheek * 0.015;
      }
    } else {
      // Broad smooth forehead & rounded cranium
      const yp = y / 0.275;
      if (z < 0) z *= 1.0 + 0.06 * Math.sin(yp * Math.PI);
    }

    // Soft cheekbones & faint brow-ridge prominence
    if (z > 0.08) {
      const cheek = Math.exp(-(((Math.abs(x) - 0.102) / 0.056) ** 2 + ((y - 0.008) / 0.050) ** 2));
      z += cheek * 0.016;
      const browBone = Math.exp(-(((Math.abs(x) - 0.072) / 0.052) ** 2 + ((y - 0.094) / 0.024) ** 2));
      z += browBone * 0.010;
    }

    // Smooth meditative eye socket recess
    if (z > 0.14) {
      const eyeRec = Math.exp(-(((Math.abs(x) - 0.072) / 0.044) ** 2 + ((y - 0.048) / 0.028) ** 2));
      z -= eyeRec * 0.018;
      // Soft closed upper-eyelid dome nestled inside socket
      const lidDome = Math.exp(-(((Math.abs(x) - 0.072) / 0.032) ** 2 + ((y - 0.050) / 0.016) ** 2));
      z += lidDome * 0.012;
      // Subtle nasolabial softness framing gentle smile corners
      const smileDimple = Math.exp(-(((Math.abs(x) - 0.064) / 0.018) ** 2 + ((y + 0.088) / 0.018) ** 2));
      z -= smileDimple * 0.006;
    }

    pos.setXYZ(i, x, y, z);
  }
  headGeo.computeVertexNormals();
  const headMesh = new THREE.Mesh(headGeo, material);
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  g.add(headMesh);

  // Defined straight slender nose bridge, rounded tip & sculpted nostril wings (alae)
  const noseCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.090, 0.214),
    new THREE.Vector3(0, 0.034, 0.242),
    new THREE.Vector3(0, -0.016, 0.260),
    new THREE.Vector3(0, -0.034, 0.238),
  ]);
  const noseGeo = createLoftedLimbGeometry(
    noseCurve,
    (t) => ({
      rx: THREE.MathUtils.lerp(0.014, 0.026, Math.sin(t * Math.PI * 0.72)),
      ry: THREE.MathUtils.lerp(0.018, 0.024, t),
    }),
    16,
    14,
    true,
  );
  g.add(new THREE.Mesh(noseGeo, material));

  for (const s of [-1, 1]) {
    const ala = new THREE.Mesh(new THREE.SphereGeometry(0.0165, 14, 12), material);
    ala.scale.set(1.15, 0.78, 1.05);
    ala.position.set(s * 0.022, -0.022, 0.238);
    g.add(ala);
  }

  // Calm closed meditative eyelids & graceful arched eyebrows
  for (const s of [-1, 1]) {
    // Upper softly full eyelid crease (serene downward almond curve)
    const lidCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.032, 0.044, 0.218),
      new THREE.Vector3(s * 0.068, 0.034, 0.228),
      new THREE.Vector3(s * 0.098, 0.040, 0.216),
      new THREE.Vector3(s * 0.118, 0.048, 0.200),
    ]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(lidCurve, 18, 0.0072, 10, false), material));

    // Delicate bow-shaped eyebrow relief tapering toward temples
    const browCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.026, 0.088, 0.220),
      new THREE.Vector3(s * 0.068, 0.104, 0.222),
      new THREE.Vector3(s * 0.108, 0.097, 0.208),
      new THREE.Vector3(s * 0.132, 0.085, 0.188),
    ]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(browCurve, 16, 0.0068, 8, false), material));
  }

  // Gentle serene smiling lips (distinct cupid's bow & softly upturned corners)
  const upperLip = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.058, -0.083, 0.208),
    new THREE.Vector3(-0.030, -0.082, 0.222),
    new THREE.Vector3(-0.012, -0.077, 0.228),
    new THREE.Vector3(0.000, -0.082, 0.229),
    new THREE.Vector3(0.012, -0.077, 0.228),
    new THREE.Vector3(0.030, -0.082, 0.222),
    new THREE.Vector3(0.058, -0.083, 0.208),
  ]);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(upperLip, 20, 0.0088, 10, false), material));

  const lowerLip = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.048, -0.094, 0.208),
    new THREE.Vector3(-0.018, -0.104, 0.226),
    new THREE.Vector3(0.000, -0.106, 0.228),
    new THREE.Vector3(0.018, -0.104, 0.226),
    new THREE.Vector3(0.048, -0.094, 0.208),
  ]);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(lowerLip, 18, 0.0108, 10, false), material));

  // Crisp Swaminarayan Tilak-Chandlo relief on broad forehead (matching gokqqb.jpg)
  const tilakCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.024, 0.168, 0.200),
    new THREE.Vector3(-0.022, 0.128, 0.214),
    new THREE.Vector3(-0.014, 0.100, 0.222),
    new THREE.Vector3(0.000, 0.092, 0.224),
    new THREE.Vector3(0.014, 0.100, 0.222),
    new THREE.Vector3(0.022, 0.128, 0.214),
    new THREE.Vector3(0.024, 0.168, 0.200),
  ]);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(tilakCurve, 24, 0.0042, 8, false), material));

  const chandlo = new THREE.Mesh(new THREE.SphereGeometry(0.012, 16, 12), material);
  chandlo.scale.set(1.0, 1.0, 0.36);
  chandlo.position.set(0.0, 0.132, 0.216);
  g.add(chandlo);

  // Sculpted classical ears with helix outer rim & natural rounded lower lobes
  for (const s of [-1, 1]) {
    const earRimCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.204, 0.064, -0.010),
      new THREE.Vector3(s * 0.232, 0.052, -0.024),
      new THREE.Vector3(s * 0.236, -0.012, -0.024),
      new THREE.Vector3(s * 0.222, -0.072, -0.010),
      new THREE.Vector3(s * 0.208, -0.106, 0.004),
    ]);
    const earRim = new THREE.Mesh(
      createLoftedLimbGeometry(earRimCurve, (t) => ({ rx: THREE.MathUtils.lerp(0.014, 0.011, t), ry: THREE.MathUtils.lerp(0.024, 0.016, t) }), 18, 12, true),
      material,
    );
    earRim.castShadow = true;
    g.add(earRim);

    // Subtle ear inner plate & natural soft lobe
    const lobe = new THREE.Mesh(new THREE.SphereGeometry(0.022, 14, 12), material);
    lobe.scale.set(0.68, 1.25, 0.92);
    lobe.position.set(s * 0.210, -0.094, 0.002);
    g.add(lobe);

    const earPlate = new THREE.Mesh(new THREE.SphereGeometry(0.044, 14, 12), material);
    earPlate.scale.set(0.32, 1.35, 0.72);
    earPlate.position.set(s * 0.214, 0.008, -0.016);
    earPlate.rotation.y = s * -0.22;
    g.add(earPlate);
  }

  // Finely striated swept-back hair cap & coiled jata topknot bun (NO cross finial!)
  if (includeShikha) {
    const hairGeo = new THREE.SphereGeometry(0.250, 64, 32, 0, Math.PI * 2, 0, Math.PI * 0.56);
    hairGeo.scale(0.89, 1.12, 0.99);
    const hPos = hairGeo.attributes.position;
    for (let i = 0; i < hPos.count; i++) {
      const hx = hPos.getX(i);
      const hy = hPos.getY(i);
      const hz = hPos.getZ(i);
      const ang = Math.atan2(hx, hz);
      const rLen = Math.hypot(hx, hy, hz) || 1;
      // Fine radial combed hair striations sweeping smoothly back from hairline
      const strand = Math.sin(ang * 38.0) * 0.0032 + Math.sin(ang * 74.0 + hy * 6.0) * 0.0014;
      const mask = THREE.MathUtils.clamp((hy + 0.05) * 4.0, 0.0, 1.0);
      const factor = 1.0 + (strand * mask) / rLen;
      hPos.setXYZ(i, hx * factor, hy * factor, hz * factor);
    }
    hairGeo.computeVertexNormals();
    const hair = new THREE.Mesh(hairGeo, material);
    hair.position.set(0, 0.022, -0.016);
    hair.rotation.x = -0.34;
    hair.castShadow = true;
    g.add(hair);

    // Subtle arched hairline ridge framing forehead
    const hairline = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.194, 0.088, 0.058),
      new THREE.Vector3(-0.132, 0.162, 0.150),
      new THREE.Vector3(0.0, 0.196, 0.180),
      new THREE.Vector3(0.132, 0.162, 0.150),
      new THREE.Vector3(0.194, 0.088, 0.058),
    ]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(hairline, 28, 0.013, 10, false), material));

    // Coiled jata / shikha topknot bun with sculpted spiral hair-coil ridges
    const bunPts = [
      new THREE.Vector2(0.000, 0.00),
      new THREE.Vector2(0.106, 0.012),
      new THREE.Vector2(0.122, 0.048),
      new THREE.Vector2(0.100, 0.095),
      new THREE.Vector2(0.112, 0.135),
      new THREE.Vector2(0.086, 0.185),
      new THREE.Vector2(0.048, 0.214),
      new THREE.Vector2(0.000, 0.226),
    ];
    const bunGeo = new THREE.LatheGeometry(bunPts, 40);
    const bPos = bunGeo.attributes.position;
    for (let i = 0; i < bPos.count; i++) {
      const bx = bPos.getX(i);
      const by = bPos.getY(i);
      const bz = bPos.getZ(i);
      const rad = Math.hypot(bx, bz);
      if (rad > 0.004) {
        const th = Math.atan2(bz, bx);
        const coil = Math.sin(by * 52.0 + th * 2.0) * 0.0055 + Math.sin(th * 24.0 + by * 16.0) * 0.0020;
        const sc = 1.0 + coil / rad;
        bPos.setX(i, bx * sc);
        bPos.setZ(i, bz * sc);
      }
    }
    bunGeo.computeVertexNormals();
    const bun = new THREE.Mesh(bunGeo, material);
    bun.position.set(0, 0.228, -0.052);
    bun.rotation.x = -0.22;
    bun.castShadow = true;
    g.add(bun);

    // Braided coil tie band snugly securing the base of the jata topknot
    const tie = new THREE.Mesh(new THREE.TorusGeometry(0.106, 0.0155, 12, 36), material);
    tie.rotation.x = Math.PI * 0.5 - 0.22;
    tie.position.set(0, 0.252, -0.058);
    g.add(tie);

    // Cross/T-bar finial intentionally omitted by default (only enabled if explicitly requested)
    if (includeFinial) {
      const finialMat = new THREE.MeshPhysicalMaterial({
        color: 0xd4b26a,
        metalness: 0.94,
        roughness: 0.22,
      });
      const finialGroup = new THREE.Group();
      finialGroup.position.set(0, 0.44, -0.095);
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.014, 0.30, 8), finialMat);
      rod.position.y = 0.15;
      finialGroup.add(rod);
      g.add(finialGroup);
    }
  }

  return g;
}

/**
 * Draped pleated dhoti skirt wrapping pelvis, flowing diagonally across raised bent right thigh (-X),
 * and cascading cleanly down the standing left leg (+X) with crisp sculptural folds.
 */
function createDhotiWrapGeometry(topY = 3.48, botY = 2.08) {
  const segY = 36;
  const segR = 56;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let iy = 0; iy <= segY; iy++) {
    const t = iy / segY; // 0 = top waist, 1 = lower hem
    const y = THREE.MathUtils.lerp(topY, botY, t);

    // Fits snug under kardhani cord at waist, flares smoothly over hips, tapers over standing thigh
    const flare = Math.sin(t * Math.PI * 0.78);
    const rx = 0.268 + flare * 0.118 - t * 0.068;
    const rz = 0.198 + flare * 0.088 - t * 0.040;
    // Slight shift toward standing left leg (+X) as fabric drapes downward
    const cx = THREE.MathUtils.lerp(0.0, 0.11, Math.pow(t, 1.25));
    const cz = THREE.MathUtils.lerp(0.015, 0.042, t);

    for (let ir = 0; ir <= segR; ir++) {
      const u = ir / segR;
      const theta = u * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      // Rich sculpted vertical pleats around back & standing side (+X)
      const pleatAmp = 0.009 + t * 0.022;
      const sideMask = THREE.MathUtils.clamp(0.45 + cosT * 0.55, 0.25, 1.0);
      const pleat =
        (Math.sin(theta * 14 + t * 1.1) * pleatAmp +
          Math.cos(theta * 7 - t * 0.9) * pleatAmp * 0.48) *
        sideMask;

      // Sweeping diagonal tension folds across front hips down toward bent right knee (-X)
      const frontMask = Math.max(0, sinT);
      const diagPhase = t * 16.5 + cosT * 5.2;
      const diagFold = frontMask * (Math.sin(diagPhase) * 0.019 + Math.sin(diagPhase * 0.5 + 1.1) * 0.012);

      // Subtle lateral flare outward over the bent right thigh (-X) so cloth drapes seamlessly
      const rightKneePull =
        cosT < 0 ? Math.pow(-cosT, 1.35) * Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.65) * 0.14 : 0;

      const x = cx + cosT * (rx + pleat) - rightKneePull;
      const z = cz + sinT * (rz + pleat + diagFold);

      // Hemline lifts cleanly across mid-front & left knee while encasing raised right thigh
      const frontLift =
        t > 0.48 && sinT > 0.15
          ? Math.pow(sinT - 0.15, 1.2) * Math.pow((t - 0.48) / 0.52, 1.15) * 0.20
          : 0;
      const rightHemLift =
        t > 0.42 && cosT < -0.1
          ? Math.pow(-cosT - 0.1, 1.25) * Math.pow((t - 0.42) / 0.58, 1.1) * 0.24
          : 0;

      positions.push(x, y + Math.max(frontLift * 0.55, rightHemLift), z);
      uvs.push(u, t);
    }
  }

  const row = segR + 1;
  for (let iy = 0; iy < segY; iy++) {
    for (let ir = 0; ir < segR; ir++) {
      const a = iy * row + ir;
      const b = (iy + 1) * row + ir;
      const c = (iy + 1) * row + (ir + 1);
      const d = iy * row + (ir + 1);
      indices.push(a, d, b);
      indices.push(b, d, c);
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
 * Turned golden kamandalu water pot resting on the pedestal (bottom-left of gokqqb.jpg).
 */
function createKamandalu(material) {
  const g = new THREE.Group();
  const profile = [
    new THREE.Vector2(0.000, 0.00),
    new THREE.Vector2(0.118, 0.00),
    new THREE.Vector2(0.128, 0.032),
    new THREE.Vector2(0.088, 0.068),
    new THREE.Vector2(0.172, 0.148),
    new THREE.Vector2(0.212, 0.258),
    new THREE.Vector2(0.190, 0.368),
    new THREE.Vector2(0.116, 0.438),
    new THREE.Vector2(0.066, 0.488),
    new THREE.Vector2(0.072, 0.548),
    new THREE.Vector2(0.106, 0.578),
    new THREE.Vector2(0.086, 0.596),
    new THREE.Vector2(0.056, 0.600),
    new THREE.Vector2(0.000, 0.562),
  ];
  const body = new THREE.Mesh(new THREE.LatheGeometry(profile, 40), material);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Decorative belly band
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.210, 0.0115, 10, 40), material);
  band.rotation.x = Math.PI / 2;
  band.position.y = 0.265;
  g.add(band);

  // Slender side pouring spout
  const spoutCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.14, 0.34, 0),
    new THREE.Vector3(0.24, 0.43, 0),
    new THREE.Vector3(0.285, 0.495, 0),
  ]);
  const spoutGeo = createLoftedLimbGeometry(spoutCurve, (t) => THREE.MathUtils.lerp(0.036, 0.016, t), 14, 14, true);
  g.add(new THREE.Mesh(spoutGeo, material));

  // Graceful arched carrying handle over top
  const handleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.155, 0.355, 0),
    new THREE.Vector3(-0.168, 0.625, 0),
    new THREE.Vector3(0.0, 0.728, 0),
    new THREE.Vector3(0.168, 0.625, 0),
    new THREE.Vector3(0.155, 0.355, 0),
  ]);
  const handle = new THREE.Mesh(new THREE.TubeGeometry(handleCurve, 36, 0.017, 12, false), material);
  handle.castShadow = true;
  g.add(handle);

  return g;
}

/**
 * Generates a subtle deterministic PRNG for placing flowers/shrubs identically every reload.
 */
function seededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/* -------------------------------------------------------------------------- */
/*  Hero Export 1: Colossal Golden Nilkanth Varni Murti (~6.35m total height) */
/* -------------------------------------------------------------------------- */

export function createNilkanthVarniGroup(goldMaterial, darkStoneMat) {
  const gold = goldMaterial || makeFallbackGold();
  const stone = darkStoneMat || makeFallbackDarkStone();
  const bronzeMat = makeFallbackBronze();

  const root = new THREE.Group();
  root.name = 'NilkanthVarniMurti';

  /* -------------------- 1. Tiered Circular Pedestal & Floral Ring (y = 0 .. 1.15m) -------------------- */
  const pedGroup = new THREE.Group();
  pedGroup.name = 'Pedestal';

  // Outer stone curb ring for floral planter (outer r = 2.35m, inner r = 1.62m)
  const curbProfile = [
    new THREE.Vector2(1.58, 0.00),
    new THREE.Vector2(2.38, 0.00),
    new THREE.Vector2(2.38, 0.16),
    new THREE.Vector2(2.32, 0.24),
    new THREE.Vector2(2.14, 0.26),
    new THREE.Vector2(2.12, 0.21),
    new THREE.Vector2(1.62, 0.21),
    new THREE.Vector2(1.58, 0.00),
  ];
  const outerCurb = new THREE.Mesh(new THREE.LatheGeometry(curbProfile, 48), stone);
  outerCurb.castShadow = true;
  outerCurb.receiveShadow = true;
  pedGroup.add(outerCurb);

  // Dark rich soil bed
  const soilMat = new THREE.MeshStandardMaterial({ color: 0x3b2c22, roughness: 0.96, metalness: 0.0 });
  const soil = new THREE.Mesh(new THREE.RingGeometry(1.44, 2.13, 44), soilMat);
  soil.rotation.x = -Math.PI / 2;
  soil.position.y = 0.205;
  soil.receiveShadow = true;
  pedGroup.add(soil);

  // Lush multi-layered leaf twig clusters & multi-petal rosette blossoms (InstancedMesh)
  const rng = seededRand(1082026);
  const twigGeo = createLeafTwigGeometry();
  const twigMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.78,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  const twigCount = 190;
  const twigInst = new THREE.InstancedMesh(twigGeo, twigMat, twigCount);
  twigInst.name = 'PedestalFoliageTwigs';
  twigInst.castShadow = true;
  twigInst.receiveShadow = true;

  const leafPalette = [0x2a6128, 0x357431, 0x224d23, 0x3d8036, 0x2e682c];
  const colorTmp = new THREE.Color();
  const dummy = new THREE.Object3D();

  for (let i = 0; i < twigCount; i++) {
    const ringBias = i % 3 === 0 ? 0.14 : i % 3 === 1 ? 0.50 : 0.84;
    const angle = (i / twigCount) * Math.PI * 2 + (rng() - 0.5) * 0.14;
    const rad = 1.62 + ringBias * 0.44 + (rng() - 0.5) * 0.07;
    const s = 0.78 + rng() * 0.56;
    const lift = 0.21 + (ringBias < 0.35 ? 0.05 : 0.015) + rng() * 0.08;
    dummy.position.set(Math.cos(angle) * rad, lift, Math.sin(angle) * rad);
    dummy.rotation.set(
      (rng() - 0.5) * 0.34,
      rng() * Math.PI * 2,
      (rng() - 0.5) * 0.34,
    );
    dummy.scale.set(s * (0.9 + rng() * 0.25), s * (0.85 + rng() * 0.45), s * (0.9 + rng() * 0.25));
    dummy.updateMatrix();
    twigInst.setMatrixAt(i, dummy.matrix);
    colorTmp.setHex(leafPalette[Math.floor(rng() * leafPalette.length)]);
    twigInst.setColorAt(i, colorTmp);
  }
  twigInst.instanceMatrix.needsUpdate = true;
  if (twigInst.instanceColor) twigInst.instanceColor.needsUpdate = true;
  pedGroup.add(twigInst);

  // Multi-petal rosette blossoms nestled naturally atop the lush leaf twigs
  const blossomGeo = createRosetteBlossomGeometry(0.062);
  const blossomMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.64,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  const flowerCount = 96;
  const flowerInst = new THREE.InstancedMesh(blossomGeo, blossomMat, flowerCount);
  flowerInst.name = 'PedestalRosetteBlossoms';
  flowerInst.castShadow = false;
  flowerInst.receiveShadow = true;

  const flowerPalette = [
    0xf49d1a, // marigold saffron
    0xe64a5b, // crimson rose
    0xfff3d4, // white mogra
    0xf7c331, // yellow marigold
    0xd93870, // bougainvillea magenta
  ];
  for (let i = 0; i < flowerCount; i++) {
    const angle = (i / flowerCount) * Math.PI * 2 + (rng() - 0.5) * 0.16;
    const rad = 1.65 + rng() * 0.42;
    const s = 0.72 + rng() * 0.58;
    dummy.position.set(
      Math.cos(angle) * rad,
      0.34 + rng() * 0.14,
      Math.sin(angle) * rad,
    );
    dummy.rotation.set(
      (rng() - 0.5) * 0.55,
      rng() * Math.PI * 2,
      (rng() - 0.5) * 0.55,
    );
    dummy.scale.setScalar(s);
    dummy.updateMatrix();
    flowerInst.setMatrixAt(i, dummy.matrix);
    colorTmp.setHex(flowerPalette[i % flowerPalette.length]);
    flowerInst.setColorAt(i, colorTmp);
  }
  flowerInst.instanceMatrix.needsUpdate = true;
  if (flowerInst.instanceColor) flowerInst.instanceColor.needsUpdate = true;
  pedGroup.add(flowerInst);

  // Inner dark-grey carved stepped circular stone pedestal (y = 0 .. 0.92m)
  const stonePedProfile = [
    new THREE.Vector2(0.00, 0.00),
    new THREE.Vector2(1.52, 0.00),
    new THREE.Vector2(1.52, 0.22),
    new THREE.Vector2(1.42, 0.26),
    new THREE.Vector2(1.38, 0.36),
    new THREE.Vector2(1.24, 0.42),
    new THREE.Vector2(1.21, 0.72),
    new THREE.Vector2(1.32, 0.78),
    new THREE.Vector2(1.34, 0.88),
    new THREE.Vector2(1.26, 0.92),
    new THREE.Vector2(0.00, 0.92),
  ];
  const stonePed = new THREE.Mesh(new THREE.LatheGeometry(stonePedProfile, 48), stone);
  stonePed.castShadow = true;
  stonePed.receiveShadow = true;
  pedGroup.add(stonePed);

  // Subtle decorative bronze collar ring & recessed ribs on pedestal dado
  const collarLow = new THREE.Mesh(new THREE.TorusGeometry(1.245, 0.022, 10, 48), bronzeMat);
  collarLow.rotation.x = Math.PI / 2;
  collarLow.position.y = 0.42;
  pedGroup.add(collarLow);
  const collarHigh = new THREE.Mesh(new THREE.TorusGeometry(1.245, 0.022, 10, 48), bronzeMat);
  collarHigh.rotation.x = Math.PI / 2;
  collarHigh.position.y = 0.74;
  pedGroup.add(collarHigh);

  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.28, 6), stone);
    rib.position.set(Math.cos(a) * 1.225, 0.57, Math.sin(a) * 1.225);
    pedGroup.add(rib);
  }

  // Sculpted bronze plinth ring & double-tier lotus base (*padmapitha*, y = 0.92 .. 1.15m)
  const bronzePlinthProfile = [
    new THREE.Vector2(0.00, 0.92),
    new THREE.Vector2(1.06, 0.92),
    new THREE.Vector2(1.02, 0.97),
    new THREE.Vector2(0.86, 1.02),
    new THREE.Vector2(0.76, 1.10),
    new THREE.Vector2(0.82, 1.14),
    new THREE.Vector2(0.79, 1.15),
    new THREE.Vector2(0.00, 1.15),
  ];
  const bronzePlinth = new THREE.Mesh(new THREE.LatheGeometry(bronzePlinthProfile, 40), bronzeMat);
  bronzePlinth.castShadow = true;
  bronzePlinth.receiveShadow = true;
  pedGroup.add(bronzePlinth);

  // Two staggered rings of sculpted lotus petals around the bronze plinth
  const lowerPetalGeo = createLotusPetalGeometry(0.24, 0.18, 0.085, 0.028);
  const upperPetalGeo = createLotusPetalGeometry(0.20, 0.16, 0.068, 0.025);
  const petalCount = 16;
  for (let i = 0; i < petalCount; i++) {
    const a = (i / petalCount) * Math.PI * 2;
    const lp = new THREE.Mesh(lowerPetalGeo, bronzeMat);
    lp.position.set(Math.sin(a) * 0.87, 1.06, Math.cos(a) * 0.87);
    lp.rotation.order = 'YXZ';
    lp.rotation.y = a;
    lp.rotation.x = Math.PI - 0.52;
    lp.castShadow = true;
    pedGroup.add(lp);

    const a2 = ((i + 0.5) / petalCount) * Math.PI * 2;
    const up = new THREE.Mesh(upperPetalGeo, gold);
    up.position.set(Math.sin(a2) * 0.77, 1.03, Math.cos(a2) * 0.77);
    up.rotation.order = 'YXZ';
    up.rotation.y = a2;
    up.rotation.x = 0.52;
    up.castShadow = true;
    pedGroup.add(up);
  }

  root.add(pedGroup);

  /* -------------------- 2. Golden Nilkanth Varni Figure (y = 1.15m .. 6.35m) -------------------- */
  const fig = new THREE.Group();
  fig.name = 'NilkanthVarniFigure';

  // --- Left Leg (planted straight firmly on lotus deck at y = 1.15m, statue's left = +X) ---
  const leftLegCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.15, 3.12, 0.00),   // hip
    new THREE.Vector3(0.14, 2.66, 0.03),   // mid thigh
    new THREE.Vector3(0.10, 2.24, 0.02),   // knee
    new THREE.Vector3(0.08, 1.82, -0.02),  // calf bulge
    new THREE.Vector3(0.06, 1.32, -0.02),  // ankle
    new THREE.Vector3(0.06, 1.21, -0.01),  // into foot
  ]);
  const leftLegGeo = createLoftedLimbGeometry(
    leftLegCurve,
    (t) => {
      // Sculpted thigh -> knee taper -> athletic calf fullness -> slender ankle
      let r = THREE.MathUtils.lerp(0.174, 0.068, Math.pow(t, 0.92));
      const calf = Math.exp(-(((t - 0.62) / 0.13) ** 2)) * 0.038;
      const knee = Math.exp(-(((t - 0.45) / 0.06) ** 2)) * 0.012;
      r += calf + knee;
      return { rx: r * 0.94, ry: r * 1.06 };
    },
    36,
    24,
    true,
  );
  const leftLeg = new THREE.Mesh(leftLegGeo, gold);
  leftLeg.castShadow = true;
  leftLeg.receiveShadow = true;
  fig.add(leftLeg);

  // Subtle sculpted kneecap (patella)
  const leftKneeCap = new THREE.Mesh(new THREE.SphereGeometry(0.088, 18, 14), gold);
  leftKneeCap.scale.set(0.95, 1.05, 0.72);
  leftKneeCap.position.set(0.10, 2.26, 0.095);
  fig.add(leftKneeCap);

  // Left foot planted solidly at y = 1.15m pointing forward +Z
  const leftFoot = createSculptedFoot(gold, 1.16);
  leftFoot.position.set(0.06, 1.15, 0.08);
  leftFoot.rotation.y = 0.06;
  fig.add(leftFoot);

  // Subtle gold anklet ring (*nupur*)
  const leftAnklet = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.013, 10, 28), gold);
  leftAnklet.rotation.x = Math.PI / 2;
  leftAnklet.position.set(0.06, 1.32, -0.02);
  fig.add(leftAnklet);

  // --- Right Leg (ICONIC bent tapasya posture matching gokqqb.jpg: knee lower-left, shin rising diagonally, foot flat & level!) ---
  const rightThighCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.16, 3.06, 0.02),  // right hip
    new THREE.Vector3(-0.36, 2.68, 0.14),  // upper thigh sweeping outward & downward
    new THREE.Vector3(-0.50, 2.30, 0.22),  // bent right knee (clean outward silhouette!)
  ]);
  const rightThighGeo = createLoftedLimbGeometry(
    rightThighCurve,
    (t) => {
      const r = THREE.MathUtils.lerp(0.172, 0.122, t);
      return { rx: r * 1.02, ry: r * 1.08 };
    },
    26,
    22,
    true,
  );
  const rightThigh = new THREE.Mesh(rightThighGeo, gold);
  rightThigh.castShadow = true;
  rightThigh.receiveShadow = true;
  fig.add(rightThigh);

  // Rounded bent right knee joint
  const rightKneeJoint = new THREE.Mesh(new THREE.SphereGeometry(0.124, 24, 20), gold);
  rightKneeJoint.position.set(-0.50, 2.30, 0.22);
  rightKneeJoint.castShadow = true;
  fig.add(rightKneeJoint);

  // Right shin sweeping upward diagonally across the front of the standing left thigh
  const rightShinCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.48, 2.33, 0.25),  // from bent knee
    new THREE.Vector3(-0.18, 2.54, 0.30),  // muscular sculpted calf
    new THREE.Vector3(0.10, 2.74, 0.29),   // passing cleanly in front of left thigh
    new THREE.Vector3(0.26, 2.79, 0.24),   // right ankle
  ]);
  const rightShinGeo = createLoftedLimbGeometry(
    rightShinCurve,
    (t) => {
      const r = THREE.MathUtils.lerp(0.114, 0.066, t) + Math.exp(-(((t - 0.32) / 0.18) ** 2)) * 0.026;
      return { rx: r * 0.96, ry: r * 1.05 };
    },
    30,
    24,
    true,
  );
  const rightShin = new THREE.Mesh(rightShinGeo, gold);
  rightShin.castShadow = true;
  rightShin.receiveShadow = true;
  fig.add(rightShin);

  // Right foot resting flat and level horizontally pointing cleanly outward (+X, viewer's right)
  const rightFoot = createSculptedFoot(gold, 1.12);
  rightFoot.position.set(0.35, 2.74, 0.24);
  rightFoot.rotation.order = 'YXZ';
  rightFoot.rotation.y = Math.PI * 0.50;
  rightFoot.rotation.x = 0.0;
  rightFoot.rotation.z = -0.04; // resting flat & level across front of left thigh
  fig.add(rightFoot);

  const rightAnklet = new THREE.Mesh(new THREE.TorusGeometry(0.071, 0.012, 10, 26), gold);
  rightAnklet.rotation.y = Math.PI / 2;
  rightAnklet.position.set(0.24, 2.79, 0.24);
  fig.add(rightAnklet);

  // --- Draped Pleated Dhoti & Braided Kardhani Waist Rope ---
  const dhoti = new THREE.Mesh(createDhotiWrapGeometry(3.48, 2.08), gold);
  dhoti.castShadow = true;
  dhoti.receiveShadow = true;
  fig.add(dhoti);

  // Draped fabric cuff wrapping seamlessly over the raised bent right thigh to the knee
  const rClothCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.14, 3.04, 0.04),
    new THREE.Vector3(-0.34, 2.68, 0.14),
    new THREE.Vector3(-0.50, 2.34, 0.22),
  ]);
  const rClothGeo = createLoftedLimbGeometry(
    rClothCurve,
    (t, theta) => {
      const fold = Math.sin(theta * 10 + t * 4.2) * 0.013;
      const base = THREE.MathUtils.lerp(0.205, 0.136, t) + fold;
      return { rx: base, ry: base * 1.05 };
    },
    22,
    30,
    true,
  );
  const rCloth = new THREE.Mesh(rClothGeo, gold);
  rCloth.castShadow = true;
  fig.add(rCloth);

  // Central hanging pleated *kachha* front fold panel
  const frontFoldShape = new THREE.Shape();
  frontFoldShape.moveTo(-0.11, 0);
  frontFoldShape.lineTo(0.11, 0);
  frontFoldShape.bezierCurveTo(0.13, -0.35, 0.10, -0.78, 0.14, -1.04);
  frontFoldShape.lineTo(-0.08, -0.98);
  frontFoldShape.bezierCurveTo(-0.10, -0.68, -0.13, -0.30, -0.11, 0);
  const frontFoldGeo = new THREE.ExtrudeGeometry(frontFoldShape, {
    depth: 0.040,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.011,
    bevelThickness: 0.011,
    steps: 8,
  });
  const ffPos = frontFoldGeo.attributes.position;
  for (let i = 0; i < ffPos.count; i++) {
    const x = ffPos.getX(i);
    const y = ffPos.getY(i);
    const z = ffPos.getZ(i);
    const pleat = Math.sin(x * 42) * 0.013;
    const sweep = Math.sin((-y / 1.04) * Math.PI * 0.72) * 0.055;
    ffPos.setZ(i, z + pleat + sweep);
  }
  frontFoldGeo.computeVertexNormals();
  const frontFold = new THREE.Mesh(frontFoldGeo, gold);
  frontFold.position.set(0.02, 3.38, 0.190);
  frontFold.castShadow = true;
  fig.add(frontFold);

  // Braided *kardhani* waist rope (two helically twisted gold strands wrapping hips)
  const braidSegs = 96;
  for (let strand = 0; strand < 2; strand++) {
    const bPts = [];
    const phaseOff = strand * Math.PI;
    for (let i = 0; i < braidSegs; i++) {
      const a = (i / braidSegs) * Math.PI * 2;
      const twist = a * 18.0 + phaseOff;
      const rTwist = 0.011;
      const rx = 0.278 + Math.cos(twist) * rTwist;
      const rz = 0.205 + Math.cos(twist) * rTwist;
      // Gentle natural front dip over hips matching gokqqb.jpg
      const dip = Math.max(0, Math.sin(a)) * -0.045;
      bPts.push(new THREE.Vector3(
        Math.cos(a) * rx,
        3.44 + dip + Math.sin(twist) * rTwist,
        0.014 + Math.sin(a) * rz,
      ));
    }
    const braidCurve = new THREE.CatmullRomCurve3(bPts, true);
    const braidMesh = new THREE.Mesh(new THREE.TubeGeometry(braidCurve, 128, 0.014, 8, true), gold);
    braidMesh.castShadow = true;
    fig.add(braidMesh);
  }

  // Exact knotted loop ring & twin dangling braided cord ends on left hip (+X, viewer's right!)
  const knotCenter = new THREE.Vector3(0.285, 3.39, 0.048);
  const knotRingPts = [];
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    const tw = Math.sin(a * 9.0) * 0.004;
    knotRingPts.push(new THREE.Vector3(
      knotCenter.x + Math.cos(a) * (0.048 + tw),
      knotCenter.y - 0.03 + Math.sin(a) * (0.068 + tw),
      knotCenter.z + Math.cos(a * 2.0) * 0.010,
    ));
  }
  const knotLoop = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(knotRingPts, true), 40, 0.013, 8, true),
    gold,
  );
  knotLoop.castShadow = true;
  fig.add(knotLoop);

  const knotBead = new THREE.Mesh(new THREE.SphereGeometry(0.026, 14, 12), gold);
  knotBead.position.set(0.275, 3.41, 0.052);
  fig.add(knotBead);

  for (const [dx, dz, len] of [[0.015, 0.012, 0.62], [-0.012, -0.010, 0.50]]) {
    const hangCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.285 + dx * 0.4, 3.39, 0.052 + dz * 0.4),
      new THREE.Vector3(0.312 + dx, 3.39 - len * 0.48, 0.068 + dz),
      new THREE.Vector3(0.305 + dx * 0.8, 3.39 - len, 0.056 + dz),
    ]);
    fig.add(new THREE.Mesh(new THREE.TubeGeometry(hangCurve, 20, 0.0105, 8, false), gold));
    const endTip = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 8), gold);
    endTip.position.set(0.305 + dx * 0.8, 3.39 - len, 0.056 + dz);
    fig.add(endTip);
  }

  // --- Sculpted Lean Ascetic Torso (y = 3.06m .. 4.68m) ---
  const torso = new THREE.Mesh(createSculptedTorsoGeometry(), gold);
  torso.position.set(0, 3.06, 0.0);
  torso.castShadow = true;
  torso.receiveShadow = true;
  fig.add(torso);

  // Smooth neck column rising from shoulders to head
  const neckCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 4.54, 0.005),
    new THREE.Vector3(0, 4.70, 0.015),
    new THREE.Vector3(0, 4.84, 0.020),
  ]);
  const neckGeo = createLoftedLimbGeometry(
    neckCurve,
    (t) => ({ rx: THREE.MathUtils.lerp(0.128, 0.102, t), ry: THREE.MathUtils.lerp(0.120, 0.104, t) }),
    16,
    24,
    true,
  );
  const neck = new THREE.Mesh(neckGeo, gold);
  neck.castShadow = true;
  fig.add(neck);

  // --- Serene Sculpted Head, Hair Bun (Jata) — NO cross/T-bar finial! ---
  const head = createSculptedHead(gold, true, false);
  head.position.set(0, 5.04, 0.022);
  fig.add(head);

  // --- Sacred Ornaments: InstancedMesh Kanthi, Double-Strand Chest Mala, Pendant, Curved Uttariya & Janeu ---
  const beadGeo = new THREE.SphereGeometry(1.0, 12, 10); // scaled per bead in InstancedMesh
  const beadMatrices = [];

  // 1) Double-strand beaded *kanthi* hugging base of neck
  for (let row = 0; row < 2; row++) {
    const rNeck = 0.132 + row * 0.019;
    const count = 20 + row * 4;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const m = new THREE.Matrix4();
      const s = 0.0155;
      m.compose(
        new THREE.Vector3(
          Math.cos(a) * rNeck,
          4.60 - row * 0.030 - Math.max(0, Math.sin(a)) * 0.042,
          0.012 + Math.sin(a) * (rNeck * 0.94),
        ),
        new THREE.Quaternion(),
        new THREE.Vector3(s, s, s),
      );
      beadMatrices.push(m);
    }
  }

  // 2) Double-strand longer beaded chest *mala* (matching gokqqb.jpg crisp beads!)
  for (let strand = 0; strand < 2; strand++) {
    const drop = strand * 0.055;
    const spread = strand * 0.018;
    const malaCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-(0.145 + spread), 4.56, -0.02),
      new THREE.Vector3(-(0.175 + spread), 4.28 - drop * 0.4, 0.215),
      new THREE.Vector3(-(0.088 + spread * 0.5), 3.96 - drop * 0.85, 0.246),
      new THREE.Vector3(0.000, 3.85 - drop, 0.248),
      new THREE.Vector3(0.088 + spread * 0.5, 3.96 - drop * 0.85, 0.246),
      new THREE.Vector3(0.175 + spread, 4.28 - drop * 0.4, 0.215),
      new THREE.Vector3(0.145 + spread, 4.56, -0.02),
      new THREE.Vector3(0.000, 4.62, -0.14),
    ], true);
    fig.add(new THREE.Mesh(new THREE.TubeGeometry(malaCurve, 56, 0.0045, 6, true), gold));
    const numBeads = 40 + strand * 6;
    for (let i = 0; i < numBeads; i++) {
      const pt = malaCurve.getPointAt(i / numBeads);
      const m = new THREE.Matrix4();
      const s = 0.0145;
      m.compose(pt, new THREE.Quaternion(), new THREE.Vector3(s, s, s));
      beadMatrices.push(m);
    }
  }

  // 3) Right-arm hanging SOLID GOLD mala draping vertically straight down from curled right fingers (-X)
  const rightMalaLoopPts = [
    new THREE.Vector3(-0.465, 5.96, 0.135),
    new THREE.Vector3(-0.555, 5.88, 0.145),
    new THREE.Vector3(-0.598, 5.62, 0.140),
    new THREE.Vector3(-0.602, 5.26, 0.132),
    new THREE.Vector3(-0.576, 4.96, 0.125),
    new THREE.Vector3(-0.532, 4.96, 0.118),
    new THREE.Vector3(-0.506, 5.28, 0.122),
    new THREE.Vector3(-0.494, 5.64, 0.125),
    new THREE.Vector3(-0.455, 5.92, 0.118),
  ];
  const rMalaCurve = new THREE.CatmullRomCurve3(rightMalaLoopPts, true);
  // Thin gold connecting wire
  fig.add(new THREE.Mesh(new THREE.TubeGeometry(rMalaCurve, 56, 0.0038, 6, true), gold));
  // 62 gleaming SOLID GOLD beads along the vertical hanging loop
  const rightMalaBeadCount = 62;
  for (let i = 0; i < rightMalaBeadCount; i++) {
    const pt = rMalaCurve.getPointAt(i / rightMalaBeadCount);
    const m = new THREE.Matrix4();
    const s = 0.0168;
    m.compose(pt, new THREE.Quaternion(), new THREE.Vector3(s, s, s));
    beadMatrices.push(m);
  }

  // Single high-efficiency InstancedMesh for ALL gold kanthi, chest mala & hanging arm mala beads!
  const allBeadsInst = new THREE.InstancedMesh(beadGeo, gold, beadMatrices.length);
  allBeadsInst.name = 'GoldMalaBeadsInstanced';
  allBeadsInst.castShadow = true;
  allBeadsInst.receiveShadow = true;
  for (let i = 0; i < beadMatrices.length; i++) {
    allBeadsInst.setMatrixAt(i, beadMatrices[i]);
  }
  allBeadsInst.instanceMatrix.needsUpdate = true;
  fig.add(allBeadsInst);

  // Larger bottom gold *meru* guru bead & delicate small gold tassel on hanging right-arm mala
  const meru = new THREE.Mesh(new THREE.SphereGeometry(0.029, 16, 12), gold);
  meru.position.set(-0.554, 4.94, 0.122);
  fig.add(meru);
  const tasselCap = new THREE.Mesh(new THREE.SphereGeometry(0.017, 12, 10), gold);
  tasselCap.position.set(-0.554, 4.91, 0.122);
  fig.add(tasselCap);
  const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.020, 0.072, 12), gold);
  tassel.position.set(-0.554, 4.865, 0.122);
  fig.add(tassel);

  // Large round sculptural chest medallion pendant matching gokqqb.jpg
  const pendant = new THREE.Mesh(new THREE.SphereGeometry(0.056, 22, 18), gold);
  pendant.scale.set(0.96, 1.04, 0.42);
  pendant.position.set(0, 3.80, 0.252);
  fig.add(pendant);
  const pendantRim = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.0085, 10, 28), gold);
  pendantRim.position.set(0, 3.80, 0.256);
  fig.add(pendantRim);

  // Sacred thread (*janeu*) over left shoulder (+X) crossing diagonally down to right hip (-X)
  const janeuCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.24, 4.58, 0.02),
    new THREE.Vector3(0.14, 4.18, 0.242),
    new THREE.Vector3(-0.08, 3.75, 0.228),
    new THREE.Vector3(-0.24, 3.45, 0.06),
    new THREE.Vector3(-0.18, 3.55, -0.175),
    new THREE.Vector3(0.12, 4.15, -0.215),
  ], true);
  fig.add(new THREE.Mesh(new THREE.TubeGeometry(janeuCurve, 48, 0.0085, 8, true), gold));

  // Smooth continuous curved *uttarīya* cloth scarf curving behind neck & across both shoulders (matches gokqqb.jpg!)
  const uttariyaCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.04, 3.92, 0.236),
    new THREE.Vector3(-0.16, 4.22, 0.222),
    new THREE.Vector3(-0.22, 4.55, 0.04),
    new THREE.Vector3(-0.12, 4.62, -0.14),
    new THREE.Vector3(0.00, 4.63, -0.155),
    new THREE.Vector3(0.12, 4.62, -0.14),
    new THREE.Vector3(0.22, 4.55, 0.04),
    new THREE.Vector3(0.16, 4.22, 0.222),
    new THREE.Vector3(0.04, 3.92, 0.236),
  ]);
  const uttariyaGeo = createLoftedLimbGeometry(
    uttariyaCurve,
    (t, theta) => {
      const centerWidth = Math.sin(t * Math.PI);
      const clothFold = Math.sin(theta * 3.0) * 0.005;
      return {
        rx: THREE.MathUtils.lerp(0.062, 0.088, 1 - Math.abs(t - 0.5) * 1.4 * 0.35) + clothFold * centerWidth,
        ry: 0.020,
      };
    },
    48,
    14,
    true,
  );
  const uttariya = new THREE.Mesh(uttariyaGeo, gold);
  uttariya.castShadow = true;
  fig.add(uttariya);

  // Softly gathered curved chest tuck connecting both ends behind pendant
  const tuck = new THREE.Mesh(new THREE.SphereGeometry(0.065, 16, 12), gold);
  tuck.scale.set(1.35, 0.78, 0.45);
  tuck.position.set(0, 3.93, 0.228);
  fig.add(tuck);

  // --- BOTH Arms Raised Straight Upward in Graceful V-shape Overhead (reaching y = 6.35m!) ---
  for (const s of [-1, 1]) {
    // s = +1 (statue's left arm at +X), s = -1 (statue's right arm at -X)
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.142, 22, 18), gold);
    shoulder.scale.set(1.02, 1.12, 0.96);
    shoulder.position.set(s * 0.432, 4.46, 0.00);
    shoulder.castShadow = true;
    fig.add(shoulder);

    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.43, 4.46, 0.00),  // shoulder socket
      new THREE.Vector3(s * 0.51, 4.86, 0.02),  // bicep
      new THREE.Vector3(s * 0.56, 5.20, 0.04),  // elbow (subtle natural V flare)
      new THREE.Vector3(s * 0.53, 5.58, 0.06),  // forearm
      new THREE.Vector3(s * 0.47, 5.95, 0.08),  // wrist
    ]);
    const armGeo = createLoftedLimbGeometry(
      armCurve,
      (t) => {
        let r = THREE.MathUtils.lerp(0.116, 0.056, Math.pow(t, 0.95));
        const bicep = Math.exp(-(((t - 0.25) / 0.14) ** 2)) * 0.017;
        const forearm = Math.exp(-(((t - 0.62) / 0.14) ** 2)) * 0.013;
        r += bicep + forearm;
        return { rx: r, ry: r * 1.04 };
      },
      32,
      20,
      true,
    );
    const arm = new THREE.Mesh(armGeo, gold);
    arm.castShadow = true;
    arm.receiveShadow = true;
    fig.add(arm);

    // Delicate gold wristlet (*kankana*)
    const wristlet = new THREE.Mesh(new THREE.TorusGeometry(0.063, 0.012, 10, 26), gold);
    wristlet.rotation.x = Math.PI / 2;
    wristlet.rotation.y = s * -0.14;
    wristlet.position.set(s * 0.472, 5.92, 0.078);
    fig.add(wristlet);

    // Sculpted hands: right hand (-1) curled holding gold mala, left hand (+1) open serene mudra
    const hand = createSculptedHand(gold, s, 1.05, s === -1);
    hand.position.set(s * 0.47, 5.94, 0.08);
    hand.rotation.z = s * 0.14;
    fig.add(hand);
  }

  // --- Golden Kamandalu Water Pot resting beside His planted left foot on bronze lotus deck ---
  const kamandalu = createKamandalu(gold);
  kamandalu.position.set(-0.42, 1.15, 0.24);
  kamandalu.rotation.y = 0.55;
  kamandalu.scale.setScalar(0.95);
  fig.add(kamandalu);

  root.add(fig);
  return root;
}

/* -------------------------------------------------------------------------- */
/*  Hero Export 2: Flanking Bronze Devotional Saint Statues (w=1.0, h=1.45)   */
/* -------------------------------------------------------------------------- */

function createSaintPlaqueTexture(indexLabel = 'BAPS') {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 320;
  const ctx = c.getContext('2d');

  // Crisp alabaster white marble plaque
  ctx.fillStyle = '#f5f2eb';
  ctx.fillRect(0, 0, c.width, c.height);

  // Thin ornamental maroon inner frame
  ctx.strokeStyle = '#7e1e2c';
  ctx.lineWidth = 6;
  ctx.strokeRect(18, 18, c.width - 36, c.height - 36);
  ctx.strokeStyle = '#c59d4a';
  ctx.lineWidth = 2;
  ctx.strokeRect(28, 28, c.width - 56, c.height - 56);

  // Subtle decorative lotus crest
  ctx.fillStyle = '#9a1f2e';
  ctx.textAlign = 'center';
  ctx.font = 'bold 34px "Noto Sans Gujarati", "Nirmala UI", sans-serif';
  ctx.fillText('અક્ષરવાડી • ભાવનગર', c.width / 2, 92);

  ctx.fillStyle = '#4f2027';
  ctx.font = 'bold 30px "Noto Sans Gujarati", "Nirmala UI", sans-serif';
  ctx.fillText('સંત પરંપરા', c.width / 2, 152);

  ctx.strokeStyle = '#c59d4a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(140, 178);
  ctx.lineTo(c.width - 140, 178);
  ctx.stroke();

  ctx.fillStyle = '#332f2c';
  ctx.font = '600 22px system-ui, -apple-system, sans-serif';
  ctx.fillText('BAPS SHRI SWAMINARAYAN MANDIR', c.width / 2, 224);
  ctx.fillStyle = '#6c5a44';
  ctx.font = '500 18px system-ui, -apple-system, sans-serif';
  ctx.fillText(indexLabel, c.width / 2, 260);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createBronzeSaintStatue(bronzeMat, darkStoneMat) {
  const bronze = bronzeMat || makeFallbackBronze();
  const stone = darkStoneMat || makeFallbackDarkStone();

  const root = new THREE.Group();
  root.name = 'BronzeSaintStatue';

  /* -------------------- 1. Dark Rectangular Stone Pedestal (w=1.0, h=1.45, d=1.0) -------------------- */
  const ped = new THREE.Group();

  // Stepped base plinth
  const base1 = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.14, 1.12), stone);
  base1.position.y = 0.07;
  base1.castShadow = true;
  base1.receiveShadow = true;
  ped.add(base1);

  const base2 = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.10, 1.04), stone);
  base2.position.y = 0.19;
  base2.castShadow = true;
  base2.receiveShadow = true;
  ped.add(base2);

  // Main shaft (1.0 x 1.0 cross-section up to cornice)
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.98, 0.94), stone);
  shaft.position.y = 0.73;
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  ped.add(shaft);

  // Subtle recessed dark moldings along shaft edges
  for (const sy of [0.28, 1.18]) {
    const trim = new THREE.Mesh(new THREE.BoxGeometry(1.00, 0.06, 1.00), stone);
    trim.position.y = sy;
    trim.castShadow = true;
    ped.add(trim);
  }

  // Top cornice cap flush at y = 1.45m
  const capLower = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.10, 1.04), stone);
  capLower.position.y = 1.27;
  capLower.castShadow = true;
  ped.add(capLower);

  const capTop = new THREE.Mesh(new THREE.BoxGeometry(1.10, 0.13, 1.10), stone);
  capTop.position.y = 1.385;
  capTop.castShadow = true;
  capTop.receiveShadow = true;
  ped.add(capTop);

  // Crisp white informational plaque mounted cleanly on front face (+Z)
  const plaqueTex = createSaintPlaqueTexture('DEVOTIONAL HERITAGE');
  const plaqueMat = plaqueTex
    ? new THREE.MeshStandardMaterial({ map: plaqueTex, roughness: 0.35, metalness: 0.02 })
    : new THREE.MeshStandardMaterial({ color: 0xf4f0e8, roughness: 0.35 });
  const plaqueBacking = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.42, 0.028), stone);
  plaqueBacking.position.set(0, 0.76, 0.478);
  ped.add(plaqueBacking);
  const plaqueFace = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.38), plaqueMat);
  plaqueFace.position.set(0, 0.76, 0.494);
  ped.add(plaqueFace);

  root.add(ped);

  /* -------------------- 2. Sculpted Seated Bronze Saint (y = 1.45m .. 2.75m) -------------------- */
  const saint = new THREE.Group();
  saint.position.y = 1.45;

  // Low sculpted oval bronze cushion / lotus plinth
  const cushion = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.43, 0.095, 28), bronze);
  cushion.scale.set(1.08, 1.0, 0.92);
  cushion.position.y = 0.048;
  cushion.castShadow = true;
  cushion.receiveShadow = true;
  saint.add(cushion);

  // Crossed legs in calm Padmasana / Sukhasana draped in flowing dhoti
  const leftThighCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.14, 0.19, -0.06),
    new THREE.Vector3(0.31, 0.17, 0.06),
    new THREE.Vector3(0.35, 0.16, 0.22),
    new THREE.Vector3(0.12, 0.17, 0.30),
    new THREE.Vector3(-0.08, 0.19, 0.24),
  ]);
  const leftLegGeo = createLoftedLimbGeometry(
    leftThighCurve,
    (t) => THREE.MathUtils.lerp(0.132, 0.088, t),
    20,
    14,
    true,
  );
  const lLeg = new THREE.Mesh(leftLegGeo, bronze);
  lLeg.castShadow = true;
  saint.add(lLeg);

  const rightThighCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.14, 0.19, -0.06),
    new THREE.Vector3(-0.31, 0.17, 0.06),
    new THREE.Vector3(-0.35, 0.16, 0.22),
    new THREE.Vector3(-0.12, 0.18, 0.31),
    new THREE.Vector3(0.08, 0.20, 0.24),
  ]);
  const rightLegGeo = createLoftedLimbGeometry(
    rightThighCurve,
    (t) => THREE.MathUtils.lerp(0.132, 0.086, t),
    20,
    14,
    true,
  );
  const rLeg = new THREE.Mesh(rightLegGeo, bronze);
  rLeg.castShadow = true;
  saint.add(rLeg);

  // Flowing draped robe base connecting hips cleanly to crossed knees
  const baseDrape = new THREE.Mesh(new THREE.SphereGeometry(0.34, 24, 16), bronze);
  baseDrape.scale.set(1.12, 0.44, 0.90);
  baseDrape.position.set(0, 0.19, 0.04);
  saint.add(baseDrape);

  // Upright serene seated torso draped in monastic upper shawl (*chadar*)
  const torso = new THREE.Mesh(createSculptedTorsoGeometry(), bronze);
  torso.scale.set(0.42, 0.36, 0.42);
  torso.position.set(0, 0.22, -0.04);
  torso.castShadow = true;
  torso.receiveShadow = true;
  saint.add(torso);

  // Diagonal draped monastic *uttaraya* robe fold over left shoulder (+X)
  const shawlCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.14, 0.76, -0.04),
    new THREE.Vector3(0.14, 0.66, 0.10),
    new THREE.Vector3(0.02, 0.50, 0.115),
    new THREE.Vector3(-0.13, 0.38, 0.05),
    new THREE.Vector3(-0.14, 0.42, -0.11),
    new THREE.Vector3(0.04, 0.64, -0.14),
  ], true);
  const shawlGeo = createLoftedLimbGeometry(
    shawlCurve,
    () => ({ rx: 0.036, ry: 0.068 }),
    24,
    12,
    true,
  );
  const shawl = new THREE.Mesh(shawlGeo, bronze);
  shawl.castShadow = true;
  saint.add(shawl);

  // Arms gracefully bent forward with joined palms (*anjali / dhyana namaste*)
  for (const s of [-1, 1]) {
    const sh = new THREE.Mesh(new THREE.SphereGeometry(0.072, 12, 10), bronze);
    sh.position.set(s * 0.185, 0.73, -0.03);
    saint.add(sh);

    const armC = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.185, 0.73, -0.03),
      new THREE.Vector3(s * 0.23, 0.52, 0.02),
      new THREE.Vector3(s * 0.17, 0.42, 0.16),
      new THREE.Vector3(s * 0.035, 0.46, 0.22),
    ]);
    const armG = createLoftedLimbGeometry(armC, (t) => THREE.MathUtils.lerp(0.056, 0.036, t), 16, 10, true);
    const armM = new THREE.Mesh(armG, bronze);
    armM.castShadow = true;
    saint.add(armM);

    // Joined palm in prayer (*anjali mudra*)
    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 8), bronze);
    palm.scale.set(0.38, 1.35, 0.85);
    palm.position.set(s * 0.014, 0.505, 0.235);
    palm.rotation.x = 0.22;
    saint.add(palm);
  }

  // Smooth neck & serene sculpted head (shaved/calm monastic crown, no shikha finial)
  const sNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.068, 0.14, 14), bronze);
  sNeck.position.set(0, 0.84, -0.03);
  saint.add(sNeck);

  const sHead = createSculptedHead(bronze, false, false);
  sHead.scale.setScalar(0.56);
  sHead.position.set(0, 0.99, -0.02);
  saint.add(sHead);

  root.add(saint);
  return root;
}
