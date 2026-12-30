/**
 * High-Resolution Procedural Geological Rock, Facade, Metal, Paving & Foliage PBR Texture Suite
 * Matched to real photographs of BAPS Shri Swaminarayan Mandir (Aksharwadi), Bhavnagar.
 *
 * Generates seamless tileable CanvasTextures with Sobel tangent-space normalMap,
 * calibrated roughnessMap, and bumpMap:
 *  - sandstoneOchre       : 1024px Rajasthan Bansi Paharpur pink-ochre sandstone (#ce947a) w/ dentil frieze
 *  - sandstonePink        : 1024px terracotta-pink colonnade sandstone (#b56f61) w/ dentil frieze
 *  - sandstoneDark        : 512px deeper dusty rose-brown shadowed carving sandstone
 *  - sandstoneWarm        : 512px lighter sunlit blush-buff sandstone trim
 *  - marble               : 512px creamy white Makrana marble with grey-gold calcite veins
 *  - walkwayPattern       : 1024px cream-tan walkway pavers w/ diamond stone center medallions
 *  - diamondMosaic        : 512px diagonal diamond white china-mosaic w/ terracotta strips
 *  - interlockPaver       : 512px grey interlocking zigzag concrete pavers (parking/rear aprons)
 *  - pavers               : Backwards-compatible alias for walkwayPattern
 *  - lawn                 : 512px multi-scale lush parterre garden grass blades w/ mower stripes
 *  - brushedGold          : 512px micro-brushed directional 24k gold PBR (Nilkanth Varni)
 *  - bark                 : 512px fibrous ringed neem/palm trunk PBR
 *  - apartmentFacadeGrey  : 512px Bhavnagar cool blue-grey residential tower facade
 *  - apartmentFacadePeach : 512px Bhavnagar warm peach-terracotta residential tower facade
 *  - commercialGlass      : 512px modern curtain-wall glass office facade w/ silver mullions
 *  - palmFrondAlpha       : 512px alpha-cutout feathered pinnate palm frond blade
 *  - leafClusterAlpha     : 512px alpha-cutout twig cluster of 16 overlapping ficus/neem leaves
 *
 * Also exports:
 *  - createSkyEquirectangular(mood)
 *  - ensureBoxProjectedUVs(geometry, scale)
 *  - applySandstoneLayering(material)
 */
import * as THREE from 'three';

/* -------------------------------------------------------------------------- */
/*  Seamless Periodic Noise & Sobel Normal/Bump Builders                      */
/* -------------------------------------------------------------------------- */

