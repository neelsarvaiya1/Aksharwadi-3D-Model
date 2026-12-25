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
  return new THREE.MeshStandardMaterial({
    color: 0xf4c247,
    metalness: 0.96,
    roughness: 0.19,
    emissive: 0x3b2304,
    emissiveIntensity: 0.14,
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
    emissiveIntensity: 0.06,
  });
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
 * Graceful sculpted open hand reaching upward (+Y), palm facing inward.
 * side = +1 (left hand, palm faces -X), side = -1 (right hand, palm faces +X).
 */
function createSculptedHand(material, side = 1, scale = 1.0) {
  const g = new THREE.Group();

  // Wrist-to-palm sculpted wedge
  const palmCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.0, 0),
    new THREE.Vector3(side * 0.008, 0.08, 0.006),
    new THREE.Vector3(side * 0.010, 0.165, 0.012),
    new THREE.Vector3(side * 0.004, 0.21, 0.014),
  ]);
  const palmGeo = createLoftedLimbGeometry(
    palmCurve,
    (t) => ({
      rx: THREE.MathUtils.lerp(0.032, 0.026, t),
      ry: THREE.MathUtils.lerp(0.044, 0.068, Math.sin(t * Math.PI * 0.65)),
    }),
    10,
    12,
    true,
  );
  const palm = new THREE.Mesh(palmGeo, material);
  palm.castShadow = true;
  g.add(palm);

  // Delicate upright fingers (index, middle, ring, pinky) gently curved inward
  const fingers = [
    { z: 0.048, len: 0.175, r: 0.0165, arch: -0.020 },
    { z: 0.017, len: 0.195, r: 0.0170, arch: -0.024 },
    { z: -0.016, len: 0.180, r: 0.0158, arch: -0.022 },
    { z: -0.046, len: 0.145, r: 0.0138, arch: -0.018 },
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
      8,
      8,
      true,
    );
    const fm = new THREE.Mesh(fg, material);
    fm.castShadow = true;
    g.add(fm);
  }

  // Graceful thumb curving slightly forward & inward
  const thumbCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-side * 0.006, 0.065, 0.045),
    new THREE.Vector3(-side * 0.018, 0.125, 0.088),
    new THREE.Vector3(-side * 0.024, 0.182, 0.105),
  ]);
  const thumbGeo = createLoftedLimbGeometry(thumbCurve, (t) => 0.019 * (1.0 - t * 0.34), 8, 8, true);
  const thumb = new THREE.Mesh(thumbGeo, material);
  thumb.castShadow = true;
  g.add(thumb);

  g.scale.setScalar(scale);
  return g;
}

/**
 * Custom vertex-sculpted lean yogic torso from lower hips (y=0) to neck base (y=1.64).
 */
