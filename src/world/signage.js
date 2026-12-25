/**
 * Authentic Bilingual Signage Module for BAPS Shri Swaminarayan Mandir (Aksharwadi), Bhavnagar.
 * Coordinate system: glTF Y-up, meters. Front faces +Z.
 *
 * Exports:
 *  - createAksharDwarPlaque()    -> Suspended open-frame Devanagari "अक्षर द्वार" plaque (3.2m x 0.85m)
 *  - createBapsCornerSignboard() -> Curved-top white monument signboard on twin dark steel poles (~5.4m tall)
 */
import * as THREE from 'three';

function createAksharDwarCanvasTexture() {
  if (typeof document === 'undefined') return null;
  const w = 1024;
  const h = 272;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  // Ornamental scrollwork corner flourishes (open transparent center so sky/arch shows through!)
  const drawCornerScroll = (cx, cy, sx, sy) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(sx, sy);

    ctx.strokeStyle = '#d4a648';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Outer bracket arc
    ctx.beginPath();
    ctx.moveTo(0, 56);
    ctx.bezierCurveTo(6, 20, 22, 6, 62, 6);
    ctx.stroke();

    // Inner lotus curl
    ctx.strokeStyle = '#f1cc70';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(14, 72);
    ctx.bezierCurveTo(10, 38, 30, 20, 68, 20);
    ctx.bezierCurveTo(84, 20, 92, 34, 80, 44);
    ctx.bezierCurveTo(70, 52, 58, 42, 64, 34);
    ctx.stroke();

    // Secondary trailing vine
    ctx.strokeStyle = '#9c7129';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(86, 10);
    ctx.quadraticCurveTo(135, 6, 165, 22);
    ctx.stroke();

    // Small diamond floral stud
    ctx.fillStyle = '#f3d07a';
    ctx.beginPath();
    ctx.arc(30, 30, 5.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  };

  drawCornerScroll(26, 24, 1, 1);
  drawCornerScroll(w - 26, 24, -1, 1);
  drawCornerScroll(26, h - 24, 1, -1);
  drawCornerScroll(w - 26, h - 24, -1, -1);

  // Delicate horizontal ornamental gold filigree rails top & bottom
  const drawRail = (y) => {
    const grad = ctx.createLinearGradient(80, y, w - 80, y);
    grad.addColorStop(0, '#8a6220');
    grad.addColorStop(0.25, '#f0cb6f');
    grad.addColorStop(0.5, '#fff0b2');
    grad.addColorStop(0.75, '#f0cb6f');
    grad.addColorStop(1, '#8a6220');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(95, y);
    ctx.lineTo(w - 95, y);
    ctx.stroke();

    // Center diamond ornament on rail
    ctx.fillStyle = '#f2ce72';
    ctx.beginPath();
    ctx.moveTo(w / 2, y - 9);
    ctx.lineTo(w / 2 + 12, y);
    ctx.lineTo(w / 2, y + 9);
    ctx.lineTo(w / 2 - 12, y);
    ctx.closePath();
    ctx.fill();
  };
  drawRail(26);
  drawRail(h - 26);

  // Side vertical diamond accent dots
  for (const sx of [52, w - 52]) {
    ctx.fillStyle = '#e7bd58';
    ctx.beginPath();
    ctx.moveTo(sx, h / 2 - 14);
    ctx.lineTo(sx + 9, h / 2);
    ctx.lineTo(sx, h / 2 + 14);
    ctx.lineTo(sx - 9, h / 2);
    ctx.closePath();
    ctx.fill();
  }

  // Crisp raised metallic Devanagari calligraphy: अक्षर द्वार
  const fontStack = 'bold 126px "Noto Sans Devanagari", "Nirmala UI", "Kohinoor Devanagari", "Lohit Devanagari", "Mangal", sans-serif';
  ctx.font = fontStack;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Deep cast bronze back-bevel for readability against bright sky or shadow
  ctx.lineWidth = 18;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(42, 24, 8, 0.92)';
  ctx.strokeText('अक्षर द्वार', w / 2, h / 2 + 4);

  // Dark bronze mid outline
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#5a3a12';
  ctx.strokeText('अक्षर द्वार', w / 2, h / 2 + 2);

  // Rich brushed gold gradient fill
  const textGrad = ctx.createLinearGradient(0, h * 0.24, 0, h * 0.78);
  textGrad.addColorStop(0.0, '#fff4c2');
  textGrad.addColorStop(0.28, '#f6d06a');
  textGrad.addColorStop(0.62, '#d59d34');
  textGrad.addColorStop(1.0, '#9d6a1a');
  ctx.fillStyle = textGrad;
  ctx.fillText('अक्षर द्वार', w / 2, h / 2 + 1);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Suspended hanging metallic/carved open-frame Devanagari sign reading "अक्षर द्वार".
 * Sized ~3.2m wide x 0.85m tall, centered on local (0, 0, 0) so mounting under an arch soffit is effortless.
 */
export function createAksharDwarPlaque() {
  const group = new THREE.Group();
  group.name = 'AksharDwarPlaque';

  const W = 3.2;
  const H = 0.85;
  const halfW = W * 0.5;
  const halfH = H * 0.5;

  const bronzeFrameMat = new THREE.MeshStandardMaterial({
    color: 0x4b3119,
    metalness: 0.86,
    roughness: 0.34,
  });
  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: 0xe6bb52,
    metalness: 0.94,
    roughness: 0.22,
    emissive: 0x2c1a02,
    emissiveIntensity: 0.10,
  });

  // 3D open outer metallic frame bars (top, bottom, left, right)
  const railGeoH = new THREE.CylinderGeometry(0.028, 0.028, W + 0.08, 12);
  railGeoH.rotateZ(Math.PI / 2);
  for (const sy of [-1, 1]) {
    const bar = new THREE.Mesh(railGeoH, bronzeFrameMat);
    bar.position.y = sy * halfH;
    bar.castShadow = true;
    group.add(bar);

    const innerGold = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.012, W - 0.18, 10).rotateZ(Math.PI / 2),
      goldTrimMat,
    );
    innerGold.position.y = sy * (halfH - 0.055);
    group.add(innerGold);
  }

  const railGeoV = new THREE.CylinderGeometry(0.026, 0.026, H + 0.06, 12);
  for (const sx of [-1, 1]) {
    const bar = new THREE.Mesh(railGeoV, bronzeFrameMat);
    bar.position.x = sx * halfW;
    bar.castShadow = true;
    group.add(bar);

    // Finial spheres on frame corners
    for (const sy of [-1, 1]) {
      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 10), goldTrimMat);
      finial.position.set(sx * halfW, sy * halfH, 0);
      group.add(finial);
    }

    // Small decorative side scroll loops
    const scrollCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * halfW, -0.26, 0),
      new THREE.Vector3(sx * (halfW + 0.12), -0.14, 0),
      new THREE.Vector3(sx * (halfW + 0.15), 0, 0),
      new THREE.Vector3(sx * (halfW + 0.12), 0.14, 0),
      new THREE.Vector3(sx * halfW, 0.26, 0),
    ]);
    const scrollMesh = new THREE.Mesh(new THREE.TubeGeometry(scrollCurve, 18, 0.014, 8, false), goldTrimMat);
    group.add(scrollMesh);
  }

  // Center top & bottom small ornate crest lotus beads
  const crestTop = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), goldTrimMat);
  crestTop.scale.set(1.2, 1.0, 0.45);
  crestTop.position.set(0, halfH + 0.045, 0);
  group.add(crestTop);

  const crestBot = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), goldTrimMat);
  crestBot.scale.set(1.0, 1.5, 0.6);
  crestBot.position.set(0, -halfH - 0.055, 0);
  group.add(crestBot);

  // Subtle brass suspension rods/chains rising up from top bar to attach to arch soffit
  for (const sx of [-1.05, 1.05]) {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.95, 8), bronzeFrameMat);
    rod.position.set(sx, halfH + 0.475, 0);
    group.add(rod);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.01, 8, 16), goldTrimMat);
    ring.position.set(sx, halfH + 0.02, 0);
    group.add(ring);
  }

  // High-res transparent double-sided calligraphy planes (un-mirrored from both +Z and -Z!)
  const tex = createAksharDwarCanvasTexture();
  if (tex) {
    const plaqueMat = new THREE.MeshStandardMaterial({
      map: tex,
      transparent: true,
      alphaTest: 0.08,
      roughness: 0.28,
      metalness: 0.72,
      emissive: 0x3b2606,
      emissiveIntensity: 0.14,
      side: THREE.FrontSide,
    });
    const faceGeo = new THREE.PlaneGeometry(W - 0.06, H - 0.06);

    const frontFace = new THREE.Mesh(faceGeo, plaqueMat);
    frontFace.position.z = 0.014;
    group.add(frontFace);

    const backFace = new THREE.Mesh(faceGeo, plaqueMat);
    backFace.position.z = -0.014;
    backFace.rotation.y = Math.PI;
    group.add(backFace);
  }

  return group;
}

