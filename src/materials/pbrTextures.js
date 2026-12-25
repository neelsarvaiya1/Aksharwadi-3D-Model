/**
 * High-Resolution Procedural PBR Texture Generator
 * Generates tileable Bansi Paharpur pink sandstone ashlar, veined Makrana white marble,
 * carved relief normals, Kota courtyard stone pavers, manicured garden grass, and asphalt.
 */
import * as THREE from 'three';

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

function heightToNormalCanvas(heightData, size, strength = 2.4) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  const d = img.data;
  const at = (x, y) => heightData[((y + size) % size) * size + ((x + size) % size)];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * strength;
      const dy = (at(x, y + 1) - at(x, y - 1)) * strength;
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

function makeSandstoneSet(size = 512, variant = 'pink', anisotropy = 8) {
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

  const palettes = {
    pink: [210, 149, 120],
    dark: [173, 115, 89],
    warm: [224, 174, 140],
  };
  const [br, bg, bb] = palettes[variant] || palettes.pink;

  const rows = 8;
  const cols = 4;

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

      const blockSeed = row * 31 + col * 17;
      const blockTint = (hash2D(col, row, 401) - 0.5) * 20;

      // Subtle sedimentary banding + granular stone noise
      const strata = Math.sin((v * 24 + fbm(u, v, 8, 3, 19) * 1.4) * Math.PI) * 0.5 + 0.5;
      const fine = fbm(u, v, 16, 4, 71 + (blockSeed % 7));
      const speckle = hash2D(x, y, 911);

      // Chiseled ashlar mortar seams
      const seamY = Math.min(ry, 1 - ry) * (size / rows);
      const seamX = Math.min(cx, 1 - cx) * (size / cols);
      const seamDist = Math.min(seamY, seamX);
      const isMortar = seamDist < 2.2 ? 1.0 - seamDist / 2.2 : 0.0;
      const bevel = seamDist < 6.0 ? (seamDist / 6.0) : 1.0;

      // Subtle carved relief horizontal band motif near middle of alternating rows
      const band = (row % 2 === 1 && Math.abs(ry - 0.5) < 0.11)
        ? 0.08 * Math.sin(u * Math.PI * 32)
        : 0.0;

      const h = (0.55 + fine * 0.30 + strata * 0.10 + band) * bevel - isMortar * 0.45;
      height[y * size + x] = h;

      const shade = 0.86 + fine * 0.22 + strata * 0.07 - isMortar * 0.30 - (1 - bevel) * 0.08;
      const idx = (y * size + x) * 4;
      cImg.data[idx] = Math.max(0, Math.min(255, Math.round((br + blockTint + speckle * 8 - 4) * shade)));
      cImg.data[idx + 1] = Math.max(0, Math.min(255, Math.round((bg + blockTint * 0.8 + speckle * 6 - 3) * shade)));
      cImg.data[idx + 2] = Math.max(0, Math.min(255, Math.round((bb + blockTint * 0.6 + speckle * 5 - 2) * shade)));
      cImg.data[idx + 3] = 255;

      const rVal = Math.max(0, Math.min(255, Math.round((0.64 + (1 - strata) * 0.14 + isMortar * 0.24 + (fine - 0.5) * 0.14) * 255)));
      rImg.data[idx] = rVal;
      rImg.data[idx + 1] = rVal;
      rImg.data[idx + 2] = rVal;
      rImg.data[idx + 3] = 255;
    }
  }
  cCtx.putImageData(cImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  const nCanvas = heightToNormalCanvas(height, size, 2.8);

  return {
    map: wrapTex(colorCanvas, 2, 2, true, anisotropy),
    roughnessMap: wrapTex(roughCanvas, 2, 2, false, anisotropy),
    normalMap: wrapTex(nCanvas, 2, 2, false, anisotropy),
  };
}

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
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const tx = (u * tiles) % 1;
      const n = fbm(u, v, 6, 5, 223);
      const vein = Math.pow(Math.max(0, 1 - Math.abs(Math.sin((u * 3 + v * 2 + n * 3.8) * Math.PI))), 7);
      const goldVein = Math.pow(Math.max(0, 1 - Math.abs(Math.sin((u * 2 - v * 3 + n * 4.2) * Math.PI))), 14);
      const seam = Math.min(tx, 1 - tx, ty, 1 - ty) * (size / tiles) < 1.3 ? 1 : 0;

      height[y * size + x] = seam ? 0.25 : 0.75 + n * 0.08;
      const i = (y * size + x) * 4;
      const base = 242 - vein * 34 - seam * 38;
      cImg.data[i] = Math.max(0, Math.min(255, Math.round(base + goldVein * 8)));
      cImg.data[i + 1] = Math.max(0, Math.min(255, Math.round(base - 4 - goldVein * 10)));
      cImg.data[i + 2] = Math.max(0, Math.min(255, Math.round(base - 11 - goldVein * 28)));
      cImg.data[i + 3] = 255;

      const rv = Math.round((0.14 + vein * 0.08 + seam * 0.45) * 255);
      rImg.data[i] = rv;
      rImg.data[i + 1] = rv;
      rImg.data[i + 2] = rv;
      rImg.data[i + 3] = 255;
    }
  }
  cCtx.putImageData(cImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  const nCanvas = heightToNormalCanvas(height, size, 1.4);

  return {
    map: wrapTex(cCanvas, 3, 3, true, anisotropy),
    roughnessMap: wrapTex(rCanvas, 3, 3, false, anisotropy),
    normalMap: wrapTex(nCanvas, 3, 3, false, anisotropy),
  };
}

