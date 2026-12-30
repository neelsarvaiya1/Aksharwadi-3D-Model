/**
 * Aksharwadi BAPS Mandir (Bhavnagar) v4 — Official BAPS Spec Sculta-3D Pipeline
 * Generates 13 strict watertight (WT=ok NM=0 B=0) GLB architectural assets:
 *   1. jagati_plinth.glb         (39.0m x 51.5m, 7 carved frieze tiers, front/rear stairs, 3 steel rails)
 *   2. carved_column.glb         (Optimized ~1.8k tris: 12-fluted Solanki pillar, plinth niches, bead collar, AO)
 *   3. torana_arch.glb           (Optimized ~0.8k tris: 7-lobed cusped Kirtitorana w/ lotus buds)
 *   4. jaali_screen.glb          (Pierced rear courtyard balustrade w/ pilasters & beveled cap)
 *   5. mandir_superstructure.glb (24.40m peak Mula-Shikhar, 5 shikhars, 12 domes w/ 7 hollow + cutouts,
 *                                 Garbhagruha mandovar bands & 3 shrine openings, corner pavilions,
 *                                 3 rear Samaran bastions w/ 11-12 phamsana tiers, ZERO duplicate jharukhas!)
 *   6. garbhagruha_sinhasan.glb  (3 marble/gold Sinhasans aligned to v4 Garbhagruha, 5 ghantas, 6 brass stands)
 *   7. akshar_dwar.glb           (Ogival pierced Makara-Torana scroll crowns + 4-pillared mini-chhatris)
 *   8. parikrama_chhatri.glb     (Octagonal terracotta-pink chhatri kiosk w/ ribbed dome)
 *   9. campus_colonnade_bay.glb  (4.2m terracotta-pink arched colonnade bay w/ chhajja & kangura)
 *  10. carved_figure.glb         (NEW: stylized standing relief murti in arched niche stele for 125x instancing)
 *  11. gavaksh.glb               (NEW: carved stone diamond-jaali lattice window for 20x instancing)
 *  12. jharukha.glb              (NEW: projecting 4-colonnette carved stone balcony for 21x instancing)
 *  13. clay_lamp_saucer.glb      (NEW: terracotta oil lamp saucer — ZERO gold/kalash/diya names! — for 152x instancing)
 *
 * Sculta (x, y, z) Z-up -> glTF (x, z, -y) Y-up (front +Z = Sculta -y, rear -Z = Sculta +y).
 */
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

// Shared Bansi Paharpur rose-pink-ochre Rajasthan sandstone palette (calibrated to real photos)
const SANDSTONE_VARS = `sandstone_ochre = (0.81, 0.58, 0.48)
sandstone_dark = (0.63, 0.41, 0.33)
sandstone_warm = (0.87, 0.68, 0.58)`;

// Cruciform Pancha-Ratha serrated cross-section ring (28 vertices)
function rathaPts(rx, ry, s = 1) {
  const pts = [
    [-0.32, -1.00], [0.32, -1.00], [0.32, -0.84], [0.58, -0.84],
    [0.58, -0.66], [0.76, -0.66], [0.76, -0.48], [0.88, -0.48],
    [0.88, -0.32], [1.00, -0.32], [1.00, 0.32], [0.88, 0.32],
    [0.88, 0.48], [0.76, 0.48], [0.76, 0.66], [0.58, 0.66],
    [0.58, 0.84], [0.32, 0.84], [0.32, 1.00], [-0.32, 1.00],
    [-0.32, 0.84], [-0.58, 0.84], [-0.58, 0.66], [-0.76, 0.66],
    [-0.76, 0.48], [-0.88, 0.48], [-0.88, 0.32], [-1.00, 0.32],
    [-1.00, -0.32], [-0.88, -0.32], [-0.88, -0.48], [-0.76, -0.48],
    [-0.76, -0.66], [-0.58, -0.66], [-0.58, -0.84], [-0.32, -0.84],
  ];
  return pts.map(([x, y]) => [x * rx * s, y * ry * s]);
}

// Leaner 20-pt ratha ring for urushringas to keep triangle budget crisp
function rathaLitePts(rx, ry, s = 1) {
  const pts = [
    [-0.36, -1.00], [0.36, -1.00], [0.36, -0.78], [0.78, -0.78],
    [0.78, -0.36], [1.00, -0.36], [1.00, 0.36], [0.78, 0.36],
    [0.78, 0.78], [0.36, 0.78], [0.36, 1.00], [-0.36, 1.00],
    [-0.36, 0.78], [-0.78, 0.78], [-0.78, 0.36], [-1.00, 0.36],
    [-1.00, -0.36], [-0.78, -0.36], [-0.78, -0.78], [-0.36, -0.78],
  ];
  return pts.map(([x, y]) => [x * rx * s, y * ry * s]);
}

// Authentic Nagara rekha-prasada curved bullet profile (blueprint §2)
function skScale(t) {
  return 1.0 - 0.62 * Math.pow(t, 2.05);
}

// Total height of kalashaProfile(s) is 2.48 * s
function kalashaProfile(s) {
  return [
    [0.0, 0.0], [0.46 * s, 0.0], [0.42 * s, 0.20 * s], [0.24 * s, 0.34 * s],
    [0.44 * s, 0.66 * s], [0.40 * s, 0.94 * s], [0.18 * s, 1.16 * s],
    [0.26 * s, 1.36 * s], [0.11 * s, 1.60 * s], [0.16 * s, 1.76 * s],
    [0.045 * s, 2.24 * s], [0.0, 2.48 * s],
  ];
}

function amalakaCode(varName, r, h, cx, cy, z, nRibs = 18, group = 'shikhars', matName = 'sandstone_dark', color = 'sandstone_dark') {
  const nPts = [];
  for (let i = 0; i < nRibs; i++) {
    const a = (2 * Math.PI * i) / nRibs;
    nPts.push([r * 1.04 * Math.cos(a), r * 1.04 * Math.sin(a), h * 0.5]);
  }
  const discProf = [
    [0.0, 0.0], [r * 0.70, 0.0], [r * 0.94, h * 0.22],
    [r, h * 0.50], [r * 0.94, h * 0.78], [r * 0.70, h], [0.0, h],
  ];
  return `_${varName}_disc = revolve(${pts2(discProf)}, segs=24)
_${varName}_notch = cyl(${fmt(r * 0.115)}, ${fmt(h * 1.25)}, segs=6)
${varName} = _${varName}_disc | cut(_${varName}_notch, at=${pts3(nPts)})
  | move(${fmt(cx)}, ${fmt(cy)}, ${fmt(z)})
  | mat("${matName}", color=${color}, metallic=0.0, roughness=0.58)
  | smooth(angle=45)
  | group("${group}")`;
}

// Nagara Shikhar builder — exact world Y heights, zero embedded jharukhas (all 21 instanced separately!)
function buildShikharCode(tag, cx, cy, zBase, baseR, drumR, drumH, towerH, grivaH, amH, peakY, mastTopY, opts = {}) {
  const {
    nBands = 15,
    loftRings = 14,
    withUpperUru = true,
    mastCrossW = 1.02,
    mastR = 0.048,
    poleOffsetY = 0.24,
  } = opts;

  const rings = [];
  for (let i = 0; i <= loftRings; i++) {
    const t = i / loftRings;
    rings.push(`(${fmt(zBase + drumH + towerH * t)}, ${pts2(rathaPts(baseR, baseR, skScale(t)))})`);
  }

  const lines = [`# --- SHIKHAR: ${tag} (exact kalash peak Y=${peakY}, mast top Y=${mastTopY}) ---`];
  // 4-tier molded base drum (pitha collar)
  lines.push(`_${tag}_d0 = extrude2d(${pts2(rathaPts(drumR * 1.02, drumR * 1.02))}, ${fmt(zBase)}, ${fmt(zBase + 0.30)})
_${tag}_d1 = extrude2d(${pts2(rathaPts(drumR * 0.96, drumR * 0.96))}, ${fmt(zBase + 0.30)}, ${fmt(zBase + drumH * 0.56)})
_${tag}_d2 = extrude2d(${pts2(rathaPts(drumR * 1.00, drumR * 1.00))}, ${fmt(zBase + drumH * 0.56)}, ${fmt(zBase + drumH * 0.72)})
_${tag}_d3 = extrude2d(${pts2(rathaPts(drumR * 0.95, drumR * 0.95))}, ${fmt(zBase + drumH * 0.72)}, ${fmt(zBase + drumH - 0.22)})
_${tag}_d4 = extrude2d(${pts2(rathaPts(drumR * 1.03, drumR * 1.03))}, ${fmt(zBase + drumH - 0.22)}, ${fmt(zBase + drumH)})
${tag}_drum = union([_${tag}_d0, _${tag}_d1, _${tag}_d2, _${tag}_d3, _${tag}_d4])
  | move(${fmt(cx)}, ${fmt(cy)}, 0)
  | mat("sandstone_dark", color=sandstone_dark, metallic=0.0, roughness=0.70)
  | smooth(angle=30)
  | vcolor(ao=0.38, low=(0.72,0.66,0.62), high=(1.0,0.99,0.98), axis=z, multiply=true)
  | group("shikhars/${tag}")`);

  // Main curved serrated Pancha-Ratha body
  lines.push(`${tag}_body = loft([${rings.join(', ')}], segs=36)
  | move(${fmt(cx)}, ${fmt(cy)}, 0)
  | mat("sandstone_ochre", color=sandstone_ochre, metallic=0.0, roughness=0.60)
  | smooth(angle=32)
  | vcolor(ao=0.30, low=(0.80,0.75,0.71), high=(1.0,0.99,0.98), axis=z, multiply=true)
  | group("shikhars/${tag}")`);

  // Dense horizontal bhumi-amalaka courses (honeycomb shadow rhythm matching pt4ktx.jpg)
  const bandNames = [];
  for (let i = 0; i < nBands; i++) {
    const t = 0.05 + (0.90 * i) / (nBands - 1);
    const zb = zBase + drumH + towerH * t;
    const bn = `_${tag}_b${i}`;
    const flare = i % 2 === 0 ? 1.046 : 1.028;
    const bh = Math.min(0.11, (towerH / nBands) * 0.20);
    lines.push(`${bn} = extrude2d(${pts2(rathaLitePts(baseR, baseR, skScale(t) * flare))}, ${fmt(zb)}, ${fmt(zb + bh)})`);
    bandNames.push(bn);
  }
  lines.push(`${tag}_bands = union([${bandNames.join(', ')}])
  | move(${fmt(cx)}, ${fmt(cy)}, 0)
  | mat("sandstone_warm", color=sandstone_warm, metallic=0.0, roughness=0.58)
  | smooth(angle=30)
  | group("shikhars/${tag}")`);

  const emitUru = (uName, urx, uh, matC, colC, placements, segs = 20) => {
    const uRings = [];
    for (let i = 0; i <= 6; i++) {
      const t = i / 6;
      uRings.push(`(${fmt(uh * t)}, ${pts2(rathaLitePts(urx, urx, skScale(t)))})`);
    }
    const uAmProf = [[0, uh - 0.03], [urx * 0.38, uh], [urx * 0.46, uh + uh * 0.06], [urx * 0.36, uh + uh * 0.12], [0, uh + uh * 0.14]];
    const uKalProf = kalashaProfile(urx * 0.24).map(([rr, zz]) => [rr, zz + uh * 1.11]);
    lines.push(`_${uName}_t = loft([${uRings.join(', ')}], segs=${segs})
_${uName}_a = revolve(${pts2(uAmProf)}, segs=12)
_${uName}_k = revolve(${pts2(uKalProf)}, segs=10)
_${uName} = union([_${uName}_t, _${uName}_a, _${uName}_k]) | mat("${matC}", color=${colC}, metallic=0.0, roughness=0.58) | smooth(angle=36) | vcolor(ao=0.30, low=(0.80,0.75,0.71), high=(1.0,0.99,0.98), axis=z, multiply=true)
inst(_${uName}, at=${pts3(placements)}, group="shikhars/${tag}", name="${uName}")`);
  };

  // Primary cardinal urushringas
  const d1 = baseR * 0.72;
  emitUru(`${tag}_u1`, baseR * 0.34, towerH * 0.40, 'sandstone_ochre', 'sandstone_ochre', [
    [cx, cy - d1, zBase + drumH], [cx, cy + d1, zBase + drumH],
    [cx - d1, cy, zBase + drumH], [cx + d1, cy, zBase + drumH],
  ], 20);

  // Diagonal corner urushringas
  const d2 = baseR * 0.56;
  emitUru(`${tag}_u2`, baseR * 0.24, towerH * 0.28, 'sandstone_warm', 'sandstone_warm', [
    [cx - d2, cy - d2, zBase + drumH + towerH * 0.08], [cx + d2, cy - d2, zBase + drumH + towerH * 0.08],
    [cx - d2, cy + d2, zBase + drumH + towerH * 0.08], [cx + d2, cy + d2, zBase + drumH + towerH * 0.08],
  ], 20);

  // Upper-tier mini urushringas (characteristic nested tiers in pt4ktx.jpg!)
  if (withUpperUru) {
    const d3 = baseR * 0.46;
    const z3 = zBase + drumH + towerH * 0.38;
    emitUru(`${tag}_u3`, baseR * 0.21, towerH * 0.24, 'sandstone_ochre', 'sandstone_ochre', [
      [cx, cy - d3, z3], [cx, cy + d3, z3],
      [cx - d3, cy, z3], [cx + d3, cy, z3],
    ], 20);
  }

  // Neck (griva), fluted amalaka, and calibrated gold kalasha
  const zTop = zBase + drumH + towerH;
  const amR = baseR * 0.42;
  const amZ = zTop + grivaH - 0.05;
  const kalZ = amZ + amH - 0.05;
  const kScale = (peakY - kalZ) / 2.48;

  lines.push(`${tag}_griva = cyl(${fmt(amR * 0.68)}, ${fmt(grivaH + 0.14)}, segs=20, at=(${fmt(cx)}, ${fmt(cy)}, ${fmt(zTop + grivaH * 0.5 - 0.05)}))
  | mat("sandstone_dark", color=sandstone_dark, metallic=0.0, roughness=0.68)
  | smooth(angle=50)
  | group("shikhars/${tag}")`);
  lines.push(amalakaCode(`${tag}_amalaka`, amR, amH, cx, cy, amZ, 18, `shikhars/${tag}`));
  lines.push(`${tag}_kalasha = revolve(${pts2(kalashaProfile(kScale))}, segs=20)
  | move(${fmt(cx)}, ${fmt(cy)}, ${fmt(kalZ)})
  | mat("gold_kalash", color=gold_kalash, metallic=0.95, roughness=0.16)
  | smooth(angle=60)
  | group("shikhars/${tag}")`);

  // Brass dhwaja-danda T-bar mast rising 1.4-1.8m ABOVE kalash tip w/ vertical end finials (gokqqb.jpg!)
  const poleZ0 = zTop - 0.20;
  const poleH = mastTopY - poleZ0;
  const poleY = cy + amR * poleOffsetY;
  const tBarZ = mastTopY - 0.14;
  const hw = mastCrossW * 0.5 - 0.03;
  lines.push(`_${tag}_mp = cyl(${fmt(mastR)}, ${fmt(poleH)}, segs=8, z0=${fmt(poleZ0)}) | move(${fmt(cx)}, ${fmt(poleY)}, 0)
_${tag}_mt = box(${fmt(mastCrossW)}, 0.065, 0.065, at=(${fmt(cx)}, ${fmt(poleY)}, ${fmt(tBarZ)}))
_${tag}_mf_l = cyl(0.026, 0.22, segs=6, z0=${fmt(tBarZ - 0.06)}) | move(${fmt(cx - hw)}, ${fmt(poleY)}, 0)
_${tag}_mf_r = cyl(0.026, 0.22, segs=6, z0=${fmt(tBarZ - 0.06)}) | move(${fmt(cx + hw)}, ${fmt(poleY)}, 0)
_${tag}_mf_c = cyl(0.030, 0.16, segs=6, z0=${fmt(mastTopY - 0.04)}) | move(${fmt(cx)}, ${fmt(poleY)}, 0)
${tag}_pole = union([_${tag}_mp, _${tag}_mt, _${tag}_mf_l, _${tag}_mf_r, _${tag}_mf_c])
  | mat("brass_pole", color=brass_pole, metallic=0.90, roughness=0.26)
  | smooth(angle=50)
  | group("shikhars/${tag}")`);

  return lines.join('\n\n');
}

