import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const root = path.resolve(import.meta.dirname, '..');
const scultaDir = path.join(root, 'assets', 'sculta');
const outDir = path.join(root, 'public', 'models');
const previewDir = path.join(root, 'sculta_previews');
const scultaBin = path.join(root, 'node_modules', '.bin', 'sculta');

fs.mkdirSync(scultaDir, { recursive: true });
fs.mkdirSync(outDir, { recursive: true });
fs.mkdirSync(previewDir, { recursive: true });

const fmt = (n) => Number(n.toFixed(4));
const pts2 = (arr) => '[' + arr.map(([a, b]) => `(${fmt(a)}, ${fmt(b)})`).join(', ') + ']';
const pts3 = (arr) => '[' + arr.map(([a, b, c]) => `(${fmt(a)}, ${fmt(b)}, ${fmt(c)})`).join(', ') + ']';

// Helper: Pancha-Ratha cruciform polygon ring for Nagara shikhars
function rathaPts(rx, ry, s = 1) {
  const pts = [
    [-0.36, -1.00], [0.36, -1.00], [0.36, -0.84], [0.64, -0.84],
    [0.64, -0.64], [0.84, -0.64], [0.84, -0.36], [1.00, -0.36],
    [1.00, 0.36], [0.84, 0.36], [0.84, 0.64], [0.64, 0.64],
    [0.64, 0.84], [0.36, 0.84], [0.36, 1.00], [-0.36, 1.00],
    [-0.36, 0.84], [-0.64, 0.84], [-0.64, 0.64], [-0.84, 0.64],
    [-0.84, 0.36], [-1.00, 0.36], [-1.00, -0.36], [-0.84, -0.36],
    [-0.84, -0.64], [-0.64, -0.64], [-0.64, -0.84], [-0.36, -0.84],
  ];
  return pts.map(([x, y]) => [x * rx * s, y * ry * s]);
}

function skScale(t) {
  return 1.0 - 0.72 * Math.pow(t, 1.55);
}

// Generate smooth Kalasha revolve profile
function kalashaProfile(s) {
  return [
    [0.0, 0.0], [0.46 * s, 0.0], [0.42 * s, 0.20 * s], [0.24 * s, 0.34 * s],
    [0.44 * s, 0.66 * s], [0.40 * s, 0.94 * s], [0.18 * s, 1.16 * s],
    [0.26 * s, 1.36 * s], [0.11 * s, 1.60 * s], [0.16 * s, 1.76 * s],
    [0.045 * s, 2.24 * s], [0.0, 2.48 * s],
  ];
}

// Generate ribbed Amalaka stone disc (cut notches around outer wheel)
function amalakaCode(varName, r, h, cx, cy, z, nRibs = 20, group = 'shikhars', matName = 'sandstone_warm', color = 'sandstone_warm') {
  const nPts = [];
  for (let i = 0; i < nRibs; i++) {
    const a = (2 * Math.PI * i) / nRibs;
    nPts.push([r * 1.03 * Math.cos(a), r * 1.03 * Math.sin(a), h * 0.5]);
  }
  const discProf = [
    [0.0, 0.0], [r * 0.70, 0.0], [r * 0.94, h * 0.22],
    [r, h * 0.50], [r * 0.94, h * 0.78], [r * 0.70, h], [0.0, h],
  ];
  return `
_${varName}_disc = revolve(${pts2(discProf)}, segs=32)
_${varName}_notch = cyl(${fmt(r * 0.11)}, ${fmt(h * 1.25)}, segs=8)
${varName} = _${varName}_disc | cut(_${varName}_notch, at=${pts3(nPts)})
  | move(${fmt(cx)}, ${fmt(cy)}, ${fmt(z)})
  | mat("${matName}", color=${color}, metallic=0.0, roughness=0.54)
  | smooth(angle=45)
  | group("${group}")`;
}

// Build complete Pancha-Ratha Nagara Shikhar + Urushringas + Amalaka + Kalasha + Dhwaja Pole
function buildShikharCode(tag, cx, cy, zBase, baseR, totalH, kScale) {
  const towerH = totalH * 0.80;
  const rings = [];
  const segs = 14;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const z = zBase + 0.95 + towerH * t;
    rings.push(`(${fmt(z)}, ${pts2(rathaPts(baseR, baseR, skScale(t)))})`);
  }

  const lines = [];
  lines.push(`# --- SHIKHAR: ${tag} ---`);
  // Pedestal base neck
  lines.push(`${tag}_ped = extrude2d(${pts2(rathaPts(baseR * 1.06, baseR * 1.06))}, ${fmt(zBase)}, ${fmt(zBase + 1.05)})
  | move(${fmt(cx)}, ${fmt(cy)}, 0)
  | mat("sandstone_dark", color=sandstone_dark, metallic=0.0, roughness=0.72)
  | smooth(angle=32)
  | group("shikhars/${tag}")`);

  // Curvilinear tower body via loft
  lines.push(`${tag}_body = loft([${rings.join(', ')}], segs=28)
  | move(${fmt(cx)}, ${fmt(cy)}, 0)
  | mat("sandstone_pink", color=sandstone_pink, metallic=0.0, roughness=0.60)
  | smooth(angle=36)
  | group("shikhars/${tag}")`);

  // Horizontal Bhumi-Amalaka courses emphasizing curve
  const bandTs = [0.16, 0.34, 0.52, 0.68, 0.84];
  const bandNames = bandTs.map((t, idx) => {
    const s = skScale(t) * 1.045;
    const zb = zBase + 0.95 + towerH * t;
    const bn = `_${tag}_b${idx}`;
    lines.push(`${bn} = extrude2d(${pts2(rathaPts(baseR, baseR, s))}, ${fmt(zb)}, ${fmt(zb + 0.16)})`);
    return bn;
  });
  lines.push(`${tag}_bands = union([${bandNames.join(', ')}])
  | move(${fmt(cx)}, ${fmt(cy)}, 0)
  | mat("sandstone_warm", color=sandstone_warm, metallic=0.0, roughness=0.56)
  | smooth(angle=30)
  | group("shikhars/${tag}")`);

  // Helper to create reusable Urushringa prototype mesh
  const makeUru = (uName, urx, uh, matC, colC) => {
    const uRings = [];
    for (let i = 0; i <= 7; i++) {
      const t = i / 7;
      uRings.push(`(${fmt(uh * t)}, ${pts2(rathaPts(urx, urx, skScale(t)))})`);
    }
    const uAm = revolve([
      [0.0, uh], [urx * 0.42, uh + uh * 0.04], [urx * 0.45, uh + uh * 0.09], [urx * 0.30, uh + uh * 0.13], [0.0, uh + uh * 0.13]
    ], segs=16);
    const uKal = kalashaProfile(urx * 0.28).map(([rr, zz]) => [rr, zz + uh * 1.12]);
    lines.push(`_${uName}_t = loft([${uRings.join(', ')}], segs=28)
_${uName}_a = revolve(${pts2(uAm)}, segs=16)
_${uName}_k = revolve(${pts2(uKal)}, segs=14)
_${uName} = union([_${uName}_t, _${uName}_a, _${uName}_k])
  | mat("${matC}", color=${colC}, metallic=0.0, roughness=0.58)
  | smooth(angle=38)`);
    return `_${uName}`;
  };

  // Actually fix revolve array formatting for uAm inside makeUru
  lines.splice(lines.length - 1, 1);
  // Let's write urushringa cleanly without buggy inline object above:
  const emitUru = (uName, urx, uh, matC, colC, placements) => {
    const uRings = [];
    for (let i = 0; i <= 7; i++) {
      const t = i / 7;
      uRings.push(`(${fmt(uh * t)}, ${pts2(rathaPts(urx, urx, skScale(t)))})`);
    }
    const uAmProf = [
      [0.0, uh - 0.04], [urx * 0.36, uh], [urx * 0.46, uh + uh * 0.06],
      [urx * 0.38, uh + uh * 0.12], [0.0, uh + uh * 0.14],
    ];
    const uKalProf = kalashaProfile(urx * 0.26).map(([rr, zz]) => [rr, zz + uh * 1.12]);
    lines.push(`_${uName}_t = loft([${uRings.join(', ')}], segs=28)
_${uName}_a = revolve(${pts2(uAmProf)}, segs=16)
_${uName}_k = revolve(${pts2(uKalProf)}, segs=14)
_${uName} = union([_${uName}_t, _${uName}_a, _${uName}_k])
  | mat("${matC}", color=${colC}, metallic=0.0, roughness=0.58)
  | smooth(angle=38)
inst(_${uName}, at=${pts3(placements)}, group="shikhars/${tag}", name="${uName}")`);
  };

  // Pop the accidentally pushed partial string
  // (we'll build cleanly using fresh array instead!)
  return cleanBuildShikhar(tag, cx, cy, zBase, baseR, totalH, kScale);
}