function hash2D(x, y, seed = 1337) {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function valueNoise(x, y, period, seed) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const x0 = ((xi % period) + period) % period;
  const y0 = ((yi % period) + period) % period;
  const x1 = (x0 + 1) % period;
  const y1 = (y0 + 1) % period;
  const a = hash2D(x0, y0, seed);
  const b = hash2D(x1, y0, seed);
  const c = hash2D(x0, y1, seed);
  const d = hash2D(x1, y1, seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

function fbm(u, v, basePeriod, octaves, seed) {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  for (let o = 0; o < octaves; o++) {
    const p = basePeriod * (1 << o);
    sum += valueNoise(u * p, v * p, p, seed + o * 97) * amp;
    norm += amp;
    amp *= 0.5;
  }
  return sum / norm;
}

/**
 * 3x3 Sobel tangent-space normal map generator (seamless wrap-around).
 */
function heightToNormalCanvas(heightData, size, strength = 2.6) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  const d = img.data;
  const mask = size - 1;
  const isPow2 = (size & mask) === 0;
  const at = isPow2
    ? (x, y) => heightData[((y & mask) * size) + (x & mask)]
    : (x, y) => heightData[(((y + size) % size) * size) + ((x + size) % size)];

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const tl = at(x - 1, y - 1);
      const t = at(x, y - 1);
      const tr = at(x + 1, y - 1);
      const l = at(x - 1, y);
      const r = at(x + 1, y);
      const bl = at(x - 1, y + 1);
      const b = at(x, y + 1);
      const br = at(x + 1, y + 1);

      const dx = ((tr + 2 * r + br) - (tl + 2 * l + bl)) * 0.25 * strength;
      const dy = ((bl + 2 * b + br) - (tl + 2 * t + tr)) * 0.25 * strength;
      const invLen = 1 / Math.sqrt(dx * dx + dy * dy + 1);

      const i = (y * size + x) * 4;
      d[i] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
      d[i + 1] = Math.round((-dy * invLen * 0.5 + 0.5) * 255);
      d[i + 2] = Math.round((invLen * 0.5 + 0.5) * 255);
      d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

/**
 * Grayscale bump map canvas normalized from floating-point height field.
 */
function heightToBumpCanvas(heightData, size) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  const d = img.data;
  for (let i = 0; i < size * size; i++) {
    const v = Math.max(0, Math.min(255, Math.round(heightData[i] * 255)));
    const p = i * 4;
    d[p] = v;
    d[p + 1] = v;
    d[p + 2] = v;
    d[p + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

function wrapTex(canvas, repeatX, repeatY, isColor, anisotropy) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function clampTex(canvas, isColor, anisotropy) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = anisotropy;
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function clampByte(n) {
  return n < 0 ? 0 : (n > 255 ? 255 : Math.round(n));
}

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/* -------------------------------------------------------------------------- */
/*  Geological Sandstone Ashlar PBR Generator (Clean BAPS Carved Stone)       */
/* -------------------------------------------------------------------------- */

function makeSandstoneSet(size = 512, variant = 'ochre', anisotropy = 8) {
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d');
  const cImg = cCtx.createImageData(size, size);

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d');
  const rImg = rCtx.createImageData(size, size);

  const height = new Float32Array(size * size);

  // Calibrated to Rajasthan Bansi Paharpur pink-ochre stone in Aksharwadi Bhavnagar photography
  const palettes = {
    ochre: {
      rgb: [206, 148, 122], seed: 103, rows: 8, cols: 4,
      roughBase: 0.70, normStr: 3.3, bandAmp: 0.115, dentilCount: 32,
      strataTint: [18, 11, 9],
    },
    pink: {
      rgb: [184, 114, 99], seed: 211, rows: 8, cols: 4,
      roughBase: 0.73, normStr: 3.2, bandAmp: 0.105, dentilCount: 32,
      strataTint: [18, 9, 8],
    },
    dark: {
      rgb: [146, 94, 74], seed: 307, rows: 8, cols: 4,
      roughBase: 0.78, normStr: 3.5, bandAmp: 0.095, dentilCount: 24,
      strataTint: [14, 8, 6],
    },
    warm: {
      rgb: [219, 170, 145], seed: 419, rows: 6, cols: 3,
      roughBase: 0.66, normStr: 2.7, bandAmp: 0.080, dentilCount: 24,
      strataTint: [15, 10, 8],
    },
  };
  const cfg = palettes[variant] || palettes.ochre;
  const [br, bg, bb] = cfg.rgb;
  const { rows, cols, seed } = cfg;
  const pxScale = size / 512;

  for (let y = 0; y < size; y++) {
    const v = y / size;
    const row = Math.floor(v * rows);
    const ry = (v * rows) - row;
    const rowShift = (row % 2) * 0.5;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const cu = (u * cols + rowShift) % cols;
      const col = Math.floor(cu);
      const cx = cu - col;

      const blockSeed = (row * 31 + col * 17) & 31;
      const blockTint = (hash2D(col, row, seed + 401) - 0.5) * 18;
      const warmShift = (hash2D(col, row, seed + 613) - 0.5) * 8;

      // Flowing sedimentary rock strata warped by multi-octave fBm
      const warp = fbm(u, v, 4, 3, seed + 19);
      const strata = Math.sin((v * 22 + warp * 2.1) * Math.PI) * 0.5 + 0.5;
      const fine = fbm(u, v, 16, 4, seed + 71 + blockSeed);
      const micro = fbm(u, v, 32, 2, seed + 131);

      // Quartz crystalline sparkle & subtle natural stone pores
      const speck = hash2D(x, y, seed + 911);
      const pit = speck < 0.030 ? (0.030 - speck) * 7.0 : 0.0;
      const quartz = speck > 0.958 ? (speck - 0.958) * 11.0 : 0.0;

      // Crisp beveled ashlar mortar joints with very light hand-chisel wobble
      const edgeWobble = (micro - 0.5) * 0.9 * pxScale;
      const seamY = Math.min(ry, 1 - ry) * (size / rows) + edgeWobble;
      const seamX = Math.min(cx, 1 - cx) * (size / cols) + edgeWobble;
      const seamDist = Math.min(seamY, seamX);
      const mortarWidth = 2.1 * pxScale;
      const bevelWidth = 6.2 * pxScale;
      const isMortar = seamDist < mortarWidth ? Math.max(0, 1.0 - seamDist / mortarWidth) : 0.0;
      const bevel = seamDist < bevelWidth ? smoothstep(mortarWidth * 0.5, bevelWidth, seamDist) : 1.0;

      // Deep crisp carved dentil frieze bands on alternating ashlar courses
      let dentilRelief = 0.0;
      let dentilAO = 1.0;
      if (row % 2 === 1) {
        const dDist = Math.abs(ry - 0.5);
        // Upper and lower fillet molding rails framing the dentil teeth
        const isRail = (dDist > 0.135 && dDist < 0.190);
        const isRecess = (dDist <= 0.135);
        if (isRail) {
          dentilRelief = cfg.bandAmp * 0.72;
          dentilAO = 1.03;
        } else if (isRecess) {
          // Crisp rectangular carved dentil tooth with subtle chamfered side notches
          const teethU = (u * cfg.dentilCount) % 1;
          const toothMask = smoothstep(0.14, 0.22, teethU) * (1.0 - smoothstep(0.78, 0.86, teethU));
          const vertMask = 1.0 - smoothstep(0.085, 0.125, dDist);
          const tooth = toothMask * vertMask;
          // Recessed shadow groove behind teeth
          dentilRelief = -cfg.bandAmp * 0.95 + tooth * (cfg.bandAmp * 1.95);
          // Soft ambient occlusion inside carved frieze pockets (clean, not muddy)
          dentilAO = 0.78 + tooth * 0.28;
        }
      } else {
        // Subtle fine horizontal floral chisel groove on alternate plain courses
        const bandEdge = Math.abs(ry - 0.5);
        if (bandEdge < 0.032) {
          const bead = Math.sin(u * Math.PI * cfg.dentilCount * 2) * 0.5 + 0.5;
          dentilRelief = (bead - 0.45) * cfg.bandAmp * 0.35;
          dentilAO = 0.93 + bead * 0.09;
        }
      }

      // Clean freshly-maintained BAPS stone crevice AO
      const creviceAO = (1.0 - isMortar * 0.36 - (1 - bevel) * 0.10 - pit * 0.20) * dentilAO;

      const h = Math.max(0, Math.min(1,
        (0.58 + fine * 0.20 + strata * 0.11 + micro * 0.05 + dentilRelief - pit * 0.24) * (0.65 + bevel * 0.35) - isMortar * 0.38,
      ));
      height[y * size + x] = h;

      const quartzLift = quartz * 0.24;
      const shade = (0.87 + fine * 0.16 + strata * 0.08 + quartzLift) * creviceAO;
      const creviceDust = Math.max(0.0, 1.0 - creviceAO) * 14.0;
      const idx = (y * size + x) * 4;
      cImg.data[idx] = clampByte((br + blockTint + warmShift + (strata - 0.5) * cfg.strataTint[0]) * shade + quartz * 10);
      cImg.data[idx + 1] = clampByte((bg + blockTint * 0.85 + (strata - 0.5) * cfg.strataTint[1]) * shade + quartz * 8 - creviceDust * 0.35);
      cImg.data[idx + 2] = clampByte((bb + blockTint * 0.72 - warmShift * 0.45 + (strata - 0.5) * cfg.strataTint[2]) * shade + quartz * 6 - creviceDust * 0.45);
      cImg.data[idx + 3] = 255;

      // Calibrated roughness: smooth quartz glints, matte mortar & carved pockets
      const rough = cfg.roughBase
        + (1 - strata) * 0.11
        + isMortar * 0.22
        + pit * 0.18
        + (1 - dentilAO) * 0.24
        + (fine - 0.5) * 0.12
        - quartz * 0.42;
      const rv = clampByte(Math.max(0.18, Math.min(0.98, rough)) * 255);
      rImg.data[idx] = rv;
      rImg.data[idx + 1] = rv;
      rImg.data[idx + 2] = rv;
      rImg.data[idx + 3] = 255;
    }
  }

  cCtx.putImageData(cImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  const nCanvas = heightToNormalCanvas(height, size, cfg.normStr);
  const bCanvas = heightToBumpCanvas(height, size);

  return {
    map: wrapTex(colorCanvas, 2, 2, true, anisotropy),
    roughnessMap: wrapTex(roughCanvas, 2, 2, false, anisotropy),
    normalMap: wrapTex(nCanvas, 2, 2, false, anisotropy),
    bumpMap: wrapTex(bCanvas, 2, 2, false, anisotropy),
  };
}

/* -------------------------------------------------------------------------- */
/*  Creamy White Makrana Marble PBR Generator                                 */
/* -------------------------------------------------------------------------- */

function makeMarbleSet(size = 512, anisotropy = 8) {
  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const cCtx = cCanvas.getContext('2d');
  const cImg = cCtx.createImageData(size, size);

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d');
  const rImg = rCtx.createImageData(size, size);

  const height = new Float32Array(size * size);
  const tiles = 4;

  for (let y = 0; y < size; y++) {
    const v = y / size;
    const ty = (v * tiles) % 1;
    const row = Math.floor(v * tiles);
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const tx = (u * tiles) % 1;
      const col = Math.floor(u * tiles);
      const slabShift = (hash2D(col, row, 293) - 0.5) * 6;

      const n = fbm(u, v, 6, 5, 223);
      const nFine = fbm(u, v, 16, 3, 277);
      const vein = Math.pow(Math.max(0, 1 - Math.abs(Math.sin((u * 2 + v * 3 + n * 3.8) * Math.PI))), 8);
      const goldVein = Math.pow(Math.max(0, 1 - Math.abs(Math.sin((u * 3 - v * 2 + n * 4.4 + nFine * 0.6) * Math.PI))), 14);
      const cloud = (n - 0.5) * 14;

      const distEdge = Math.min(tx, 1 - tx, ty, 1 - ty) * (size / tiles);
      const seam = distEdge < 1.5 ? 1 - distEdge / 1.5 : 0;

      height[y * size + x] = Math.max(0, Math.min(1, 0.80 + nFine * 0.05 - vein * 0.04 - seam * 0.52));

      const i = (y * size + x) * 4;
      const base = 246 + cloud + slabShift - vein * 36 - seam * 46;
      cImg.data[i] = clampByte(base + goldVein * 6);
      cImg.data[i + 1] = clampByte(base - 3 - goldVein * 12);
      cImg.data[i + 2] = clampByte(base - 10 - goldVein * 34);
      cImg.data[i + 3] = 255;

      const rv = clampByte((0.10 + vein * 0.10 + goldVein * 0.08 + nFine * 0.05 + seam * 0.58) * 255);
      rImg.data[i] = rv;
      rImg.data[i + 1] = rv;
      rImg.data[i + 2] = rv;
      rImg.data[i + 3] = 255;
    }
  }
  cCtx.putImageData(cImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  const nCanvas = heightToNormalCanvas(height, size, 1.35);
  const bCanvas = heightToBumpCanvas(height, size);

  return {
    map: wrapTex(cCanvas, 3, 3, true, anisotropy),
    roughnessMap: wrapTex(rCanvas, 3, 3, false, anisotropy),
    normalMap: wrapTex(nCanvas, 3, 3, false, anisotropy),
    bumpMap: wrapTex(bCanvas, 3, 3, false, anisotropy),
  };
}

/* -------------------------------------------------------------------------- */
/*  Cream-Tan Stone Walkway Pavers w/ Diamond Stone Center Medallions         */
/*  Matched to n4s8oo.jpg & d8nja6.jpg central axial courtyard paving         */
/* -------------------------------------------------------------------------- */

function makeWalkwayPatternSet(size = 1024, anisotropy = 8) {
  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const ctx = cCanvas.getContext('2d');

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d');

  const height = new Float32Array(size * size);
  height.fill(0.76);

  // Warm sandy grout base
  ctx.fillStyle = '#9b8670';
  ctx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#dedede';
  rCtx.fillRect(0, 0, size, size);

  const cells = 8;
  const step = size / cells;
  const gap = 3;

  for (let r = 0; r < cells; r++) {
    for (let c = 0; c < cells; c++) {
      const isBorderBand = (r % 4 === 0) || (c % 4 === 0);
      const isCornerAccent = (r % 4 === 0) && (c % 4 === 0);
      const jitter = (hash2D(c, r, 555) - 0.5) * 14;

      let R, G, B, rough;
      if (isCornerAccent) {
        // Warm ochre-terracotta square node at border intersections
        R = 162 + jitter * 0.6;
        G = 116 + jitter * 0.5;
        B = 88 + jitter * 0.4;
        rough = 172;
      } else if (isBorderBand) {
        // Subtle darker warm taupe-tan border band framing light inner field
        R = 188 + jitter * 0.6;
        G = 152 + jitter * 0.55;
        B = 122 + jitter * 0.45;
        rough = 162;
      } else {
        // Clean warm cream-tan Dholpur/Kota sunlit walkway stone
        const alt = (r + c) % 2 === 0;
        R = (alt ? 226 : 217) + jitter * 0.85;
        G = (alt ? 202 : 192) + jitter * 0.8;
        B = (alt ? 173 : 162) + jitter * 0.7;
        rough = alt ? 142 : 150;
      }

      const x0 = c * step + gap;
      const y0 = r * step + gap;
      const sz = step - gap * 2;
      ctx.fillStyle = `rgb(${clampByte(R)},${clampByte(G)},${clampByte(B)})`;
      ctx.fillRect(x0, y0, sz, sz);

      rCtx.fillStyle = `rgb(${rough},${rough},${rough})`;
      rCtx.fillRect(x0, y0, sz, sz);

      // Subtle inner stepped border notch along main grid edge bands
      if (isBorderBand && !isCornerAccent) {
        ctx.fillStyle = 'rgba(232, 214, 190, 0.28)';
        if (r % 4 === 0) {
          ctx.fillRect(x0 + sz * 0.34, y0 + sz * 0.22, sz * 0.32, sz * 0.56);
        } else {
          ctx.fillRect(x0 + sz * 0.22, y0 + sz * 0.34, sz * 0.56, sz * 0.32);
        }
      }
    }
  }

  // Subtle geometric diamond stone center medallions (matching n4s8oo.jpg & d8nja6.jpg)
  const medOffsets = [
    [step * 2.5, step * 2.5],
    [step * 6.5, step * 2.5],
    [step * 2.5, step * 6.5],
    [step * 6.5, step * 6.5],
  ];
  for (const [mx, my] of medOffsets) {
    // Outer soft cream diamond frame
    ctx.save();
    ctx.translate(mx, my);
    ctx.rotate(Math.PI / 4);

    const outer = step * 0.72;
    ctx.strokeStyle = 'rgba(176, 134, 102, 0.52)';
    ctx.lineWidth = 6;
    ctx.strokeRect(-outer / 2, -outer / 2, outer, outer);

    const mid = step * 0.52;
    ctx.fillStyle = 'rgba(240, 224, 200, 0.62)';
    ctx.fillRect(-mid / 2, -mid / 2, mid, mid);
    ctx.strokeStyle = 'rgba(164, 118, 86, 0.45)';
    ctx.lineWidth = 3;
    ctx.strokeRect(-mid / 2, -mid / 2, mid, mid);

    const inner = step * 0.24;
    ctx.fillStyle = 'rgba(196, 152, 118, 0.55)';
    ctx.fillRect(-inner / 2, -inner / 2, inner, inner);
    ctx.restore();

    // Crisp unrotated tiny corner star-square accent
    ctx.save();
    ctx.translate(mx, my);
    const sq = step * 0.36;
    ctx.strokeStyle = 'rgba(244, 232, 212, 0.50)';
    ctx.lineWidth = 3;
    ctx.strokeRect(-sq / 2, -sq / 2, sq, sq);
    ctx.restore();

    // Slightly smoother honed finish on medallion inlay
    rCtx.save();
    rCtx.translate(mx, my);
    rCtx.rotate(Math.PI / 4);
    const rOuter = step * 0.52;
    rCtx.fillStyle = 'rgb(122,122,122)';
    rCtx.fillRect(-rOuter / 2, -rOuter / 2, rOuter, rOuter);
    rCtx.restore();
  }

  // Pixel pass: honed stone grain, subtle bevels, recessed mortar joints & medallion relief
  const img = ctx.getImageData(0, 0, size, size);
  const rImg = rCtx.getImageData(0, 0, size, size);
  for (let y = 0; y < size; y++) {
    const ty = y % step;
    for (let x = 0; x < size; x++) {
      const tx = x % step;
      const edgeDist = Math.min(tx, step - tx, ty, step - ty);
      const isSeam = edgeDist < gap;
      const isBevel = edgeDist < gap + 4;
      const grain = (hash2D(x, y, 777) - 0.5) * 12;
      const macro = (valueNoise((x / size) * 24, (y / size) * 24, 24, 443) - 0.5) * 12;

      // Subtle diamond medallion inlay seam depth
      let medGroove = 0;
      for (let m = 0; m < medOffsets.length; m++) {
        const dx = Math.abs(x - medOffsets[m][0]);
        const dy = Math.abs(y - medOffsets[m][1]);
        const manh = dx + dy;
        if (Math.abs(manh - step * 0.51) < 2.2 || Math.abs(manh - step * 0.37) < 1.8) {
          medGroove = 0.24;
          break;
        }
      }

      const i = (y * size + x) * 4;
      const darken = isSeam ? 38 : (isBevel ? 10 : 0);
      img.data[i] = clampByte(img.data[i] + grain + macro - darken);
      img.data[i + 1] = clampByte(img.data[i + 1] + grain + macro * 0.9 - darken);
      img.data[i + 2] = clampByte(img.data[i + 2] + grain + macro * 0.8 - darken * 0.85);

      const hVal = isSeam
        ? 0.18
        : (isBevel
          ? 0.54 + (edgeDist - gap) * 0.055
          : 0.78 + (grain / 180) + (macro / 160) - medGroove);
      height[y * size + x] = Math.max(0, Math.min(1, hVal));

      if (isSeam) {
        rImg.data[i] = rImg.data[i + 1] = rImg.data[i + 2] = 230;
      } else {
        const rv = clampByte(rImg.data[i] + grain * 0.75 + medGroove * 110);
        rImg.data[i] = rImg.data[i + 1] = rImg.data[i + 2] = rv;
      }
    }
  }
  ctx.putImageData(img, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  return {
    map: wrapTex(cCanvas, 12, 16, true, anisotropy),
    roughnessMap: wrapTex(rCanvas, 12, 16, false, anisotropy),
    normalMap: wrapTex(heightToNormalCanvas(height, size, 2.5), 12, 16, false, anisotropy),
    bumpMap: wrapTex(heightToBumpCanvas(height, size), 12, 16, false, anisotropy),
  };
}

/* -------------------------------------------------------------------------- */
/*  Diagonal Diamond-Grid White China-Mosaic / Terrazzo w/ Terracotta Strips  */
/* -------------------------------------------------------------------------- */

function makeDiamondMosaicSet(size = 512, anisotropy = 8) {
  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const ctx = cCanvas.getContext('2d');
  const cImg = ctx.createImageData(size, size);

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d');
  const rImg = rCtx.createImageData(size, size);

  const height = new Float32Array(size * size);
  const N = 6;

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const da = (u + v) * N;
      const db = (u - v + 4) * N;
      const ia = Math.floor(da);
      const ib = Math.floor(db);
      const fa = da - ia;
      const fb = db - ib;

      const edgeA = Math.min(fa, 1 - fa);
      const edgeB = Math.min(fb, 1 - fb);
      const edgeDist = Math.min(edgeA, edgeB);

      const isBorderStrip = ((ia % 3 === 0) && edgeA < 0.095) || ((ib % 3 === 0) && edgeB < 0.095);
      const isJewel = (Math.min(edgeA, edgeB) < 0.145) && ((ia % 3 === 0) && (ib % 3 === 0));
      const isGrout = edgeDist < 0.018;

      const ha = ((ia % N) + N) % N;
      const hb = ((ib % N) + N) % N;
      const tileTint = (hash2D(ha, hb, 881) - 0.5) * 10;
      const chipHash = hash2D(x >> 1, y >> 1, 947);
      const fine = hash2D(x, y, 619);

      let R, G, B, rough, h;
      if (isGrout) {
        R = 165; G = 158; B = 148;
        rough = 228;
        h = 0.22;
      } else if (isBorderStrip || isJewel) {
        const tChip = chipHash > 0.90 ? 18 : (chipHash < 0.08 ? -16 : 0);
        R = 168 + tileTint * 0.7 + tChip;
        G = 86 + tileTint * 0.4 + tChip * 0.6;
        B = 68 + tileTint * 0.3 + tChip * 0.5;
        rough = 86 + (fine - 0.5) * 20;
        h = 0.76 + (fine - 0.5) * 0.04;
      } else {
        const subEdge = Math.min((fa * 2) % 1, 1 - ((fa * 2) % 1), (fb * 2) % 1, 1 - ((fb * 2) % 1));
        const subSeam = subEdge < 0.018 ? 14 : 0;
        let chipR = 0, chipG = 0, chipB = 0;
        if (chipHash > 0.93) { chipR = -22; chipG = -26; chipB = -30; }
        else if (chipHash < 0.06) { chipR = -8; chipG = -18; chipB = -28; }

        R = 236 + tileTint + chipR - subSeam + (fine - 0.5) * 6;
        G = 231 + tileTint * 0.95 + chipG - subSeam + (fine - 0.5) * 6;
        B = 221 + tileTint * 0.85 + chipB - subSeam + (fine - 0.5) * 6;
        rough = subSeam > 0 ? 195 : (54 + (fine - 0.5) * 18);
        h = subSeam > 0 ? 0.52 : (0.82 + (fine - 0.5) * 0.05);
      }

      const i = (y * size + x) * 4;
      cImg.data[i] = clampByte(R);
      cImg.data[i + 1] = clampByte(G);
      cImg.data[i + 2] = clampByte(B);
      cImg.data[i + 3] = 255;

      const rv = clampByte(rough);
      rImg.data[i] = rv;
      rImg.data[i + 1] = rv;
      rImg.data[i + 2] = rv;
      rImg.data[i + 3] = 255;

      height[y * size + x] = h;
    }
  }
  ctx.putImageData(cImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  return {
    map: wrapTex(cCanvas, 8, 8, true, anisotropy),
    roughnessMap: wrapTex(rCanvas, 8, 8, false, anisotropy),
    normalMap: wrapTex(heightToNormalCanvas(height, size, 2.2), 8, 8, false, anisotropy),
    bumpMap: wrapTex(heightToBumpCanvas(height, size), 8, 8, false, anisotropy),
  };
}

/* -------------------------------------------------------------------------- */
/*  Grey Interlocking Concrete Zigzag Pavers (Parking / Rear Aprons)          */
/* -------------------------------------------------------------------------- */

function makeInterlockPaverSet(size = 512, anisotropy = 8) {
  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const ctx = cCanvas.getContext('2d');
  const cImg = ctx.createImageData(size, size);

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d');
  const rImg = rCtx.createImageData(size, size);

  const height = new Float32Array(size * size);
  const cols = 8;
  const rows = 16;
  const pxScale = size / 1024;

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const zAmp = 0.018;
      const zigV = Math.abs(((u * cols * 2) % 2) - 1) * 2 - 1;
      const rvPos = (v + zigV * zAmp + 1) % 1;

      const row = Math.floor(rvPos * rows);
      const fy = rvPos * rows - row;
      const shiftU = (row % 2) * 0.5;
      const cuPos = (u * cols + shiftU) % cols;
      const col = Math.floor(cuPos);
      const fx = cuPos - col;

      const distY = Math.min(fy, 1 - fy) * (size / rows);
      const distX = Math.min(fx, 1 - fx) * (size / cols);
      const minD = Math.min(distX, distY);

      const jw = 2.6 * pxScale;
      const cw = 6.8 * pxScale;
      const isJoint = minD < jw;
      const isChamfer = !isJoint && minD < cw;

      const hBlock = hash2D(col, row, 1201);
      const tint = (hBlock - 0.5) * 28;
      const warmTint = hash2D(col, row, 1453) > 0.78 ? 8 : 0;
      const agg = (hash2D(x, y, 1607) - 0.5) * 18;
      const wear = (valueNoise(u * 12, v * 12, 12, 1721) - 0.5) * 12;

      let R, G, B, rough, h;
      if (isJoint) {
        R = 82 + agg * 0.5;
        G = 80 + agg * 0.5;
        B = 74 + agg * 0.4;
        rough = 242;
        h = 0.14;
      } else {
        const bevelDark = isChamfer ? (1 - (minD - jw) / (cw - jw)) * 26 : 0;
        R = 136 + tint + warmTint + agg + wear - bevelDark;
        G = 138 + tint + warmTint * 0.5 + agg + wear - bevelDark;
        B = 140 + tint - warmTint * 0.3 + agg + wear - bevelDark;
        rough = 204 + (agg * 0.7) + (isChamfer ? 22 : 0);
        h = isChamfer ? 0.44 + ((minD - jw) / (cw - jw)) * 0.34 : 0.78 + (agg / 160);
      }

      const i = (y * size + x) * 4;
      cImg.data[i] = clampByte(R);
      cImg.data[i + 1] = clampByte(G);
      cImg.data[i + 2] = clampByte(B);
      cImg.data[i + 3] = 255;

      const rv = clampByte(rough);
      rImg.data[i] = rv;
      rImg.data[i + 1] = rv;
      rImg.data[i + 2] = rv;
      rImg.data[i + 3] = 255;

      height[y * size + x] = Math.max(0, Math.min(1, h));
    }
  }
  ctx.putImageData(cImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  return {
    map: wrapTex(cCanvas, 14, 14, true, anisotropy),
    roughnessMap: wrapTex(rCanvas, 14, 14, false, anisotropy),
    normalMap: wrapTex(heightToNormalCanvas(height, size, 3.0), 14, 14, false, anisotropy),
    bumpMap: wrapTex(heightToBumpCanvas(height, size), 14, 14, false, anisotropy),
  };
}

/* -------------------------------------------------------------------------- */
/*  Lush Multi-Scale Parterre Garden Grass PBR Generator                      */
/* -------------------------------------------------------------------------- */

function makeLawnSet(size = 512, anisotropy = 8) {
  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const ctx = cCanvas.getContext('2d');
  const img = ctx.createImageData(size, size);

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d');
  const rImg = rCtx.createImageData(size, size);

  const height = new Float32Array(size * size);

  // Base soil-turf mottling + multi-tone manicured mower striping
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const macro = fbm(u, v, 6, 4, 307);
      const clump = fbm(u, v, 20, 3, 521);
      const micro = hash2D(x, y, 809);
      const stripe = Math.sin(u * Math.PI * 8) * 0.055;
      const i = (y * size + x) * 4;
      img.data[i] = clampByte((52 + macro * 30 + clump * 16 + micro * 12) * (1 + stripe));
      img.data[i + 1] = clampByte((108 + macro * 42 + clump * 22 + micro * 16) * (1 + stripe));
      img.data[i + 2] = clampByte((36 + macro * 16 + clump * 8 + micro * 8) * (1 + stripe * 0.6));
      img.data[i + 3] = 255;

      const rv = clampByte((0.86 + (1 - clump) * 0.09 - micro * 0.06) * 255);
      rImg.data[i] = rv;
      rImg.data[i + 1] = rv;
      rImg.data[i + 2] = rv;
      rImg.data[i + 3] = 255;

      height[y * size + x] = Math.max(0, Math.min(1, 0.25 + clump * 0.26 + micro * 0.14));
    }
  }
  ctx.putImageData(img, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  // Layer crisp multi-scale grass blades seamlessly (wrapping across edges)
  const bladeCanvas = document.createElement('canvas');
  bladeCanvas.width = size;
  bladeCanvas.height = size;
  const bCtx = bladeCanvas.getContext('2d');
  bCtx.fillStyle = '#555555';
  bCtx.fillRect(0, 0, size, size);

  const bladeCount = 2800;
  for (let b = 0; b < bladeCount; b++) {
    const bx = hash2D(b, 1, 919) * size;
    const by = hash2D(b, 2, 919) * size;
    const angle = hash2D(b, 3, 919) * Math.PI * 2;
    const len = 4 + hash2D(b, 4, 919) * 10;
    const curve = (hash2D(b, 5, 919) - 0.5) * 4;
    const tone = hash2D(b, 6, 919);
    const width = 0.8 + hash2D(b, 7, 919) * 1.1;

    const ex = Math.cos(angle) * len;
    const ey = Math.sin(angle) * len;
    const cxOff = ex * 0.5 - Math.sin(angle) * curve;
    const cyOff = ey * 0.5 + Math.cos(angle) * curve;

    const rCol = clampByte(58 + tone * 58);
    const gCol = clampByte(118 + tone * 68);
    const bCol = clampByte(36 + tone * 30);
    const hVal = clampByte(130 + tone * 120);
    const rVal = clampByte(208 - tone * 46);

    // Draw wrapped copies when near borders for seamless tiling
    for (const ox of [-size, 0, size]) {
      const px = bx + ox;
      if (px < -18 || px > size + 18) continue;
      for (const oy of [-size, 0, size]) {
        const py = by + oy;
        if (py < -18 || py > size + 18) continue;

        ctx.strokeStyle = `rgba(${rCol},${gCol},${bCol},0.72)`;
        ctx.lineWidth = width;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.quadraticCurveTo(px + cxOff, py + cyOff, px + ex, py + ey);
        ctx.stroke();

        bCtx.strokeStyle = `rgb(${hVal},${hVal},${hVal})`;
        bCtx.lineWidth = width + 0.3;
        bCtx.beginPath();
        bCtx.moveTo(px, py);
        bCtx.quadraticCurveTo(px + cxOff, py + cyOff, px + ex, py + ey);
        bCtx.stroke();

        rCtx.strokeStyle = `rgba(${rVal},${rVal},${rVal},0.55)`;
        rCtx.lineWidth = width;
        rCtx.beginPath();
        rCtx.moveTo(px, py);
        rCtx.quadraticCurveTo(px + cxOff, py + cyOff, px + ex, py + ey);
        rCtx.stroke();
      }
    }
  }

  // Merge crisp blade relief back into floating-point height field for Sobel normalMap
  const bImg = bCtx.getImageData(0, 0, size, size).data;
  for (let i = 0; i < size * size; i++) {
    const bh = bImg[i * 4] / 255;
    height[i] = Math.max(0, Math.min(1, height[i] * 0.45 + bh * 0.55));
  }

  return {
    map: wrapTex(cCanvas, 12, 12, true, anisotropy),
    roughnessMap: wrapTex(rCanvas, 12, 12, false, anisotropy),
    normalMap: wrapTex(heightToNormalCanvas(height, size, 2.5), 12, 12, false, anisotropy),
    bumpMap: wrapTex(heightToBumpCanvas(height, size), 12, 12, false, anisotropy),
  };
}

/* -------------------------------------------------------------------------- */
/*  Micro-Brushed 24k Gold PBR (Nilkanth Varni Murti)                         */
/* -------------------------------------------------------------------------- */

function makeBrushedGoldSet(size = 512, anisotropy = 8) {
  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const cCtx = cCanvas.getContext('2d');
  const cImg = cCtx.createImageData(size, size);

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d');
  const rImg = rCtx.createImageData(size, size);

  const height = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    const rowStreak = (hash2D(0, y, 2203) - 0.5) * 0.35;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      // Stretched horizontal directional micro-brushing
      const streak = valueNoise(u * 4, v * 128, 128, 2207) * 0.5
        + valueNoise(u * 8, v * 256, 256, 2213) * 0.35
        + (hash2D(x >> 2, y, 2221) - 0.5) * 0.15;
      const micro = fbm(u, v, 8, 3, 2237);
      const h = Math.max(0, Math.min(1, 0.5 + (streak - 0.45) * 0.38 + rowStreak * 0.25 + (micro - 0.5) * 0.12));
      height[y * size + x] = h;

      // Gleaming warm temple gold (#dfB243 -> #f2cc64)
      const glint = (h - 0.5) * 26;
      const i = (y * size + x) * 4;
      cImg.data[i] = clampByte(226 + glint);
      cImg.data[i + 1] = clampByte(181 + glint * 0.92);
      cImg.data[i + 2] = clampByte(72 + glint * 0.55);
      cImg.data[i + 3] = 255;

      // Satin-mirror gold roughness calibrated for sunlit outdoor shimmer (0.14..0.32)
      const rv = clampByte((0.20 + (0.5 - h) * 0.18 + (1 - micro) * 0.05) * 255);
      rImg.data[i] = rv;
      rImg.data[i + 1] = rv;
      rImg.data[i + 2] = rv;
      rImg.data[i + 3] = 255;
    }
  }
  cCtx.putImageData(cImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  return {
    map: wrapTex(cCanvas, 2, 2, true, anisotropy),
    roughnessMap: wrapTex(rCanvas, 2, 2, false, anisotropy),
    normalMap: wrapTex(heightToNormalCanvas(height, size, 1.15), 2, 2, false, anisotropy),
    bumpMap: wrapTex(heightToBumpCanvas(height, size), 2, 2, false, anisotropy),
  };
}

/* -------------------------------------------------------------------------- */
/*  Fibrous Ringed Neem / Palm Bark PBR                                       */
/* -------------------------------------------------------------------------- */

function makeBarkSet(size = 512, anisotropy = 8) {
  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const cCtx = cCanvas.getContext('2d');
  const cImg = cCtx.createImageData(size, size);

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d');
  const rImg = rCtx.createImageData(size, size);

  const height = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      // Vertical fibrous bark ridges
      const warp = fbm(u, v, 4, 3, 3001) * 0.18;
      const fiber = fbm((u + warp) % 1, v * 0.5, 16, 4, 3019);
      const deepFurrow = Math.pow(Math.max(0, 1 - Math.abs(Math.sin(((u * 14) + warp * 8) * Math.PI))), 4);

      // Horizontal annular leaf-scar rings characteristic of royal palms
      const ringWave = Math.sin((v * 18 + fbm(u, v, 4, 2, 3037) * 0.9) * Math.PI * 2);
      const ringRidge = smoothstep(0.55, 0.95, ringWave);
      const ringCrease = smoothstep(0.45, 0.15, ringWave) * (ringWave > 0 ? 1 : 0);

      const grain = (hash2D(x, y, 3049) - 0.5) * 0.08;
      const h = Math.max(0, Math.min(1,
        0.52 + fiber * 0.24 - deepFurrow * 0.28 + ringRidge * 0.20 - ringCrease * 0.14 + grain,
      ));
      height[y * size + x] = h;

      // Natural Bhavnagar palm/neem warm grey-brown bark
      const shade = 0.62 + h * 0.56 - deepFurrow * 0.18;
      const ringGrey = ringRidge * 18;
      const i = (y * size + x) * 4;
      cImg.data[i] = clampByte((118 + ringGrey) * shade);
      cImg.data[i + 1] = clampByte((98 + ringGrey * 0.95) * shade);
      cImg.data[i + 2] = clampByte((79 + ringGrey * 0.90) * shade);
      cImg.data[i + 3] = 255;

      const rv = clampByte((0.82 + deepFurrow * 0.12 - ringRidge * 0.08 + grain * 0.4) * 255);
      rImg.data[i] = rv;
      rImg.data[i + 1] = rv;
      rImg.data[i + 2] = rv;
      rImg.data[i + 3] = 255;
    }
  }
  cCtx.putImageData(cImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  return {
    map: wrapTex(cCanvas, 1, 3, true, anisotropy),
    roughnessMap: wrapTex(rCanvas, 1, 3, false, anisotropy),
    normalMap: wrapTex(heightToNormalCanvas(height, size, 3.4), 1, 3, false, anisotropy),
    bumpMap: wrapTex(heightToBumpCanvas(height, size), 1, 3, false, anisotropy),
  };
}