// Hollow large dome (shell + roof_slab cutout so interior reveals coffered dome & 2 inner murtis!)
function hollowLargeDomeCode(tag, cx, cy, zBase, rOut, rIn, peakY) {
  const zFloor = 7.05; // slightly below SOFFIT_Y=7.08 for clean boolean cut
  const drumTop = 9.05;
  const flangeTop = 9.36;
  const kScale = Math.max(0.28, rOut * 0.165);
  const kalH = 2.48 * kScale;
  const domeTop = peakY - kalH + 0.06;
  const domeH = domeTop - flangeTop;
  const inTop = domeTop - 0.36;

  const outProf = [
    [0, zFloor], [rOut * 0.96, zFloor], [rOut * 0.96, drumTop],
    [rOut * 1.04, drumTop + 0.14], [rOut * 1.04, flangeTop],
    [rOut * 0.93, flangeTop + domeH * 0.28], [rOut * 0.78, flangeTop + domeH * 0.56],
    [rOut * 0.52, flangeTop + domeH * 0.80], [rOut * 0.24, domeTop - 0.08], [0, domeTop],
  ];
  const inProf = [
    [0, zFloor - 0.10], [rIn, zFloor - 0.10], [rIn, drumTop - 0.10],
    [rIn * 0.95, flangeTop + domeH * 0.22], [rIn * 0.82, flangeTop + domeH * 0.52],
    [rIn * 0.56, flangeTop + domeH * 0.78], [rIn * 0.26, inTop - 0.10], [0, inTop],
  ];
  return `# --- HOLLOW LARGE GHUMMAT: ${tag} (rOut=${rOut}, rIn=${rIn}, peak=${peakY}) ---
_${tag}_out = revolve(${pts2(outProf)}, segs=28)
_${tag}_in = revolve(${pts2(inProf)}, segs=28)
${tag}_body = _${tag}_out | cut(_${tag}_in) | move(${fmt(cx)}, ${fmt(cy)}, 0)
  | mat("sandstone_ochre", color=sandstone_ochre, metallic=0.0, roughness=0.56)
  | smooth(angle=55)
  | vcolor(ao=0.32, low=(0.74,0.68,0.64), high=(1.0,0.99,0.98), axis=z, multiply=true)
  | group("domes/${tag}")
_${tag}_rib = arc_tube(center=(0, 0, ${fmt(flangeTop)}), rx=${fmt(rOut * 0.96)}, rz=${fmt(domeH * 0.98)}, start=8, end=86, r=${fmt(Math.max(0.055, rOut * 0.028))})
  | mat("sandstone_dark", color=sandstone_dark, metallic=0.0, roughness=0.64) | smooth(angle=45)
${tag}_ribs = _${tag}_rib | pattern_radial(14, r=0.0, axis=z) | move(${fmt(cx)}, ${fmt(cy)}, 0) | group("domes/${tag}")
${tag}_lotus = torus(${fmt(rOut * 0.98)}, 0.10, segs=24, rings=6) | move(${fmt(cx)}, ${fmt(cy)}, ${fmt(flangeTop - 0.08)}) | mat("sandstone_warm", color=sandstone_warm, metallic=0.0, roughness=0.58) | smooth(angle=45) | group("domes/${tag}")
${tag}_kal = revolve(${pts2(kalashaProfile(kScale))}, segs=16) | move(${fmt(cx)}, ${fmt(cy)}, ${fmt(domeTop - 0.06)}) | mat("gold_kalash", color=gold_kalash, metallic=0.95, roughness=0.16) | smooth(angle=60) | group("domes/${tag}")`;
}

// Solid small dome resting cleanly atop roof slab (Y = 8.08)
function smallGhummatCode(tag, cx, cy, zBase, r, peakY) {
  const kScale = Math.max(0.24, r * 0.175);
  const kalH = 2.48 * kScale;
  const h = peakY - zBase - kalH + 0.05;
  const prof = [
    [0, 0], [r, 0], [r * 1.03, h * 0.10], [r * 0.98, h * 0.25], [r * 1.04, h * 0.32],
    [r * 0.93, h * 0.56], [r * 0.72, h * 0.80], [r * 0.36, h * 0.95], [0, h],
  ];
  return `# --- SMALL GHUMMAT: ${tag} (r=${r}, peak=${peakY}) ---
${tag}_body = revolve(${pts2(prof)}, segs=24) | move(${fmt(cx)}, ${fmt(cy)}, ${fmt(zBase)}) | mat("sandstone_ochre", color=sandstone_ochre, metallic=0.0, roughness=0.56) | smooth(angle=55) | vcolor(ao=0.28, low=(0.80,0.75,0.71), high=(1.0,0.99,0.98), axis=z, multiply=true) | group("domes/${tag}")
_${tag}_rib = arc_tube(center=(0, 0, ${fmt(h * 0.28)}), rx=${fmt(r * 0.98)}, rz=${fmt(h * 0.71)}, start=8, end=85, r=${fmt(Math.max(0.048, r * 0.030))}) | mat("sandstone_dark", color=sandstone_dark, metallic=0.0, roughness=0.64) | smooth(angle=45)
${tag}_ribs = _${tag}_rib | pattern_radial(12, r=0.0, axis=z) | move(${fmt(cx)}, ${fmt(cy)}, ${fmt(zBase)}) | group("domes/${tag}")
${tag}_kal = revolve(${pts2(kalashaProfile(kScale))}, segs=14) | move(${fmt(cx)}, ${fmt(cy)}, ${fmt(zBase + h - 0.05)}) | mat("gold_kalash", color=gold_kalash, metallic=0.95, roughness=0.16) | smooth(angle=60) | group("domes/${tag}")`;
}

// Sculpted Rear Samaran Bastion (pt4ktx.jpg — 11-12 thin scalloped phamsana tiers, 100% inside Z=-32.5!)
function rearBastionCode(tag, cx, yStart, bw, bd, zBase = 2.08, zWallTop = 7.08, samaranH = 3.2, tiers = 12, withDoorway = false) {
  const lines = [`# --- REAR BASTION: ${tag} (yStart=${yStart}, yEnd=${yStart + bd}, tiers=${tiers}) ---`];
  const cy = yStart + bd / 2;
  if (withDoorway) {
    // Central rear portal doorway (8ekiki.jpg!) beneath jharukha at Y=5.2
    lines.push(`_${tag}_raw = box(${fmt(bw)}, ${fmt(bd)}, ${fmt(zWallTop - zBase)}, z0=${fmt(zBase)}) | move(${fmt(cx)}, ${fmt(cy)}, 0) | bevel(vertical, 0.12, segs=1)
_${tag}_door = box(1.92, 0.85, 2.48, z0=${fmt(zBase)}) | move(${fmt(cx)}, ${fmt(yStart + bd - 0.10)}, 0)
_${tag}_nl = box(0.32, 0.68, 1.85, z0=${fmt(zBase + 1.45)}) | move(${fmt(cx - bw / 2 - 0.04)}, ${fmt(cy)}, 0)
_${tag}_nr = box(0.32, 0.68, 1.85, z0=${fmt(zBase + 1.45)}) | move(${fmt(cx + bw / 2 + 0.04)}, ${fmt(cy)}, 0)
${tag}_core = _${tag}_raw | cut(_${tag}_door) | cut(_${tag}_nl) | cut(_${tag}_nr) | mat("sandstone_ochre", color=sandstone_ochre, metallic=0.0, roughness=0.62) | smooth(angle=30) | vcolor(ao=0.38, low=(0.70,0.64,0.60), high=(1.0,0.99,0.98), axis=z, multiply=true) | group("rear_bastions/${tag}")`);
    lines.push(`${tag}_door_lintel = box(2.55, 0.42, 0.34, z0=${fmt(zBase + 2.48)}) | move(${fmt(cx)}, ${fmt(yStart + bd + 0.08)}, 0) | bevel(bottom_rim, 0.06, segs=1) | mat("sandstone_dark", color=sandstone_dark, metallic=0.0, roughness=0.66) | group("rear_bastions/${tag}")`);
  } else {
    lines.push(`_${tag}_raw = box(${fmt(bw)}, ${fmt(bd)}, ${fmt(zWallTop - zBase)}, z0=${fmt(zBase)}) | move(${fmt(cx)}, ${fmt(cy)}, 0) | bevel(vertical, 0.12, segs=1)
_${tag}_niche = box(${fmt(bw * 0.44)}, 0.42, 2.35, z0=${fmt(zBase + 1.25)}) | move(${fmt(cx)}, ${fmt(yStart + bd + 0.08)}, 0)
_${tag}_nl = box(0.32, 0.72, 1.85, z0=${fmt(zBase + 1.45)}) | move(${fmt(cx - bw / 2 - 0.04)}, ${fmt(cy)}, 0)
_${tag}_nr = box(0.32, 0.72, 1.85, z0=${fmt(zBase + 1.45)}) | move(${fmt(cx + bw / 2 + 0.04)}, ${fmt(cy)}, 0)
${tag}_core = _${tag}_raw | cut(_${tag}_niche) | cut(_${tag}_nl) | cut(_${tag}_nr) | mat("sandstone_ochre", color=sandstone_ochre, metallic=0.0, roughness=0.62) | smooth(angle=30) | vcolor(ao=0.38, low=(0.72,0.66,0.62), high=(1.0,0.99,0.98), axis=z, multiply=true) | group("rear_bastions/${tag}")`);
  }

  // Molded pitha plinth + lower padma frieze + stringcourse belts
  lines.push(`${tag}_plinth = box(${fmt(bw + 0.46)}, ${fmt(bd + 0.46)}, 0.60, z0=${fmt(zBase)}) | move(${fmt(cx)}, ${fmt(cy)}, 0) | bevel(top_rim, 0.08, segs=1) | mat("sandstone_dark", color=sandstone_dark, metallic=0.0, roughness=0.72) | group("rear_bastions/${tag}")`);
  lines.push(`${tag}_padma = box(${fmt(bw + 0.24)}, ${fmt(bd + 0.24)}, 0.34, z0=${fmt(zBase + 0.60)}) | move(${fmt(cx)}, ${fmt(cy)}, 0) | bevel(top_rim, 0.05, segs=1) | mat("sandstone_warm", color=sandstone_warm, metallic=0.0, roughness=0.60) | group("rear_bastions/${tag}")`);
  lines.push(`${tag}_belt = box(${fmt(bw + 0.14)}, ${fmt(bd + 0.14)}, 0.16, z0=${fmt(zBase + 3.05)}) | move(${fmt(cx)}, ${fmt(cy)}, 0) | mat("sandstone_dark", color=sandstone_dark, metallic=0.0, roughness=0.66) | group("rear_bastions/${tag}")`);
  lines.push(`${tag}_varand = box(${fmt(bw + 0.28)}, ${fmt(bd + 0.28)}, 0.42, z0=${fmt(zWallTop - 0.88)}) | move(${fmt(cx)}, ${fmt(cy)}, 0) | bevel(sharp, 0.04, segs=1) | mat("sandstone_warm", color=sandstone_warm, metallic=0.0, roughness=0.60) | group("rear_bastions/${tag}")`);
  // Overhanging chhajja eave (+0.34m proud -> rb_center max y = 31.8 + 0.34 = 32.14 < 32.5!)
  lines.push(`${tag}_molding = box(${fmt(bw + 0.68)}, ${fmt(bd + 0.68)}, 0.44, z0=${fmt(zWallTop - 0.44)}) | move(${fmt(cx)}, ${fmt(cy)}, 0) | bevel(bottom_rim, 0.12, segs=1) | mat("sandstone_dark", color=sandstone_dark, metallic=0.0, roughness=0.68) | group("rear_bastions/${tag}")`);

  // Engaged vertical pilasters
  lines.push(`_${tag}_pil = box(0.36, 0.36, ${fmt(zWallTop - zBase - 1.38)}, z0=${fmt(zBase + 0.94)}) | bevel(vertical, 0.05, segs=1) | mat("sandstone_warm", color=sandstone_warm, metallic=0.0, roughness=0.60)
inst(_${tag}_pil, at=${pts3([
    [cx - bw * 0.44, yStart + bd - 0.02, 0],
    [cx + bw * 0.44, yStart + bd - 0.02, 0],
    [cx - bw * 0.28, yStart + bd + 0.03, 0],
    [cx + bw * 0.28, yStart + bd + 0.03, 0],
  ])}, group="rear_bastions/${tag}", name="${tag}_pilasters")`);

  // 11-12 thin scalloped phamsana stepped tiers w/ subtle bell curve (pt4ktx.jpg!)
  const sNames = [];
  const stepH = samaranH / tiers;
  for (let i = 0; i < tiers; i++) {
    const t = i / tiers;
    const f = 1.0 - 0.80 * Math.pow(t, 0.92);
    const sw = (bw + 0.44) * f;
    const sd = (bd + 0.44) * f;
    const z0 = zWallTop + stepH * i;
    const th = stepH * 0.82;
    const sn = `_${tag}_s${i}`;
    lines.push(`${sn} = extrude2d(${pts2(rathaLitePts(sw * 0.5, sd * 0.5))}, ${fmt(z0)}, ${fmt(z0 + th)})`);
    sNames.push(sn);
  }
  lines.push(`${tag}_samaran = union([${sNames.join(', ')}]) | move(${fmt(cx)}, ${fmt(cy)}, 0) | mat("sandstone_ochre", color=sandstone_ochre, metallic=0.0, roughness=0.58) | smooth(angle=26) | vcolor(ao=0.38, low=(0.72,0.66,0.62), high=(1.0,0.99,0.98), axis=z, multiply=true) | group("rear_bastions/${tag}")`);
  lines.push(`${tag}_kal = revolve(${pts2(kalashaProfile(0.38))}, segs=16) | move(${fmt(cx)}, ${fmt(cy)}, ${fmt(zWallTop + samaranH - 0.06)}) | mat("gold_kalash", color=gold_kalash, metallic=0.95, roughness=0.16) | smooth(angle=60) | group("rear_bastions/${tag}")`);
  return lines.join('\n\n');
}