function cleanBuildShikhar(tag, cx, cy, zBase, baseR, totalH, kScale) {
  const towerH = totalH * 0.80;
  const rings = [];
  const segs = 14;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    rings.push(`(${fmt(zBase + 0.95 + towerH * t)}, ${pts2(rathaPts(baseR, baseR, skScale(t)))})`);
  }

  const lines = [];
  lines.push(`# --- SHIKHAR: ${tag} ---`);
  lines.push(`${tag}_ped = extrude2d(${pts2(rathaPts(baseR * 1.06, baseR * 1.06))}, ${fmt(zBase)}, ${fmt(zBase + 1.05)})
  | move(${fmt(cx)}, ${fmt(cy)}, 0)
  | mat("sandstone_dark", color=sandstone_dark, metallic=0.0, roughness=0.72)
  | smooth(angle=32)
  | group("shikhars/${tag}")`);

  lines.push(`${tag}_body = loft([${rings.join(', ')}], segs=28)
  | move(${fmt(cx)}, ${fmt(cy)}, 0)
  | mat("sandstone_pink", color=sandstone_pink, metallic=0.0, roughness=0.60)
  | smooth(angle=36)
  | group("shikhars/${tag}")`);

  const bandTs = [0.16, 0.34, 0.52, 0.68, 0.84];
  const bandNames = bandTs.map((t, idx) => {
    const zb = zBase + 0.95 + towerH * t;
    const bn = `_${tag}_b${idx}`;
    lines.push(`${bn} = extrude2d(${pts2(rathaPts(baseR, baseR, skScale(t) * 1.045))}, ${fmt(zb)}, ${fmt(zb + 0.16)})`);
    return bn;
  });
  lines.push(`${tag}_bands = union([${bandNames.join(', ')}])
  | move(${fmt(cx)}, ${fmt(cy)}, 0)
  | mat("sandstone_warm", color=sandstone_warm, metallic=0.0, roughness=0.56)
  | smooth(angle=30)
  | group("shikhars/${tag}")`);

  const emitUru = (uName, urx, uh, matC, colC, placements) => {
    const uRings = [];
    for (let i = 0; i <= 7; i++) {
      const t = i / 7;
      uRings.push(`(${fmt(uh * t)}, ${pts2(rathaPts(urx, urx, skScale(t)))})`);
    }
    const uAmProf = [
      [0.0, uh - 0.04], [urx * 0.36, uh], [urx * 0.46, uh + uh * 0.06],
      [urx * 0.38, uh + uh * 0.12], [0.0, uh + uh * 0.14],
    ];
    const uKalProf = kalashaProfile(urx * 0.25).map(([rr, zz]) => [rr, zz + uh * 1.12]);
    lines.push(`_${uName}_t = loft([${uRings.join(', ')}], segs=28)
_${uName}_a = revolve(${pts2(uAmProf)}, segs=16)
_${uName}_k = revolve(${pts2(uKalProf)}, segs=14)
_${uName} = union([_${uName}_t, _${uName}_a, _${uName}_k])
  | mat("${matC}", color=${colC}, metallic=0.0, roughness=0.58)
  | smooth(angle=38)
inst(_${uName}, at=${pts3(placements)}, group="shikhars/${tag}", name="${uName}")`);
  };

  // Tier 1 cardinal urushringas
  const d1 = baseR * 0.72;
  emitUru(`${tag}_u1`, baseR * 0.42, towerH * 0.46, 'sandstone_pink', 'sandstone_pink', [
    [cx, cy - d1, zBase + 1.0],
    [cx, cy + d1, zBase + 1.0],
    [cx - d1, cy, zBase + 1.0],
    [cx + d1, cy, zBase + 1.0],
  ]);

  // Tier 2 mid-height cardinal urushringas
  const d2 = baseR * 0.56;
  emitUru(`${tag}_u2`, baseR * 0.30, towerH * 0.35, 'sandstone_warm', 'sandstone_warm', [
    [cx, cy - d2, zBase + 1.0 + towerH * 0.33],
    [cx, cy + d2, zBase + 1.0 + towerH * 0.33],
    [cx - d2, cy, zBase + 1.0 + towerH * 0.33],
    [cx + d2, cy, zBase + 1.0 + towerH * 0.33],
  ]);

  // Tier 3 diagonal corner mini urushringas (Kona-Shringas)
  const d3 = baseR * 0.62;
  emitUru(`${tag}_u3`, baseR * 0.26, towerH * 0.30, 'sandstone_pink', 'sandstone_pink', [
    [cx - d3, cy - d3, zBase + 1.0 + towerH * 0.08],
    [cx + d3, cy - d3, zBase + 1.0 + towerH * 0.08],
    [cx - d3, cy + d3, zBase + 1.0 + towerH * 0.08],
    [cx + d3, cy + d3, zBase + 1.0 + towerH * 0.08],
  ]);

  // Griva neck + Amalaka + Golden Kalasha + Dhwaja Dand pole
  const zTop = zBase + 0.95 + towerH;
  const amR = baseR * 0.40;
  const amH = totalH * 0.068;
  lines.push(`${tag}_griva = cyl(${fmt(amR * 0.72)}, 0.58, segs=24, at=(${fmt(cx)}, ${fmt(cy)}, ${fmt(zTop + 0.26)}))
  | mat("sandstone_dark", color=sandstone_dark, metallic=0.0, roughness=0.68)
  | smooth(angle=50)
  | group("shikhars/${tag}")`);
  lines.push(amalakaCode(`${tag}_amalaka`, amR, amH, cx, cy, zTop + 0.44, 22, `shikhars/${tag}`, 'sandstone_warm', 'sandstone_warm'));
  lines.push(`${tag}_kalasha = revolve(${pts2(kalashaProfile(kScale))}, segs=28)
  | move(${fmt(cx)}, ${fmt(cy)}, ${fmt(zTop + 0.44 + amH - 0.06)})
  | mat("gold_kalash", color=gold_kalash, metallic=0.95, roughness=0.16)
  | smooth(angle=60)
  | group("shikhars/${tag}")`);
  const poleH = 4.6 * (kScale / 1.15);
  lines.push(`${tag}_pole = cyl(0.055, ${fmt(poleH)}, segs=12, z0=${fmt(zTop - 0.35)})
  | move(${fmt(cx)}, ${fmt(cy + amR * 0.42)}, 0)
  | mat("brass_pole", color=brass_pole, metallic=0.90, roughness=0.25)
  | smooth(angle=55)
  | group("shikhars/${tag}")`);

  return lines.join('\n\n');
}