/* -------------------------------------------------------------------------- */
/*  Bhavnagar Residential Apartment Tower Facades (Grey & Peach, n4s8oo.jpg)  */
/* -------------------------------------------------------------------------- */

function makeApartmentFacadeSet(size = 512, variant = 'grey', anisotropy = 8) {
  const isPeach = variant === 'peach';
  const baseRGB = isPeach ? [210, 165, 134] : [152, 164, 176];
  const trimRGB = isPeach ? [232, 206, 186] : [192, 200, 208];
  const shadowRGB = isPeach ? [146, 108, 84] : [102, 112, 122];
  const seed = isPeach ? 4211 : 4111;

  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const ctx = cCanvas.getContext('2d');

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d');

  const hCanvas = document.createElement('canvas');
  hCanvas.width = size;
  hCanvas.height = size;
  const hCtx = hCanvas.getContext('2d');

  // Stucco wall base
  ctx.fillStyle = `rgb(${baseRGB[0]},${baseRGB[1]},${baseRGB[2]})`;
  ctx.fillRect(0, 0, size, size);
  rCtx.fillStyle = 'rgb(218,218,218)';
  rCtx.fillRect(0, 0, size, size);
  hCtx.fillStyle = 'rgb(175,175,175)';
  hCtx.fillRect(0, 0, size, size);

  const floors = 8;
  const bays = 6;
  const fh = size / floors;
  const bw = size / bays;

  // Vertical stairwell recess column at bay index 2
  const stairX = 2 * bw;
  ctx.fillStyle = `rgb(${shadowRGB[0]},${shadowRGB[1]},${shadowRGB[2]})`;
  ctx.fillRect(stairX + bw * 0.12, 0, bw * 0.76, size);
  hCtx.fillStyle = 'rgb(122,122,122)';
  hCtx.fillRect(stairX + bw * 0.12, 0, bw * 0.76, size);

  // Subtle vertical architectural pilasters/seams
  for (let b = 0; b <= bays; b++) {
    const px = b * bw;
    ctx.fillStyle = 'rgba(70,76,84,0.22)';
    ctx.fillRect(px - 2, 0, 4, size);
    ctx.fillStyle = `rgba(${trimRGB[0]},${trimRGB[1]},${trimRGB[2]},0.35)`;
    ctx.fillRect(px + 2, 0, 2, size);
  }

  for (let f = 0; f < floors; f++) {
    const fy = f * fh;

    // Horizontal concrete slab / floor cornice ledge
    ctx.fillStyle = `rgb(${trimRGB[0]},${trimRGB[1]},${trimRGB[2]})`;
    ctx.fillRect(0, fy, size, fh * 0.12);
    ctx.fillStyle = 'rgba(55,60,68,0.26)';
    ctx.fillRect(0, fy + fh * 0.12, size, fh * 0.06);
    hCtx.fillStyle = 'rgb(225,225,225)';
    hCtx.fillRect(0, fy, size, fh * 0.12);
    hCtx.fillStyle = 'rgb(120,120,120)';
    hCtx.fillRect(0, fy + fh * 0.12, size, fh * 0.05);

    for (let b = 0; b < bays; b++) {
      const bx = b * bw;
      if (b === 2) {
        // Tall frosted stairwell slit window
        const wx = bx + bw * 0.34;
        const wy = fy + fh * 0.24;
        const ww = bw * 0.32;
        const wh = fh * 0.56;
        ctx.fillStyle = 'rgb(46,56,68)';
        ctx.fillRect(wx, wy, ww, wh);
        ctx.fillStyle = 'rgba(155,178,196,0.32)';
        ctx.fillRect(wx + 2, wy + 2, ww - 4, wh * 0.45);
        rCtx.fillStyle = 'rgb(88,88,88)';
        rCtx.fillRect(wx, wy, ww, wh);
        hCtx.fillStyle = 'rgb(82,82,82)';
        hCtx.fillRect(wx, wy, ww, wh);
        continue;
      }

      // Alternating window vs recessed balcony bay matching Bhavnagar apartments
      const isBalcony = (b === 1 || b === 4);
      const wx = bx + bw * 0.16;
      const wy = fy + fh * 0.27;
      const ww = bw * 0.68;
      const wh = fh * 0.48;

      if (isBalcony) {
        // Deep shaded balcony cavity
        ctx.fillStyle = 'rgb(52,58,66)';
        ctx.fillRect(bx + bw * 0.08, fy + fh * 0.18, bw * 0.84, fh * 0.66);
        hCtx.fillStyle = 'rgb(70,70,70)';
        hCtx.fillRect(bx + bw * 0.08, fy + fh * 0.18, bw * 0.84, fh * 0.66);

        // Inner balcony sliding door glass
        const lit = hash2D(b, f, seed + 17) > 0.72;
        ctx.fillStyle = lit ? 'rgb(84,78,66)' : 'rgb(30,38,48)';
        ctx.fillRect(bx + bw * 0.22, fy + fh * 0.26, bw * 0.56, fh * 0.44);
        rCtx.fillStyle = 'rgb(62,62,62)';
        rCtx.fillRect(bx + bw * 0.22, fy + fh * 0.26, bw * 0.56, fh * 0.44);

        // Projecting lower balcony parapet railing & concrete slab edge
        ctx.fillStyle = `rgb(${trimRGB[0]},${trimRGB[1]},${trimRGB[2]})`;
        ctx.fillRect(bx + bw * 0.05, fy + fh * 0.66, bw * 0.90, fh * 0.20);
        ctx.fillStyle = 'rgba(42,46,52,0.45)';
        ctx.fillRect(bx + bw * 0.08, fy + fh * 0.62, bw * 0.84, fh * 0.05);
        hCtx.fillStyle = 'rgb(245,245,245)';
        hCtx.fillRect(bx + bw * 0.05, fy + fh * 0.66, bw * 0.90, fh * 0.20);
      } else {
        // Recessed apartment window w/ off-white outer frame & vertical mullion
        ctx.fillStyle = `rgb(${trimRGB[0]},${trimRGB[1]},${trimRGB[2]})`;
        ctx.fillRect(wx - 2, wy - 2, ww + 4, wh + 4);
        const lit = hash2D(b, f, seed + 31);
        if (lit > 0.84) {
          ctx.fillStyle = 'rgb(108,96,78)';
        } else if (lit > 0.45) {
          ctx.fillStyle = 'rgb(32,42,54)';
        } else {
          ctx.fillStyle = 'rgb(44,54,66)';
        }
        ctx.fillRect(wx, wy, ww, wh);
        // Subtle sky tint reflection on upper pane
        ctx.fillStyle = 'rgba(130,160,190,0.22)';
        ctx.fillRect(wx + 2, wy + 2, ww - 4, wh * 0.35);
        // Center mullion
        ctx.fillStyle = `rgb(${trimRGB[0]},${trimRGB[1]},${trimRGB[2]})`;
        ctx.fillRect(wx + ww * 0.48, wy, 2, wh);
        // Sun-shade chajja / sill
        ctx.fillStyle = `rgb(${shadowRGB[0]},${shadowRGB[1]},${shadowRGB[2]})`;
        ctx.fillRect(wx - 3, wy - 5, ww + 6, 4);

        rCtx.fillStyle = 'rgb(48,48,48)';
        rCtx.fillRect(wx, wy, ww, wh);
        hCtx.fillStyle = 'rgb(72,72,72)';
        hCtx.fillRect(wx, wy, ww, wh);
        hCtx.fillStyle = 'rgb(235,235,235)';
        hCtx.fillRect(wx - 3, wy - 5, ww + 6, 4);

        // Occasional compact exterior AC condenser ledge box beside window
        if (hash2D(b, f, seed + 79) > 0.56) {
          const acX = wx + ww - 14;
          const acY = wy + wh + 3;
          ctx.fillStyle = 'rgb(206,204,198)';
          ctx.fillRect(acX, acY, 13, 9);
          ctx.fillStyle = 'rgb(62,66,70)';
          ctx.fillRect(acX + 2, acY + 2, 6, 5);
          hCtx.fillStyle = 'rgb(248,248,248)';
          hCtx.fillRect(acX, acY, 13, 9);
        }
      }
    }
  }

  // Pixel pass: subtle stucco grain & weathering micro-variation
  const cImg = ctx.getImageData(0, 0, size, size);
  const hImg = hCtx.getImageData(0, 0, size, size);
  const height = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const stucco = (hash2D(x, y, seed + 503) - 0.5) * 10;
      const patch = (fbm(u, v, 6, 3, seed + 617) - 0.5) * 14;
      const i = (y * size + x) * 4;
      cImg.data[i] = clampByte(cImg.data[i] + stucco * 0.65 + patch);
      cImg.data[i + 1] = clampByte(cImg.data[i + 1] + stucco * 0.65 + patch * 0.95);
      cImg.data[i + 2] = clampByte(cImg.data[i + 2] + stucco * 0.65 + patch * 0.9);

      height[y * size + x] = Math.max(0, Math.min(1, hImg.data[i] / 255 + (stucco / 255) * 0.6));
    }
  }
  ctx.putImageData(cImg, 0, 0);

  return {
    map: wrapTex(cCanvas, 1, 1, true, anisotropy),
    roughnessMap: wrapTex(rCanvas, 1, 1, false, anisotropy),
    normalMap: wrapTex(heightToNormalCanvas(height, size, 2.2), 1, 1, false, anisotropy),
    bumpMap: wrapTex(heightToBumpCanvas(height, size), 1, 1, false, anisotropy),
  };
}