// ---------- 1. JAGATI PLINTH (39.0m x 51.5m, 7 carved frieze tiers wrapping all 4 sides!) ----------
// X: [-19.5, +19.5], glTF Z: [-32.5, +19.0] -> Sculta y: [-19.0, +32.5], center y = +6.75
const plinthCY = 6.75;
const makePerimInst = (proto, name, group, xMin, xMax, yMin, yMax, z, pitchX, pitchY, skipFrontHalfW = 0, skipRearHalfW = 0) => {
  const fPts = [], bPts = [], lPts = [], rPts = [];
  const nx = Math.max(2, Math.floor((xMax - xMin) / pitchX));
  for (let i = 0; i <= nx; i++) {
    const x = xMin + ((xMax - xMin) * i) / nx;
    if (Math.abs(x) >= skipFrontHalfW) fPts.push([x, yMin, z]);
    if (Math.abs(x) >= skipRearHalfW) bPts.push([x, yMax, z]);
  }
  const ny = Math.max(2, Math.floor((yMax - yMin) / pitchY));
  for (let i = 1; i < ny; i++) {
    const y = yMin + ((yMax - yMin) * i) / ny;
    lPts.push([xMin, y, z]);
    rPts.push([xMax, y, z]);
  }
  return `inst(${proto}, at=${pts3(fPts)}, group="${group}", name="${name}_f")
inst(${proto}, at=${pts3(bPts)}, rot=[(0,0,180) for i in range(${bPts.length})], group="${group}", name="${name}_b")
inst(${proto}, at=${pts3(lPts)}, rot=[(0,0,-90) for i in range(${lPts.length})], group="${group}", name="${name}_l")
inst(${proto}, at=${pts3(rPts)}, rot=[(0,0,90) for i in range(${rPts.length})], group="${group}", name="${name}_r")`;
};

const jagatiScript = `# BAPS Aksharwadi Bhavnagar v4 — 39.0m x 51.5m Jagati Plinth (7 Continuous Molded Tiers)
${SANDSTONE_VARS}
marble_cream = (0.94, 0.92, 0.87)
dark_runner = (0.28, 0.25, 0.24)
lawn_green = (0.26, 0.48, 0.22)
steel = (0.82, 0.84, 0.86)

# Tier 1 (0.64-0.80): Bhitta/Khura chamfered dark footing (+0.20m proud)
tier1_bhitta = box(39.40, 51.90, 0.16, z0=0.64) | move(0, ${plinthCY}, 0) | bevel(top_rim, 0.07, segs=1) | mat("sandstone_dark", color=sandstone_dark, metallic=0.0, roughness=0.74) | group("plinth")
# Tier 2 (0.80-0.96): Kumbha rounded molding
tier2_kumbha = box(39.20, 51.70, 0.16, z0=0.80) | move(0, ${plinthCY}, 0) | bevel(sharp, 0.055, segs=2) | mat("sandstone_ochre", color=sandstone_ochre, metallic=0.0, roughness=0.64) | group("plinth")
# Tier 3 (0.96-1.18): Kalasha/Antarapatra recessed shadow neck + continuous dentil-diamond relief
tier3_neck = box(38.74, 51.24, 0.22, z0=0.96) | move(0, ${plinthCY}, 0) | mat("sandstone_dark", color=sandstone_dark, metallic=0.0, roughness=0.72) | vcolor(ao=0.38, low=(0.72,0.66,0.62), high=(1.0,0.99,0.98), axis=z, multiply=true) | group("plinth")
_diam = box(0.16, 0.14, 0.14) | rot(0, 45, 0) | mat("sandstone_warm", color=sandstone_warm, metallic=0.0, roughness=0.60)
${makePerimInst('_diam', 'plinth_diam', 'plinth/frieze', -19.35, 19.35, -18.85, 32.35, 1.07, 0.85, 0.85, 5.75, 2.95)}

# Tier 4 (1.18-1.56): Main carved ornamental rosette/scroll frieze band
tier4_frieze = box(39.00, 51.50, 0.38, z0=1.18) | move(0, ${plinthCY}, 0) | mat("sandstone_ochre", color=sandstone_ochre, metallic=0.0, roughness=0.62) | vcolor(ao=0.34, low=(0.76,0.70,0.66), high=(1.0,0.99,0.98), axis=z, multiply=true) | group("plinth")
_ros_base = box(0.38, 0.08, 0.24) | bevel(top_rim, 0.02, segs=1)
_ros_boss = cyl(0.085, 0.12, segs=8, axis=y) | move(0, -0.02, 0)
_rosette = union([_ros_base, _ros_boss]) | mat("sandstone_warm", color=sandstone_warm, metallic=0.0, roughness=0.58)
${makePerimInst('_rosette', 'plinth_ros', 'plinth/frieze', -19.48, 19.48, -18.98, 32.48, 1.37, 0.96, 0.98, 5.85, 3.05)}

# Tier 5 (1.56-1.76): Kapota overhanging dripstone
tier5_kapota = box(39.32, 51.82, 0.20, z0=1.56) | move(0, ${plinthCY}, 0) | bevel(bottom_rim, 0.08, segs=1) | mat("sandstone_dark", color=sandstone_dark, metallic=0.0, roughness=0.68) | group("plinth")
# Tier 6 (1.76-1.98): Grasapatti dentil teeth + fillet rail
tier6_band = box(38.94, 51.44, 0.16, z0=1.76) | move(0, ${plinthCY}, 0) | mat("sandstone_dark", color=sandstone_dark, metallic=0.0, roughness=0.70) | group("plinth")
_dent_p = box(0.16, 0.14, 0.12) | mat("sandstone_warm", color=sandstone_warm, metallic=0.0, roughness=0.58)
${makePerimInst('_dent_p', 'plinth_dent', 'plinth/frieze', -19.48, 19.48, -18.98, 32.48, 1.84, 0.42, 0.42, 5.75, 2.95)}
tier6_fillet = box(39.12, 51.62, 0.06, z0=1.92) | move(0, ${plinthCY}, 0) | mat("sandstone_warm", color=sandstone_warm, metallic=0.0, roughness=0.60) | group("plinth")
# Tier 7 (1.98-2.08): Cream marble terrace slab coping
marble_terrace = box(38.96, 51.46, 0.10, z0=1.98) | move(0, ${plinthCY}, 0) | mat("marble_cream", color=marble_cream, metallic=0.0, roughness=0.18) | group("plinth")

# Dark granite axial center runner from front porch (+12.6) to front stairs (+19.0)
center_runner = box(2.2, 6.4, 0.03, z0=2.08) | move(0, -15.8, 0) | mat("dark_runner", color=dark_runner, metallic=0.05, roughness=0.22) | group("plinth")

# Perimeter marble terrace curbs (leaving openings for 11.2m front & 5.6m rear stairs)
curb_fl = box(13.6, 0.44, 0.42, z0=2.08) | move(-12.4, -18.78, 0) | bevel(top_rim, 0.04, segs=1) | mat("marble_cream", color=marble_cream, metallic=0.0, roughness=0.25) | group("plinth")
curb_fr = box(13.6, 0.44, 0.42, z0=2.08) | move(12.4, -18.78, 0) | bevel(top_rim, 0.04, segs=1) | mat("marble_cream", color=marble_cream, metallic=0.0, roughness=0.25) | group("plinth")
curb_l = box(0.44, 51.0, 0.42, z0=2.08) | move(-19.04, ${plinthCY}, 0) | bevel(top_rim, 0.04, segs=1) | mat("marble_cream", color=marble_cream, metallic=0.0, roughness=0.25) | group("plinth")
curb_r = box(0.44, 51.0, 0.42, z0=2.08) | move(19.04, ${plinthCY}, 0) | bevel(top_rim, 0.04, segs=1) | mat("marble_cream", color=marble_cream, metallic=0.0, roughness=0.25) | group("plinth")
curb_rl = box(16.4, 0.40, 0.16, z0=2.08) | move(-11.0, 32.24, 0) | mat("marble_cream", color=marble_cream, metallic=0.0, roughness=0.25) | group("plinth")
curb_rr = box(16.4, 0.40, 0.16, z0=2.08) | move(11.0, 32.24, 0) | mat("marble_cream", color=marble_cream, metallic=0.0, roughness=0.25) | group("plinth")

# Low flanking lawn strips beside front stairs (d8nja6.jpg)
lawn_fl = box(5.6, 2.2, 0.24, z0=0.64) | move(-14.2, -20.2, 0) | mat("lawn_strip", color=lawn_green, metallic=0.0, roughness=0.90) | group("plinth")
lawn_fr = box(5.6, 2.2, 0.24, z0=0.64) | move(14.2, -20.2, 0) | mat("lawn_strip", color=lawn_green, metallic=0.0, roughness=0.90) | group("plinth")

# Front 8 marble steps (glTF Z = +19.0 -> +22.2, 11.2m wide) + 3 steel handrails
_fs = [box(11.2, 0.40 * (8 - i) + 0.4, 0.18, at=(0, -18.6 - (0.40 * (8 - i) + 0.4) / 2, 0.64 + 0.18 * i + 0.09)) for i in range(8)]
front_stairs = union(_fs) | mat("marble_steps", color=marble_cream, metallic=0.0, roughness=0.24) | group("plinth/stairs")

_rail_bar = cyl(0.036, 3.55, segs=8, axis=y) | rot(-24.2, 0, 0) | move(0, -20.4, 2.24)
_rp1 = cyl(0.036, 0.90, segs=8, z0=0.64) | move(0, -22.0, 0)
_rp2 = cyl(0.036, 0.90, segs=8, z0=2.08) | move(0, -18.8, 0)
_rail_proto = union([_rail_bar, _rp1, _rp2]) | mat("steel_rail", color=steel, metallic=0.92, roughness=0.20) | smooth(angle=50)
inst(_rail_proto, at=[(-5.25, 0, 0), (0, 0, 0), (5.25, 0, 0)], group="plinth/stairs", name="front_handrails")

# Rear 8 marble steps (glTF Z = -32.5 -> -35.7, 5.6m wide)
_rs = [box(5.6, 0.40 * (8 - i) + 0.4, 0.18, at=(0, 32.1 + (0.40 * (8 - i) + 0.4) / 2, 0.64 + 0.18 * i + 0.09)) for i in range(8)]
rear_stairs = union(_rs) | mat("marble_steps", color=marble_cream, metallic=0.0, roughness=0.26) | group("plinth/stairs")
`;

