/**
 * High-Resolution Procedural Geological Rock & Paving PBR Texture Suite
 * Matched to real photographs of BAPS Shri Swaminarayan Mandir (Aksharwadi), Bhavnagar.
 *
 * Generates seamless tileable CanvasTextures with Sobel tangent-space normalMap,
 * calibrated roughnessMap, and bumpMap:
 *  - sandstoneOchre  : Warm honey-ochre / dusty golden-tan main Mandir sandstone (#c89972)
 *  - sandstonePink   : Terracotta-pink perimeter colonnade sandstone (#b56f61)
 *  - sandstoneDark   : Deeper shadowed carving sandstone
 *  - sandstoneWarm   : Lighter sunlit honey-buff sandstone trim
 *  - marble          : Creamy white Makrana marble with grey-gold calcite veins
 *  - walkwayPattern  : Photo 1/2/3 cream-tan stone walkway pavers w/ darker geometric borders
 *  - diamondMosaic   : Photo 3 foreground diagonal diamond white china-mosaic w/ terracotta strips
 *  - interlockPaver  : Photo 2/7 grey interlocking zigzag concrete pavers (parking/rear aprons)
 *  - pavers          : Backwards-compatible alias for walkwayPattern
 *  - lawn            : Multi-tone lush parterre garden grass w/ subtle mower stripes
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

      // Sobel gradient normalized by 4 so strength matches classic central-diff scale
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

function clampByte(n) {
  return n < 0 ? 0 : (n > 255 ? 255 : Math.round(n));
}

/* -------------------------------------------------------------------------- */
/*  Geological Sandstone Ashlar PBR Generator                                 */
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

  // Calibrated to real Aksharwadi Bhavnagar photography
  const palettes = {
    ochre: { rgb: [200, 153, 114], seed: 103, rows: 8, cols: 4, roughBase: 0.72, normStr: 3.1, bandAmp: 0.065, strataTint: [18, 12, 4] },
    pink:  { rgb: [181, 111, 97],  seed: 211, rows: 8, cols: 4, roughBase: 0.75, normStr: 3.0, bandAmp: 0.055, strataTint: [16, 8, 8] },
    dark:  { rgb: [147, 100, 76],  seed: 307, rows: 8, cols: 4, roughBase: 0.80, normStr: 3.4, bandAmp: 0.075, strataTint: [14, 9, 5] },
    warm:  { rgb: [214, 174, 134], seed: 419, rows: 6, cols: 3, roughBase: 0.68, normStr: 2.6, bandAmp: 0.050, strataTint: [14, 11, 6] },
  };
  const cfg = palettes[variant] || palettes.ochre;
  const [br, bg, bb] = cfg.rgb;
  const { rows, cols, seed } = cfg;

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
      const blockTint = (hash2D(col, row, seed + 401) - 0.5) * 24;
      const warmShift = (hash2D(col, row, seed + 613) - 0.5) * 10;

      // Flowing sedimentary rock strata warped by multi-octave fBm
      const warp = fbm(u, v, 4, 3, seed + 19);
      const strata = Math.sin((v * 20 + warp * 2.2) * Math.PI) * 0.5 + 0.5;
      const fine = fbm(u, v, 16, 4, seed + 71 + blockSeed);
      const micro = fbm(u, v, 32, 2, seed + 131);

      // Quartz & dark iron-oxide mineral flecks
      const speck = hash2D(x, y, seed + 911);
      const pit = speck < 0.038 ? (0.038 - speck) * 7.5 : 0.0;
      const mica = speck > 0.968 ? (speck - 0.968) * 9.0 : 0.0;

      // Natural chiseled ashlar mortar seams with slight organic edge wobble
      const edgeWobble = (micro - 0.5) * 1.4;
      const seamY = Math.min(ry, 1 - ry) * (size / rows) + edgeWobble;
      const seamX = Math.min(cx, 1 - cx) * (size / cols) + edgeWobble;
      const seamDist = Math.min(seamY, seamX);
      const isMortar = seamDist < 2.4 ? Math.max(0, 1.0 - seamDist / 2.4) : 0.0;
      const bevel = seamDist < 7.0 ? Math.max(0, seamDist / 7.0) : 1.0;

      // Subtle hand-dressed horizontal floral/chisel frieze band on alternating rows
      const band = (row % 2 === 1 && Math.abs(ry - 0.5) < 0.095)
        ? cfg.bandAmp * Math.sin(u * Math.PI * 32)
        : 0.0;

      // Gentle water-weathered vertical streaking inside crevices
      const weather = fbm(u * 2, v * 0.5, 8, 2, seed + 503);
      const creviceAO = 1.0 - isMortar * 0.42 - (1 - bevel) * 0.11 - pit * 0.25;

      const h = Math.max(0, Math.min(1,
        (0.58 + fine * 0.22 + strata * 0.12 + micro * 0.06 + band - pit * 0.28) * bevel - isMortar * 0.42,
      ));
      height[y * size + x] = h;

      const shade = (0.85 + fine * 0.18 + strata * 0.08 + (weather - 0.5) * 0.08 + mica * 0.22) * creviceAO;
      const idx = (y * size + x) * 4;
      cImg.data[idx] = clampByte((br + blockTint + warmShift + (strata - 0.5) * cfg.strataTint[0]) * shade);
      cImg.data[idx + 1] = clampByte((bg + blockTint * 0.85 + (strata - 0.5) * cfg.strataTint[1]) * shade);
      cImg.data[idx + 2] = clampByte((bb + blockTint * 0.72 - warmShift * 0.5 + (strata - 0.5) * cfg.strataTint[2]) * shade);
      cImg.data[idx + 3] = 255;

      // Roughness: polished/honed stone slightly smoother, pits & mortar distinctly matte
      const rough = cfg.roughBase + (1 - strata) * 0.12 + isMortar * 0.22 + pit * 0.20 + (fine - 0.5) * 0.14 - mica * 0.30;
      const rv = clampByte(rough * 255);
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
      // Primary soft silver-grey calcite veins
      const vein = Math.pow(Math.max(0, 1 - Math.abs(Math.sin((u * 2 + v * 3 + n * 3.8) * Math.PI))), 8);
      // Delicate secondary warm-gold Makrana veins
      const goldVein = Math.pow(Math.max(0, 1 - Math.abs(Math.sin((u * 3 - v * 2 + n * 4.4 + nFine * 0.6) * Math.PI))), 14);
      // Fine crystalline clouding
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

      // Mirror-honed clearcoat Makrana marble roughness (very low on slabs, higher in veins/grout)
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
/*  Photo 1/2/3 Cream-Tan Stone Walkway Pavers w/ Geometric Border Grid       */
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

  // Dark sandy grout base
  ctx.fillStyle = '#8b7762';
  ctx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#dedede';
  rCtx.fillRect(0, 0, size, size);

  const cells = 8;
  const step = size / cells;
  const gap = 3;

  // Draw cream-tan stone tiles + alternating subtle terracotta border framework
  for (let r = 0; r < cells; r++) {
    for (let c = 0; c < cells; c++) {
      const isBorderBand = (r % 4 === 0) || (c % 4 === 0);
      const isCornerAccent = (r % 4 === 0) && (c % 4 === 0);
      const jitter = (hash2D(c, r, 555) - 0.5) * 16;

      let R, G, B, rough;
      if (isCornerAccent) {
        // Deeper ochre-terracotta square node at grid intersections
        R = 148 + jitter * 0.7;
        G = 102 + jitter * 0.6;
        B = 78 + jitter * 0.5;
        rough = 178;
      } else if (isBorderBand) {
        // Subtle darker warm taupe-brown border band framing light inner field
        R = 176 + jitter * 0.7;
        G = 136 + jitter * 0.6;
        B = 108 + jitter * 0.5;
        rough = 166;
      } else {
        // Warm cream-tan Dholpur/Kota sunlit walkway stone
        const alt = (r + c) % 2 === 0;
        R = (alt ? 222 : 210) + jitter;
        G = (alt ? 198 : 185) + jitter * 0.9;
        B = (alt ? 168 : 154) + jitter * 0.8;
        rough = alt ? 148 : 156;
      }

      const x0 = c * step + gap;
      const y0 = r * step + gap;
      const sz = step - gap * 2;
      ctx.fillStyle = `rgb(${clampByte(R)},${clampByte(G)},${clampByte(B)})`;
      ctx.fillRect(x0, y0, sz, sz);

      rCtx.fillStyle = `rgb(${rough},${rough},${rough})`;
      rCtx.fillRect(x0, y0, sz, sz);

      // Subtle inner geometric inlay frame inside large inner tiles
      if (!isBorderBand && r % 4 === 2 && c % 4 === 2) {
        ctx.strokeStyle = 'rgba(138, 96, 70, 0.35)';
        ctx.lineWidth = 4;
        ctx.strokeRect(x0 + 14, y0 + 14, sz - 28, sz - 28);
      }
    }
  }

  // Pixel pass: add fine honed stone grain, slight bevels, and recessed grout joints
  const img = ctx.getImageData(0, 0, size, size);
  const rImg = rCtx.getImageData(0, 0, size, size);
  for (let y = 0; y < size; y++) {
    const ty = y % step;
    for (let x = 0; x < size; x++) {
      const tx = x % step;
      const edgeDist = Math.min(tx, step - tx, ty, step - ty);
      const isSeam = edgeDist < gap;
      const isBevel = edgeDist < gap + 4;
      const grain = (hash2D(x, y, 777) - 0.5) * 14;
      const macro = (valueNoise((x / size) * 24, (y / size) * 24, 24, 443) - 0.5) * 14;

      const i = (y * size + x) * 4;
      const darken = isSeam ? 42 : (isBevel ? 12 : 0);
      img.data[i] = clampByte(img.data[i] + grain + macro - darken);
      img.data[i + 1] = clampByte(img.data[i + 1] + grain + macro * 0.9 - darken);
      img.data[i + 2] = clampByte(img.data[i + 2] + grain + macro * 0.8 - darken * 0.85);

      const hVal = isSeam ? 0.16 : (isBevel ? 0.52 + (edgeDist - gap) * 0.06 : 0.78 + (grain / 180) + (macro / 160));
      height[y * size + x] = Math.max(0, Math.min(1, hVal));

      if (isSeam) {
        rImg.data[i] = rImg.data[i + 1] = rImg.data[i + 2] = 232;
      } else {
        const rv = clampByte(rImg.data[i] + grain * 0.8);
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
/*  Photo 3 Diagonal Diamond-Grid White China-Mosaic / Terrazzo w/ Terracotta */
/* -------------------------------------------------------------------------- */

function makeDiamondMosaicSet(size = 1024, anisotropy = 8) {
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

  // Diagonal lattice: N=6 guarantees exact seamless wrapping along all 4 texture edges!
  const N = 6;
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      // Rotate 45° cleanly in periodic integer frequency space
      const da = (u + v) * N;
      const db = (u - v + 4) * N;
      const ia = Math.floor(da);
      const ib = Math.floor(db);
      const fa = da - ia;
      const fb = db - ib;

      const edgeA = Math.min(fa, 1 - fa);
      const edgeB = Math.min(fb, 1 - fb);
      const edgeDist = Math.min(edgeA, edgeB);

      // Major terracotta diamond border frame every 3rd diamond cell
      const isBorderStrip = ((ia % 3 === 0) && edgeA < 0.095) || ((ib % 3 === 0) && edgeB < 0.095);
      // Small terracotta diamond jewel at intersections
      const isJewel = (Math.min(edgeA, edgeB) < 0.145) && ((ia % 3 === 0) && (ib % 3 === 0));
      // Grout seam lines between individual china-mosaic diamond slabs
      const isGrout = edgeDist < 0.018;

      const ha = ((ia % N) + N) % N;
      const hb = ((ib % N) + N) % N;
      const tileTint = (hash2D(ha, hb, 881) - 0.5) * 10;
      // Fine terrazzo / china-mosaic aggregate chips
      const chipHash = hash2D(x >> 1, y >> 1, 947);
      const fine = hash2D(x, y, 619);

      let R, G, B, rough, h;
      if (isGrout) {
        R = 165; G = 158; B = 148;
        rough = 228;
        h = 0.22;
      } else if (isBorderStrip || isJewel) {
        // Warm glazed terracotta-red diamond strip matching Photo 3 foreground!
        const tChip = chipHash > 0.90 ? 18 : (chipHash < 0.08 ? -16 : 0);
        R = 168 + tileTint * 0.7 + tChip;
        G = 86 + tileTint * 0.4 + tChip * 0.6;
        B = 68 + tileTint * 0.3 + tChip * 0.5;
        rough = 86 + (fine - 0.5) * 20;
        h = 0.76 + (fine - 0.5) * 0.04;
      } else {
        // Bright creamy-white glazed china-mosaic / terrazzo field with mineral chips
        const subEdge = Math.min((fa * 2) % 1, 1 - ((fa * 2) % 1), (fb * 2) % 1, 1 - ((fb * 2) % 1));
        const subSeam = subEdge < 0.018 ? 14 : 0;
        let chipR = 0, chipG = 0, chipB = 0;
        if (chipHash > 0.93) { chipR = -22; chipG = -26; chipB = -30; } // dark speckle chip
        else if (chipHash < 0.06) { chipR = -8; chipG = -18; chipB = -28; } // warm beige chip

        R = 236 + tileTint + chipR - subSeam + (fine - 0.5) * 6;
        G = 231 + tileTint * 0.95 + chipG - subSeam + (fine - 0.5) * 6;
        B = 221 + tileTint * 0.85 + chipB - subSeam + (fine - 0.5) * 6;
        // Glossy sun-baked china mosaic glaze (smooth low roughness)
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
  cCtx.putImageData(cImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  return {
    map: wrapTex(cCanvas, 8, 8, true, anisotropy),
    roughnessMap: wrapTex(rCanvas, 8, 8, false, anisotropy),
    normalMap: wrapTex(heightToNormalCanvas(height, size, 2.2), 8, 8, false, anisotropy),
    bumpMap: wrapTex(heightToBumpCanvas(height, size), 8, 8, false, anisotropy),
  };
}

/* -------------------------------------------------------------------------- */
/*  Photo 2 & 7 Grey Interlocking Concrete Zigzag Pavers (Parking / Aprons)   */
/* -------------------------------------------------------------------------- */

function makeInterlockPaverSet(size = 1024, anisotropy = 8) {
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

  // Seamless periodic interlocking zigzag uni-pavers (8 wide x 16 tall courses)
  const cols = 8;
  const rows = 16;

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;

      // Exact periodic zigzag wave creating authentic interlocking uni-paver geometry
      const zAmp = 0.018;
      const zigV = Math.abs(((u * cols * 2) % 2) - 1) * 2 - 1; // triangle wave [-1..1]
      const rvPos = (v + zigV * zAmp + 1) % 1;

      const row = Math.floor(rvPos * rows);
      const fy = rvPos * rows - row;

      // Alternating half-brick course shift for strong interlocking layout
      const shiftU = (row % 2) * 0.5;
      const cuPos = (u * cols + shiftU) % cols;
      const col = Math.floor(cuPos);
      const fx = cuPos - col;

      // Distance to nearest paver boundary (both horizontal zigzag & vertical joint)
      const distY = Math.min(fy, 1 - fy) * (size / rows);
      const distX = Math.min(fx, 1 - fx) * (size / cols);
      const minD = Math.min(distX, distY);

      const isJoint = minD < 2.6;
      const isChamfer = !isJoint && minD < 6.8;

      // Multi-tone cool-warm concrete grey variation (occasional dusty tan paver!)
      const hBlock = hash2D(col, row, 1201);
      const tint = (hBlock - 0.5) * 28;
      const warmTint = hash2D(col, row, 1453) > 0.78 ? 8 : 0;
      const agg = (hash2D(x, y, 1607) - 0.5) * 18;
      const wear = (valueNoise(u * 12, v * 12, 12, 1721) - 0.5) * 12;

      let R, G, B, rough, h;
      if (isJoint) {
        // Dark compacted sandy silt between interlocking blocks
        R = 82 + agg * 0.5;
        G = 80 + agg * 0.5;
        B = 74 + agg * 0.4;
        rough = 242;
        h = 0.14;
      } else {
        const bevelDark = isChamfer ? (1 - (minD - 2.6) / 4.2) * 26 : 0;
        R = 136 + tint + warmTint + agg + wear - bevelDark;
        G = 138 + tint + warmTint * 0.5 + agg + wear - bevelDark;
        B = 140 + tint - warmTint * 0.3 + agg + wear - bevelDark;
        // Matte exterior concrete pavers (0.78 .. 0.94)
        rough = 204 + (agg * 0.7) + (isChamfer ? 22 : 0);
        h = isChamfer ? 0.44 + ((minD - 2.6) / 4.2) * 0.34 : 0.78 + (agg / 160);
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
  cCtx.putImageData(cImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  return {
    map: wrapTex(cCanvas, 14, 14, true, anisotropy),
    roughnessMap: wrapTex(rCanvas, 14, 14, false, anisotropy),
    normalMap: wrapTex(heightToNormalCanvas(height, size, 3.0), 14, 14, false, anisotropy),
    bumpMap: wrapTex(heightToBumpCanvas(height, size), 14, 14, false, anisotropy),
  };
}

/* -------------------------------------------------------------------------- */
/*  Lush Multi-Tone Parterre Garden Grass PBR Generator                       */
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

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const macro = fbm(u, v, 8, 4, 307);
      const clump = fbm(u, v, 24, 3, 521);
      const blade = hash2D(x, y, 809);
      // Subtle manicured temple-lawn mower striping
      const stripe = Math.sin(u * Math.PI * 8) * 0.055;
      const i = (y * size + x) * 4;
      img.data[i] = clampByte((58 + macro * 34 + clump * 16 + blade * 16) * (1 + stripe));
      img.data[i + 1] = clampByte((118 + macro * 44 + clump * 18 + blade * 20) * (1 + stripe));
      img.data[i + 2] = clampByte((44 + macro * 18 + clump * 8 + blade * 10) * (1 + stripe * 0.6));
      img.data[i + 3] = 255;

      const rv = clampByte((0.84 + (1 - clump) * 0.10 - blade * 0.08) * 255);
      rImg.data[i] = rv;
      rImg.data[i + 1] = rv;
      rImg.data[i + 2] = rv;
      rImg.data[i + 3] = 255;

      height[y * size + x] = Math.max(0, Math.min(1, 0.35 + clump * 0.38 + blade * 0.25));
    }
  }
  ctx.putImageData(img, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  return {
    map: wrapTex(cCanvas, 12, 12, true, anisotropy),
    roughnessMap: wrapTex(rCanvas, 12, 12, false, anisotropy),
    normalMap: wrapTex(heightToNormalCanvas(height, size, 1.9), 12, 12, false, anisotropy),
    bumpMap: wrapTex(heightToBumpCanvas(height, size), 12, 12, false, anisotropy),
  };
}

/* -------------------------------------------------------------------------- */
/*  Public Texture Cache Export                                               */
/* -------------------------------------------------------------------------- */

let cached = null;
export function getPBRTextures(anisotropy = 8) {
  if (cached) return cached;
  const walkwayPattern = makeWalkwayPatternSet(1024, anisotropy);
  cached = {
    sandstoneOchre: makeSandstoneSet(512, 'ochre', anisotropy),
    sandstonePink: makeSandstoneSet(512, 'pink', anisotropy),
    sandstoneDark: makeSandstoneSet(512, 'dark', anisotropy),
    sandstoneWarm: makeSandstoneSet(512, 'warm', anisotropy),
    marble: makeMarbleSet(512, anisotropy),
    walkwayPattern,
    diamondMosaic: makeDiamondMosaicSet(1024, anisotropy),
    interlockPaver: makeInterlockPaverSet(1024, anisotropy),
    pavers: walkwayPattern, // Backwards-compatible alias
    lawn: makeLawnSet(512, anisotropy),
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
    // Crisp clear Bhavnagar daylight coastal sky
    grad.addColorStop(0.00, '#1652a0');
    grad.addColorStop(0.24, '#3d82d1');
    grad.addColorStop(0.42, '#8ac0ee');
    grad.addColorStop(0.495, '#dcecf7');
    grad.addColorStop(0.515, '#e8dfd2');
    grad.addColorStop(0.75, '#b6a895');
    grad.addColorStop(1.00, '#6a6156');
  } else if (m === 'overcast') {
    // Soft diffused silver-blue coastal overcast
    grad.addColorStop(0.00, '#6c7a89');
    grad.addColorStop(0.26, '#8f9ba7');
    grad.addColorStop(0.45, '#bcc4ca');
    grad.addColorStop(0.50, '#d2d5d6');
    grad.addColorStop(0.53, '#9d9891');
    grad.addColorStop(0.78, '#6e6a64');
    grad.addColorStop(1.00, '#494642');
  } else if (m === 'twilight') {
    // Deep serene blue-hour / Sandhya transition
    grad.addColorStop(0.00, '#091233');
    grad.addColorStop(0.24, '#1b2c60');
    grad.addColorStop(0.40, '#5a4678');
    grad.addColorStop(0.475, '#c46c6a');
    grad.addColorStop(0.505, '#e4986d');
    grad.addColorStop(0.54, '#3d3040');
    grad.addColorStop(0.76, '#1c1824');
    grad.addColorStop(1.00, '#0d0c12');
  } else if (m === 'night') {
    // Clear starlit Sandhya Aarti sky
    grad.addColorStop(0.00, '#030612');
    grad.addColorStop(0.26, '#0a1430');
    grad.addColorStop(0.45, '#192242');
    grad.addColorStop(0.50, '#2a1f32');
    grad.addColorStop(0.56, '#15131f');
    grad.addColorStop(0.78, '#0c0c13');
    grad.addColorStop(1.00, '#060609');
  } else {
    // 'sunset' — rich golden-hour Saurashtra sky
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

    // Subtle soft glowing crescent moon at night/twilight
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

    // Subtle twilight horizon glow on west
    if (m === 'twilight') {
      const wg = ctx.createRadialGradient(w * 0.78, h * 0.49, 10, w * 0.78, h * 0.49, 260);
      wg.addColorStop(0.0, 'rgba(255, 168, 118, 0.55)');
      wg.addColorStop(0.45, 'rgba(218, 102, 108, 0.20)');
      wg.addColorStop(1.0, 'rgba(120, 60, 110, 0.0)');
      ctx.fillStyle = wg;
      ctx.fillRect(0, 0, w, h);
    }
  } else if (m === 'overcast') {
    // Soft diffused bright cloudbreak glow + layered overcast cloud decks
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
    // 'sunny' or 'sunset': radiant sun disc + coastal cirrus/cumulus wisps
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

    // Coastal clouds lit cleanly from sun direction
    for (let i = 0; i < 30; i++) {
      const cx = hash2D(i, 11, 101) * w;
      const cy = h * (0.14 + hash2D(i, 13, 101) * 0.29);
      const cw = 64 + hash2D(i, 17, 101) * 150;
      const ch = 6 + hash2D(i, 19, 101) * 12;
      ctx.fillStyle = isSunny ? 'rgba(255,255,255,0.22)' : 'rgba(255,210,162,0.18)';
      ctx.beginPath();
      ctx.ellipse(cx, cy, cw, ch, 0, 0, Math.PI * 2);
      ctx.fill();
      // Subtle soft cloud underbelly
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