/* -------------------------------------------------------------------------- */
/*  Modern Curtain-Wall Commercial Glass Office Facade (pt4ktx.jpg)           */
/* -------------------------------------------------------------------------- */

function makeCommercialGlassSet(size = 512, anisotropy = 8) {
  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const ctx = cCanvas.getContext('2d');

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d');

  const height = new Float32Array(size * size);
  height.fill(0.45);

  const cols = 6;
  const rows = 8;
  const cw = size / cols;
  const rh = size / rows;

  // Crisp sky-reflection subtle vertical gradient across glass facade
  const skyGrad = ctx.createLinearGradient(0, 0, 0, size);
  skyGrad.addColorStop(0.0, '#3a576d');
  skyGrad.addColorStop(0.5, '#263a49');
  skyGrad.addColorStop(1.0, '#1c2b36');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, size, size);

  // Glossy glass base roughness
  rCtx.fillStyle = 'rgb(28,28,28)';
  rCtx.fillRect(0, 0, size, size);

  for (let r = 0; r < rows; r++) {
    const y0 = r * rh;
    for (let c = 0; c < cols; c++) {
      const x0 = c * cw;
      const paneRand = hash2D(c, r, 5107);
      const paneTint = (paneRand - 0.5) * 20;

      // Reflective curtain-wall pane w/ subtle diagonal sky sheen
      const g = ctx.createLinearGradient(x0, y0, x0 + cw, y0 + rh);
      const topR = clampByte(56 + paneTint);
      const topG = clampByte(88 + paneTint * 1.1);
      const topB = clampByte(112 + paneTint * 1.25);
      const botR = clampByte(24 + paneTint * 0.6);
      const botG = clampByte(39 + paneTint * 0.7);
      const botB = clampByte(52 + paneTint * 0.8);
      g.addColorStop(0, `rgb(${topR},${topG},${topB})`);
      g.addColorStop(0.55, `rgb(${botR},${botG},${botB})`);
      g.addColorStop(1, `rgb(${clampByte(botR + 12)},${clampByte(botG + 18)},${clampByte(botB + 22)})`);
      ctx.fillStyle = g;
      ctx.fillRect(x0 + 3, y0 + 3, cw - 6, rh - 14);

      // Subtle interior horizontal blind / office ceiling strip on select panes
      if (paneRand > 0.62) {
        ctx.fillStyle = 'rgba(182, 200, 214, 0.20)';
        ctx.fillRect(x0 + 5, y0 + 5, cw - 10, rh * 0.24);
      }

      // Slightly darker opaque floor spandrel glass band
      ctx.fillStyle = `rgb(${clampByte(198 + paneTint * 0.4)},${clampByte(206 + paneTint * 0.4)},${clampByte(212 + paneTint * 0.4)})`;
      ctx.fillRect(x0, y0 + rh - 12, cw, 12);
      ctx.fillStyle = 'rgb(44,58,70)';
      ctx.fillRect(x0 + 2, y0 + rh - 10, cw - 4, 8);

      // Satin roughness on spandrel frame
      rCtx.fillStyle = 'rgb(96,96,96)';
      rCtx.fillRect(x0, y0 + rh - 12, cw, 12);
      const glassR = clampByte(22 + paneRand * 18);
      rCtx.fillStyle = `rgb(${glassR},${glassR},${glassR})`;
      rCtx.fillRect(x0 + 3, y0 + 3, cw - 6, rh - 15);
    }
  }

  // Crisp silver-white vertical & horizontal aluminum mullions
  ctx.fillStyle = '#dde3e8';
  rCtx.fillStyle = 'rgb(92,92,92)';
  for (let c = 0; c <= cols; c++) {
    const mx = Math.round(c * cw) - 2;
    ctx.fillRect(mx, 0, 4, size);
    rCtx.fillRect(mx, 0, 4, size);
  }
  for (let r = 0; r <= rows; r++) {
    const my = Math.round(r * rh) - 2;
    ctx.fillRect(0, my, size, 4);
    rCtx.fillRect(0, my, size, 4);
  }

  // Height field for sharp mullion & spandrel bevel normals
  for (let y = 0; y < size; y++) {
    const ry = y % rh;
    for (let x = 0; x < size; x++) {
      const rx = x % cw;
      const isVertMul = rx < 3 || rx > cw - 3;
      const isHorzMul = ry < 3 || ry > rh - 3;
      const isSpandrel = ry > rh - 12;
      height[y * size + x] = (isVertMul || isHorzMul) ? 0.90 : (isSpandrel ? 0.72 : 0.42);
    }
  }

  return {
    map: wrapTex(cCanvas, 1, 1, true, anisotropy),
    roughnessMap: wrapTex(rCanvas, 1, 1, false, anisotropy),
    normalMap: wrapTex(heightToNormalCanvas(height, size, 2.0), 1, 1, false, anisotropy),
    bumpMap: wrapTex(heightToBumpCanvas(height, size), 1, 1, false, anisotropy),
  };
}