// ---------- 2. OPTIMIZED CARVED SOLANKI COLUMN (<= 2,200 scene tris, height 5.0m) ----------
const columnScript = `# BAPS Aksharwadi Bhavnagar v4 — Optimized Carved Solanki Column (5.0m H, lean for 136x instancing)
${SANDSTONE_VARS}
gold_trim = (0.88, 0.70, 0.28)

_b1 = box(1.00, 1.00, 0.22, z0=0.0) | bevel(top_rim, 0.04, segs=1)
_b2 = box(0.86, 0.86, 0.26, z0=0.22)
_b3_raw = box(0.78, 0.78, 0.26, z0=0.48)
_bn = box(0.32, 0.18, 0.22, at=(0, -0.36, 0.61))
_b3 = _b3_raw | cut(_bn) | cut(_bn | rot(0,0,90)) | cut(_bn | rot(0,0,180)) | cut(_bn | rot(0,0,270))
_b4 = box(0.90, 0.90, 0.16, z0=0.74) | bevel(bottom_rim, 0.04, segs=1)
base_pedestal = union([_b1, _b2, _b3, _b4]) | mat("sandstone_dark", color=sandstone_dark, metallic=0.0, roughness=0.68) | smooth(angle=32) | vcolor(ao=0.38, low=(0.74,0.68,0.64), high=(1.0,0.99,0.98), axis=z, multiply=true) | group("column")

# 12-fluted carved lower shaft (lean 6-seg flute cuts)
_flute = cyl(0.036, 1.24, segs=6, z0=0.98)
_fpts = [(0.355 * cos(2 * pi * i / 12), 0.355 * sin(2 * pi * i / 12), 0) for i in range(12)]
shaft_oct = cyl(0.36, 1.47, segs=12, z0=0.90) | rot(0, 0, 15) | cut(_flute, at=_fpts) | mat("sandstone_ochre", color=sandstone_ochre, metallic=0.0, roughness=0.58) | smooth(angle=28) | vcolor(ao=0.34, low=(0.76,0.70,0.66), high=(1.0,0.99,0.98), axis=z, multiply=true) | group("column")

# Turned ghat-pallava rings (segs=16 keeps curve crisp at half the triangles)
shaft_turned = revolve([(0.30,2.37),(0.41,2.44),(0.41,2.54),(0.31,2.62),(0.37,2.72),(0.30,2.82),(0.33,2.94),(0.29,3.08),(0.28,3.50),(0.35,3.64),(0.38,3.74),(0.30,3.84),(0.34,3.92),(0.42,4.02),(0.44,4.12),(0.36,4.22)], segs=16) | mat("sandstone_warm", color=sandstone_warm, metallic=0.0, roughness=0.50) | smooth(angle=55) | vcolor(ao=0.30, low=(0.80,0.75,0.71), high=(1.0,0.99,0.98), axis=z, multiply=true) | group("column")

# 16-bead Kirtimukha lotus collar (low-poly octahedral beads save ~2,000 tris per column!)
_pearl = icosphere(0.036, subdiv=0) | mat("sandstone_warm", color=sandstone_warm, metallic=0.0, roughness=0.46) | smooth(angle=55)
inst(_pearl, at=[(0.375 * cos(2 * pi * i / 16), 0.375 * sin(2 * pi * i / 16), 3.74) for i in range(16)], group="column", name="collar_beads")

neck_ring = torus(0.33, 0.028, segs=16, rings=6) | move(0, 0, 3.66) | mat("gold_accent", color=gold_trim, metallic=0.88, roughness=0.26) | smooth(angle=60) | group("column")

_ab1 = box(0.84, 0.84, 0.22, z0=4.22) | bevel(bottom_rim, 0.06, segs=1)
_ab2 = box(0.98, 0.98, 0.24, z0=4.44)
_ab3 = box(1.14, 1.14, 0.32, z0=4.68) | bevel(bottom_rim, 0.05, segs=1)
capital = union([_ab1, _ab2, _ab3]) | mat("sandstone_dark", color=sandstone_dark, metallic=0.0, roughness=0.62) | smooth(angle=32) | vcolor(ao=0.38, low=(0.74,0.68,0.64), high=(1.0,0.99,0.98), axis=z, multiply=true) | group("column")

_bp = [(0.28,3.76),(0.46,3.84),(0.58,4.00),(0.68,4.24),(0.86,4.46),(1.00,4.58),(1.00,4.72),(0.36,4.72),(0.36,4.48),(0.52,4.30),(0.42,4.08),(0.28,3.96)]
brackets = extrude2d(_bp, -0.095, 0.095, plane="xz") | pattern_radial(4, r=0.0, axis=z) | mat("sandstone_warm", color=sandstone_warm, metallic=0.0, roughness=0.54) | smooth(angle=35) | vcolor(ao=0.32, low=(0.78,0.73,0.69), high=(1.0,0.99,0.98), axis=z, multiply=true) | group("column")
`;

// ---------- 3. OPTIMIZED 7-LOBED CUSPED KIRTITORANA ARCH (<= 950 scene tris) ----------
function buildToranaPts(w = 1.82, rx = 1.62, rz = 1.32, h = 1.55, lobes = 7, steps = 35) {
  const pts = [[-w, 0.0], [w, 0.0], [w, -h]];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const ang = t * Math.PI;
    const cusp = Math.abs(Math.sin(t * lobes * Math.PI)) * 0.12;
    pts.push([Math.cos(ang) * (rx - cusp * 0.55), -h + Math.sin(ang) * (rz + cusp * 0.72)]);
  }
  pts.push([-w, -h]);
  return pts;
}

const cuspBudPositions = [];
for (let i = 1; i < 7; i++) {
  const t = i / 7;
  const ang = t * Math.PI;
  cuspBudPositions.push([Math.cos(ang) * 1.58, 0, -1.55 + Math.sin(ang) * 1.28]);
}

function buildToranaRimPts(rxOut, rzOut, thick, h, steps = 20) {
  const outer = [];
  const inner = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const ang = (0.04 + 0.92 * t) * Math.PI;
    outer.push([Math.cos(ang) * rxOut, -h + Math.sin(ang) * rzOut]);
    inner.push([Math.cos(ang) * (rxOut - thick), -h + Math.sin(ang) * (rzOut - thick)]);
  }
  return [...outer, ...inner.reverse()];
}

const toranaScript = `# BAPS Aksharwadi Bhavnagar v4 — Optimized 7-Lobed Scalloped Kirtitorana w/ Lotus Buds (<=900 tris)
${SANDSTONE_VARS}
gold_accent = (0.90, 0.72, 0.28)

torana_body = extrude2d(${pts2(buildToranaPts(1.82, 1.62, 1.32, 1.55, 7, 35))}, -0.19, 0.19, plane="xz") | mat("sandstone_ochre", color=sandstone_ochre, metallic=0.0, roughness=0.58) | smooth(angle=35) | vcolor(ao=0.28, low=(0.80,0.75,0.71), high=(1.0,0.99,0.98), axis=z, multiply=true) | group("torana")
arch_rib_outer = extrude2d(${pts2(buildToranaRimPts(1.73, 1.49, 0.09, 1.55, 22))}, -0.23, -0.18, plane="xz") | mat("sandstone_dark", color=sandstone_dark, metallic=0.0, roughness=0.62) | smooth(angle=45) | group("torana")
arch_rib_back = extrude2d(${pts2(buildToranaRimPts(1.73, 1.49, 0.09, 1.55, 22))}, 0.18, 0.23, plane="xz") | mat("sandstone_dark", color=sandstone_dark, metallic=0.0, roughness=0.62) | smooth(angle=45) | group("torana")
_bud = revolve([(0,0.06),(0.055,0.0),(0.042,-0.08),(0.0,-0.16)], segs=7) | mat("sandstone_dark", color=sandstone_dark, metallic=0.0, roughness=0.58) | smooth(angle=50)
inst(_bud, at=${pts3(cuspBudPositions)}, group="torana", name="cusp_buds")
lotus_drop = revolve([(0,0),(0.14,0),(0.12,-0.10),(0.18,-0.22),(0.11,-0.34),(0.04,-0.46),(0,-0.52)], segs=12) | move(0, 0, -0.18) | mat("gold_accent", color=gold_accent, metallic=0.88, roughness=0.26) | smooth(angle=55) | group("torana")
`;

// ---------- 4. MANDIR SUPERSTRUCTURE v4 (24.40m peak, 5 shikhars, 12 domes = 1+6+5 w/ 7 hollow, mandovar bands, 3 rear bastions) ----------
// NOTE: large_side_l/r and large_mid_l/r placed at X=+-10.5 (1.5m from blueprint +-9.0) so all 4 supporting pillars
// sit cleanly outside the hollow dome cutouts instead of poking through open dome floors!
const domeOuterProf = [
  [0, 7.04], [5.50, 7.04], [5.50, 9.40], [5.82, 9.68], [5.82, 10.02],
  [5.40, 10.50], [5.00, 11.45], [4.25, 12.60], [3.15, 13.55],
  [1.82, 14.12], [0.72, 14.34], [0, 14.40],
];
const domeInnerProf = [
  [0, 6.80], [4.65, 6.80], [4.65, 8.20], [4.55, 9.10],
  [4.35, 10.00], [4.00, 10.90], [3.55, 11.75], [2.85, 12.50],
  [2.10, 13.05], [1.20, 13.42], [0, 13.58],
];
const chandProf = [
  [0, 13.58], [0.34, 13.48], [0.16, 13.10], [0.06, 12.90],
  [0.06, 11.55], [0.40, 11.35], [0.74, 11.02], [0.60, 10.70],
  [0.88, 10.45], [0.54, 10.12], [0.26, 9.80], [0, 9.55],
];

// Roof slab bounds: X[-18.2, +18.2] (36.4m), glTF Z[-28.2, +12.6] (40.8m) -> Sculta y[-12.6, +28.2], cy=+7.8
const roofCY = 7.8;