/* -------------------------------------------------------------------------- */
/*  Export 2: Curved-Top White BAPS Corner Monument Signboard (~5.4m tall)    */
/* -------------------------------------------------------------------------- */

function createSignboardShape(width = 4.4, botY = 2.05, sideTopY = 4.18, peakY = 5.26) {
  const hw = width * 0.5;
  const rCorner = 0.14;
  const s = new THREE.Shape();
  s.moveTo(-hw + rCorner, botY);
  s.lineTo(hw - rCorner, botY);
  s.quadraticCurveTo(hw, botY, hw, botY + rCorner);
  s.lineTo(hw, sideTopY);
  // Smooth signature curved arch crest matching Photo 2 (bezier peaks at 0.75 * ctrl + 0.25 * end)
  s.bezierCurveTo(hw * 0.60, peakY, -hw * 0.60, peakY, -hw, sideTopY);
  s.lineTo(-hw, botY + rCorner);
  s.quadraticCurveTo(-hw, botY, -hw + rCorner, botY);
  return s;
}

function createBapsCornerSignTexture() {
  if (typeof document === 'undefined') return null;
  const w = 1024;
  const h = 768;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  // Crisp bright warm-white enameled monument panel background
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0.0, '#ffffff');
  bg.addColorStop(0.65, '#fcfaf6');
  bg.addColorStop(1.0, '#f3efe7');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle curved inner maroon/gold hairline border following the arch top
  ctx.save();
  ctx.strokeStyle = '#9b1c2e';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(42, h - 40);
  ctx.lineTo(w - 42, h - 40);
  ctx.lineTo(w - 42, 232);
  ctx.bezierCurveTo(w * 0.66, 26, w * 0.34, 26, 42, 232);
  ctx.closePath();
  ctx.stroke();

  ctx.strokeStyle = '#cf9e43';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(56, h - 54);
  ctx.lineTo(w - 56, h - 54);
  ctx.lineTo(w - 56, 240);
  ctx.bezierCurveTo(w * 0.65, 42, w * 0.35, 42, 56, 240);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();

  // --- Top Center BAPS Temple-Silhouette Emblem ---
  const cx = w / 2;
  ctx.save();
  ctx.translate(cx, 178);

  // Soft crimson shield/dome aura behind shikhars
  ctx.fillStyle = '#a41b2c';
  // Left minor shikhar silhouette
  ctx.beginPath();
  ctx.moveTo(-78, 12);
  ctx.quadraticCurveTo(-72, -32, -52, -62);
  ctx.quadraticCurveTo(-32, -32, -26, 12);
  ctx.closePath();
  ctx.fill();
  // Right minor shikhar silhouette
  ctx.beginPath();
  ctx.moveTo(26, 12);
  ctx.quadraticCurveTo(32, -32, 52, -62);
  ctx.quadraticCurveTo(72, -32, 78, 12);
  ctx.closePath();
  ctx.fill();
  // Central grand Nagara shikhar silhouette
  ctx.beginPath();
  ctx.moveTo(-34, 14);
  ctx.quadraticCurveTo(-26, -56, 0, -96);
  ctx.quadraticCurveTo(26, -56, 34, 14);
  ctx.closePath();
  ctx.fill();

  // Golden kalash & vertical flagpole dots atop silhouettes
  ctx.fillStyle = '#d99e32';
  for (const [px, py, r] of [[0, -104, 6], [-52, -69, 4.2], [52, -69, 4.2]]) {
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Stylized golden base plinth arch line
  ctx.fillStyle = '#d49a30';
  ctx.fillRect(-94, 12, 188, 6);

  // Bold classic serif BAPS wordmark pill
  ctx.fillStyle = '#9b1c2e';
  ctx.font = 'bold 56px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText('BAPS', 0, 26);

  ctx.restore();

  // --- Main Bold Gujarati Heading: શ્રી સ્વામિનારાયણ મંદિર ---
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#8e1526';
  ctx.font = 'bold 74px "Noto Sans Gujarati", "Nirmala UI", "Kohinoor Gujarati", "Shruti", "Lohit Gujarati", sans-serif';
  ctx.fillText('શ્રી સ્વામિનારાયણ મંદિર', cx, 362);

  // --- Thin ornamental gold divider flanking small diamond ---
  ctx.strokeStyle = '#cf9e43';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(185, 428);
  ctx.lineTo(cx - 24, 428);
  ctx.moveTo(cx + 24, 428);
  ctx.lineTo(w - 185, 428);
  ctx.stroke();

  ctx.fillStyle = '#a41b2c';
  ctx.beginPath();
  ctx.moveTo(cx, 417);
  ctx.lineTo(cx + 12, 428);
  ctx.lineTo(cx, 439);
  ctx.lineTo(cx - 12, 428);
  ctx.closePath();
  ctx.fill();

  // --- Subtitle: પ્રેરક : મહંત સ્વામી મહારાજ ---
  ctx.fillStyle = '#472127';
  ctx.font = 'bold 44px "Noto Sans Gujarati", "Nirmala UI", "Kohinoor Gujarati", "Shruti", "Lohit Gujarati", sans-serif';
  ctx.fillText('પ્રેરક : મહંત સ્વામી મહારાજ', cx, 492);

  // --- Red Pill Badge: અક્ષરવાડી ---
  const pillW = 390;
  const pillH = 104;
  const pillX = cx - pillW * 0.5;
  const pillY = 566;
  const pr = pillH * 0.5;

  ctx.save();
  ctx.shadowColor = 'rgba(80, 12, 22, 0.28)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 6;

  ctx.fillStyle = '#b41e2d';
  ctx.beginPath();
  ctx.moveTo(pillX + pr, pillY);
  ctx.lineTo(pillX + pillW - pr, pillY);
  ctx.arc(pillX + pillW - pr, pillY + pr, pr, -Math.PI / 2, Math.PI / 2);
  ctx.lineTo(pillX + pr, pillY + pillH);
  ctx.arc(pillX + pr, pillY + pr, pr, Math.PI / 2, -Math.PI / 2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Crisp subtle inner gold pill rim
  ctx.strokeStyle = 'rgba(255, 224, 160, 0.65)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(pillX + pr, pillY + 7);
  ctx.lineTo(pillX + pillW - pr, pillY + 7);
  ctx.arc(pillX + pillW - pr, pillY + pr, pr - 7, -Math.PI / 2, Math.PI / 2);
  ctx.lineTo(pillX + pr, pillY + pillH - 7);
  ctx.arc(pillX + pr, pillY + pr, pr - 7, Math.PI / 2, -Math.PI / 2);
  ctx.closePath();
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 58px "Noto Sans Gujarati", "Nirmala UI", "Kohinoor Gujarati", "Shruti", "Lohit Gujarati", sans-serif';
  ctx.fillText('અક્ષરવાડી', cx, pillY + pillH * 0.52);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Remaps ShapeGeometry UVs linearly into [0..1] based on bounding box so CanvasTexture aligns perfectly.
 */
function normalizeShapeUVs(geo, width, minY, maxY) {
  const pos = geo.attributes.position;
  const uv = new Float32Array(pos.count * 2);
  const hw = width * 0.5;
  const spanY = maxY - minY;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    uv[i * 2] = (x + hw) / width;
    uv[i * 2 + 1] = (y - minY) / spanY;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

export function createBapsCornerSignboard() {
  const group = new THREE.Group();
  group.name = 'BapsCornerSignboard';

  const boardW = 4.4;
  const botY = 2.05;
  const sideTopY = 4.18;
  const peakY = 5.78;
  const depth = 0.18;

  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: 0x262c34,
    metalness: 0.78,
    roughness: 0.42,
  });
  const concreteMat = new THREE.MeshStandardMaterial({
    color: 0x9b9891,
    roughness: 0.88,
    metalness: 0.02,
  });
  const trimMaroonMat = new THREE.MeshStandardMaterial({
    color: 0x8a1828,
    roughness: 0.36,
    metalness: 0.15,
  });
  const whiteEdgeMat = new THREE.MeshStandardMaterial({
    color: 0xf4f1eb,
    roughness: 0.32,
    metalness: 0.05,
  });

  // Twin sturdy dark steel cylindrical poles (y = 0 .. 4.35m)
  for (const sx of [-1.42, 1.42]) {
    // Low concrete collar footing at ground
    const footing = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.18, 16), concreteMat);
    footing.position.set(sx, 0.09, 0);
    footing.castShadow = true;
    footing.receiveShadow = true;
    group.add(footing);

    // Steel base flange plate
    const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.04, 16), darkSteelMat);
    flange.position.set(sx, 0.19, 0);
    group.add(flange);

    // Main vertical steel pole
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.095, 4.32, 20), darkSteelMat);
    pole.position.set(sx, 2.34, 0);
    pole.castShadow = true;
    pole.receiveShadow = true;
    group.add(pole);

    // Small decorative pole collar just below signboard
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.022, 8, 20), darkSteelMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(sx, botY - 0.06, 0);
    group.add(collar);
  }

  // Horizontal steel support cross-bars tying poles together
  for (const by of [1.94, 2.75, 3.85]) {
    const brace = new THREE.Mesh(new THREE.BoxGeometry(3.04, 0.08, 0.11), darkSteelMat);
    brace.position.set(0, by, 0);
    brace.castShadow = true;
    group.add(brace);
  }

  // Curved-top extruded monument signboard panel
  const shape = createSignboardShape(boardW, botY, sideTopY, peakY);
  const bodyGeo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSegments: 3,
    bevelSize: 0.025,
    bevelThickness: 0.022,
  });
  bodyGeo.translate(0, 0, -depth * 0.5);
  const body = new THREE.Mesh(bodyGeo, whiteEdgeMat);
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Subtle dark-maroon outer rim frame collar hugging the board silhouette
  const rimPts = shape.getPoints(48).map((p) => new THREE.Vector3(p.x, p.y, 0));
  const rimCurve = new THREE.CatmullRomCurve3(rimPts, true);
  const rimMesh = new THREE.Mesh(new THREE.TubeGeometry(rimCurve, 64, 0.042, 8, true), trimMaroonMat);
  rimMesh.castShadow = true;
  group.add(rimMesh);

  // Curved-top front & back face panels with normalized UVs so graphics are crisp & un-mirrored
  const tex = createBapsCornerSignTexture();
  if (tex) {
    // True shape peak from bezierControl calculation
    const faceShape = createSignboardShape(boardW - 0.04, botY + 0.02, sideTopY - 0.01, peakY - 0.02);
    const faceGeo = new THREE.ShapeGeometry(faceShape, 36);
    faceGeo.computeBoundingBox();
    const bb = faceGeo.boundingBox;
    normalizeShapeUVs(faceGeo, bb.max.x - bb.min.x, bb.min.y, bb.max.y);

    const faceMat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.28,
      metalness: 0.04,
      emissive: 0x26201a,
      emissiveIntensity: 0.05,
    });

    const frontFace = new THREE.Mesh(faceGeo, faceMat);
    frontFace.position.z = depth * 0.5 + 0.025;
    group.add(frontFace);

    const backFace = new THREE.Mesh(faceGeo, faceMat);
    backFace.position.z = -(depth * 0.5 + 0.025);
    backFace.rotation.y = Math.PI;
    group.add(backFace);
  }

  return group;
}