function makeCourtyardPaverSet(size = 512, anisotropy = 8) {
  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const ctx = cCanvas.getContext('2d');
  const height = new Float32Array(size * size);

  ctx.fillStyle = '#c8b49b';
  ctx.fillRect(0, 0, size, size);

  const cells = 8;
  const step = size / cells;
  for (let r = 0; r < cells; r++) {
    for (let c = 0; c < cells; c++) {
      const alt = (r + c) % 2 === 0;
      const jitter = Math.round((hash2D(c, r, 555) - 0.5) * 14);
      const R = (alt ? 214 : 186) + jitter;
      const G = (alt ? 185 : 148) + jitter;
      const B = (alt ? 156 : 122) + jitter;
      ctx.fillStyle = `rgb(${R},${G},${B})`;
      ctx.fillRect(c * step + 2, r * step + 2, step - 4, step - 4);
      // subtle inner border accent on alternating stone
      if ((r * 3 + c) % 5 === 0) {
        ctx.fillStyle = 'rgba(130, 88, 66, 0.16)';
        ctx.fillRect(c * step + 10, r * step + 10, step - 20, step - 20);
      }
    }
  }
  const img = ctx.getImageData(0, 0, size, size);
  for (let y = 0; y < size; y++) {
    const ty = y % step;
    for (let x = 0; x < size; x++) {
      const tx = x % step;
      const seam = tx < 2 || ty < 2 || tx > step - 2 || ty > step - 2;
      const n = (hash2D(x, y, 777) - 0.5) * 12;
      const i = (y * size + x) * 4;
      img.data[i] = Math.max(0, Math.min(255, img.data[i] + n - (seam ? 42 : 0)));
      img.data[i + 1] = Math.max(0, Math.min(255, img.data[i + 1] + n - (seam ? 40 : 0)));
      img.data[i + 2] = Math.max(0, Math.min(255, img.data[i + 2] + n - (seam ? 36 : 0)));
      height[y * size + x] = seam ? 0.2 : 0.72 + (n / 100);
    }
  }
  ctx.putImageData(img, 0, 0);
  const nCanvas = heightToNormalCanvas(height, size, 2.2);
  return {
    map: wrapTex(cCanvas, 18, 22, true, anisotropy),
    normalMap: wrapTex(nCanvas, 18, 22, false, anisotropy),
  };
}

function makeLawnSet(size = 512, anisotropy = 8) {
  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const ctx = cCanvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const macro = fbm(u, v, 8, 4, 307);
      const blade = hash2D(x, y, 809);
      const stripe = Math.sin(u * Math.PI * 10) * 0.04;
      const i = (y * size + x) * 4;
      img.data[i] = Math.round((62 + macro * 34 + blade * 16) * (1 + stripe));
      img.data[i + 1] = Math.round((112 + macro * 42 + blade * 20) * (1 + stripe));
      img.data[i + 2] = Math.round((46 + macro * 18 + blade * 10) * (1 + stripe));
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return { map: wrapTex(cCanvas, 12, 12, true, anisotropy) };
}