const superScript = `# BAPS Aksharwadi Bhavnagar v4 — 5-Shikhar Mandir (Peak 24.40m, 12 Domes / 7 Hollow, ZERO duplicate jharukhas!)
${SANDSTONE_VARS}
terrace_white = (0.93, 0.91, 0.87)
gold_kalash = (0.94, 0.76, 0.28)
brass_pole = (0.82, 0.64, 0.26)

# Roof slab (Y = 7.08 -> 8.08) + subtle front central portico extension over R00 (Z=+12.4..+15.6) + rear R16 porch canopy
_roof_main = box(36.4, 40.8, 1.00, z0=7.08) | move(0, ${roofCY}, 0)
_roof_portico = box(7.6, 3.4, 1.00, z0=7.08) | move(0, -14.1, 0)
_roof_rear_p = box(7.4, 3.2, 0.62, z0=7.08) | move(0, 29.6, 0)
_roof_joined = union([_roof_main, _roof_portico, _roof_rear_p])

# 7 cylindrical cutouts matching the 7 hollow domes (main_ghummat + 6 large domes)!
_c_main = cyl(4.65, 2.0, segs=24, at=(0, 2.1, 7.58))
_c_fl = cyl(2.02, 2.0, segs=20, at=(-7.5, -7.4, 7.58))
_c_fr = cyl(2.02, 2.0, segs=20, at=(7.5, -7.4, 7.58))
_c_sl = cyl(2.12, 2.0, segs=20, at=(-10.5, 2.1, 7.58))
_c_sr = cyl(2.12, 2.0, segs=20, at=(10.5, 2.1, 7.58))
_c_ml = cyl(1.96, 2.0, segs=20, at=(-10.5, 11.6, 7.58))
_c_mr = cyl(1.96, 2.0, segs=20, at=(10.5, 11.6, 7.58))
roof_deck = _roof_joined | cut(_c_main) | cut(_c_fl) | cut(_c_fr) | cut(_c_sl) | cut(_c_sr) | cut(_c_ml) | cut(_c_mr)
  | mat("terrace_white", color=terrace_white, metallic=0.0, roughness=0.52) | smooth(angle=30) | group("entablature")

# Continuous sloped overhanging chhajja eave (+1.1m -> X[-19.3,+19.3], glTF Z[-29.3,+13.7])
_chh_out = extrude2d([(-19.3,-13.7),(19.3,-13.7),(19.3,29.3),(-19.3,29.3)], 6.96, 7.28)
_chh_in = extrude2d([(-18.0,-12.4),(18.0,-12.4),(18.0,28.0),(-18.0,28.0)], 6.75, 7.60)
chhajja_eave = _chh_out | cut(_chh_in) | bevel(top_rim, 0.14, segs=1) | mat("sandstone_dark", color=sandstone_dark, metallic=0.0, roughness=0.70) | smooth(angle=30) | vcolor(ao=0.34, low=(0.74,0.68,0.64), high=(1.0,0.99,0.98), axis=z, multiply=true) | group("entablature")

# Carved modillion corbel brackets wrapping ALL 4 sides (~1.2m pitch)
_corb_prof = [(0.0,0.0),(0.92,0.0),(0.92,-0.14),(0.52,-0.34),(0.26,-0.60),(0.0,-0.68)]
_corb_f = extrude2d(_corb_prof, -0.10, 0.10, plane="yz") | mat("sandstone_warm", color=sandstone_warm, metallic=0.0, roughness=0.60)
inst(_corb_f, at=[(-17.4 + i * 1.24, -12.68, 6.98) for i in range(29)], rot=[(0,0,180) for i in range(29)], group="entablature/brackets", name="corbels_f")
inst(_corb_f, at=[(-17.4 + i * 1.24, 28.28, 6.98) for i in range(29)], group="entablature/brackets", name="corbels_b")
inst(_corb_f, at=[(-18.28, -11.6 + i * 1.22, 6.98) for i in range(33)], rot=[(0,0,90) for i in range(33)], group="entablature/brackets", name="corbels_l")
inst(_corb_f, at=[(18.28, -11.6 + i * 1.22, 6.98) for i in range(33)], rot=[(0,0,-90) for i in range(33)], group="entablature/brackets", name="corbels_r")

# Roof fascia parapet & scalloped kangura lotus-petal cresting (8.08 -> 8.55, gokqqb.jpg pink LED zone!)
_par_out = box(36.6, 41.0, 0.24, z0=8.08) | move(0, ${roofCY}, 0)
_par_in = box(35.6, 40.0, 0.60, z0=7.90) | move(0, ${roofCY}, 0)
roof_parapet = _par_out | cut(_par_in) | mat("sandstone_warm", color=sandstone_warm, metallic=0.0, roughness=0.60) | smooth(angle=30) | group("entablature")

_merlon = extrude2d([(-0.22,0.0),(0.22,0.0),(0.22,0.14),(0.0,0.28),(-0.22,0.14)], -0.10, 0.10, plane="xz") | mat("sandstone_ochre", color=sandstone_ochre, metallic=0.0, roughness=0.60)
inst(_merlon, at=[(-17.6 + i * 1.10, -12.45, 8.27) for i in range(33)], group="entablature/merlons", name="merlon_f")
inst(_merlon, at=[(-17.6 + i * 1.10, 28.05, 8.27) for i in range(33)], group="entablature/merlons", name="merlon_b")
_merlon_s = _merlon | rot(0, 0, 90)
inst(_merlon_s, at=[(-18.05, -11.6 + i * 1.12, 8.27) for i in range(36)], group="entablature/merlons", name="merlon_l")
inst(_merlon_s, at=[(18.05, -11.6 + i * 1.12, 8.27) for i in range(36)], group="entablature/merlons", name="merlon_r")

# Front Corner Solid Pavilions (X[-17.8,-12.8] & [+12.8,+17.8], glTF Z[+6.8,+11.8] -> Sculta y[-11.8,-6.8], cy=-9.3)
_cp_l_core = box(5.0, 5.0, 5.0, z0=2.08) | move(-15.3, -9.3, 0) | bevel(vertical, 0.12, segs=1)
_cp_r_core = box(5.0, 5.0, 5.0, z0=2.08) | move(15.3, -9.3, 0) | bevel(vertical, 0.12, segs=1)
corner_wl = _cp_l_core | mat("sandstone_ochre", color=sandstone_ochre, metallic=0.0, roughness=0.62) | vcolor(ao=0.34, low=(0.74,0.68,0.64), high=(1.0,0.99,0.98), axis=z, multiply=true) | group("mandovar")
corner_wr = _cp_r_core | mat("sandstone_ochre", color=sandstone_ochre, metallic=0.0, roughness=0.62) | vcolor(ao=0.34, low=(0.74,0.68,0.64), high=(1.0,0.99,0.98), axis=z, multiply=true) | group("mandovar")
# Corner pavilion mandovar frieze tiers (pitha + padma + jangha stringcourses + varandika!)
_cp_bands_l = union([
  box(5.32, 5.32, 0.60, z0=2.08) | bevel(top_rim, 0.08, segs=1),
  box(5.16, 5.16, 0.36, z0=2.68) | bevel(top_rim, 0.04, segs=1),
  box(5.12, 5.12, 0.14, z0=3.78),
  box(5.12, 5.12, 0.14, z0=5.08),
  box(5.26, 5.26, 0.48, z0=5.45) | bevel(sharp, 0.04, segs=1),
  box(5.36, 5.36, 0.36, z0=6.62) | bevel(bottom_rim, 0.06, segs=1),
]) | move(-15.3, -9.3, 0) | mat("sandstone_dark", color=sandstone_dark, metallic=0.0, roughness=0.68) | group("mandovar")
_cp_bands_r = _cp_bands_l | move(30.6, 0, 0) | group("mandovar")

# Garbhagruha Outer Mandovar Walls (X[-12.6,+12.6] = 25.2m, glTF Z[-23.8,-14.8] = 9.0m -> Sculta y[+14.8,+23.8], cy=+19.3)
# 3 recessed front sanctum shrine openings at X = -9.0, 0.0, +9.0 (+Z face = Sculta y=14.8)
_g_outer = box(25.2, 9.0, 5.0, z0=2.08) | move(0, 19.3, 0)
_g_nc = box(5.4, 6.2, 4.25, z0=2.08) | move(0, 17.5, 0)
_g_nl = box(4.2, 5.8, 3.90, z0=2.08) | move(-9.0, 17.3, 0)
_g_nr = box(4.2, 5.8, 3.90, z0=2.08) | move(9.0, 17.3, 0)
garbha_mandovar_walls = _g_outer | cut(_g_nc) | cut(_g_nl) | cut(_g_nr)
  | mat("sandstone_ochre", color=sandstone_ochre, metallic=0.0, roughness=0.62) | smooth(angle=30)
  | vcolor(ao=0.34, low=(0.74,0.68,0.64), high=(1.0,0.99,0.98), axis=z, multiply=true) | group("mandovar")

# Mandovar horizontal carved bands wrapping Garbhagruha sides/rear (cut around front openings!)
_gb_1 = box(25.56, 9.16, 0.60, z0=2.08) | move(0, 19.38, 0) | bevel(top_rim, 0.07, segs=1)
_gb_2 = box(25.38, 9.08, 0.36, z0=2.68) | move(0, 19.34, 0) | bevel(top_rim, 0.04, segs=1)
_gb_3 = box(25.32, 9.06, 0.14, z0=3.78) | move(0, 19.33, 0)
_gb_4 = box(25.32, 9.06, 0.14, z0=5.08) | move(0, 19.33, 0)
_gb_5 = box(25.44, 9.12, 0.48, z0=5.45) | move(0, 19.36, 0) | bevel(sharp, 0.04, segs=1)
_gb_6 = box(25.60, 9.18, 0.36, z0=6.62) | move(0, 19.39, 0) | bevel(bottom_rim, 0.06, segs=1)
garbha_mandovar_bands = union([_gb_1, _gb_2, _gb_3, _gb_4, _gb_5, _gb_6]) | cut(_g_nc) | cut(_g_nl) | cut(_g_nr)
  | mat("sandstone_dark", color=sandstone_dark, metallic=0.0, roughness=0.68) | smooth(angle=28) | group("mandovar")

# 1. MAIN HOLLOW GHUMMAT (0.0, -2.1 -> Sculta 0.0, +2.1, r=5.50, peak 16.40m)
_d_out = revolve(${pts2(domeOuterProf)}, segs=36)
_d_in = revolve(${pts2(domeInnerProf)}, segs=36)
main_dome_shell = _d_out | cut(_d_in) | move(0, 2.1, 0) | mat("sandstone_ochre", color=sandstone_ochre, metallic=0.0, roughness=0.56) | smooth(angle=55) | vcolor(ao=0.34, low=(0.74,0.68,0.64), high=(1.0,0.99,0.98), axis=z, multiply=true) | group("domes/main_ghummat")

_ext_rib = arc_tube(center=(0, 0, 10.02), rx=5.26, rz=4.36, start=10, end=86, r=0.115) | mat("sandstone_dark", color=sandstone_dark, metallic=0.0, roughness=0.62) | smooth(angle=50)
main_dome_ribs = _ext_rib | pattern_radial(20, r=0.0, axis=z) | move(0, 2.1, 0) | group("domes/main_ghummat")
main_dome_lotus_ring = torus(5.52, 0.16, segs=32, rings=8) | move(0, 2.1, 9.86) | mat("sandstone_warm", color=sandstone_warm, metallic=0.0, roughness=0.58) | smooth(angle=50) | group("domes/main_ghummat")
${amalakaCode('main_dome_amalaka', 1.62, 0.68, 0, 2.1, 14.28, 18, 'domes/main_ghummat')}
main_dome_kalasha = revolve(${pts2(kalashaProfile(0.6008))}, segs=20) | move(0, 2.1, 14.91) | mat("gold_kalash", color=gold_kalash, metallic=0.95, roughness=0.16) | smooth(angle=60) | group("domes/main_ghummat")
dome_chandelier = revolve(${pts2(chandProf)}, segs=18) | move(0, 2.1, 0) | mat("gold_kalash", color=gold_kalash, metallic=0.92, roughness=0.18) | smooth(angle=60) | group("domes/main_ghummat")

# 2-7. SIX HOLLOW LARGE DOMES
${hollowLargeDomeCode('large_front_l', -7.5, -7.4, 8.08, 2.65, 2.02, 12.60)}
${hollowLargeDomeCode('large_front_r', 7.5, -7.4, 8.08, 2.65, 2.02, 12.60)}
${hollowLargeDomeCode('large_side_l', -10.5, 2.1, 8.08, 2.75, 2.12, 12.80)}
${hollowLargeDomeCode('large_side_r', 10.5, 2.1, 8.08, 2.75, 2.12, 12.80)}
${hollowLargeDomeCode('large_mid_l', -10.5, 11.6, 8.08, 2.55, 1.96, 12.30)}
${hollowLargeDomeCode('large_mid_r', 10.5, 11.6, 8.08, 2.55, 1.96, 12.30)}

# 8-12. FIVE SMALL DOMES (Total Domes = 1 + 6 + 5 = 12!)
${smallGhummatCode('small_porch_c', 0.0, -10.4, 8.08, 2.10, 11.70)}
${smallGhummatCode('small_antarala_c', 0.0, 11.6, 8.08, 2.05, 11.50)}
${smallGhummatCode('small_side_fl', -15.0, -2.0, 8.08, 1.95, 11.30)}
${smallGhummatCode('small_side_fr', 15.0, -2.0, 8.08, 1.95, 11.30)}
${smallGhummatCode('small_rear_c', 0.0, 26.2, 8.08, 1.55, 10.90)}

# FIVE SHIKHARS (NO embedded jharukhas — all 21 instanced separately from jharukha.glb!)
#Peak Mula-Shikhar kalash = 24.40m EXACT (80 ft), mast top = 26.20m (+1.80m above kalash!)
${buildShikharCode('mula_shikhar', 0.0, 19.2, 8.08, 4.40, 4.80, 2.00, 11.22, 0.40, 0.90, 24.40, 26.20, { nBands: 15, loftRings: 14, withUpperUru: true, mastCrossW: 1.05, mastR: 0.050 })}
${buildShikharCode('left_shikhar', -9.0, 19.2, 8.08, 3.35, 3.68, 1.80, 8.42, 0.35, 0.72, 20.80, 22.35, { nBands: 14, loftRings: 12, withUpperUru: true, mastCrossW: 0.88, mastR: 0.044 })}
${buildShikharCode('right_shikhar', 9.0, 19.2, 8.08, 3.35, 3.68, 1.80, 8.42, 0.35, 0.72, 20.80, 22.35, { nBands: 14, loftRings: 12, withUpperUru: true, mastCrossW: 0.88, mastR: 0.044 })}
${buildShikharCode('front_corner_l', -15.3, -9.3, 8.08, 2.50, 2.75, 1.40, 6.12, 0.30, 0.58, 17.60, 19.00, { nBands: 11, loftRings: 10, withUpperUru: false, mastCrossW: 0.72, mastR: 0.038 })}
${buildShikharCode('front_corner_r', 15.3, -9.3, 8.08, 2.50, 2.75, 1.40, 6.12, 0.30, 0.58, 17.60, 19.00, { nBands: 11, loftRings: 10, withUpperUru: false, mastCrossW: 0.72, mastR: 0.038 })}

# THREE REAR SAMARAN BASTIONS (100% INSIDE jagati rear edge Z = -32.5 / Sculta y = +32.5!)
${rearBastionCode('rb_center', 0.0, 28.0, 4.4, 3.8, 2.08, 7.08, 3.60, 12, true)}
${rearBastionCode('rb_left', -9.0, 28.0, 4.6, 3.4, 2.08, 7.08, 3.10, 11, false)}
${rearBastionCode('rb_right', 9.0, 28.0, 4.6, 3.4, 2.08, 7.08, 3.10, 11, false)}
`;