function createSculptedTorsoGeometry() {
  const segY = 30;
  const segR = 36;
  const height = 1.62;
  const positions = [];
  const uvs = [];
  const indices = [];

  // Anatomical width (rx), depth (rz), and slight front-back shift (cz) keyframes
  const lerpProfile = (t) => {
    const keys = [
      // [t, rx, rz, cz]
      [0.00, 0.255, 0.185, 0.00],  // pelvis lower
      [0.14, 0.285, 0.205, 0.01],  // hip crest
      [0.32, 0.232, 0.172, 0.018], // lean waist (tapasvi silhouette)
      [0.48, 0.258, 0.190, 0.025], // lower ribcage
      [0.64, 0.320, 0.228, 0.032], // broad upper ribs
      [0.78, 0.375, 0.238, 0.022], // chest / pecs
      [0.88, 0.425, 0.215, 0.006], // shoulders / deltoid ridge
      [0.95, 0.225, 0.155, -0.002],// trapezius slope
      [1.00, 0.125, 0.120, 0.00],  // neck root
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
    return { rx: 0.125, rz: 0.12, cz: 0 };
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

      // Subtle anatomical chest / sternum / rib / back spine relief
      const frontMask = Math.max(0, sinT);
      const backMask = Math.max(0, -sinT);

      // Pectoral relief on front upper chest
      const pecBand = Math.exp(-(((t - 0.74) / 0.10) ** 2));
      const pecLobes = Math.pow(Math.abs(cosT), 0.75) * Math.exp(-(((Math.abs(cosT) - 0.56) / 0.36) ** 2));
      localRz += frontMask * pecBand * pecLobes * 0.042;
      // Subtle sternum hollow
      localRz -= frontMask * pecBand * Math.exp(-((cosT / 0.14) ** 2)) * 0.018;

      // Subtle collarbone (clavicle) definition
      const clavBand = Math.exp(-(((t - 0.87) / 0.035) ** 2));
      localRz += frontMask * clavBand * (0.014 + 0.010 * Math.abs(cosT));

      // Gentle rib / abdomen contour & navel dimple
      const ribBand = Math.exp(-(((t - 0.52) / 0.11) ** 2));
      localRz += frontMask * ribBand * (1 - Math.abs(cosT) * 0.5) * 0.014;
      const navel = Math.exp(-(((t - 0.28) / 0.038) ** 2)) * Math.exp(-((cosT / 0.12) ** 2));
      localRz -= frontMask * navel * 0.022;

      // Graceful spinal groove & shoulder blade fullness on back
      const spineGroove = Math.exp(-((cosT / 0.16) ** 2)) * Math.sin(t * Math.PI);
      localRz -= backMask * spineGroove * 0.024;
      const scapulaBand = Math.exp(-(((t - 0.72) / 0.14) ** 2));
      const scapula = Math.exp(-(((Math.abs(cosT) - 0.45) / 0.28) ** 2));
      localRz += backMask * scapulaBand * scapula * 0.028;

      // Slight graceful hip-to-shoulder flare smoothness
      if (t > 0.78 && t < 0.92) {
        localRx += Math.abs(cosT) * 0.012 * Math.sin(((t - 0.78) / 0.14) * Math.PI);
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
 * Smooth serene head with oval face, calm closed almond eyes, brow arch, straight nose,
 * gentle peaceful lips, elongated ears, sculpted hair cap, and shikha topknot bun.
 * Center of head is roughly at y = 0, facing +Z.
 */
function createSculptedHead(material, includeShikha = true, includeFinial = true) {
  const g = new THREE.Group();

  // Base sculpted oval head
  const headGeo = new THREE.SphereGeometry(0.245, 36, 28);
  const pos = headGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    // Classic Indian sacred sculpture proportions: graceful oval, slightly elongated jaw
    x *= 0.86;
    y *= 1.14;
    z *= 0.96;

    // Gentle chin taper below mid-face
    if (y < 0) {
      const yn = Math.min(1, -y / 0.28);
      x *= 1.0 - 0.34 * Math.pow(yn, 1.55);
      if (z > 0) z *= 1.0 - 0.14 * Math.pow(yn, 1.8);
      // Slight rounded chin projection
      if (z > 0.08 && y < -0.17) {
        z += Math.exp(-(((x / 0.065) ** 2) + ((y + 0.24) / 0.05) ** 2)) * 0.025;
      }
    } else {
      // Smooth full forehead & rounded cranium
      const yp = y / 0.28;
      if (z < 0) z *= 1.0 + 0.06 * Math.sin(yp * Math.PI);
    }

    // Subtle serene cheekbones on front face
    if (z > 0.08) {
      const cheek = Math.exp(-(((Math.abs(x) - 0.10) / 0.055) ** 2 + ((y - 0.00) / 0.055) ** 2));
      z += cheek * 0.014;
    }

    // Slight serene eye socket recess
    if (z > 0.14) {
      const eyeRec = Math.exp(-(((Math.abs(x) - 0.072) / 0.042) ** 2 + ((y - 0.052) / 0.028) ** 2));
      z -= eyeRec * 0.016;
    }

    pos.setXYZ(i, x, y, z);
  }
  headGeo.computeVertexNormals();
  const headMesh = new THREE.Mesh(headGeo, material);
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  g.add(headMesh);

  // Serene curved nose bridge & soft tip
  const noseCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.092, 0.212),
    new THREE.Vector3(0, 0.028, 0.242),
    new THREE.Vector3(0, -0.022, 0.258),
    new THREE.Vector3(0, -0.036, 0.236),
  ]);
  const noseGeo = createLoftedLimbGeometry(
    noseCurve,
    (t) => ({
      rx: THREE.MathUtils.lerp(0.016, 0.030, Math.sin(t * Math.PI * 0.72)),
      ry: THREE.MathUtils.lerp(0.018, 0.024, t),
    }),
    10,
    10,
    true,
  );
  const nose = new THREE.Mesh(noseGeo, material);
  g.add(nose);

  // Calm closed eyelids & graceful arched eyebrows
  for (const s of [-1, 1]) {
    // Upper closed eyelid arc
    const lidCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.036, 0.045, 0.214),
      new THREE.Vector3(s * 0.072, 0.040, 0.223),
      new THREE.Vector3(s * 0.112, 0.049, 0.202),
    ]);
    const lid = new THREE.Mesh(new THREE.TubeGeometry(lidCurve, 10, 0.0085, 8, false), material);
    g.add(lid);

    // Graceful bow-shaped eyebrow relief
    const browCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.028, 0.088, 0.218),
      new THREE.Vector3(s * 0.072, 0.104, 0.220),
      new THREE.Vector3(s * 0.125, 0.090, 0.196),
    ]);
    const brow = new THREE.Mesh(new THREE.TubeGeometry(browCurve, 10, 0.0075, 7, false), material);
    g.add(brow);
  }

  // Serene gentle smiling lips
  const upperLip = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.056, -0.090, 0.206),
    new THREE.Vector3(-0.018, -0.082, 0.224),
    new THREE.Vector3(0.000, -0.087, 0.226),
    new THREE.Vector3(0.018, -0.082, 0.224),
    new THREE.Vector3(0.056, -0.090, 0.206),
  ]);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(upperLip, 12, 0.010, 8, false), material));

  const lowerLip = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.046, -0.102, 0.208),
    new THREE.Vector3(0.000, -0.108, 0.225),
    new THREE.Vector3(0.046, -0.102, 0.208),
  ]);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(lowerLip, 10, 0.0115, 8, false), material));

  // Delicate elongated classical ears
  for (const s of [-1, 1]) {
    const earCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.200, 0.068, -0.015),
      new THREE.Vector3(s * 0.226, 0.025, -0.026),
      new THREE.Vector3(s * 0.218, -0.058, -0.012),
      new THREE.Vector3(s * 0.205, -0.125, 0.004),
    ]);
    const earGeo = createLoftedLimbGeometry(
      earCurve,
      (t) => ({
        rx: 0.016,
        ry: THREE.MathUtils.lerp(0.044, 0.022, t),
      }),
      12,
      10,
      true,
    );
    const ear = new THREE.Mesh(earGeo, material);
    ear.castShadow = true;
    g.add(ear);
  }

  // Sculpted hair cap & coiled shikha topknot bun
  if (includeShikha) {
    const hairGeo = new THREE.SphereGeometry(0.248, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.56);
    hairGeo.scale(0.87, 1.13, 0.99);
    const hair = new THREE.Mesh(hairGeo, material);
    hair.position.set(0, 0.024, -0.018);
    hair.rotation.x = -0.34;
    hair.castShadow = true;
    g.add(hair);

    // Subtle hairline ridge framing forehead
    const hairline = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.185, 0.095, 0.06),
      new THREE.Vector3(-0.12, 0.165, 0.155),
      new THREE.Vector3(0, 0.195, 0.182),
      new THREE.Vector3(0.12, 0.165, 0.155),
      new THREE.Vector3(0.185, 0.095, 0.06),
    ]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(hairline, 18, 0.014, 8, false), material));

    // Coiled shikha topknot bun (turned via LatheGeometry)
    const bunPts = [
      new THREE.Vector2(0.000, 0.00),
      new THREE.Vector2(0.105, 0.01),
      new THREE.Vector2(0.118, 0.05),
      new THREE.Vector2(0.092, 0.11),
      new THREE.Vector2(0.108, 0.15),
      new THREE.Vector2(0.088, 0.21),
      new THREE.Vector2(0.052, 0.245),
      new THREE.Vector2(0.000, 0.258),
    ];
    const bunGeo = new THREE.LatheGeometry(bunPts, 24);
    const bun = new THREE.Mesh(bunGeo, material);
    bun.position.set(0, 0.228, -0.055);
    bun.rotation.x = -0.22;
    bun.castShadow = true;
    g.add(bun);

    // Tie ring at base of shikha
    const tie = new THREE.Mesh(new THREE.TorusGeometry(0.104, 0.015, 10, 24), material);
    tie.rotation.x = Math.PI * 0.5 - 0.22;
    tie.position.set(0, 0.255, -0.06);
    g.add(tie);

    // Subtle vertical brass cross lightning-arrester finial crowning the shikha
    if (includeFinial) {
      const finialMat = new THREE.MeshStandardMaterial({
        color: 0xd4b26a,
        metalness: 0.94,
        roughness: 0.24,
      });
      const finialGroup = new THREE.Group();
      finialGroup.position.set(0, 0.455, -0.095);
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.014, 0.34, 8), finialMat);
      rod.position.y = 0.17;
      finialGroup.add(rod);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.055, 8), finialMat);
      tip.position.y = 0.36;
      finialGroup.add(tip);
      // Small cross-bars matching the real Bhavnagar murti arrester finial
      const bar1 = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.11, 6), finialMat);
      bar1.rotation.z = Math.PI / 2;
      bar1.position.y = 0.27;
      finialGroup.add(bar1);
      const bar2 = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.11, 6), finialMat);
      bar2.rotation.x = Math.PI / 2;
      bar2.position.y = 0.27;
      finialGroup.add(bar2);
      g.add(finialGroup);
    }
  }

  return g;
}