function samaranCode(tag, cx, cy, zBase, halfW, totalH, tiers) {
  const lines = [`# --- SAMARAN DOME: ${tag} ---`];
  const names = [];
  for (let i = 0; i < tiers; i++) {
    const w = halfW * (1 - i * 0.072);
    const z0 = zBase + (totalH / tiers) * i;
    const z1 = zBase + (totalH / tiers) * (i + 1) - 0.04;
    const poly = [
      [-w, -w * 0.45], [-w * 0.45, -w], [w * 0.45, -w], [w, -w * 0.45],
      [w, w * 0.45], [w * 0.45, w], [-w * 0.45, w], [-w, w * 0.45],
    ];
    const sn = `_${tag}_s${i}`;
    lines.push(`${sn} = extrude2d(${pts2(poly)}, ${fmt(z0)}, ${fmt(z1)})`);
    names.push(sn);
  }
  lines.push(`${tag}_body = union([${names.join(', ')}])
  | move(${fmt(cx)}, ${fmt(cy)}, 0)
  | mat("sandstone_pink", color=sandstone_pink, metallic=0.0, roughness=0.60)
  | smooth(angle=30)
  | group("domes/${tag}")`);
  lines.push(amalakaCode(`${tag}_am`, halfW * 0.28, totalH * 0.14, cx, cy, zBase + totalH - 0.06, 16, `domes/${tag}`));
  lines.push(`${tag}_kal = revolve(${pts2(kalashaProfile(halfW * 0.18))}, segs=22)
  | move(${fmt(cx)}, ${fmt(cy)}, ${fmt(zBase + totalH + totalH * 0.14 - 0.14)})
  | mat("gold_kalash", color=gold_kalash, metallic=0.95, roughness=0.16)
  | smooth(angle=60)
  | group("domes/${tag}")`);
  return lines.join('\n\n');
}

function chhatriCode(tag, cx, cy, zBase) {
  const domeProf = [
    [0.0, 0.0], [1.28, 0.0], [1.32, 0.32], [1.20, 0.72],
    [0.95, 1.15], [0.58, 1.48], [0.28, 1.66], [0.0, 1.74],
  ];
  return `# --- CHHATRI: ${tag} ---
${tag}_base = box(2.8, 2.8, 0.35, z0=${fmt(zBase)})
  | move(${fmt(cx)}, ${fmt(cy)}, 0)
  | mat("sandstone_dark", color=sandstone_dark, metallic=0.0, roughness=0.70)
  | group("chhatris/${tag}")
_${tag}_pil = cyl(0.16, 2.15, segs=10, z0=${fmt(zBase + 0.35)})
  | mat("marble_cream", color=marble_cream, metallic=0.0, roughness=0.35)
  | smooth(angle=40)
inst(_${tag}_pil, at=${pts3([[cx - 1, cy - 1, 0], [cx + 1, cy - 1, 0], [cx - 1, cy + 1, 0], [cx + 1, cy + 1, 0]])}, group="chhatris/${tag}", name="${tag}_pillars")
${tag}_eave = box(3.25, 3.25, 0.24, z0=${fmt(zBase + 2.50)})
  | bevel(bottom_rim, 0.08, segs=1)
  | move(${fmt(cx)}, ${fmt(cy)}, 0)
  | mat("sandstone_warm", color=sandstone_warm, metallic=0.0, roughness=0.58)
  | group("chhatris/${tag}")
${tag}_dome = revolve(${pts2(domeProf)}, segs=24)
  | move(${fmt(cx)}, ${fmt(cy)}, ${fmt(zBase + 2.74)})
  | mat("sandstone_pink", color=sandstone_pink, metallic=0.0, roughness=0.56)
  | smooth(angle=60)
  | group("chhatris/${tag}")
${tag}_kal = revolve(${pts2(kalashaProfile(0.45))}, segs=20)
  | move(${fmt(cx)}, ${fmt(cy)}, ${fmt(zBase + 4.40)})
  | mat("gold_kalash", color=gold_kalash, metallic=0.95, roughness=0.16)
  | smooth(angle=60)
  | group("chhatris/${tag}")`;
}

// ---------- 1. REFINED JAGATI PLINTH ----------
const cheekProf = [
  [0.0, 0.0], [5.3, 0.0], [5.3, 0.72], [4.6, 0.92],
  [3.9, 1.32], [3.0, 1.85], [1.8, 2.52], [0.6, 2.98], [0.0, 3.05],
];
const urnProf = [
  [0.0, 0.0], [0.38, 0.0], [0.38, 0.14], [0.24, 0.28],
  [0.34, 0.50], [0.28, 0.72], [0.14, 0.86], [0.18, 0.96],
  [0.06, 1.15], [0.0, 1.24],
];