// ---------- 5. GARBHAGRUHA SINHASANS (aligned to v4 Garbhagruha Z=-19.2 / X=-9.0, 0.0, +9.0) ----------
function sinhasanCode(tag, cx, cy, sw, scaleM) {
  const lotus = (ms) => [[0, 0], [0.28 * ms, 0], [0.32 * ms, 0.12 * ms], [0.22 * ms, 0.22 * ms]];
  const robe = (ms) => [[0.20 * ms, 0.22 * ms], [0.19 * ms, 0.65 * ms], [0.16 * ms, 0.95 * ms], [0.21 * ms, 1.28 * ms], [0.14 * ms, 1.44 * ms], [0.08 * ms, 1.50 * ms], [0.12 * ms, 1.66 * ms], [0.11 * ms, 1.82 * ms], [0, 1.90 * ms]];
  const crown = (ms) => [[0, 1.86 * ms], [0.13 * ms, 1.88 * ms], [0.10 * ms, 2.04 * ms], [0.05 * ms, 2.18 * ms], [0, 2.26 * ms]];
  return `_${tag}_d1 = box(${fmt(sw)}, 2.2, 0.42, z0=2.08) | move(${fmt(cx)}, ${fmt(cy)}, 0) | bevel(top_rim, 0.04, segs=1)
_${tag}_d2 = box(${fmt(sw * 0.88)}, 1.75, 0.44, z0=2.50) | move(${fmt(cx)}, ${fmt(cy + 0.16)}, 0) | bevel(top_rim, 0.04, segs=1)
_${tag}_d3 = box(${fmt(sw * 0.76)}, 1.38, 0.24, z0=2.94) | move(${fmt(cx)}, ${fmt(cy + 0.26)}, 0)
${tag}_dais = union([_${tag}_d1, _${tag}_d2, _${tag}_d3]) | mat("sinhasan_marble", color=marble_white, metallic=0.0, roughness=0.20) | smooth(angle=30) | group("garbhagruha/shrines")
_${tag}_pl = cyl(0.11, 2.65, segs=12, z0=3.18) | move(${fmt(cx - sw * 0.30)}, ${fmt(cy + 0.15)}, 0)
_${tag}_pr = cyl(0.11, 2.65, segs=12, z0=3.18) | move(${fmt(cx + sw * 0.30)}, ${fmt(cy + 0.15)}, 0)
_${tag}_ar = arc_tube(center=(${fmt(cx)}, ${fmt(cy + 0.15)}, 5.10), rx=${fmt(sw * 0.30)}, rz=0.72, start=0, end=180, r=0.09)
_${tag}_rf = box(${fmt(sw * 0.76)}, 0.95, 0.26, z0=5.82) | move(${fmt(cx)}, ${fmt(cy + 0.22)}, 0) | bevel(top_rim, 0.04, segs=1)
${tag}_frame = union([_${tag}_pl, _${tag}_pr, _${tag}_ar, _${tag}_rf]) | mat("sinhasan_gold", color=gold_shrine, metallic=0.94, roughness=0.20) | smooth(angle=45) | group("garbhagruha/shrines")
_${tag}_m1l = revolve(${pts2(lotus(scaleM))}, segs=16)
_${tag}_m1r = revolve(${pts2(robe(scaleM))}, segs=16)
${tag}_m1_body = union([_${tag}_m1l, _${tag}_m1r]) | move(${fmt(cx - sw * 0.14)}, ${fmt(cy + 0.32)}, 3.18) | mat("murti_ivory", color=marble_ivory, metallic=0.05, roughness=0.28) | smooth(angle=55) | group("garbhagruha/shrines")
${tag}_m1_crown = revolve(${pts2(crown(scaleM))}, segs=14) | move(${fmt(cx - sw * 0.14)}, ${fmt(cy + 0.32)}, 3.18) | mat("sinhasan_gold", color=gold_shrine, metallic=0.94, roughness=0.20) | smooth(angle=55) | group("garbhagruha/shrines")
_${tag}_m2l = revolve(${pts2(lotus(scaleM * 0.94))}, segs=16)
_${tag}_m2r = revolve(${pts2(robe(scaleM * 0.94))}, segs=16)
${tag}_m2_body = union([_${tag}_m2l, _${tag}_m2r]) | move(${fmt(cx + sw * 0.14)}, ${fmt(cy + 0.32)}, 3.18) | mat("murti_ivory", color=marble_ivory, metallic=0.05, roughness=0.28) | smooth(angle=55) | group("garbhagruha/shrines")
${tag}_m2_crown = revolve(${pts2(crown(scaleM * 0.94))}, segs=14) | move(${fmt(cx + sw * 0.14)}, ${fmt(cy + 0.32)}, 3.18) | mat("sinhasan_gold", color=gold_shrine, metallic=0.94, roughness=0.20) | smooth(angle=55) | group("garbhagruha/shrines")
${tag}_halo = cyl(${fmt(0.84 * scaleM)}, 0.05, segs=20, axis=y) | move(${fmt(cx)}, ${fmt(cy + 0.72)}, 4.72) | mat("sinhasan_gold", color=gold_shrine, metallic=0.92, roughness=0.22) | smooth(angle=50) | group("garbhagruha/shrines")`;
}

const bellProf = [[0, 0], [0.04, 0], [0.04, -1.25], [0.09, -1.32], [0.11, -1.52], [0.18, -1.70], [0.28, -1.84], [0.22, -1.84], [0.14, -1.70], [0, -1.68]];
const diyaStandProf = [[0, 0], [0.26, 0], [0.22, 0.08], [0.07, 0.18], [0.05, 0.92], [0.14, 0.98], [0.24, 1.05], [0.18, 1.12], [0.04, 1.14], [0.06, 1.32], [0, 1.38]];

const sanctumScript = `# BAPS Aksharwadi Bhavnagar v4 — Garbhagruha Inner Sinhasans (outer mandovar walls live in mandir_superstructure.glb!)
marble_white = (0.95, 0.93, 0.89)
marble_ivory = (0.92, 0.86, 0.78)
gold_shrine = (0.95, 0.77, 0.28)
bronze_bell = (0.76, 0.56, 0.24)

# Marble backplates recessed inside the 3 shrine openings of mandir_superstructure.glb (glTF Z = -20.5..-20.1, well inside -23.8!)
back_c = box(5.36, 0.16, 4.20, z0=2.08) | move(0, 20.48, 0) | mat("sanctum_marble", color=marble_white, metallic=0.0, roughness=0.22) | group("garbhagruha")
back_l = box(4.16, 0.16, 3.86, z0=2.08) | move(-9.0, 20.08, 0) | mat("sanctum_marble", color=marble_white, metallic=0.0, roughness=0.22) | group("garbhagruha")
back_r = box(4.16, 0.16, 3.86, z0=2.08) | move(9.0, 20.08, 0) | mat("sanctum_marble", color=marble_white, metallic=0.0, roughness=0.22) | group("garbhagruha")

${sinhasanCode('s_center', 0.0, 18.8, 4.4, 1.05)}
${sinhasanCode('s_left', -9.0, 18.7, 3.4, 0.88)}
${sinhasanCode('s_right', 9.0, 18.7, 3.4, 0.88)}

# 5 hanging brass bells (ghantas_0..4) suspended from solid roof slab ceiling at Y=7.08 (clear of dome cutouts!)
_bell_proto = revolve(${pts2(bellProf)}, segs=16) | mat("brass_bell", color=bronze_bell, metallic=0.94, roughness=0.22) | smooth(angle=55)
inst(_bell_proto, at=[(0, -14.2, 7.08), (-2.2, 11.6, 7.08), (2.2, 11.6, 7.08), (-9.0, 13.6, 7.08), (9.0, 13.6, 7.08)], group="garbhagruha/bells", name="ghantas")

# 6 tall brass sanctuary oil lampstands (diya_stands_0..5) on marble deck Y=2.08
_diya_proto = revolve(${pts2(diyaStandProf)}, segs=16) | mat("brass_diya", color=gold_shrine, metallic=0.92, roughness=0.22) | smooth(angle=50)
inst(_diya_proto, at=[(-3.1, 14.5, 2.08), (3.1, 14.5, 2.08), (-11.3, 14.5, 2.08), (11.3, 14.5, 2.08), (-1.9, -11.0, 2.08), (1.9, -11.0, 2.08)], group="garbhagruha/diyas", name="diya_stands")
`;

// ---------- 6. AKSHAR DWAR v4 (ropu7g.jpg — rounded scalloped Makara-Torana scroll crowns + 4-pillared mini-chhatris!) ----------
function ogivalCrownBandPts(rx, rz, z0, thick = 0.24, steps = 28) {
  const outer = [];
  const inner = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps; // 0..1 left-to-right across arch
    const ang = t * Math.PI;
    // Bulging rounded horseshoe-trefoil arch sweeping smoothly to a peaked lotus crest (ropu7g.jpg!)
    const s = Math.sin(ang);
    const bulge = 1.0 + 0.08 * Math.sin(ang * 2.0) * 0.0;
    const xOut = -Math.cos(ang) * rx * (1.0 - 0.14 * Math.pow(s, 3.0)) * bulge;
    const zCurve = rz * (0.76 * Math.pow(s, 0.78) + 0.24 * Math.pow(s, 3.2));
    const scallop = Math.abs(Math.sin(t * 7 * Math.PI)) * 0.085;
    outer.push([xOut, z0 + zCurve + thick + scallop]);
    const xIn = -Math.cos(ang) * Math.max(0.18, rx - thick) * (1.0 - 0.14 * Math.pow(s, 3.0));
    const zIn = Math.max(0.0, zCurve - thick * 0.12);
    inner.push([xIn, z0 + zIn]);
  }
  return [...outer, ...inner.reverse()];
}

const aksharDwarScript = `# BAPS Aksharwadi Bhavnagar v4 — Rounded Scalloped Makara-Torana Crowns & Pillared Mini-Chhatris (ropu7g.jpg)
${SANDSTONE_VARS}

_p_base_raw = box(1.56, 2.22, 0.94, z0=0.0) | bevel(top_rim, 0.08, segs=1)
_p_niche_f = box(0.68, 0.40, 0.54, at=(0, -1.04, 0.46))
_p_niche_b = box(0.68, 0.40, 0.54, at=(0, 1.04, 0.46))
_p_base = _p_base_raw | cut(_p_niche_f) | cut(_p_niche_b)
_p_sh1 = box(1.06, 1.72, 3.65, z0=0.94) | bevel(vertical, 0.08, segs=1)
_pshaft = cyl(0.14, 3.62, segs=10, z0=0.95)
_pshafts = union([_pshaft | move(sx, sy, 0) for sx in (-0.52, 0.52) for sy in (-0.82, 0.82)])
_p_mid = box(1.36, 2.04, 0.42, z0=2.55) | bevel(sharp, 0.05, segs=1)
_p_band = box(1.28, 1.94, 0.24, z0=1.55) | bevel(sharp, 0.03, segs=1)
_p_cap = box(1.50, 2.18, 0.65, z0=4.59) | bevel(bottom_rim, 0.12, segs=1)
_pier = union([_p_base, _p_sh1, _pshafts, _p_band, _p_mid, _p_cap]) | mat("sandstone_ochre", color=sandstone_ochre, metallic=0.0, roughness=0.60) | smooth(angle=32) | vcolor(ao=0.40, low=(0.72,0.66,0.62), high=(1.0,0.99,0.98), axis=z, multiply=true)
inst(_pier, at=[(-7.6, 0, 0), (-3.1, 0, 0), (3.1, 0, 0), (7.6, 0, 0)], group="akshar_dwar/piers", name="piers")

center_lintel = box(7.6, 2.38, 0.72, z0=5.95) | bevel(bottom_rim, 0.12, segs=1) | mat("sandstone_dark", color=sandstone_dark, metallic=0.0, roughness=0.66) | vcolor(ao=0.32, low=(0.78,0.72,0.68), high=(1.0,0.99,0.98), axis=z, multiply=true) | group("akshar_dwar")
center_cornice = box(8.45, 3.05, 0.36, z0=6.67) | bevel(bottom_rim, 0.12, segs=1) | mat("sandstone_warm", color=sandstone_warm, metallic=0.0, roughness=0.58) | group("akshar_dwar")
center_upper = box(6.8, 2.05, 0.75, z0=7.03) | bevel(top_rim, 0.06, segs=1) | mat("sandstone_ochre", color=sandstone_ochre, metallic=0.0, roughness=0.60) | group("akshar_dwar")

_dent = box(0.24, 0.36, 0.24, z0=6.48) | mat("sandstone_warm", color=sandstone_warm, metallic=0.0, roughness=0.58)
inst(_dent, at=[(-3.6 + i * 0.60, -1.28, 0) for i in range(13)], group="akshar_dwar/dentils", name="dent_f")
inst(_dent, at=[(-3.6 + i * 0.60, 1.28, 0) for i in range(13)], group="akshar_dwar/dentils", name="dent_b")

_side_l = box(5.4, 2.05, 0.60, z0=5.18) | bevel(bottom_rim, 0.10, segs=1) | mat("sandstone_dark", color=sandstone_dark, metallic=0.0, roughness=0.66)
_side_c = box(6.15, 2.75, 0.30, z0=5.78) | bevel(bottom_rim, 0.10, segs=1) | mat("sandstone_warm", color=sandstone_warm, metallic=0.0, roughness=0.58)
_side_unit = union([_side_l, _side_c])
inst(_side_unit, at=[(-5.35, 0, 0), (5.35, 0, 0)], group="akshar_dwar/sides", name="side_lintels")

center_arch = extrude2d(${pts2(buildToranaPts(2.58, 2.38, 1.48, 1.65, 7, 35))}, -0.35, 0.35, plane="xz") | move(0, 0, 5.95) | mat("sandstone_warm", color=sandstone_warm, metallic=0.0, roughness=0.56) | smooth(angle=35) | group("akshar_dwar")
_s_arch = extrude2d(${pts2(buildToranaPts(1.72, 1.56, 1.08, 1.25, 5, 25))}, -0.28, 0.28, plane="xz") | mat("sandstone_warm", color=sandstone_warm, metallic=0.0, roughness=0.56) | smooth(angle=35)
inst(_s_arch, at=[(-5.35, 0, 5.18), (5.35, 0, 5.18)], group="akshar_dwar/sides", name="side_arches")

# Central rounded scalloped Makara-Torana crown w/ lotus-scroll ribs (ropu7g.jpg!)
_cm_out_b = extrude2d(${pts2(ogivalCrownBandPts(2.56, 2.72, 7.72, 0.34, 28))}, -0.20, 0.20, plane="xz")
_cm_in_b = extrude2d(${pts2(ogivalCrownBandPts(1.62, 1.72, 7.72, 0.24, 22))}, -0.16, 0.16, plane="xz")
_cm_crest = revolve([(0,10.66),(0.46,10.66),(0.44,10.94),(0.26,11.24),(0.10,11.46),(0,11.58)], segs=18)
_cm_base_l = box(0.68, 0.56, 0.24, at=(-2.38, 0, 7.82))
_cm_base_r = box(0.68, 0.56, 0.24, at=(2.38, 0, 7.82))
center_makara_crown = union([_cm_out_b, _cm_in_b, _cm_crest, _cm_base_l, _cm_base_r])
  | mat("sandstone_ochre", color=sandstone_ochre, metallic=0.0, roughness=0.56) | smooth(angle=40)
  | vcolor(ao=0.34, low=(0.74,0.68,0.64), high=(1.0,0.99,0.98), axis=z, multiply=true) | group("akshar_dwar/crown")

# Curved vertical-arc scroll struts connecting inner & outer rounded arches
_scroll_l = extrude2d([(0.0,0.0),(0.15,0.0),(0.24,0.34),(0.16,0.72),(0.02,0.96),(-0.12,0.88),(0.0,0.60),(0.04,0.28)], -0.11, 0.11, plane="xz") | mat("sandstone_warm", color=sandstone_warm, metallic=0.0, roughness=0.54) | smooth(angle=35)
inst(_scroll_l, at=[(-1.82, 0, 8.20), (-1.42, 0, 8.92), (-0.82, 0, 9.48), (0.82, 0, 9.48), (1.42, 0, 8.92), (1.82, 0, 8.20)], rot=[(0,-58,0),(0,-36,0),(0,-18,0),(0,18,0),(0,36,0),(0,58,0)], group="akshar_dwar/crown", name="crown_scrolls")
_cm_bud = revolve([(0,0),(0.12,0.08),(0.11,0.24),(0,0.36)], segs=8) | mat("sandstone_dark", color=sandstone_dark, metallic=0.0, roughness=0.56) | smooth(angle=45)
inst(_cm_bud, at=[(-2.14,0,9.12),(-1.58,0,9.86),(-0.78,0,10.36),(0.78,0,10.36),(1.58,0,9.86),(2.14,0,9.12)], group="akshar_dwar/crown", name="crown_buds")

# Refined twin flanking 4-PILLARED OPEN mini-chhatris on center cornice shoulders (ropu7g.jpg!)
_mc_b = box(1.16, 1.16, 0.24, z0=7.78) | bevel(top_rim, 0.05, segs=1)
_mc_col = cyl(0.085, 0.72, segs=8, z0=8.02)
_mc_cols = union([_mc_col | move(sx, sy, 0) for sx in (-0.42, 0.42) for sy in (-0.42, 0.42)])
_mc_c = box(1.36, 1.36, 0.16, z0=8.74) | bevel(bottom_rim, 0.06, segs=1)
_mc_d = revolve([(0,8.90),(0.52,8.90),(0.50,9.14),(0.30,9.40),(0.10,9.56),(0,9.72)], segs=16)
_mc_unit = union([_mc_b, _mc_cols, _mc_c, _mc_d]) | mat("sandstone_dark", color=sandstone_dark, metallic=0.0, roughness=0.58) | smooth(angle=42) | vcolor(ao=0.34, low=(0.74,0.68,0.64), high=(1.0,0.99,0.98), axis=z, multiply=true)
inst(_mc_unit, at=[(-3.12, 0, 0), (3.12, 0, 0)], group="akshar_dwar/crown", name="mini_chhatris")

# Side rounded scalloped crowns + scroll struts matching central crown motif
_sm_out = extrude2d(${pts2(ogivalCrownBandPts(1.48, 1.54, 6.08, 0.23, 22))}, -0.15, 0.15, plane="xz")
_sm_in = extrude2d(${pts2(ogivalCrownBandPts(0.92, 0.96, 6.08, 0.15, 16))}, -0.12, 0.12, plane="xz")
_sm_top = revolve([(0,7.72),(0.28,7.72),(0.24,8.02),(0.08,8.24),(0,8.36)], segs=14)
_sm_unit = union([_sm_out, _sm_in, _sm_top]) | mat("sandstone_ochre", color=sandstone_ochre, metallic=0.0, roughness=0.56) | smooth(angle=40)
inst(_sm_unit, at=[(-5.35, 0, 0), (5.35, 0, 0)], group="akshar_dwar/crown", name="side_crowns")
_sm_sc = extrude2d([(0,0),(0.11,0),(0.15,0.28),(0.06,0.52),(-0.08,0.46),(-0.01,0.22)], -0.08, 0.08, plane="xz") | mat("sandstone_warm", color=sandstone_warm, metallic=0.0, roughness=0.54)
inst(_sm_sc, at=[(-5.35-0.96,0,6.42),(-5.35-0.54,0,6.92),(-5.35+0.54,0,6.92),(-5.35+0.96,0,6.42)], rot=[(0,-45,0),(0,-18,0),(0,18,0),(0,45,0)], group="akshar_dwar/crown", name="side_scrolls_l")
inst(_sm_sc, at=[(5.35-0.96,0,6.42),(5.35-0.54,0,6.92),(5.35+0.54,0,6.92),(5.35+0.96,0,6.42)], rot=[(0,-45,0),(0,-18,0),(0,18,0),(0,45,0)], group="akshar_dwar/crown", name="side_scrolls_r")
`;