let cached = null;
export function getPBRTextures(anisotropy = 8) {
  if (cached) return cached;
  cached = {
    sandstonePink: makeSandstoneSet(512, 'pink', anisotropy),
    sandstoneDark: makeSandstoneSet(512, 'dark', anisotropy),
    sandstoneWarm: makeSandstoneSet(512, 'warm', anisotropy),
    marble: makeMarbleSet(512, anisotropy),
    pavers: makeCourtyardPaverSet(512, anisotropy),
    lawn: makeLawnSet(512, anisotropy),
  };
  return cached;
}

/**
 * Generates an equirectangular procedural sky texture for PMREM IBL reflections
 * and sky background — tuned for Morning, Golden Hour, or Sandhya Aarti (Night).
 */
export function createSkyEquirectangular(mood = 'golden') {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  if (mood === 'morning') {
    grad.addColorStop(0.0, '#1f5ea8');
    grad.addColorStop(0.32, '#5a9be0');
    grad.addColorStop(0.49, '#c7e3f7');
    grad.addColorStop(0.51, '#e8dfd1');
    grad.addColorStop(0.75, '#b6aa98');
    grad.addColorStop(1.0, '#6a6558');
  } else if (mood === 'night') {
    grad.addColorStop(0.0, '#040712');
    grad.addColorStop(0.28, '#0b1430');
    grad.addColorStop(0.47, '#1d2444');
    grad.addColorStop(0.51, '#2b1e2e');
    grad.addColorStop(0.68, '#13131c');
    grad.addColorStop(1.0, '#08080c');
  } else {
    // Golden hour Bhavnagar coastal sky
    grad.addColorStop(0.0, '#1a3868');
    grad.addColorStop(0.24, '#4c6794');
    grad.addColorStop(0.42, '#d88c66');
    grad.addColorStop(0.495, '#ffca85');
    grad.addColorStop(0.52, '#a37758');
    grad.addColorStop(0.75, '#5b483a');
    grad.addColorStop(1.0, '#2e2520');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle stars at twilight/night
  if (mood === 'night') {
    for (let i = 0; i < 420; i++) {
      const sx = hash2D(i, 1, 909) * w;
      const sy = hash2D(i, 2, 909) * h * 0.44;
      const a = 0.25 + hash2D(i, 3, 909) * 0.75;
      const r = hash2D(i, 4, 909) > 0.88 ? 1.5 : 0.9;
      ctx.fillStyle = `rgba(255,248,230,${a.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Soft sun glow disc on horizon
    const sunX = mood === 'morning' ? w * 0.24 : w * 0.76;
    const sunY = mood === 'morning' ? h * 0.36 : h * 0.43;
    const rad = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, mood === 'morning' ? 120 : 185);
    rad.addColorStop(0.0, 'rgba(255, 252, 235, 0.95)');
    rad.addColorStop(0.18, mood === 'morning' ? 'rgba(255, 238, 200, 0.45)' : 'rgba(255, 198, 120, 0.55)');
    rad.addColorStop(1.0, 'rgba(255, 160, 90, 0.0)');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, w, h);

    // Subtle wispy coastal clouds
    ctx.fillStyle = mood === 'morning' ? 'rgba(255,255,255,0.22)' : 'rgba(255,212,170,0.16)';
    for (let i = 0; i < 24; i++) {
      const cx = hash2D(i, 11, 101) * w;
      const cy = h * (0.18 + hash2D(i, 13, 101) * 0.25);
      const cw = 70 + hash2D(i, 17, 101) * 140;
      const ch = 6 + hash2D(i, 19, 101) * 10;
      ctx.beginPath();
      ctx.ellipse(cx, cy, cw, ch, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Computes box-projected planar UVs onto any geometry that lacks UVs so
 * high-res sandstone/marble PBR normal & roughness maps tile seamlessly with zero stretching!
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