/* -------------------------------------------------------------------------- */
/*  Alpha-Cutout Feathered Pinnate Palm Frond Texture                         */
/*  UV convention: base stem at bottom (y=size, v=0), tip at top (y=0, v=1)   */
/* -------------------------------------------------------------------------- */

function makePalmFrondAlphaSet(size = 512, anisotropy = 8) {
  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const ctx = cCanvas.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d');
  rCtx.fillStyle = 'rgb(165,165,165)';
  rCtx.fillRect(0, 0, size, size);

  const hCanvas = document.createElement('canvas');
  hCanvas.width = size;
  hCanvas.height = size;
  const hCtx = hCanvas.getContext('2d');
  hCtx.fillStyle = 'rgb(110,110,110)';
  hCtx.fillRect(0, 0, size, size);

  const cx = size * 0.5;
  const baseY = size * 0.97;
  const tipY = size * 0.03;
  const spanY = baseY - tipY;

  // Draw 28 pairs of slender tapered pinnate leaflets along central rachis
  const pairs = 28;
  for (let i = 0; i < pairs; i++) {
    const t = i / (pairs - 1); // 0 = base, 1 = tip
    const py = baseY - t * spanY * 0.94 - spanY * 0.04;

    // Natural diamond-lanceolate palm frond envelope
    const env = Math.sin(Math.pow(t, 0.72) * Math.PI);
    const leafLen = size * (0.10 + env * 0.37) * (1.0 - t * 0.14);
    const leafW = (5.2 + env * 5.8) * (1.0 - t * 0.42);

    for (const side of [-1, 1]) {
      const jitter = (hash2D(i, side + 2, 6113) - 0.5) * 0.09;
      // Leaflets angle forward toward tip, more sweep near apex
      const angle = side * (1.12 - t * 0.58 + jitter);
      const len = leafLen * (0.90 + hash2D(i, side + 5, 6121) * 0.18);

      const ex = cx + Math.sin(angle) * len;
      const ey = py - Math.cos(angle) * len;
      const midX = cx + Math.sin(angle * 0.92) * len * 0.52;
      const midY = py - Math.cos(angle * 0.92) * len * 0.52;
      const perpX = Math.cos(angle);
      const perpY = Math.sin(angle);

      // Warm-to-deep sunlit palm green gradient from base rachis to leaflet tip
      const lg = ctx.createLinearGradient(cx, py, ex, ey);
      const baseR = clampByte(48 + t * 24 + (hash2D(i, side + 8, 6131) - 0.5) * 14);
      const baseG = clampByte(102 + t * 34 + (hash2D(i, side + 8, 6131) - 0.5) * 14);
      const baseB = clampByte(32 + t * 14);
      const tipR = clampByte(116 + t * 32);
      const tipG = clampByte(162 + t * 28);
      const tipB = clampByte(48 + t * 14);
      lg.addColorStop(0.0, `rgb(${baseR},${baseG},${baseB})`);
      lg.addColorStop(0.65, `rgb(${Math.round((baseR + tipR) * 0.5)},${Math.round((baseG + tipG) * 0.5)},${Math.round((baseB + tipB) * 0.5)})`);
      lg.addColorStop(1.0, `rgb(${tipR},${tipG},${tipB})`);

      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.moveTo(cx + side * 2, py + leafW * 0.25);
      ctx.quadraticCurveTo(midX + perpX * leafW * 0.65, midY + perpY * leafW * 0.65, ex, ey);
      ctx.quadraticCurveTo(midX - perpX * leafW * 0.45, midY - perpY * leafW * 0.45, cx + side * 2, py - leafW * 0.35);
      ctx.closePath();
      ctx.fill();

      // Subtle central leaflet vein highlight
      ctx.strokeStyle = 'rgba(176, 206, 98, 0.45)';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(cx + side * 2, py);
      ctx.quadraticCurveTo(midX, midY, ex, ey);
      ctx.stroke();

      // Height & roughness imprint for leaflet ridge
      hCtx.fillStyle = 'rgb(195,195,195)';
      hCtx.beginPath();
      hCtx.moveTo(cx + side * 2, py + leafW * 0.22);
      hCtx.quadraticCurveTo(midX + perpX * leafW * 0.55, midY + perpY * leafW * 0.55, ex, ey);
      hCtx.quadraticCurveTo(midX - perpX * leafW * 0.40, midY - perpY * leafW * 0.40, cx + side * 2, py - leafW * 0.30);
      hCtx.closePath();
      hCtx.fill();

      rCtx.strokeStyle = 'rgb(120,120,120)';
      rCtx.lineWidth = 1.6;
      rCtx.beginPath();
      rCtx.moveTo(cx + side * 2, py);
      rCtx.quadraticCurveTo(midX, midY, ex, ey);
      rCtx.stroke();
    }
  }

  // Tapered central woody-olive rachis stem
  const stemGrad = ctx.createLinearGradient(cx, baseY, cx, tipY);
  stemGrad.addColorStop(0.0, '#72783e');
  stemGrad.addColorStop(0.55, '#6d8a3c');
  stemGrad.addColorStop(1.0, '#96b44a');
  ctx.fillStyle = stemGrad;
  ctx.beginPath();
  ctx.moveTo(cx - 8, baseY);
  ctx.lineTo(cx + 8, baseY);
  ctx.lineTo(cx + 1.5, tipY);
  ctx.lineTo(cx - 1.5, tipY);
  ctx.closePath();
  ctx.fill();

  hCtx.fillStyle = 'rgb(242,242,242)';
  hCtx.beginPath();
  hCtx.moveTo(cx - 7, baseY);
  hCtx.lineTo(cx + 7, baseY);
  hCtx.lineTo(cx + 1.5, tipY);
  hCtx.lineTo(cx - 1.5, tipY);
  hCtx.closePath();
  hCtx.fill();

  const hData = hCtx.getImageData(0, 0, size, size).data;
  const height = new Float32Array(size * size);
  for (let i = 0; i < size * size; i++) height[i] = hData[i * 4] / 255;

  return {
    map: clampTex(cCanvas, true, anisotropy),
    roughnessMap: clampTex(rCanvas, false, anisotropy),
    normalMap: clampTex(heightToNormalCanvas(height, size, 2.1), false, anisotropy),
    bumpMap: clampTex(heightToBumpCanvas(height, size), false, anisotropy),
  };
}