// ---------- 7. TERRACOTTA-PINK PARIKRAMA CHHATRI ----------
const chhatriScript = `# BAPS Aksharwadi Bhavnagar v4 — Terracotta-Pink Octagonal Chhatri Kiosk w/ Ribbed Dome
terra_pink = (0.71, 0.44, 0.38)
terra_dark = (0.58, 0.34, 0.29)
gold_kalash = (0.94, 0.76, 0.28)

_cb1 = box(2.96, 2.96, 0.16, z0=0.0) | bevel(top_rim, 0.04, segs=1)
_cb2 = box(2.74, 2.74, 0.12, z0=0.16)
c_base = union([_cb1, _cb2]) | mat("terra_dark", color=terra_dark, metallic=0.0, roughness=0.72) | vcolor(ao=0.28, low=(0.80,0.74,0.72), high=(1.0,0.99,0.98), axis=z, multiply=true) | group("chhatri")
_cp = cyl(0.145, 1.84, segs=12, z0=0.28) | mat("terra_pink", color=terra_pink, metallic=0.0, roughness=0.66) | smooth(angle=35)
inst(_cp, at=[(-1.05,-1.05,0),(1.05,-1.05,0),(-1.05,1.05,0),(1.05,1.05,0)], group="chhatri", name="pillars")
c_eave = box(3.46, 3.46, 0.24, z0=2.12) | bevel(bottom_rim, 0.09, segs=1) | mat("terra_dark", color=terra_dark, metallic=0.0, roughness=0.70) | group("chhatri")
c_dome = revolve([(0,2.36),(1.28,2.36),(1.34,2.66),(1.14,3.18),(0.72,3.64),(0.24,3.94),(0,4.10)], segs=24) | mat("terra_pink", color=terra_pink, metallic=0.0, roughness=0.62) | smooth(angle=55) | group("chhatri")
_crib = arc_tube(center=(0,0,2.64), rx=1.28, rz=1.42, start=10, end=85, r=0.042) | mat("terra_dark", color=terra_dark, metallic=0.0, roughness=0.64) | smooth(angle=50)
c_ribs = _crib | pattern_radial(12, r=0.0, axis=z) | group("chhatri")
c_finial = revolve([(0,4.08),(0.14,4.08),(0.12,4.24),(0.05,4.42),(0,4.52)], segs=14) | mat("gold_kalash", color=gold_kalash, metallic=0.92, roughness=0.20) | smooth(angle=55) | group("chhatri")
`;

// ---------- 8. LOW SLOTTED REAR/SIDE JAALI BALUSTRADE ----------
const jaaliScript = `# BAPS Aksharwadi Bhavnagar v4 — Pierced Rear Courtyard Balustrade w/ Pilasters
${SANDSTONE_VARS}

_f = box(3.52, 0.22, 0.88, z0=0.0)
_cut = box(3.10, 0.38, 0.52, at=(0, 0, 0.44))
_core = box(3.16, 0.12, 0.56, at=(0, 0, 0.44))
_slot = box(0.18, 0.32, 0.36)
_slots = [(-1.26 + i * 0.36, 0, 0.44) for i in range(8)]
jaali_lattice = _core | cut(_slot, at=_slots) | mat("sandstone_ochre", color=sandstone_ochre, metallic=0.0, roughness=0.66) | group("jaali")
jaali_frame = _f | cut(_cut) | mat("sandstone_dark", color=sandstone_dark, metallic=0.0, roughness=0.70) | vcolor(ao=0.30, low=(0.78,0.72,0.68), high=(1.0,0.99,0.98), axis=z, multiply=true) | group("jaali")
jaali_cap = box(3.68, 0.32, 0.12, z0=0.88) | bevel(top_rim, 0.03, segs=1) | mat("sandstone_ochre", color=sandstone_ochre, metallic=0.0, roughness=0.60) | group("jaali")
`;

// ---------- 9. TERRACOTTA-PINK ARCHED CAMPUS COLONNADE BAY ----------
const colonnadeBayScript = `# BAPS Aksharwadi Bhavnagar v4 — 4.2m Terracotta-Pink Arched Perimeter Colonnade Bay
terra_pink = (0.71, 0.44, 0.38)
terra_dark = (0.58, 0.34, 0.29)

bay_base = box(4.2, 0.62, 0.48, z0=0.0) | bevel(top_rim, 0.04, segs=1) | mat("terra_dark", color=terra_dark, metallic=0.0, roughness=0.72) | vcolor(ao=0.30, low=(0.78,0.72,0.70), high=(1.0,0.99,0.98), axis=z, multiply=true) | group("colonnade_bay")
_col_b = box(0.56, 0.56, 0.32, z0=0.48) | bevel(top_rim, 0.04, segs=1)
_col_s = cyl(0.20, 2.75, segs=8, z0=0.80)
_col_c = box(0.62, 0.62, 0.34, z0=3.55) | bevel(bottom_rim, 0.05, segs=1)
_col_u = union([_col_b, _col_s, _col_c]) | mat("terra_pink", color=terra_pink, metallic=0.0, roughness=0.66) | smooth(angle=32) | vcolor(ao=0.32, low=(0.78,0.72,0.70), high=(1.0,0.99,0.98), axis=z, multiply=true)
inst(_col_u, at=[(-1.82, 0, 0), (1.82, 0, 0)], group="colonnade_bay", name="pillars")
bay_arch = extrude2d(${pts2(buildToranaPts(2.10, 1.62, 1.15, 1.25, 5, 25))}, -0.22, 0.22, plane="xz") | move(0, 0, 4.95) | mat("terra_pink", color=terra_pink, metallic=0.0, roughness=0.64) | smooth(angle=35) | group("colonnade_bay")
bay_eave = box(4.2, 1.18, 0.22, z0=4.95) | bevel(bottom_rim, 0.06, segs=1) | mat("terra_dark", color=terra_dark, metallic=0.0, roughness=0.68) | group("colonnade_bay")
bay_fascia = box(4.2, 0.56, 0.36, z0=5.17) | mat("terra_pink", color=terra_pink, metallic=0.0, roughness=0.66) | group("colonnade_bay")
_km = extrude2d([(-0.22,0.0),(0.22,0.0),(0.22,0.28),(0.0,0.48),(-0.22,0.28)], -0.10, 0.10, plane="xz") | mat("terra_dark", color=terra_dark, metallic=0.0, roughness=0.64)
inst(_km, at=[(-1.75 + i * 0.70, 0.0, 5.53) for i in range(6)], group="colonnade_bay/merlons", name="merlons")
`;