const jagatiScript = `# BAPS Aksharwadi Mandir Bhavnagar — Jagati Plinth & Ceremonial Stairs
sandstone_pink = (0.79, 0.56, 0.45)
sandstone_dark = (0.65, 0.43, 0.33)
sandstone_trim = (0.86, 0.68, 0.56)
marble_cream = (0.94, 0.91, 0.86)
marble_border = (0.81, 0.70, 0.57)
kota_stone = (0.64, 0.65, 0.62)

def slab(wx, wy, z0, z1, ch=0.18) = extrude2d([(-wx/2+ch,-wy/2),(wx/2-ch,-wy/2),(wx/2,-wy/2+ch),(wx/2,wy/2-ch),(wx/2-ch,wy/2),(-wx/2+ch,wy/2),(-wx/2,wy/2-ch),(-wx/2,-wy/2+ch)], z0, z1)

apron = slab(35.0, 46.0, 0.0, 0.14, 0.8) | move(0, 2.0, 0) | mat("kota_apron", color=kota_stone, metallic=0.0, roughness=0.72) | smooth(angle=30) | group("plinth")
p_base = slab(29.8, 39.8, 0.14, 0.52, 0.35) | move(0, 2.0, 0) | mat("sandstone_dark", color=sandstone_dark, metallic=0.0, roughness=0.76) | smooth(angle=30) | group("plinth")
p_belly = slab(29.1, 39.1, 0.52, 0.98, 0.42) | move(0, 2.0, 0) | bevel(top_rim, 0.14, segs=2) | mat("sandstone_pink", color=sandstone_pink, metallic=0.0, roughness=0.68) | smooth(angle=40) | group("plinth")
p_frieze = slab(27.8, 37.8, 0.98, 1.48, 0.25) | move(0, 2.0, 0) | mat("sandstone_dark", color=sandstone_dark, metallic=0.0, roughness=0.80) | smooth(angle=30) | group("plinth")

_dentil_proto = box(0.32, 0.42, 0.44, z0=1.01) | bevel(vertical, 0.04, segs=1) | mat("sandstone_trim", color=sandstone_trim, metallic=0.0, roughness=0.66)
inst(_dentil_proto, at=[(x, -17.02, 0) for x in [(-12.5 + i * 2.5) for i in range(11)]], group="plinth/dentils", name="dentil_front")
inst(_dentil_proto, at=[(x, 21.02, 0) for x in [(-12.5 + i * 2.5) for i in range(11)]], group="plinth/dentils", name="dentil_back")
_dentil_side = box(0.42, 0.32, 0.44, z0=1.01) | bevel(vertical, 0.04, segs=1) | mat("sandstone_trim", color=sandstone_trim, metallic=0.0, roughness=0.66)
inst(_dentil_side, at=[(-14.02, y, 0) for y in [(-14.5 + i * 2.75) for i in range(13)]], group="plinth/dentils", name="dentil_left")
inst(_dentil_side, at=[(14.02, y, 0) for y in [(-14.5 + i * 2.75) for i in range(13)]], group="plinth/dentils", name="dentil_right")

p_cornice = slab(29.2, 39.2, 1.48, 1.88, 0.35) | move(0, 2.0, 0) | bevel(bottom_rim, 0.12, segs=2) | mat("sandstone_trim", color=sandstone_trim, metallic=0.0, roughness=0.64) | smooth(angle=35) | group("plinth")
p_deck = slab(28.4, 38.4, 1.88, 2.40, 0.28) | move(0, 2.0, 0) | mat("sandstone_pink", color=sandstone_pink, metallic=0.0, roughness=0.68) | smooth(angle=30) | group("plinth")
p_marble_floor = slab(26.6, 36.6, 2.38, 2.44, 0.20) | move(0, 2.0, 0) | mat("marble_cream", color=marble_cream, metallic=0.0, roughness=0.14) | smooth(angle=25) | group("plinth")
p_border_l = box(0.45, 25.0, 0.018, at=(-10.2, 1.2, 2.445)) | mat("marble_inlay", color=marble_border, metallic=0.0, roughness=0.18) | group("plinth")
p_border_r = box(0.45, 25.0, 0.018, at=(10.2, 1.2, 2.445)) | mat("marble_inlay", color=marble_border, metallic=0.0, roughness=0.18) | group("plinth")
p_lotus_ring = pipe(3.4, 2.95, 0.02, segs=48, at=(0, -3.2, 2.44)) | mat("marble_inlay", color=marble_border, metallic=0.0, roughness=0.16) | smooth(angle=45) | group("plinth")
p_lotus_core = cyl(1.2, 0.022, segs=24, at=(0, -3.2, 2.44)) | mat("sandstone_trim", color=sandstone_trim, metallic=0.0, roughness=0.22) | smooth(angle=45) | group("plinth")

n_steps = 12
sr = 2.40 / n_steps
sd = 0.40
_fs = [box(8.4, sd * (n_steps - i) + 0.6, sr, at=(0, -17.0 - (sd * (n_steps - i)) / 2, sr * i + sr / 2)) for i in range(n_steps)]
front_stairs = union(_fs) | mat("marble_steps", color=marble_cream, metallic=0.0, roughness=0.26) | smooth(angle=25) | group("plinth/stairs")

_cheek_proto = extrude2d(${pts2(cheekProf)}, -0.45, 0.45, plane="yz") | rot(0, 0, 180) | bevel(sharp, 0.04, segs=1) | mat("sandstone_pink", color=sandstone_pink, metallic=0.0, roughness=0.66) | smooth(angle=35)
inst(_cheek_proto, at=[(-4.65, -16.9, 0.0), (4.65, -16.9, 0.0)], group="plinth/stairs", name="front_cheeks")

_urn_proto = revolve(${pts2(urnProf)}, segs=24) | mat("sandstone_trim", color=sandstone_trim, metallic=0.0, roughness=0.58) | smooth(angle=55)
inst(_urn_proto, at=[(-4.65, -21.75, 0.72), (4.65, -21.75, 0.72), (-4.65, -17.35, 3.02), (4.65, -17.35, 3.02)], group="plinth/stairs", name="stair_urns")

_ssl = [box(sd * (n_steps - i) + 0.5, 4.2, sr, at=(-14.1 - (sd * (n_steps - i)) / 2, -3.2, sr * i + sr / 2)) for i in range(n_steps)]
side_stairs_l = union(_ssl) | mat("marble_steps", color=marble_cream, metallic=0.0, roughness=0.28) | group("plinth/stairs")
_ssr = [box(sd * (n_steps - i) + 0.5, 4.2, sr, at=(14.1 + (sd * (n_steps - i)) / 2, -3.2, sr * i + sr / 2)) for i in range(n_steps)]
side_stairs_r = union(_ssr) | mat("marble_steps", color=marble_cream, metallic=0.0, roughness=0.28) | group("plinth/stairs")
_rst = [box(4.8, sd * (n_steps - i) + 0.5, sr, at=(0, 21.1 + (sd * (n_steps - i)) / 2, sr * i + sr / 2)) for i in range(n_steps)]
rear_stairs = union(_rst) | mat("marble_steps", color=marble_cream, metallic=0.0, roughness=0.28) | group("plinth/stairs")

_ped_proto = box(1.1, 1.1, 0.95, z0=2.40) | bevel(top_rim, 0.08, segs=1) | mat("sandstone_dark", color=sandstone_dark, metallic=0.0, roughness=0.70)
inst(_ped_proto, at=[(-13.4, -16.4, 0), (13.4, -16.4, 0), (-13.4, 20.4, 0), (13.4, 20.4, 0)], group="plinth", name="corner_ped")
`;

// ---------- 2. REFINED JAALI SCREEN (clean inner lattice margins) ----------
const jaaliScript = `# BAPS Aksharwadi Mandir Bhavnagar — Refined Perforated Sandstone Jaali Balustrade
sandstone_pink = (0.80, 0.57, 0.45)
sandstone_trim = (0.86, 0.68, 0.56)
marble_cream = (0.93, 0.90, 0.85)

_frame = box(3.52, 0.18, 0.92, z0=0.0)
_cut_win = box(3.16, 0.34, 0.60, at=(0, 0, 0.46))

_jaali_core = box(3.20, 0.11, 0.64, at=(0, 0, 0.46))
_diamond = box(0.20, 0.30, 0.20) | rot(0, 45, 0)
_holes_r1 = [(-1.26 + i * 0.42, 0, 0.46) for i in range(7)]
_holes_r2 = [(-1.05 + i * 0.42, 0, 0.64) for i in range(6)]
_holes_r3 = [(-1.05 + i * 0.42, 0, 0.28) for i in range(6)]

jaali_lattice = _jaali_core
  | cut(_diamond, at=_holes_r1)
  | cut(_diamond, at=_holes_r2)
  | cut(_diamond, at=_holes_r3)
  | mat("jaali_stone", color=sandstone_trim, metallic=0.0, roughness=0.68)
  | smooth(angle=25)
  | group("jaali")

jaali_frame = _frame
  | cut(_cut_win)
  | bevel(top_rim, 0.03, segs=1)
  | mat("jaali_frame", color=sandstone_pink, metallic=0.0, roughness=0.64)
  | smooth(angle=30)
  | group("jaali")

jaali_cap = box(3.64, 0.28, 0.10, z0=0.92)
  | bevel(top_rim, 0.025, segs=2)
  | mat("jaali_cap", color=marble_cream, metallic=0.0, roughness=0.35)
  | smooth(angle=35)
  | group("jaali")
`;