/* -------------------------------------------------------------------------- */
/*  Alpha-Cutout Organic Twig Cluster (16 Overlapping Ficus / Neem Leaves)    */
/*  Kept bright/neutral-green so InstancedMesh.setColorAt() tints cleanly!    */
/* -------------------------------------------------------------------------- */

function makeLeafClusterAlphaSet(size = 512, anisotropy = 8) {
  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const ctx = cCanvas.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d');
  rCtx.fillStyle = 'rgb(155,155,155)';
  rCtx.fillRect(0, 0, size, size);

  const hCanvas = document.createElement('canvas');
  hCanvas.width = size;
  hCanvas.height = size;
  const hCtx = hCanvas.getContext('2d');
  hCtx.fillStyle = 'rgb(96,96,96)';
  hCtx.fillRect(0, 0, size, size);

  const cx = size * 0.5;
  const cy = size * 0.52;

  // Fine dark woody branching twigs radiating from base-center
  const twigs = [
    [cx, size * 0.86, cx, cy * 0.90, 5.5],
    [cx, size * 0.68, cx - size * 0.24, cy * 0.78, 3.2],
    [cx, size * 0.66, cx + size * 0.25, cy * 0.80, 3.2],
    [cx, size * 0.50, cx - size * 0.20, size * 0.26, 2.5],
    [cx, size * 0.50, cx + size * 0.22, size * 0.28, 2.5],
  ];
  ctx.strokeStyle = '#5e4c36';
  ctx.lineCap = 'round';
  for (const [x1, y1, x2, y2, lw] of twigs) {
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  // 16 overlapping oval/acuminate ficus/neem leaves arranged organically
  const leafSpecs = [
    // [xNorm, yNorm, angleRad, lenPx, widPx, shade (0=deep inner, 1=sunlit tip)]
    [0.50, 0.72, -0.40, 108, 52, 0.25],
    [0.52, 0.70, 0.50, 104, 50, 0.30],
    [0.34, 0.64, -1.25, 114, 54, 0.38],
    [0.66, 0.64, 1.20, 112, 54, 0.40],
    [0.24, 0.50, -1.65, 116, 56, 0.55],
    [0.76, 0.50, 1.62, 114, 56, 0.58],
    [0.38, 0.50, -0.68, 122, 60, 0.52],
    [0.62, 0.49, 0.66, 120, 58, 0.56],
    [0.50, 0.48, -0.05, 118, 60, 0.62],
    [0.27, 0.35, -1.10, 112, 54, 0.72],
    [0.73, 0.35, 1.12, 110, 52, 0.74],
    [0.39, 0.31, -0.58, 118, 56, 0.78],
    [0.61, 0.32, 0.56, 116, 56, 0.80],
    [0.50, 0.27, -0.14, 118, 54, 0.88],
    [0.44, 0.20, -0.35, 96, 46, 0.94],
    [0.57, 0.21, 0.34, 98, 46, 0.96],
  ];

  for (let idx = 0; idx < leafSpecs.length; idx++) {
    const [xn, yn, ang, len, wid, sh] = leafSpecs[idx];
    const px = xn * size;
    const py = yn * size;
    const j = (hash2D(idx, 13, 7103) - 0.5) * 0.08;
    const s = Math.max(0.15, Math.min(1.0, sh + j));

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(ang);

    // Subtle soft drop shadow onto leaves beneath for realistic cluster depth
    ctx.fillStyle = 'rgba(18, 34, 12, 0.22)';
    ctx.beginPath();
    ctx.moveTo(0, 6);
    ctx.bezierCurveTo(-wid * 0.65, -len * 0.22, -wid * 0.48, -len * 0.74, 0, -len + 4);
    ctx.bezierCurveTo(wid * 0.48, -len * 0.74, wid * 0.65, -len * 0.22, 0, 6);
    ctx.fill();

    // Clean bright botanical gradient (works seamlessly with instanceColor modulation)
    const lg = ctx.createLinearGradient(0, 0, 0, -len);
    const r0 = clampByte(118 + s * 46);
    const g0 = clampByte(158 + s * 42);
    const b0 = clampByte(96 + s * 28);
    const r1 = clampByte(158 + s * 56);
    const g1 = clampByte(198 + s * 44);
    const b1 = clampByte(106 + s * 32);
    lg.addColorStop(0.0, `rgb(${r0},${g0},${b0})`);
    lg.addColorStop(0.68, `rgb(${Math.round((r0 + r1) * 0.5)},${Math.round((g0 + g1) * 0.5)},${Math.round((b0 + b1) * 0.5)})`);
    lg.addColorStop(1.0, `rgb(${r1},${g1},${b1})`);

    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-wid * 0.62, -len * 0.24, -wid * 0.46, -len * 0.78, 0, -len);
    ctx.bezierCurveTo(wid * 0.46, -len * 0.78, wid * 0.62, -len * 0.24, 0, 0);
    ctx.closePath();
    ctx.fill();

    // Crisp midrib vein + delicate lateral secondary veins
    ctx.strokeStyle = 'rgba(218, 236, 174, 0.68)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -len * 0.90);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(200, 224, 152, 0.42)';
    ctx.lineWidth = 1.0;
    for (let k = 1; k <= 4; k++) {
      const vy = -len * (k * 0.19);
      const vw = wid * (0.42 - k * 0.055);
      ctx.beginPath();
      ctx.moveTo(0, vy);
      ctx.lineTo(-vw, vy - len * 0.09);
      ctx.moveTo(0, vy);
      ctx.lineTo(vw, vy - len * 0.09);
      ctx.stroke();
    }
    ctx.restore();

    // Relief height & gloss roughness imprint
    hCtx.save();
    hCtx.translate(px, py);
    hCtx.rotate(ang);
    hCtx.fillStyle = `rgb(${clampByte(145 + s * 95)},${clampByte(145 + s * 95)},${clampByte(145 + s * 95)})`;
    hCtx.beginPath();
    hCtx.moveTo(0, 0);
    hCtx.bezierCurveTo(-wid * 0.62, -len * 0.24, -wid * 0.46, -len * 0.78, 0, -len);
    hCtx.bezierCurveTo(wid * 0.46, -len * 0.78, wid * 0.62, -len * 0.24, 0, 0);
    hCtx.closePath();
    hCtx.fill();
    hCtx.restore();

    rCtx.save();
    rCtx.translate(px, py);
    rCtx.rotate(ang);
    const rv = clampByte(152 - s * 36);
    rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
    rCtx.beginPath();
    rCtx.moveTo(0, 0);
    rCtx.bezierCurveTo(-wid * 0.62, -len * 0.24, -wid * 0.46, -len * 0.78, 0, -len);
    rCtx.bezierCurveTo(wid * 0.46, -len * 0.78, wid * 0.62, -len * 0.24, 0, 0);
    rCtx.closePath();
    rCtx.fill();
    rCtx.restore();
  }

  const hData = hCtx.getImageData(0, 0, size, size).data;
  const height = new Float32Array(size * size);
  for (let i = 0; i < size * size; i++) height[i] = hData[i * 4] / 255;

  return {
    map: clampTex(cCanvas, true, anisotropy),
    roughnessMap: clampTex(rCanvas, false, anisotropy),
    normalMap: clampTex(heightToNormalCanvas(height, size, 1.9), false, anisotropy),
    bumpMap: clampTex(heightToBumpCanvas(height, size), false, anisotropy),
  };
}