/// ---------- 10. [NEW] CARVED RELIEF FIGURE (MURTI) STELE (<= 900 scene tris, front = glTF +Z / Sculta -y, centered Y=0) ----------
const makeArchPts = (hw, zBot, zSpring, zApex, segs = 12) => {
  const pts = [[-hw, zBot], [hw, zBot], [hw, zSpring]];
  for (let i = 1; i < segs; i++) {
    const a = (i / segs) * Math.PI;
    pts.push([Math.cos(a) * hw, zSpring + Math.sin(a) * (zApex - zSpring)]);
  }
  pts.push([-hw, zSpring]);
  return pts;
};
const steleArchPts = makeArchPts(0.17, -0.39, 0.21, 0.39, 8);
const steleInnerPts = makeArchPts(0.125, -0.29, 0.19, 0.32, 8);
const carvedFigureScript = `# BAPS Aksharwadi Bhavnagar v4 — Reverent Standing Relief Murti in Arched Niche Stele (~0.78m H, <=900 tris)
# Pivot: vertically centered (Z in [-0.39,+0.39]), back flush at Y=0, front relief faces -Y (glTF +Z)
${SANDSTONE_VARS}

# Smooth arched stone niche stele w/ dark recessed cavity (strong AO contrast for gokqqb.jpg distance!)
_st_out = extrude2d(${pts2(steleArchPts)}, -0.04, 0.06, plane="xz")
_st_cav = extrude2d(${pts2(steleInnerPts)}, -0.08, 0.02, plane="xz")
stele_frame = _st_out | cut(_st_cav) | mat("sandstone_dark", color=sandstone_dark, metallic=0.0, roughness=0.68) | smooth(angle=40) | vcolor(ao=0.45, low=(0.64,0.58,0.52), high=(1.0,0.99,0.97), axis=z, multiply=true) | group("figure")
stele_back = extrude2d(${pts2(steleInnerPts)}, 0.015, 0.06, plane="xz") | mat("sandstone_dark", color=sandstone_dark, metallic=0.0, roughness=0.72) | vcolor(ao=0.50, low=(0.56,0.50,0.45), high=(0.88,0.82,0.78), axis=z, multiply=true) | group("figure")

# Stepped lotus asana pedestal
_lot_b = box(0.28, 0.12, 0.055, at=(0, -0.04, -0.34))
_lot_t = box(0.22, 0.10, 0.045, at=(0, -0.04, -0.29))
pedestal = union([_lot_b, _lot_t]) | mat("sandstone_ochre", color=sandstone_ochre, metallic=0.0, roughness=0.60) | smooth(angle=35) | group("figure")

# Reverent stylized standing relief murti (pleated dhoti, waist sash, torso, graceful bent anjali arms, head, mukuta)
_robe = revolve([(0,0.0), (0.088,0.0), (0.082,0.12), (0.068,0.22), (0.052,0.27), (0,0.27)], segs=8) | scale(1.0, 0.62, 1.0) | move(0, -0.025, -0.27)
_sash = torus(0.058, 0.012, segs=8, rings=3) | scale(1.05, 0.65, 1.0) | move(0, -0.028, -0.012)
_torso = revolve([(0,0.0), (0.054,0.0), (0.072,0.085), (0.084,0.14), (0.052,0.168), (0.032,0.188), (0,0.188)], segs=8) | scale(1.0, 0.64, 1.0) | move(0, -0.025, -0.005)
_uarm_l = cyl(0.021, 0.105, segs=5, at=(-0.068, -0.030, 0.112)) | rot(0, 14, 0)
_uarm_r = cyl(0.021, 0.105, segs=5, at=(0.068, -0.030, 0.112)) | rot(0, -14, 0)
_farm_l = cyl(0.017, 0.082, segs=5, at=(-0.042, -0.046, 0.078)) | rot(12, 62, 0)
_farm_r = cyl(0.017, 0.082, segs=5, at=(0.042, -0.046, 0.078)) | rot(12, -62, 0)
_hands = revolve([(0,0.0),(0.024,0.018),(0.022,0.042),(0.0,0.068)], segs=5) | scale(0.95, 0.55, 1.0) | move(0, -0.056, 0.072)
_head = icosphere(0.048, subdiv=1) | scale(0.90, 0.76, 1.12) | move(0, -0.032, 0.228)
_crown = revolve([(0,0.0), (0.044,0.0), (0.036,0.04), (0.024,0.075), (0,0.105)], segs=7) | scale(0.95, 0.78, 1.0) | move(0, -0.030, 0.270)
murti_relief = union([_robe, _sash, _torso, _uarm_l, _uarm_r, _farm_l, _farm_r, _hands, _head, _crown])
  | mat("sandstone_warm", color=sandstone_warm, metallic=0.0, roughness=0.52)
  | smooth(angle=52)
  | vcolor(ao=0.36, low=(0.76,0.70,0.65), high=(1.0,0.99,0.98), axis=z, multiply=true)
  | group("figure")

# Prabhamandala carved halo disc framing head
halo = cyl(0.098, 0.026, segs=8, axis=y) | move(0, 0.008, 0.238) | mat("sandstone_ochre", color=sandstone_ochre, metallic=0.0, roughness=0.56) | smooth(angle=45) | group("figure")
`;

// ---------- 11. [NEW] GAVAKSH CARVED STONE LATTICE WINDOW (<= 800 scene tris, front = glTF +Z / Sculta -y) ----------
const gavakshPedPts = makeArchPts(0.46, 0.64, 0.72, 1.14, 12);
const gavakshScript = `# BAPS Aksharwadi Bhavnagar v4 — Carved Stone Lattice Window (Gavaksh, <=800 tris, front glTF +Z)
${SANDSTONE_VARS}

# Stepped corbel sill + flanking miniature pilasters + lintel
_sill1 = box(1.06, 0.34, 0.14, at=(0, -0.15, -0.58))
_sill2 = box(0.84, 0.24, 0.14, at=(0, -0.10, -0.71))
_pil_l = box(0.18, 0.24, 1.02, at=(-0.40, -0.10, -0.02))
_pil_r = box(0.18, 0.24, 1.02, at=(0.40, -0.10, -0.02))
_lintel = box(1.14, 0.34, 0.16, at=(0, -0.15, 0.56))
frame = union([_sill1, _sill2, _pil_l, _pil_r, _lintel])
  | mat("sandstone_ochre", color=sandstone_ochre, metallic=0.0, roughness=0.60)
  | smooth(angle=32)
  | vcolor(ao=0.36, low=(0.74,0.68,0.64), high=(1.0,0.99,0.98), axis=z, multiply=true)
  | group("gavaksh")

# Dark recessed stone aperture backing
aperture_back = box(0.68, 0.08, 0.96, at=(0, -0.02, -0.02)) | mat("sandstone_dark", color=sandstone_dark, metallic=0.0, roughness=0.78) | vcolor(ao=0.55, low=(0.45,0.38,0.34), high=(0.72,0.64,0.60), axis=z, multiply=true) | group("gavaksh")

# Full-frame diagonal stone jaali diamond grille (spans entire 0.68 x 0.96 aperture edge-to-edge!)
_rb_a1 = box(0.052, 0.09, 1.50, at=(-0.22, -0.10, 0.22)) | rot(0, 40, 0)
_rb_a2 = box(0.052, 0.09, 1.50, at=(0.0, -0.10, -0.02)) | rot(0, 40, 0)
_rb_a3 = box(0.052, 0.09, 1.50, at=(0.22, -0.10, -0.26)) | rot(0, 40, 0)
_rb_a4 = box(0.052, 0.09, 1.50, at=(-0.22, -0.10, -0.26)) | rot(0, -40, 0)
_rb_a5 = box(0.052, 0.09, 1.50, at=(0.0, -0.10, -0.02)) | rot(0, -40, 0)
_rb_a6 = box(0.052, 0.09, 1.50, at=(0.22, -0.10, 0.22)) | rot(0, -40, 0)
_g_cut = box(0.66, 0.24, 0.96, at=(0, -0.10, -0.02))
_g_raw = union([_rb_a1, _rb_a2, _rb_a3, _rb_a4, _rb_a5, _rb_a6])
lattice = _g_raw | intersect(_g_cut) | mat("sandstone_warm", color=sandstone_warm, metallic=0.0, roughness=0.56) | group("gavaksh")

# Curved chaitya/udgama pediment arch crowning window + carved central boss
_ped_body = extrude2d(${pts2(gavakshPedPts)}, -0.24, 0.0, plane="xz")
_ped_boss = cyl(0.11, 0.08, segs=10, axis=y) | move(0, -0.24, 0.86)
pediment = union([_ped_body, _ped_boss]) | mat("sandstone_warm", color=sandstone_warm, metallic=0.0, roughness=0.56) | smooth(angle=40) | group("gavaksh")
`;

// ---------- 12. [NEW] JHARUKHA PROJECTING CARVED BALCONY (<= 1,200 scene tris, front = glTF +Z / Sculta -y) ----------
const jharukhaScript = `# BAPS Aksharwadi Bhavnagar v4 — Projecting Carved Stone Balcony (Jharukha, <=1,200 tris, front glTF +Z)
# Back mounts flush at Y=0, projects outward to -Y (glTF +Z), floor slab top Z=0.14
${SANDSTONE_VARS}

# 3 carved corbel brackets supporting projecting floor slab
_jc_prof = [(0.0,0.0),(0.74,0.0),(0.74,-0.12),(0.42,-0.24),(0.18,-0.42),(0.0,-0.46)]
_jc = extrude2d(_jc_prof, -0.075, 0.075, plane="yz") | rot(0, 0, 180)
_corbels = union([_jc | move(-0.42, 0, 0), _jc, _jc | move(0.42, 0, 0)])
_floor_slab = box(1.26, 0.86, 0.16, at=(0, -0.43, 0.08)) | bevel(bottom_rim, 0.04, segs=1)
base_support = union([_corbels, _floor_slab])
  | mat("sandstone_dark", color=sandstone_dark, metallic=0.0, roughness=0.68)
  | smooth(angle=32) | vcolor(ao=0.38, low=(0.72,0.66,0.62), high=(1.0,0.99,0.98), axis=z, multiply=true) | group("jharukha")

# Low pierced balcony balustrade apron around front & sides
_bf = box(1.16, 0.10, 0.34, at=(0, -0.78, 0.33))
_bslot = box(0.14, 0.22, 0.18)
_bf_p = _bf | cut(_bslot, at=[(-0.32, -0.78, 0.33), (0.0, -0.78, 0.33), (0.32, -0.78, 0.33)])
_bl = box(0.10, 0.78, 0.34, at=(-0.53, -0.42, 0.33))
_br = box(0.10, 0.78, 0.34, at=(0.53, -0.42, 0.33))
balustrade = union([_bf_p, _bl, _br]) | mat("sandstone_ochre", color=sandstone_ochre, metallic=0.0, roughness=0.60) | smooth(angle=32) | group("jharukha")

# 4 slender colonnettes supporting sloped chhajja eave
_jcol = cyl(0.058, 0.92, segs=8, z0=0.46)
colonnettes = union([
  _jcol | move(-0.48, -0.72, 0),
  _jcol | move(0.48, -0.72, 0),
  _jcol | move(-0.18, -0.72, 0),
  _jcol | move(0.18, -0.72, 0),
]) | mat("sandstone_warm", color=sandstone_warm, metallic=0.0, roughness=0.56) | smooth(angle=38) | group("jharukha")

# Mini sloped chhajja eave & roof fascia
eave = box(1.42, 1.04, 0.18, at=(0, -0.48, 1.44)) | bevel(bottom_rim, 0.06, segs=1) | mat("sandstone_dark", color=sandstone_dark, metallic=0.0, roughness=0.66) | group("jharukha")

# Curved ribbed turret dome + collar ring + small finial
turret_dome = revolve([(0,1.53),(0.58,1.53),(0.58,1.60),(0.54,1.69),(0.40,1.89),(0.18,2.04),(0.05,2.14),(0.09,2.20),(0,2.30)], segs=16)
  | scale(1.06, 0.84, 1.0) | move(0, -0.42, 0)
  | mat("sandstone_ochre", color=sandstone_ochre, metallic=0.0, roughness=0.56)
  | smooth(angle=50)
  | vcolor(ao=0.30, low=(0.80,0.75,0.71), high=(1.0,0.99,0.98), axis=z, multiply=true) | group("jharukha")
`;

// ---------- 13. [NEW] CLAY LAMP SAUCER (<= 240 scene tris — NO gold/kalash/diya names!) ----------
const clayLampScript = `# BAPS Aksharwadi Bhavnagar v4 — Terracotta Oil Lamp Saucer (<=240 tris)
# IMPORTANT: Material & mesh names deliberately exclude gold/kalash/diya to prevent metallic override!
clay_color = (0.64, 0.30, 0.17)
oil_dark = (0.14, 0.08, 0.03)

# Turned terracotta saucer bowl with rolled rim (base sits cleanly at Z=0 -> glTF Y=0)
_bowl = revolve([(0.0,0.0),(0.052,0.0),(0.072,0.022),(0.084,0.050),(0.076,0.054),(0.060,0.036),(0.038,0.016),(0.0,0.014)], segs=12)
# Small pinched front wick spout lip fused smoothly outside outer rim at -Y (glTF +Z)
_spout = extrude2d([(-0.022,-0.074),(0.022,-0.074),(0.009,-0.102),(-0.009,-0.102)], 0.032, 0.049, plane="xy")
lamp_saucer = union([_bowl, _spout])
  | mat("clay_terracotta", color=clay_color, metallic=0.0, roughness=0.84)
  | smooth(angle=52)
  | vcolor(ao=0.32, low=(0.70,0.62,0.58), high=(1.0,0.98,0.96), axis=z, multiply=true)
  | group("clay_lamp")

# Recessed dark oil pool inside the saucer
lamp_oil = cyl(0.056, 0.008, segs=10, z0=0.024) | mat("lamp_oil_dark", color=oil_dark, metallic=0.08, roughness=0.14) | group("clay_lamp")
`;

const jobs = [
  ['jagati_plinth', jagatiScript, 960],
  ['carved_column', columnScript, 720],
  ['torana_arch', toranaScript, 720],
  ['jaali_screen', jaaliScript, 640],
  ['mandir_superstructure', superScript, 1080],
  ['garbhagruha_sinhasan', sanctumScript, 900],
  ['akshar_dwar', aksharDwarScript, 1024],
  ['parikrama_chhatri', chhatriScript, 640],
  ['campus_colonnade_bay', colonnadeBayScript, 640],
  ['carved_figure', carvedFigureScript, 640],
  ['gavaksh', gavakshScript, 640],
  ['jharukha', jharukhaScript, 720],
  ['clay_lamp_saucer', clayLampScript, 512],
];

for (const [name, content, size] of jobs) {
  const scPath = path.join(scultaDir, `${name}.sculta`);
  const glbPath = path.join(outDir, `${name}.glb`);
  const pngPath = path.join(previewDir, `${name}.png`);
  fs.writeFileSync(scPath, content, 'utf8');
  console.log(`\n=== Building v4 ${name}.glb ===`);
  const out = execFileSync(scultaBin, [
    'eval', '--strict', '--scene',
    '--out', glbPath,
    '--render', pngPath,
    '--view', 'quad',
    '--size', String(size),
    scPath,
  ], { encoding: 'utf8' });
  const kb = (fs.statSync(glbPath).size / 1024).toFixed(1);
  console.log(out.split('\n').slice(0, 5).join('\n'));
  console.log(`-> Wrote ${glbPath} (${kb} KB)`);
}

console.log('\n-> All 13 v4 Aksharwadi Sculta-3D GLBs built successfully!');