// ---------- 3. REFINED SMOOTH SCALLOPED KIRTITORANA ARCH ----------
function buildToranaPoints() {
  // Smooth 5-lobed cusped Hindu arch from x=+1.62 counter-clockwise to -1.62
  const pts = [[-1.82, 0.0], [1.82, 0.0], [1.82, -1.55]];
  const lobes = 5;
  const steps = 35;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps; // 0 = right, 1 = left
    const ang = t * Math.PI;
    const baseRx = 1.62;
    const baseRz = 1.32;
    const cusp = Math.abs(Math.sin(t * lobes * Math.PI)) * 0.11;
    const x = Math.cos(ang) * (baseRx - cusp * 0.55);
    const z = -1.55 + Math.sin(ang) * (baseRz + cusp * 0.72);
    pts.push([x, z]);
  }
  pts.push([-1.82, -1.55]);
  return pts;
}

const toranaScript = `# BAPS Aksharwadi Mandir Bhavnagar — Smooth 7-Cusped Kirtitorana Archway
marble_carved = (0.94, 0.90, 0.84)
sandstone_trim = (0.85, 0.66, 0.54)
gold_accent = (0.90, 0.72, 0.28)

torana_body = extrude2d(${pts2(buildToranaPoints())}, -0.18, 0.18, plane="xz")
  | mat("torana_marble", color=marble_carved, metallic=0.0, roughness=0.34)
  | smooth(angle=35)
  | group("torana")

arch_rib_outer = arc_tube(center=(0, -0.19, -1.55), rx=1.68, rz=1.44, start=10, end=170, r=0.042)
  | mat("torana_trim", color=sandstone_trim, metallic=0.0, roughness=0.52)
  | smooth(angle=55)
  | group("torana")

arch_rib_back = arc_tube(center=(0, 0.19, -1.55), rx=1.68, rz=1.44, start=10, end=170, r=0.042)
  | mat("torana_trim", color=sandstone_trim, metallic=0.0, roughness=0.52)
  | smooth(angle=55)
  | group("torana")

lotus_drop = revolve([(0.0,0.0),(0.14,0.0),(0.12,-0.10),(0.18,-0.22),(0.11,-0.34),(0.04,-0.46),(0.0,-0.52)], segs=20)
  | move(0, 0, -0.18)
  | mat("torana_gold", color=gold_accent, metallic=0.88, roughness=0.26)
  | smooth(angle=55)
  | group("torana")
`;

// ---------- 4. HERO SUPERSTRUCTURE ----------
const domeOuterProf = [
  [0.0, 7.42], [5.55, 7.42], [5.55, 10.65], [5.85, 10.95], [5.85, 11.35],
  [5.45, 11.75], [5.15, 12.85], [4.45, 14.15], [3.45, 15.35],
  [2.15, 16.25], [0.85, 16.68], [0.0, 16.78],
];

const domeInnerProf = [
  [0.0, 7.00], [4.85, 7.00], [4.85, 8.65], [4.75, 9.65],
  [4.58, 10.65], [4.28, 11.55], [3.98, 12.25], [3.30, 13.10],
  [2.85, 13.75], [1.98, 14.35], [1.65, 14.85], [0.78, 15.22],
  [0.58, 15.58], [0.0, 15.65],
];

const chandProf = [
  [0.0, 15.65], [0.36, 15.55], [0.18, 15.15], [0.06, 14.95],
  [0.06, 13.05], [0.42, 12.85], [0.78, 12.50], [0.64, 12.15],
  [0.92, 11.90], [0.58, 11.55], [0.28, 11.20], [0.0, 10.95],
];

const dUruPts = [];
for (let i = 0; i < 8; i++) {
  const a = (2 * Math.PI * i) / 8 + Math.PI / 8;
  dUruPts.push([5.45 * Math.cos(a), -3.2 + 5.45 * Math.sin(a), 8.60]);
}

const dUruRings = [];
for (let i = 0; i <= 7; i++) {
  const t = i / 7;
  dUruRings.push(`(${fmt(3.2 * t)}, ${pts2(rathaPts(0.92, 0.92, skScale(t)))})`);
}