/* -------------------------------------------------------------------------- */
/*  Optional Sandstone World-Space Layering Shader Hook                       */
/* -------------------------------------------------------------------------- */

/**
 * Safely enhances any MeshStandardMaterial / MeshPhysicalMaterial with subtle:
 *  - Ground-contact ambient occlusion darkening near base elevations (y < 3.5)
 *  - Soft upward-normal warm sunlit dust lift on horizontal stone ledges
 *
 * Safe with or without vertexColors, shadows, envMaps, batching, or InstancedMesh.
 */
export function applySandstoneLayering(material) {
  if (!material || material.userData?.__aksharSandstoneLayered) return material;
  material.userData = material.userData || {};
  material.userData.__aksharSandstoneLayered = true;

  const prevCacheKey = typeof material.customProgramCacheKey === 'function'
    ? material.customProgramCacheKey.bind(material)
    : () => '';
  const prevOnBeforeCompile = typeof material.onBeforeCompile === 'function'
    ? material.onBeforeCompile.bind(material)
    : null;

  material.customProgramCacheKey = () => `${prevCacheKey()}|aksharwadi-sandstone-layering-v1`;
  material.onBeforeCompile = (shader, renderer) => {
    if (prevOnBeforeCompile) prevOnBeforeCompile(shader, renderer);

    // Vertex: pass world-space position & normal unconditionally (safe w/ or w/o envMap/shadows)
    shader.vertexShader = shader.vertexShader.replace(
      '#include <common>',
      `#include <common>
varying vec3 vAksharWorldPos;
varying vec3 vAksharWorldNormal;`,
    );

    shader.vertexShader = shader.vertexShader.replace(
      '#include <project_vertex>',
      `#include <project_vertex>
vec4 aksharLocalPos = vec4( transformed, 1.0 );
vec3 aksharLocalNorm = objectNormal;
#ifdef USE_BATCHING
  aksharLocalPos = batchingMatrix * aksharLocalPos;
  aksharLocalNorm = mat3( batchingMatrix ) * aksharLocalNorm;
#endif
#ifdef USE_INSTANCING
  aksharLocalPos = instanceMatrix * aksharLocalPos;
  aksharLocalNorm = mat3( instanceMatrix ) * aksharLocalNorm;
#endif
vAksharWorldPos = ( modelMatrix * aksharLocalPos ).xyz;
vAksharWorldNormal = normalize( mat3( modelMatrix ) * aksharLocalNorm );`,
    );

    // Fragment: clean ground-contact AO (y < 3.5) + soft upward warm sunlit dust lift
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <common>',
      `#include <common>
varying vec3 vAksharWorldPos;
varying vec3 vAksharWorldNormal;`,
    );

    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <color_fragment>',
      `#include <color_fragment>
float aksharBaseAO = mix( 0.80, 1.0, smoothstep( 0.45, 3.50, vAksharWorldPos.y ) );
float aksharUpLift = smoothstep( 0.25, 0.92, vAksharWorldNormal.y ) * smoothstep( 0.90, 5.50, vAksharWorldPos.y );
diffuseColor.rgb *= aksharBaseAO;
diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( 1.07, 1.05, 1.00 ) + vec3( 0.028, 0.024, 0.016 ), aksharUpLift * 0.42 );`,
    );
  };

  material.needsUpdate = true;
  return material;
}

/* -------------------------------------------------------------------------- */
/*  Public Texture Cache Export                                               */
/* -------------------------------------------------------------------------- */