/**
 * Draped pleated dhoti skirt wrapping pelvis and upper thighs cleanly.
 */
function createDhotiWrapGeometry(topY = 3.55, botY = 2.02) {
  const segY = 24;
  const segR = 40;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let iy = 0; iy <= segY; iy++) {
    const t = iy / segY; // 0 = top waist, 1 = lower hem
    const y = THREE.MathUtils.lerp(topY, botY, t);

    // Fits snug at waist, flares gently over hips, tapers slightly over left leg toward calf
    const flare = Math.sin(t * Math.PI * 0.72);
    const rx = 0.265 + flare * 0.105 - t * 0.085;
    const rz = 0.195 + flare * 0.075 - t * 0.052;
    // Center drifts gently toward planted left leg (+X) as cloth drapes down
    const cx = THREE.MathUtils.lerp(0.0, 0.10, Math.pow(t, 1.35));
    const cz = THREE.MathUtils.lerp(0.015, 0.025, t);

    for (let ir = 0; ir <= segR; ir++) {
      const u = ir / segR;
      const theta = u * Math.PI * 2;
      // Rich sculpted vertical drapery pleats intensifying downward
      const pleatAmp = (0.008 + t * 0.024);
      const pleat = Math.sin(theta * 14 + t * 1.4) * pleatAmp + Math.cos(theta * 7 - t * 0.8) * pleatAmp * 0.55;
      // Diagonal fold on front across raised right hip
      const frontDiag = Math.max(0, Math.sin(theta)) * Math.sin((t * 4.5 + Math.cos(theta) * 1.6) * Math.PI) * 0.014;

      const x = cx + Math.cos(theta) * (rx + pleat);
      const z = cz + Math.sin(theta) * (rz + pleat + frontDiag);
      // Hemline lifts cleanly on statue's right (-X) to clear the lifted bent knee
      const rightLift = (t > 0.35 && Math.cos(theta) < 0)
        ? Math.pow(-Math.cos(theta), 1.4) * Math.pow((t - 0.35) / 0.65, 1.2) * 0.58
        : 0;
      positions.push(x, y + rightLift, z);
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
 * Turned golden kamandalu water pot resting on the pedestal.
 */
function createKamandalu(material) {
  const g = new THREE.Group();
  const profile = [
    new THREE.Vector2(0.000, 0.00),
    new THREE.Vector2(0.115, 0.00),
    new THREE.Vector2(0.125, 0.03),
    new THREE.Vector2(0.088, 0.065),
    new THREE.Vector2(0.165, 0.145),
    new THREE.Vector2(0.205, 0.255),
    new THREE.Vector2(0.185, 0.365),
    new THREE.Vector2(0.115, 0.435),
    new THREE.Vector2(0.068, 0.485),
    new THREE.Vector2(0.072, 0.545),
    new THREE.Vector2(0.102, 0.575),
    new THREE.Vector2(0.084, 0.592),
    new THREE.Vector2(0.054, 0.595),
    new THREE.Vector2(0.000, 0.560),
  ];
  const body = new THREE.Mesh(new THREE.LatheGeometry(profile, 28), material);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Decorative belly band
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.204, 0.011, 8, 28), material);
  band.rotation.x = Math.PI / 2;
  band.position.y = 0.265;
  g.add(band);

  // Slender side pouring spout
  const spoutCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.14, 0.34, 0),
    new THREE.Vector3(0.24, 0.43, 0),
    new THREE.Vector3(0.285, 0.495, 0),
  ]);
  const spoutGeo = createLoftedLimbGeometry(spoutCurve, (t) => THREE.MathUtils.lerp(0.036, 0.016, t), 10, 10, true);
  g.add(new THREE.Mesh(spoutGeo, material));

  // Graceful arched carrying handle over top
  const handleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.155, 0.355, 0),
    new THREE.Vector3(-0.165, 0.625, 0),
    new THREE.Vector3(0.0, 0.725, 0),
    new THREE.Vector3(0.165, 0.625, 0),
    new THREE.Vector3(0.155, 0.355, 0),
  ]);
  const handle = new THREE.Mesh(new THREE.TubeGeometry(handleCurve, 28, 0.016, 10, false), material);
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

  // Green ornamental shrubs & colorful floral ring around the pedestal
  const rng = seededRand(1082026);
  const foliageGeo = new THREE.DodecahedronGeometry(0.14, 1);
  const foliageMat = new THREE.MeshStandardMaterial({ color: 0x2f6a2e, roughness: 0.88, metalness: 0.0 });
  const foliageDarkMat = new THREE.MeshStandardMaterial({ color: 0x224d23, roughness: 0.92, metalness: 0.0 });
  const flowerMats = [
    new THREE.MeshStandardMaterial({ color: 0xf49d1a, roughness: 0.72 }), // marigold saffron
    new THREE.MeshStandardMaterial({ color: 0xe64a5b, roughness: 0.70 }), // crimson rose
    new THREE.MeshStandardMaterial({ color: 0xfff3d4, roughness: 0.68 }), // white mogra
    new THREE.MeshStandardMaterial({ color: 0xf7c331, roughness: 0.70 }), // yellow marigold
  ];
  const flowerGeo = new THREE.IcosahedronGeometry(0.052, 0);

  const shrubCount = 46;
  for (let i = 0; i < shrubCount; i++) {
    const angle = (i / shrubCount) * Math.PI * 2 + (rng() - 0.5) * 0.08;
    const rad = 1.66 + rng() * 0.42;
    const bush = new THREE.Mesh(foliageGeo, i % 2 === 0 ? foliageMat : foliageDarkMat);
    const sx = 0.85 + rng() * 0.65;
    const sy = 0.68 + rng() * 0.45;
    bush.scale.set(sx, sy, 0.85 + rng() * 0.55);
    bush.position.set(Math.cos(angle) * rad, 0.24 + sy * 0.075, Math.sin(angle) * rad);
    bush.rotation.set(rng() * 0.5, rng() * Math.PI * 2, rng() * 0.4);
    bush.castShadow = true;
    bush.receiveShadow = true;
    pedGroup.add(bush);

    // 1–2 tiny blossoms nestled on each shrub
    const numF = rng() > 0.35 ? 2 : 1;
    for (let f = 0; f < numF; f++) {
      const fl = new THREE.Mesh(flowerGeo, flowerMats[(i + f) % flowerMats.length]);
      fl.position.set(
        bush.position.x + (rng() - 0.5) * 0.14,
        bush.position.y + 0.08 + rng() * 0.07,
        bush.position.z + (rng() - 0.5) * 0.14,
      );
      pedGroup.add(fl);
    }
  }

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
    new THREE.Vector3(0.16, 3.12, 0.00),   // hip
    new THREE.Vector3(0.15, 2.66, 0.03),   // mid thigh
    new THREE.Vector3(0.11, 2.24, 0.02),   // knee
    new THREE.Vector3(0.08, 1.82, -0.02),  // calf bulge
    new THREE.Vector3(0.06, 1.32, -0.02),  // ankle
    new THREE.Vector3(0.06, 1.21, -0.01),  // into foot
  ]);
  const leftLegGeo = createLoftedLimbGeometry(
    leftLegCurve,
    (t) => {
      // Sculpted thigh -> knee taper -> athletic calf fullness -> slender ankle
      let r = THREE.MathUtils.lerp(0.178, 0.068, Math.pow(t, 0.92));
      const calf = Math.exp(-(((t - 0.62) / 0.13) ** 2)) * 0.038;
      const knee = Math.exp(-(((t - 0.45) / 0.06) ** 2)) * 0.012;
      r += calf + knee;
      return { rx: r * 0.94, ry: r * 1.06 };
    },
    30,
    18,
    true,
  );
  const leftLeg = new THREE.Mesh(leftLegGeo, gold);
  leftLeg.castShadow = true;
  leftLeg.receiveShadow = true;
  fig.add(leftLeg);

  // Subtle sculpted kneecap (patella)
  const leftKneeCap = new THREE.Mesh(new THREE.SphereGeometry(0.088, 14, 12), gold);
  leftKneeCap.scale.set(0.95, 1.05, 0.72);
  leftKneeCap.position.set(0.11, 2.26, 0.095);
  fig.add(leftKneeCap);

  // Left foot planted solidly at y = 1.15m pointing forward +Z
  const leftFoot = createSculptedFoot(gold, 1.16);
  leftFoot.position.set(0.06, 1.15, 0.08);
  leftFoot.rotation.y = 0.08;
  fig.add(leftFoot);

  // Subtle gold anklet ring (*nupur*)
  const leftAnklet = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.013, 8, 22), gold);
  leftAnklet.rotation.x = Math.PI / 2;
  leftAnklet.position.set(0.06, 1.32, -0.02);
  fig.add(leftAnklet);

  // --- Right Leg (ICONIC bent tapasya posture: lifted sharply outward, bent horizontally across front!) ---
  const rightThighCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.16, 3.08, 0.02),  // right hip
    new THREE.Vector3(-0.38, 2.86, 0.14),  // upper thigh sweeping outward
    new THREE.Vector3(-0.62, 2.60, 0.24),  // bent right knee (clean outward silhouette!)
  ]);
  const rightThighGeo = createLoftedLimbGeometry(
    rightThighCurve,
    (t) => {
      const r = THREE.MathUtils.lerp(0.178, 0.125, t);
      return { rx: r * 1.02, ry: r * 1.08 };
    },
    18,
    16,
    true,
  );
  const rightThigh = new THREE.Mesh(rightThighGeo, gold);
  rightThigh.castShadow = true;
  rightThigh.receiveShadow = true;
  fig.add(rightThigh);

  // Rounded bent right knee joint
  const rightKneeJoint = new THREE.Mesh(new THREE.SphereGeometry(0.126, 18, 16), gold);
  rightKneeJoint.position.set(-0.62, 2.59, 0.24);
  rightKneeJoint.castShadow = true;
  fig.add(rightKneeJoint);

  // Right shin sweeping horizontally across the front of left knee/thigh with clear clearance
  const rightShinCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.60, 2.58, 0.26),  // from knee
    new THREE.Vector3(-0.22, 2.48, 0.30),  // muscular calf
    new THREE.Vector3(0.16, 2.41, 0.29),   // passing cleanly in front of left thigh/knee
    new THREE.Vector3(0.32, 2.38, 0.28),   // right ankle
  ]);
  const rightShinGeo = createLoftedLimbGeometry(
    rightShinCurve,
    (t) => {
      const r = THREE.MathUtils.lerp(0.118, 0.068, t) + Math.exp(-(((t - 0.32) / 0.18) ** 2)) * 0.028;
      return { rx: r * 0.96, ry: r * 1.05 };
    },
    22,
    16,
    true,
  );
  const rightShin = new THREE.Mesh(rightShinGeo, gold);
  rightShin.castShadow = true;
  rightShin.receiveShadow = true;
  fig.add(rightShin);

  // Right foot pointing cleanly outward (+X / slightly +Z)
  const rightFoot = createSculptedFoot(gold, 1.12);
  rightFoot.position.set(0.38, 2.32, 0.29);
  rightFoot.rotation.order = 'YXZ';
  rightFoot.rotation.y = Math.PI * 0.48;
  rightFoot.rotation.z = -0.35; // gentle natural hang angle
  rightFoot.rotation.x = 0.22;
  fig.add(rightFoot);

  const rightAnklet = new THREE.Mesh(new THREE.TorusGeometry(0.073, 0.012, 8, 22), gold);
  rightAnklet.rotation.y = Math.PI / 2;
  rightAnklet.position.set(0.31, 2.38, 0.28);
  fig.add(rightAnklet);

  // --- Draped Pleated Dhoti & Sculpted Waist Cord (*Katisutra*) ---
  const dhoti = new THREE.Mesh(createDhotiWrapGeometry(3.52, 2.02), gold);
  dhoti.castShadow = true;
  dhoti.receiveShadow = true;
  fig.add(dhoti);

  // Draped fabric cuff wrapping across the raised right thigh
  const rClothCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.14, 3.06, 0.04),
    new THREE.Vector3(-0.34, 2.86, 0.13),
    new THREE.Vector3(-0.56, 2.66, 0.22),
  ]);
  const rClothGeo = createLoftedLimbGeometry(
    rClothCurve,
    (t, theta) => {
      const fold = Math.sin(theta * 9 + t * 2.5) * 0.012;
      const base = THREE.MathUtils.lerp(0.205, 0.142, t) + fold;
      return { rx: base, ry: base * 1.05 };
    },
    14,
    24,
    true,
  );
  const rCloth = new THREE.Mesh(rClothGeo, gold);
  rCloth.castShadow = true;
  fig.add(rCloth);

  // Central hanging pleated *kachha* front fold panel
  const frontFoldShape = new THREE.Shape();
  frontFoldShape.moveTo(-0.12, 0);
  frontFoldShape.lineTo(0.12, 0);
  frontFoldShape.bezierCurveTo(0.14, -0.45, 0.11, -0.95, 0.16, -1.28);
  frontFoldShape.lineTo(-0.08, -1.22);
  frontFoldShape.bezierCurveTo(-0.10, -0.82, -0.14, -0.35, -0.12, 0);
  const frontFoldGeo = new THREE.ExtrudeGeometry(frontFoldShape, {
    depth: 0.042,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.012,
    bevelThickness: 0.012,
    steps: 6,
  });
  const ffPos = frontFoldGeo.attributes.position;
  for (let i = 0; i < ffPos.count; i++) {
    const x = ffPos.getX(i);
    const y = ffPos.getY(i);
    const z = ffPos.getZ(i);
    // Add crisp vertical accordion folds & gentle curve forward past knee
    const pleat = Math.sin(x * 38) * 0.014;
    const sweep = Math.sin((-y / 1.28) * Math.PI * 0.7) * 0.06;
    ffPos.setZ(i, z + pleat + sweep);
  }
  frontFoldGeo.computeVertexNormals();
  const frontFold = new THREE.Mesh(frontFoldGeo, gold);
  frontFold.position.set(0.02, 3.38, 0.195);
  frontFold.castShadow = true;
  fig.add(frontFold);

  // Golden waist cord (*katisutra*) double band & knotted loop on left hip (+X)
  for (const dy of [0, -0.055]) {
    const cord = new THREE.Mesh(new THREE.TorusGeometry(0.258, 0.022, 10, 36), gold);
    cord.rotation.x = Math.PI / 2;
    cord.scale.set(1.06, 0.78, 1.0);
    cord.position.set(0, 3.44 + dy, 0.012);
    cord.castShadow = true;
    fig.add(cord);
  }
  // Hanging knot bow & tasseled cord ends on left hip (+X)
  const knotLoop = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.018, 8, 18), gold);
  knotLoop.position.set(0.285, 3.32, 0.05);
  knotLoop.rotation.y = Math.PI * 0.4;
  knotLoop.scale.set(0.75, 1.35, 0.75);
  fig.add(knotLoop);
  const tasselCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.28, 3.36, 0.06),
    new THREE.Vector3(0.32, 3.12, 0.08),
    new THREE.Vector3(0.31, 2.86, 0.06),
  ]);
  fig.add(new THREE.Mesh(new THREE.TubeGeometry(tasselCurve, 14, 0.014, 8, false), gold));

  // --- Sculpted Lean Torso (y = 3.06m .. 4.68m) ---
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
    10,
    18,
    true,
  );
  const neck = new THREE.Mesh(neckGeo, gold);
  neck.castShadow = true;
  fig.add(neck);

  // --- Serene Sculpted Head, Hair Bun (Shikha) & Finial (head center y = 5.04m) ---
  const head = createSculptedHead(gold, true, true);
  head.position.set(0, 5.04, 0.022);
  fig.add(head);

  // --- Sacred Ornaments: Kanthi, Long Mala, Janeu & Draped Khes Scarf ---
  // Double beaded kanthi hugging base of neck
  for (let row = 0; row < 2; row++) {
    const rNeck = 0.132 + row * 0.018;
    const beads = 18 + row * 2;
    for (let i = 0; i < beads; i++) {
      const a = (i / beads) * Math.PI * 2;
      const bead = new THREE.Mesh(new THREE.SphereGeometry(0.017, 8, 8), gold);
      bead.position.set(
        Math.cos(a) * rNeck,
        4.60 - row * 0.032 - Math.max(0, Math.sin(a)) * 0.045,
        0.012 + Math.sin(a) * (rNeck * 0.94),
      );
      fig.add(bead);
    }
  }

  // Long draped ceremonial mala necklace curving gracefully down chest
  const malaCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.145, 4.55, -0.02),
    new THREE.Vector3(-0.185, 4.25, 0.215),
    new THREE.Vector3(-0.085, 3.88, 0.245),
    new THREE.Vector3(0.000, 3.74, 0.240),
    new THREE.Vector3(0.085, 3.88, 0.245),
    new THREE.Vector3(0.185, 4.25, 0.215),
    new THREE.Vector3(0.145, 4.55, -0.02),
    new THREE.Vector3(0.000, 4.62, -0.14),
  ], true);
  fig.add(new THREE.Mesh(new THREE.TubeGeometry(malaCurve, 44, 0.016, 8, true), gold));
  // Small teardrop pendant at bottom of long mala
  const pendant = new THREE.Mesh(new THREE.SphereGeometry(0.034, 12, 10), gold);
  pendant.scale.set(0.85, 1.35, 0.65);
  pendant.position.set(0, 3.70, 0.248);
  fig.add(pendant);

  // Sacred thread (*janeu*) over left shoulder (+X) down to right hip (-X)
  const janeuCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.24, 4.58, 0.02),
    new THREE.Vector3(0.14, 4.18, 0.245),
    new THREE.Vector3(-0.08, 3.75, 0.228),
    new THREE.Vector3(-0.24, 3.45, 0.06),
    new THREE.Vector3(-0.18, 3.55, -0.175),
    new THREE.Vector3(0.12, 4.15, -0.215),
  ], true);
  fig.add(new THREE.Mesh(new THREE.TubeGeometry(janeuCurve, 36, 0.009, 6, true), gold));

  // Draped *khes* scarf loops over both shoulders (gracefully hugging collarbone & falling behind)
  for (const s of [-1, 1]) {
    const khesCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.26, 4.56, 0.02),
      new THREE.Vector3(s * 0.28, 4.30, 0.245),
      new THREE.Vector3(s * 0.25, 3.92, 0.265),
      new THREE.Vector3(s * 0.21, 3.60, 0.235),
    ]);
    const khesGeo = createLoftedLimbGeometry(
      khesCurve,
      (t) => ({
        rx: THREE.MathUtils.lerp(0.065, 0.095, t),
        ry: 0.024,
      }),
      18,
      10,
      true,
    );
    const khes = new THREE.Mesh(khesGeo, gold);
    khes.castShadow = true;
    fig.add(khes);

    // Back drape of khes
    const khesBackCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.26, 4.56, 0.02),
      new THREE.Vector3(s * 0.28, 4.32, -0.22),
      new THREE.Vector3(s * 0.25, 3.88, -0.25),
      new THREE.Vector3(s * 0.22, 3.58, -0.22),
    ]);
    const khesBack = new THREE.Mesh(
      createLoftedLimbGeometry(khesBackCurve, (t) => ({ rx: THREE.MathUtils.lerp(0.062, 0.088, t), ry: 0.022 }), 16, 10, true),
      gold,
    );
    fig.add(khesBack);
  }

  // --- BOTH Arms Raised Straight Upward in Graceful V-shape Overhead (reaching y = 6.35m!) ---
  for (const s of [-1, 1]) {
    // s = +1 (statue's left arm at +X), s = -1 (statue's right arm at -X)
    // Rounded deltoid shoulder cap
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.145, 18, 16), gold);
    shoulder.scale.set(1.02, 1.12, 0.96);
    shoulder.position.set(s * 0.435, 4.46, 0.00);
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
        let r = THREE.MathUtils.lerp(0.118, 0.056, Math.pow(t, 0.95));
        const bicep = Math.exp(-(((t - 0.25) / 0.14) ** 2)) * 0.018;
        const forearm = Math.exp(-(((t - 0.62) / 0.14) ** 2)) * 0.014;
        r += bicep + forearm;
        return { rx: r, ry: r * 1.04 };
      },
      26,
      16,
      true,
    );
    const arm = new THREE.Mesh(armGeo, gold);
    arm.castShadow = true;
    arm.receiveShadow = true;
    fig.add(arm);

    // Delicate gold wristlet (*kankana*)
    const wristlet = new THREE.Mesh(new THREE.TorusGeometry(0.064, 0.012, 8, 22), gold);
    wristlet.rotation.x = Math.PI / 2;
    wristlet.rotation.y = s * -0.14;
    wristlet.position.set(s * 0.472, 5.92, 0.078);
    fig.add(wristlet);

    // Sculpted open fingers hand reaching smoothly to ~y = 6.35m!
    const hand = createSculptedHand(gold, s, 1.05);
    hand.position.set(s * 0.47, 5.94, 0.08);
    hand.rotation.z = s * 0.14;
    fig.add(hand);
  }

  // --- Delicate Beaded Rudraksha Mala Hanging Vertically Along the Right Raised Forearm (-X) ---
  const rudrakshaMat = new THREE.MeshStandardMaterial({
    color: 0x4b2a17,
    roughness: 0.72,
    metalness: 0.18,
  });
  const malaBeadGeo = new THREE.SphereGeometry(0.018, 8, 8);
  const loopPts = [
    new THREE.Vector3(-0.46, 5.95, 0.135),
    new THREE.Vector3(-0.56, 5.88, 0.16),
    new THREE.Vector3(-0.62, 5.62, 0.15),
    new THREE.Vector3(-0.63, 5.26, 0.14),
    new THREE.Vector3(-0.59, 4.98, 0.13),
    new THREE.Vector3(-0.54, 4.98, 0.11),
    new THREE.Vector3(-0.51, 5.28, 0.12),
    new THREE.Vector3(-0.49, 5.64, 0.125),
    new THREE.Vector3(-0.45, 5.91, 0.115),
  ];
  const rMalaCurve = new THREE.CatmullRomCurve3(loopPts, true);
  // Thin gold wire connecting the beads
  fig.add(new THREE.Mesh(new THREE.TubeGeometry(rMalaCurve, 40, 0.004, 6, true), gold));
  // 42 textured rudraksha beads along the hanging loop
  for (let i = 0; i < 42; i++) {
    const pt = rMalaCurve.getPointAt(i / 42);
    const bead = new THREE.Mesh(malaBeadGeo, rudrakshaMat);
    bead.position.copy(pt);
    fig.add(bead);
  }
  // Larger bottom *meru* guru bead & tiny golden tassel
  const meru = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), gold);
  meru.position.set(-0.565, 4.95, 0.12);
  fig.add(meru);
  const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.085, 8), gold);
  tassel.position.set(-0.565, 4.89, 0.12);
  fig.add(tassel);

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