const superScript = `# BAPS Aksharwadi Mandir Bhavnagar — Hero Superstructure
# Entablature + Chhajja Eaves + Hollow Coffered Rangamandap Dome + 3 Shikhars + Samaran Domes + 4 Chhatris
sandstone_pink = (0.81, 0.58, 0.46)
sandstone_dark = (0.66, 0.43, 0.33)
sandstone_warm = (0.86, 0.67, 0.53)
marble_cream = (0.94, 0.91, 0.86)
marble_inner = (0.96, 0.93, 0.88)
gold_kalash = (0.94, 0.76, 0.28)
brass_pole = (0.82, 0.64, 0.26)

# Roof Deck with hollow opening over Rangamandap (0, -3.2)
_roof_slab = box(24.6, 35.6, 1.16, z0=7.44) | move(0, 2.2, 0)
_dome_cut = cyl(4.85, 2.2, segs=16, at=(0, -3.2, 8.0))
roof_deck = _roof_slab | cut(_dome_cut) | mat("sandstone_pink", color=sandstone_pink, metallic=0.0, roughness=0.66) | smooth(angle=30) | group("entablature")

# Deep overhanging Chhajja stone eaves
_chh_out = extrude2d([(-13.5,-16.8),(13.5,-16.8),(13.5,21.2),(-13.5,21.2)], 7.42, 7.72)
_chh_in = extrude2d([(-12.1,-15.4),(12.1,-15.4),(12.1,19.8),(-12.1,19.8)], 7.15, 7.98)
chhajja_eave = _chh_out | cut(_chh_in) | bevel(top_rim, 0.14, segs=1) | mat("sandstone_dark", color=sandstone_dark, metallic=0.0, roughness=0.70) | smooth(angle=30) | group("entablature")

# Roof parapet walls
_par_out = box(24.8, 35.8, 0.62, z0=8.60) | move(0, 2.2, 0)
_par_in = box(23.8, 34.8, 1.10, z0=8.42) | move(0, 2.2, 0)
roof_parapet = _par_out | cut(_par_in) | mat("sandstone_warm", color=sandstone_warm, metallic=0.0, roughness=0.60) | smooth(angle=30) | group("entablature")

# Kangura merlon battlements
_merlon = extrude2d([(-0.28,0.0),(0.28,0.0),(0.28,0.34),(0.0,0.60),(-0.28,0.34)], -0.14, 0.14, plane="xz") | mat("sandstone_trim", color=sandstone_warm, metallic=0.0, roughness=0.62)
inst(_merlon, at=[(-11.0 + i * 2.0, -15.65, 9.20) for i in range(12)], group="entablature/merlons", name="merlon_f")
inst(_merlon, at=[(-11.0 + i * 2.0, 20.05, 9.20) for i in range(12)], group="entablature/merlons", name="merlon_b")
_merlon_s = _merlon | rot(0, 0, 90)
inst(_merlon_s, at=[(-12.35, -14.0 + i * 2.3, 9.20) for i in range(15)], group="entablature/merlons", name="merlon_l")
inst(_merlon_s, at=[(12.35, -14.0 + i * 2.3, 9.20) for i in range(15)], group="entablature/merlons", name="merlon_r")

# Front projecting Mukhamandap portico roof
mukha_roof = box(10.8, 3.6, 1.05, z0=7.44) | move(0, -16.6, 0) | bevel(bottom_rim, 0.12, segs=1) | mat("sandstone_warm", color=sandstone_warm, metallic=0.0, roughness=0.62) | group("entablature")

# Grand Hollow Coffered Rangamandap Dome (Ghummat) at (0, -3.2)
_dome_outer = revolve(${pts2(domeOuterProf)}, segs=36)
_dome_inner = revolve(${pts2(domeInnerProf)}, segs=36)
main_dome_shell = _dome_outer
  | cut(_dome_inner)
  | move(0, -3.2, 0)
  | mat("marble_dome", color=marble_inner, metallic=0.0, roughness=0.28)
  | smooth(angle=55)
  | group("domes/main_ghummat")

_ext_rib = arc_tube(center=(0, 0, 11.55), rx=5.32, rz=5.20, start=10, end=86, r=0.14)
  | mat("sandstone_pink", color=sandstone_pink, metallic=0.0, roughness=0.58)
  | smooth(angle=55)
main_dome_ribs = _ext_rib | pattern_radial(16, r=0.0, axis=z) | move(0, -3.2, 0) | group("domes/main_ghummat")

main_dome_drum = pipe(5.98, 5.45, 0.72, segs=16, z0=10.65)
  | move(0, -3.2, 0)
  | mat("sandstone_dark", color=sandstone_dark, metallic=0.0, roughness=0.68)
  | smooth(angle=35)
  | group("domes/main_ghummat")

${amalakaCode('main_dome_amalaka', 1.85, 0.85, 0, -3.2, 16.65, 22, 'domes/main_ghummat')}

main_dome_kalasha = revolve(${pts2(kalashaProfile(1.08))}, segs=28)
  | move(0, -3.2, 17.42)
  | mat("gold_kalash", color=gold_kalash, metallic=0.95, roughness=0.16)
  | smooth(angle=60)
  | group("domes/main_ghummat")

dome_chandelier = revolve(${pts2(chandProf)}, segs=24)
  | move(0, -3.2, 0)
  | mat("gold_kalash", color=gold_kalash, metallic=0.92, roughness=0.16)
  | smooth(angle=60)
  | group("domes/main_ghummat")

_d_uru_t = loft([${dUruRings.join(', ')}], segs=28)
_d_uru_a = revolve(${pts2([[0, 3.15], [0.34, 3.20], [0.42, 3.36], [0.34, 3.50], [0, 3.56]])}, segs=16)
_d_uru_k = revolve(${pts2(kalashaProfile(0.24).map(([rr, zz]) => [rr, zz + 3.52]))}, segs=14)
_d_uru = union([_d_uru_t, _d_uru_a, _d_uru_k]) | mat("sandstone_pink", color=sandstone_pink, metallic=0.0, roughness=0.60) | smooth(angle=38)
inst(_d_uru, at=${pts3(dUruPts)}, group="domes/main_ghummat", name="dome_urushringas")

${samaranCode('mukhamandap_samaran', 0.0, -12.6, 8.60, 4.1, 4.4, 9)}
${samaranCode('left_samaran', -8.4, -3.2, 8.60, 3.2, 3.6, 8)}
${samaranCode('right_samaran', 8.4, -3.2, 8.60, 3.2, 3.6, 8)}

${cleanBuildShikhar('mula_shikhar', 0.0, 14.5, 8.60, 4.7, 22.8, 1.25)}
${cleanBuildShikhar('left_shikhar', -7.6, 14.5, 8.60, 3.5, 16.4, 0.92)}
${cleanBuildShikhar('right_shikhar', 7.6, 14.5, 8.60, 3.5, 16.4, 0.92)}

${chhatriCode('chhatri_fl', -10.4, -14.2, 8.60)}
${chhatriCode('chhatri_fr', 10.4, -14.2, 8.60)}
${chhatriCode('chhatri_bl', -10.4, 18.6, 8.60)}
${chhatriCode('chhatri_br', 10.4, 18.6, 8.60)}
`;

// ---------- 5. GARBHAGRUHA SANCTUM + REAR RATHA BUTTRESSES + TRIPLE SINHASAN ----------
function sinhasanCode(tag, cx, cy, sw, scaleM) {
  const lotus = (ms) => [[0, 0], [0.28 * ms, 0], [0.32 * ms, 0.12 * ms], [0.22 * ms, 0.22 * ms]];
  const robe = (ms) => [
    [0.20 * ms, 0.22 * ms], [0.19 * ms, 0.65 * ms], [0.16 * ms, 0.95 * ms],
    [0.21 * ms, 1.28 * ms], [0.14 * ms, 1.44 * ms], [0.08 * ms, 1.50 * ms],
    [0.12 * ms, 1.66 * ms], [0.11 * ms, 1.82 * ms], [0.0, 1.90 * ms],
  ];
  const crown = (ms) => [
    [0.0, 1.86 * ms], [0.13 * ms, 1.88 * ms], [0.10 * ms, 2.04 * ms],
    [0.05 * ms, 2.18 * ms], [0.0, 2.26 * ms],
  ];
  const m1s = scaleM;
  const m2s = scaleM * 0.94;
  return `# --- SINHASAN: ${tag} ---
_${tag}_d1 = box(${fmt(sw)}, 2.3, 0.42, z0=2.44) | move(${fmt(cx)}, ${fmt(cy)}, 0)
_${tag}_d2 = box(${fmt(sw * 0.88)}, 1.85, 0.46, z0=2.86) | move(${fmt(cx)}, ${fmt(cy + 0.16)}, 0)
_${tag}_d3 = box(${fmt(sw * 0.76)}, 1.45, 0.24, z0=3.32) | move(${fmt(cx)}, ${fmt(cy + 0.26)}, 0)
${tag}_dais = union([_${tag}_d1, _${tag}_d2, _${tag}_d3]) | mat("sinhasan_marble", color=marble_white, metallic=0.0, roughness=0.20) | smooth(angle=30) | group("garbhagruha/shrines")

_${tag}_pl = cyl(0.11, 2.65, segs=14, z0=3.56) | move(${fmt(cx - sw * 0.30)}, ${fmt(cy + 0.15)}, 0)
_${tag}_pr = cyl(0.11, 2.65, segs=14, z0=3.56) | move(${fmt(cx + sw * 0.30)}, ${fmt(cy + 0.15)}, 0)
_${tag}_ar = arc_tube(center=(${fmt(cx)}, ${fmt(cy + 0.15)}, 5.45), rx=${fmt(sw * 0.30)}, rz=0.72, start=0, end=180, r=0.09)
_${tag}_rf = box(${fmt(sw * 0.76)}, 0.95, 0.26, z0=6.18) | move(${fmt(cx)}, ${fmt(cy + 0.22)}, 0) | bevel(top_rim, 0.06, segs=1)
${tag}_frame = union([_${tag}_pl, _${tag}_pr, _${tag}_ar, _${tag}_rf]) | mat("sinhasan_gold", color=gold_shrine, metallic=0.92, roughness=0.20) | smooth(angle=45) | group("garbhagruha/shrines")

_${tag}_m1l = revolve(${pts2(lotus(m1s))}, segs=20)
_${tag}_m1r = revolve(${pts2(robe(m1s))}, segs=20)
${tag}_m1_body = union([_${tag}_m1l, _${tag}_m1r]) | move(${fmt(cx - sw * 0.14)}, ${fmt(cy + 0.35)}, 3.56) | mat("murti_ivory", color=marble_ivory, metallic=0.05, roughness=0.26) | smooth(angle=55) | group("garbhagruha/shrines")
${tag}_m1_crown = revolve(${pts2(crown(m1s))}, segs=18) | move(${fmt(cx - sw * 0.14)}, ${fmt(cy + 0.35)}, 3.56) | mat("sinhasan_gold", color=gold_shrine, metallic=0.94, roughness=0.18) | smooth(angle=55) | group("garbhagruha/shrines")

_${tag}_m2l = revolve(${pts2(lotus(m2s))}, segs=20)
_${tag}_m2r = revolve(${pts2(robe(m2s))}, segs=20)
${tag}_m2_body = union([_${tag}_m2l, _${tag}_m2r]) | move(${fmt(cx + sw * 0.14)}, ${fmt(cy + 0.35)}, 3.56) | mat("murti_ivory", color=marble_ivory, metallic=0.05, roughness=0.26) | smooth(angle=55) | group("garbhagruha/shrines")
${tag}_m2_crown = revolve(${pts2(crown(m2s))}, segs=18) | move(${fmt(cx + sw * 0.14)}, ${fmt(cy + 0.35)}, 3.56) | mat("sinhasan_gold", color=gold_shrine, metallic=0.94, roughness=0.18) | smooth(angle=55) | group("garbhagruha/shrines")

${tag}_halo = cyl(${fmt(0.75 * scaleM)}, 0.05, segs=24, axis=y) | move(${fmt(cx)}, ${fmt(cy + 0.68)}, 4.95) | mat("prabha_gold", color=saffron_glow, metallic=0.88, roughness=0.18) | smooth(angle=50) | group("garbhagruha/shrines")

_${tag}_rl = box(${fmt(sw + 0.3)}, 0.07, 0.07, at=(${fmt(cx)}, ${fmt(cy - 1.55)}, 3.22))
_${tag}_rp1 = cyl(0.04, 0.78, segs=10, z0=2.44) | move(${fmt(cx - sw * 0.48)}, ${fmt(cy - 1.55)}, 0)
_${tag}_rp2 = cyl(0.04, 0.78, segs=10, z0=2.44) | move(${fmt(cx + sw * 0.48)}, ${fmt(cy - 1.55)}, 0)
${tag}_katheda = union([_${tag}_rl, _${tag}_rp1, _${tag}_rp2]) | mat("brass_rail", color=bronze_bell, metallic=0.90, roughness=0.28) | smooth(angle=45) | group("garbhagruha/shrines")`;
}