let cached = null;
export function getPBRTextures(anisotropy = 8) {
  if (cached) return cached;
  const walkwayPattern = makeWalkwayPatternSet(1024, anisotropy);
  cached = {
    sandstoneOchre: makeSandstoneSet(1024, 'ochre', anisotropy),
    sandstonePink: makeSandstoneSet(1024, 'pink', anisotropy),
    sandstoneDark: makeSandstoneSet(512, 'dark', anisotropy),
    sandstoneWarm: makeSandstoneSet(512, 'warm', anisotropy),
    marble: makeMarbleSet(512, anisotropy),
    walkwayPattern,
    diamondMosaic: makeDiamondMosaicSet(512, anisotropy),
    interlockPaver: makeInterlockPaverSet(512, anisotropy),
    pavers: walkwayPattern, // Backwards-compatible alias
    lawn: makeLawnSet(512, anisotropy),
    brushedGold: makeBrushedGoldSet(512, anisotropy),
    bark: makeBarkSet(512, anisotropy),
    apartmentFacadeGrey: makeApartmentFacadeSet(512, 'grey', anisotropy),
    apartmentFacadePeach: makeApartmentFacadeSet(512, 'peach', anisotropy),
    commercialGlass: makeCommercialGlassSet(512, anisotropy),
    palmFrondAlpha: makePalmFrondAlphaSet(512, anisotropy),
    leafClusterAlpha: makeLeafClusterAlphaSet(512, anisotropy),
  };
  return cached;
}

/* -------------------------------------------------------------------------- */
/*  Equirectangular Sky Generator — All 5 Real Atmospheric Moods              */
/*  Supports: 'sunny', 'overcast', 'sunset', 'twilight', 'night'              */
/*  (plus legacy aliases: 'morning' -> 'sunny', 'golden' -> 'sunset')         */
/* -------------------------------------------------------------------------- */

export function createSkyEquirectangular(mood = 'sunset') {
  const m = mood === 'morning' ? 'sunny' : (mood === 'golden' ? 'sunset' : mood);
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  if (m === 'sunny') {
    grad.addColorStop(0.00, '#1652a0');
    grad.addColorStop(0.24, '#3d82d1');
    grad.addColorStop(0.42, '#8ac0ee');
    grad.addColorStop(0.495, '#dcecf7');
    grad.addColorStop(0.515, '#e8dfd2');
    grad.addColorStop(0.75, '#b6a895');
    grad.addColorStop(1.00, '#6a6156');
  } else if (m === 'overcast') {
    grad.addColorStop(0.00, '#6c7a89');
    grad.addColorStop(0.26, '#8f9ba7');
    grad.addColorStop(0.45, '#bcc4ca');
    grad.addColorStop(0.50, '#d2d5d6');
    grad.addColorStop(0.53, '#9d9891');
    grad.addColorStop(0.78, '#6e6a64');
    grad.addColorStop(1.00, '#494642');
  } else if (m === 'twilight') {
    grad.addColorStop(0.00, '#091233');
    grad.addColorStop(0.24, '#1b2c60');
    grad.addColorStop(0.40, '#5a4678');
    grad.addColorStop(0.475, '#c46c6a');
    grad.addColorStop(0.505, '#e4986d');
    grad.addColorStop(0.54, '#3d3040');
    grad.addColorStop(0.76, '#1c1824');
    grad.addColorStop(1.00, '#0d0c12');
  } else if (m === 'night') {
    grad.addColorStop(0.00, '#030612');
    grad.addColorStop(0.26, '#0a1430');
    grad.addColorStop(0.45, '#192242');
    grad.addColorStop(0.50, '#2a1f32');
    grad.addColorStop(0.56, '#15131f');
    grad.addColorStop(0.78, '#0c0c13');
    grad.addColorStop(1.00, '#060609');
  } else {
    grad.addColorStop(0.00, '#183464');
    grad.addColorStop(0.22, '#435d8d');
    grad.addColorStop(0.39, '#c77a5c');
    grad.addColorStop(0.475, '#f4a962');
    grad.addColorStop(0.502, '#ffd28e');
    grad.addColorStop(0.535, '#9d6c52');
    grad.addColorStop(0.76, '#544034');
    grad.addColorStop(1.00, '#2a201b');
  }

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  if (m === 'night' || m === 'twilight') {
    const starCount = m === 'night' ? 680 : 180;
    const maxY = m === 'night' ? h * 0.45 : h * 0.34;
    for (let i = 0; i < starCount; i++) {
      const sx = hash2D(i, 1, 909) * w;
      const sy = hash2D(i, 2, 909) * maxY;
      const fade = m === 'twilight' ? Math.max(0, 1 - sy / maxY) : 1;
      const a = (0.25 + hash2D(i, 3, 909) * 0.75) * fade;
      const r = hash2D(i, 4, 909) > 0.90 ? 1.6 : (hash2D(i, 5, 909) > 0.6 ? 1.1 : 0.75);
      const tint = hash2D(i, 6, 909);
      const col = tint > 0.8 ? `rgba(210,228,255,${a.toFixed(2)})`
        : tint < 0.2 ? `rgba(255,226,188,${a.toFixed(2)})`
          : `rgba(255,249,236,${a.toFixed(2)})`;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }

    const mx = w * 0.28;
    const my = h * 0.22;
    const moonHalo = ctx.createRadialGradient(mx, my, 6, mx, my, 68);
    moonHalo.addColorStop(0.0, m === 'night' ? 'rgba(232,240,255,0.42)' : 'rgba(245,232,235,0.22)');
    moonHalo.addColorStop(1.0, 'rgba(180,200,255,0.0)');
    ctx.fillStyle = moonHalo;
    ctx.fillRect(mx - 70, my - 70, 140, 140);

    ctx.fillStyle = m === 'night' ? '#eef3ff' : '#f8ece6';
    ctx.beginPath();
    ctx.arc(mx, my, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = m === 'night' ? '#09122b' : '#1b2b5a';
    ctx.beginPath();
    ctx.arc(mx + 5, my - 2, 10.5, 0, Math.PI * 2);
    ctx.fill();

    if (m === 'twilight') {
      const wg = ctx.createRadialGradient(w * 0.78, h * 0.49, 10, w * 0.78, h * 0.49, 260);
      wg.addColorStop(0.0, 'rgba(255, 168, 118, 0.55)');
      wg.addColorStop(0.45, 'rgba(218, 102, 108, 0.20)');
      wg.addColorStop(1.0, 'rgba(120, 60, 110, 0.0)');
      ctx.fillStyle = wg;
      ctx.fillRect(0, 0, w, h);
    }
  } else if (m === 'overcast') {
    const sunX = w * 0.62;
    const sunY = h * 0.28;
    const rad = ctx.createRadialGradient(sunX, sunY, 16, sunX, sunY, 260);
    rad.addColorStop(0.0, 'rgba(246, 248, 250, 0.50)');
    rad.addColorStop(0.5, 'rgba(220, 226, 232, 0.18)');
    rad.addColorStop(1.0, 'rgba(180, 190, 200, 0.0)');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 48; i++) {
      const cx = hash2D(i, 11, 202) * w;
      const cy = h * (0.06 + hash2D(i, 13, 202) * 0.40);
      const cw = 90 + hash2D(i, 17, 202) * 190;
      const ch = 12 + hash2D(i, 19, 202) * 26;
      const shade = hash2D(i, 23, 202) > 0.5 ? 'rgba(235,238,242,0.18)' : 'rgba(110,120,132,0.16)';
      ctx.fillStyle = shade;
      ctx.beginPath();
      ctx.ellipse(cx, cy, cw, ch, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    const isSunny = m === 'sunny';
    const sunX = isSunny ? w * 0.28 : w * 0.76;
    const sunY = isSunny ? h * 0.30 : h * 0.44;
    const sunR = isSunny ? 140 : 210;

    const rad = ctx.createRadialGradient(sunX, sunY, 5, sunX, sunY, sunR);
    rad.addColorStop(0.0, 'rgba(255, 253, 240, 0.98)');
    rad.addColorStop(0.14, isSunny ? 'rgba(255, 242, 210, 0.52)' : 'rgba(255, 206, 128, 0.65)');
    rad.addColorStop(0.45, isSunny ? 'rgba(200, 228, 255, 0.16)' : 'rgba(240, 148, 86, 0.24)');
    rad.addColorStop(1.0, 'rgba(255, 160, 90, 0.0)');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 30; i++) {
      const cx = hash2D(i, 11, 101) * w;
      const cy = h * (0.14 + hash2D(i, 13, 101) * 0.29);
      const cw = 64 + hash2D(i, 17, 101) * 150;
      const ch = 6 + hash2D(i, 19, 101) * 12;
      ctx.fillStyle = isSunny ? 'rgba(255,255,255,0.22)' : 'rgba(255,210,162,0.18)';
      ctx.beginPath();
      ctx.ellipse(cx, cy, cw, ch, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = isSunny ? 'rgba(170,198,230,0.08)' : 'rgba(148,76,68,0.12)';
      ctx.beginPath();
      ctx.ellipse(cx, cy + ch * 0.4, cw * 0.85, ch * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/* -------------------------------------------------------------------------- */
/*  Box-Projected Planar UV Helper                                            */
/* -------------------------------------------------------------------------- */

/**
 * Computes box-projected planar UVs onto any geometry that lacks UVs so
 * high-res sandstone/marble PBR normal, roughness & bump maps tile seamlessly with zero stretching.
 */
export function ensureBoxProjectedUVs(geometry, scale = 0.25) {
  if (!geometry || !geometry.attributes?.position) return;
  const pos = geometry.attributes.position;
  let norm = geometry.attributes.normal;
  if (!norm) {
    geometry.computeVertexNormals();
    norm = geometry.attributes.normal;
  }
  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const nx = Math.abs(norm.getX(i));
    const ny = Math.abs(norm.getY(i));
    const nz = Math.abs(norm.getZ(i));
    if (ny >= nx && ny >= nz) {
      uvs[i * 2] = x * scale;
      uvs[i * 2 + 1] = z * scale;
    } else if (nx >= nz) {
      uvs[i * 2] = z * scale;
      uvs[i * 2 + 1] = y * scale;
    } else {
      uvs[i * 2] = x * scale;
      uvs[i * 2 + 1] = y * scale;
    }
  }
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
}