function rearButtressCode(tag, bx, bw, bd) {
  return `_${tag}_p = box(${fmt(bw)}, ${fmt(bd)}, 5.0, z0=2.44) | move(${fmt(bx)}, ${fmt(19.2 + bd / 2)}, 0) | bevel(vertical, 0.08, segs=1)
_${tag}_h = box(${fmt(bw + 0.55)}, ${fmt(bd + 0.45)}, 0.36, z0=6.35) | move(${fmt(bx)}, ${fmt(19.2 + bd / 2 + 0.1)}, 0)
_${tag}_t = box(${fmt(bw * 0.58)}, 0.18, 2.25, z0=3.45) | move(${fmt(bx)}, ${fmt(19.2 + bd + 0.02)}, 0)
${tag} = union([_${tag}_p, _${tag}_h, _${tag}_t]) | mat("sandstone_warm", color=sandstone_warm, metallic=0.0, roughness=0.60) | smooth(angle=30) | group("garbhagruha/rear")`;
}

const bellProf = [
  [0.0, 0.0], [0.04, 0.0], [0.04, -1.35], [0.09, -1.42],
  [0.11, -1.62], [0.18, -1.80], [0.28, -1.94], [0.22, -1.94],
  [0.14, -1.80], [0.0, -1.78],
];
const diyaProf = [
  [0.0, 0.0], [0.26, 0.0], [0.22, 0.08], [0.07, 0.18],
  [0.05, 0.92], [0.14, 0.98], [0.24, 1.05], [0.18, 1.12],
  [0.04, 1.14], [0.06, 1.32], [0.0, 1.38],
];

const sanctumScript = `# BAPS Aksharwadi Mandir Bhavnagar — Garbhagruha Sanctum, Rear Buttresses & Triple Sinhasan
sandstone_pink = (0.80, 0.57, 0.45)
sandstone_dark = (0.67, 0.44, 0.34)
sandstone_warm = (0.86, 0.67, 0.53)
marble_white = (0.95, 0.93, 0.89)
marble_ivory = (0.92, 0.86, 0.78)
gold_shrine = (0.93, 0.75, 0.27)
bronze_bell = (0.76, 0.56, 0.24)
saffron_glow = (0.98, 0.64, 0.22)

_outer = box(22.8, 9.2, 5.0, z0=2.44) | move(0, 14.6, 0)
_niche_c = box(5.4, 5.6, 4.15, z0=2.44) | move(0, 12.6, 0)
_niche_l = box(4.2, 5.2, 3.80, z0=2.44) | move(-7.6, 12.6, 0)
_niche_r = box(4.2, 5.2, 3.80, z0=2.44) | move(7.6, 12.6, 0)
garbha_walls = _outer | cut(_niche_c) | cut(_niche_l) | cut(_niche_r) | mat("sanctum_sandstone", color=sandstone_pink, metallic=0.0, roughness=0.64) | smooth(angle=30) | group("garbhagruha")

back_c = box(5.36, 0.16, 4.12, z0=2.44) | move(0, 15.32, 0) | mat("sanctum_marble", color=marble_white, metallic=0.0, roughness=0.22) | group("garbhagruha")
back_l = box(4.16, 0.16, 3.76, z0=2.44) | move(-7.6, 15.12, 0) | mat("sanctum_marble", color=marble_white, metallic=0.0, roughness=0.22) | group("garbhagruha")
back_r = box(4.16, 0.16, 3.76, z0=2.44) | move(7.6, 15.12, 0) | mat("sanctum_marble", color=marble_white, metallic=0.0, roughness=0.22) | group("garbhagruha")

${rearButtressCode('rb_center', 0.0, 4.6, 1.35)}
${rearButtressCode('rb_left', -7.6, 3.4, 0.95)}
${rearButtressCode('rb_right', 7.6, 3.4, 0.95)}

_sp = box(0.75, 1.15, 5.0, z0=2.44) | bevel(vertical, 0.05, segs=1) | mat("sandstone_dark", color=sandstone_dark, metallic=0.0, roughness=0.68)
inst(_sp, at=[(-11.6, 12.2, 0), (-11.6, 16.5, 0), (11.6, 12.2, 0), (11.6, 16.5, 0)], group="garbhagruha/rear", name="side_buttress")

${sinhasanCode('s_center', 0.0, 13.7, 4.4, 1.05)}
${sinhasanCode('s_left', -7.6, 13.6, 3.4, 0.88)}
${sinhasanCode('s_right', 7.6, 13.6, 3.4, 0.88)}

_bell_proto = revolve(${pts2(bellProf)}, segs=22) | mat("brass_bell", color=bronze_bell, metallic=0.94, roughness=0.22) | smooth(angle=55)
inst(_bell_proto, at=[(0.0, -10.8, 7.44), (-2.2, 7.6, 7.44), (2.2, 7.6, 7.44), (-7.6, 8.2, 7.44), (7.6, 8.2, 7.44)], group="garbhagruha/bells", name="ghantas")

_diya_proto = revolve(${pts2(diyaProf)}, segs=18) | mat("brass_diya", color=gold_shrine, metallic=0.92, roughness=0.22) | smooth(angle=50)
inst(_diya_proto, at=[(-3.1, 10.6, 2.44), (3.1, 10.6, 2.44), (-10.1, 10.6, 2.44), (10.1, 10.6, 2.44), (-2.8, -13.6, 2.44), (2.8, -13.6, 2.44)], group="garbhagruha/diyas", name="diya_stands")
`;

// ---------- 6. CAMPUS TORAN DWAR ENTRANCE GATEWAY ----------
function gateTowerCode(tag, tx) {
  const domeProf = [
    [0.0, 0.0], [1.32, 0.0], [1.36, 0.35], [1.16, 0.95],
    [0.72, 1.52], [0.28, 1.82], [0.0, 1.90],
  ];
  return `${tag}_base = box(3.0, 3.0, 1.2, z0=9.1) | move(${fmt(tx)}, 0, 0) | mat("gate_dark", color=sandstone_dark, metallic=0.0, roughness=0.68) | group("gate/towers")
_${tag}_pil = cyl(0.18, 2.2, segs=10, z0=10.3) | mat("gate_marble", color=marble_cream, metallic=0.0, roughness=0.35) | smooth(angle=40)
inst(_${tag}_pil, at=${pts3([[tx - 1.05, -1.05, 0], [tx + 1.05, -1.05, 0], [tx - 1.05, 1.05, 0], [tx + 1.05, 1.05, 0]])}, group="gate/towers", name="${tag}_pillars")
${tag}_eave = box(3.4, 3.4, 0.28, z0=12.5) | bevel(bottom_rim, 0.08, segs=1) | move(${fmt(tx)}, 0, 0) | mat("gate_trim", color=sandstone_warm, metallic=0.0, roughness=0.58) | group("gate/towers")
${tag}_dome = revolve(${pts2(domeProf)}, segs=24) | move(${fmt(tx)}, 0, 12.78) | mat("gate_sandstone", color=sandstone_pink, metallic=0.0, roughness=0.56) | smooth(angle=60) | group("gate/towers")
${tag}_kal = revolve(${pts2(kalashaProfile(0.55))}, segs=20) | move(${fmt(tx)}, 0, 14.62) | mat("gate_gold", color=gold_kalash, metallic=0.95, roughness=0.16) | smooth(angle=60) | group("gate/towers")`;
}

const gateScript = `# BAPS Aksharwadi Mandir Bhavnagar — Ceremonial Toran Dwar Entrance Gateway
sandstone_pink = (0.80, 0.57, 0.45)
sandstone_dark = (0.66, 0.44, 0.34)
sandstone_warm = (0.86, 0.68, 0.55)
gold_kalash = (0.94, 0.76, 0.28)
marble_cream = (0.94, 0.90, 0.85)

_gate_mass = box(14.0, 3.2, 7.6, z0=0.0)
_arch_rect = box(7.2, 5.0, 4.4, z0=0.0)
_arch_top = cyl(3.6, 5.0, segs=32, axis=y) | move(0, 0, 4.4)
gate_arch = _gate_mass | cut(_arch_rect) | cut(_arch_top) | mat("gate_sandstone", color=sandstone_pink, metallic=0.0, roughness=0.66) | smooth(angle=32) | group("gate")

gate_cornice = box(15.2, 4.1, 0.55, z0=7.6) | bevel(bottom_rim, 0.14, segs=1) | mat("gate_trim", color=sandstone_warm, metallic=0.0, roughness=0.58) | smooth(angle=32) | group("gate")
gate_parapet = box(14.2, 3.4, 0.95, z0=8.15) | mat("gate_dark", color=sandstone_dark, metallic=0.0, roughness=0.70) | group("gate")

${gateTowerCode('tower_l', -5.2)}
${gateTowerCode('tower_r', 5.2)}

crest_base = box(4.6, 3.2, 1.15, z0=9.1) | bevel(top_rim, 0.14, segs=1) | mat("gate_trim", color=sandstone_warm, metallic=0.0, roughness=0.58) | group("gate/crest")
crest_dome = revolve(${pts2([[0, 0], [1.65, 0], [1.58, 0.45], [1.18, 1.10], [0.56, 1.58], [0, 1.78]])}, segs=24) | move(0, 0, 10.25) | mat("gate_sandstone", color=sandstone_pink, metallic=0.0, roughness=0.56) | smooth(angle=60) | group("gate/crest")
crest_kalasha = revolve(${pts2(kalashaProfile(0.72))}, segs=22) | move(0, 0, 11.98) | mat("gate_gold", color=gold_kalash, metallic=0.95, roughness=0.16) | smooth(angle=60) | group("gate/crest")

pillar_l = box(1.8, 3.8, 8.2, z0=0.0) | move(-7.9, 0, 0) | mat("gate_dark", color=sandstone_dark, metallic=0.0, roughness=0.70) | group("gate")
pillar_r = box(1.8, 3.8, 8.2, z0=0.0) | move(7.9, 0, 0) | mat("gate_dark", color=sandstone_dark, metallic=0.0, roughness=0.70) | group("gate")
`;

const jobs = [
  ['jagati_plinth', jagatiScript, 900],
  ['jaali_screen', jaaliScript, 700],
  ['torana_arch', toranaScript, 700],
  ['mandir_superstructure', superScript, 1024],
  ['garbhagruha_sinhasan', sanctumScript, 900],
  ['campus_gate', gateScript, 900],
];

for (const [name, content, size] of jobs) {
  const scPath = path.join(scultaDir, `${name}.sculta`);
  const glbPath = path.join(outDir, `${name}.glb`);
  const pngPath = path.join(previewDir, `${name}.png`);
  fs.writeFileSync(scPath, content, 'utf8');
  console.log(`\n=== Building ${name}.glb ===`);
  const out = execFileSync(scultaBin, [
    'eval', '--strict', '--scene',
    '--out', glbPath,
    '--render', pngPath,
    '--view', 'quad',
    '--size', String(size),
    scPath,
  ], { encoding: 'utf8' });
  const kb = (fs.statSync(glbPath).size / 1024).toFixed(1);
  console.log(out.split('\n').slice(0, 6).join('\n'));
  console.log(`-> Wrote ${glbPath} (${kb} KB)`);
}

// Re-run carved_column too so everything is in one reproducible script
const colGlb = path.join(outDir, 'carved_column.glb');
execFileSync(scultaBin, [
  'eval', '--strict', '--scene',
  '--out', colGlb,
  '--render', path.join(previewDir, 'carved_column.png'),
  '--view', 'quad', '--size', '700',
  path.join(scultaDir, 'carved_column.sculta'),
], { encoding: 'utf8' });
console.log(`\n-> All 7 Sculta GLB assets built successfully!`);
