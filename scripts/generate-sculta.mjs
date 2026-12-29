/**
 * Aksharwadi BAPS Mandir (Bhavnagar) v3 — Blender-Grade Sculta-3D Pipeline
 * Generates 9 strict watertight (WT=ok NM=0 B=0) GLB architectural assets matching all real photos:
 *   1. jagati_plinth.glb        (Wide open cream marble terrace + dark runner + molded dado + 8 steps + 3 steel rails)
 *   2. carved_column.glb        (12-fluted Solanki pillar + 4 recessed plinth niches + 16-pearl collar + S-curve brackets + AO)
 *   3. torana_arch.glb          (7-lobed cusped Kirtitorana + double molding + hanging lotus buds)
 *   4. jaali_screen.glb         (Crisp pierced balustrade screen w/ end pilasters & beveled cap)
 *   5. mandir_superstructure.glb (5 Pancha-Ratha Shikhars w/ jharokhas & T-bar masts, 24-rib Ghummat + lotus cap, 3 sculpted rear Samaran bastions, 4-sided corbels!)
 *   6. garbhagruha_sinhasan.glb (3 carved marble/gold sanctum Sinhasan shrines, hanging bells, diya stands)
 *   7. akshar_dwar.glb          (4 pilaster-clustered piers + twin rooftop mini-chhatris + spoked hollow Makara-Torana crowns + AO)
 *   8. parikrama_chhatri.glb    (Octagonal stepped base, fluted shafts, ribbed terracotta dome & finial)
 *   9. campus_colonnade_bay.glb (NEW: 4.2m-wide terracotta-pink arched perimeter colonnade bay w/ chhajja & kangura merlons!)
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

// Cruciform Pancha-Ratha cross-section ring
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

// Fuller curved bullet/parabolic Gujarati Nagara Shikhar curve
function skScale(t) {
  return 1.0 - 0.64 * Math.pow(t, 1.85);
}

function kalashaProfile(s) {
  return [
    [0.0, 0.0], [0.46 * s, 0.0], [0.42 * s, 0.20 * s], [0.24 * s, 0.34 * s],
    [0.44 * s, 0.66 * s], [0.40 * s, 0.94 * s], [0.18 * s, 1.16 * s],
    [0.26 * s, 1.36 * s], [0.11 * s, 1.60 * s], [0.16 * s, 1.76 * s],
    [0.045 * s, 2.24 * s], [0.0, 2.48 * s],
  ];
}

function amalakaCode(varName, r, h, cx, cy, z, nRibs = 22, group = 'shikhars', matName = 'sandstone_dark', color = 'sandstone_dark') {
  const nPts = [];
  for (let i = 0; i < nRibs; i++) {
    const a = (2 * Math.PI * i) / nRibs;
    nPts.push([r * 1.03 * Math.cos(a), r * 1.03 * Math.sin(a), h * 0.5]);
  }
  const discProf = [
    [0.0, 0.0], [r * 0.70, 0.0], [r * 0.94, h * 0.22],
    [r, h * 0.50], [r * 0.94, h * 0.78], [r * 0.70, h], [0.0, h],
  ];
  return `_${varName}_disc = revolve(${pts2(discProf)}, segs=32)
_${varName}_notch = cyl(${fmt(r * 0.11)}, ${fmt(h * 1.25)}, segs=8)
${varName} = _${varName}_disc | cut(_${varName}_notch, at=${pts3(nPts)})
  | move(${fmt(cx)}, ${fmt(cy)}, ${fmt(z)})
  | mat("${matName}", color=${color}, metallic=0.0, roughness=0.58)
  | smooth(angle=45)
  | group("${group}")`;
}

// Nagara Shikhar: sculpted base drum w/ cornice + curved Pancha-Ratha tower + denser bhumi-amalaka courses + urushringas + jharokhas + T-bar dhwaja mast
function buildShikharCode(tag, cx, cy, zBase, baseR, totalH, kScale, withJharokhas = true) {
  const drumH = Math.min(2.6, totalH * 0.14);
  const towerH = (totalH - drumH) * 0.82;
  const rings = [];
  const segs = 16;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    rings.push(`(${fmt(zBase + drumH + towerH * t)}, ${pts2(rathaPts(baseR, baseR, skScale(t)))})`);
  }

  const lines = [`# --- SHIKHAR: ${tag} ---`];
  lines.push(`_${tag}_d_base = extrude2d(${pts2(rathaPts(baseR * 1.11, baseR * 1.11))}, ${fmt(zBase)}, ${fmt(zBase + 0.42)})
_${tag}_d_mid = extrude2d(${pts2(rathaPts(baseR * 1.06, baseR * 1.06))}, ${fmt(zBase + 0.42)}, ${fmt(zBase + drumH - 0.34)})
_${tag}_d_cap = extrude2d(${pts2(rathaPts(baseR * 1.12, baseR * 1.12))}, ${fmt(zBase + drumH - 0.34)}, ${fmt(zBase + drumH)})
${tag}_drum = union([_${tag}_d_base, _${tag}_d_mid, _${tag}_d_cap])
  | move(${fmt(cx)}, ${fmt(cy)}, 0)
  | mat("sandstone_dark", color=sandstone_dark, metallic=0.0, roughness=0.70)
  | smooth(angle=30)
  | vcolor(ao=0.34, low=(0.76,0.72,0.68), high=(1.0,0.99,0.98), axis=z, multiply=true)
  | group("shikhars/${tag}")`);

  lines.push(`${tag}_body = loft([${rings.join(', ')}], segs=32)
  | move(${fmt(cx)}, ${fmt(cy)}, 0)
  | mat("sandstone_ochre", color=sandstone_ochre, metallic=0.0, roughness=0.60)
  | smooth(angle=36)
  | vcolor(ao=0.28, low=(0.82,0.78,0.74), high=(1.0,0.99,0.98), axis=z, multiply=true)
  | group("shikhars/${tag}")`);

  // Denser horizontal Bhumi-Amalaka courses matching real carved silhouette (pt4ktx.jpg!)
  const bandTs = [0.08, 0.18, 0.28, 0.38, 0.48, 0.58, 0.68, 0.78, 0.87, 0.94];
  const bandNames = bandTs.map((t, idx) => {
    const zb = zBase + drumH + towerH * t;
    const bn = `_${tag}_b${idx}`;
    lines.push(`${bn} = extrude2d(${pts2(rathaPts(baseR, baseR, skScale(t) * 1.048))}, ${fmt(zb)}, ${fmt(zb + 0.12)})`);
    return bn;
  });
  lines.push(`${tag}_bands = union([${bandNames.join(', ')}])
  | move(${fmt(cx)}, ${fmt(cy)}, 0)
  | mat("sandstone_warm", color=sandstone_warm, metallic=0.0, roughness=0.58)
  | smooth(angle=30)
  | group("shikhars/${tag}")`);

  const emitUru = (uName, urx, uh, matC, colC, placements) => {
    const uRings = [];
    for (let i = 0; i <= 8; i++) {
      const t = i / 8;
      uRings.push(`(${fmt(uh * t)}, ${pts2(rathaPts(urx, urx, skScale(t)))})`);
    }
    const uAmProf = [[0, uh - 0.04], [urx * 0.38, uh], [urx * 0.46, uh + uh * 0.06], [urx * 0.36, uh + uh * 0.12], [0, uh + uh * 0.14]];
    const uKalProf = kalashaProfile(urx * 0.24).map(([rr, zz]) => [rr, zz + uh * 1.12]);
    lines.push(`_${uName}_t = loft([${uRings.join(', ')}], segs=28)
_${uName}_a = revolve(${pts2(uAmProf)}, segs=16)
_${uName}_k = revolve(${pts2(uKalProf)}, segs=14)
_${uName} = union([_${uName}_t, _${uName}_a, _${uName}_k]) | mat("${matC}", color=${colC}, metallic=0.0, roughness=0.58) | smooth(angle=38) | vcolor(ao=0.28, low=(0.82,0.78,0.74), high=(1.0,0.99,0.98), axis=z, multiply=true)
inst(_${uName}, at=${pts3(placements)}, group="shikhars/${tag}", name="${uName}")`);
  };

  const d1 = baseR * 0.72;
  emitUru(`${tag}_u1`, baseR * 0.38, towerH * 0.43, 'sandstone_ochre', 'sandstone_ochre', [
    [cx, cy - d1, zBase + drumH], [cx, cy + d1, zBase + drumH],
    [cx - d1, cy, zBase + drumH], [cx + d1, cy, zBase + drumH],
  ]);

  const d2 = baseR * 0.58;
  emitUru(`${tag}_u2`, baseR * 0.28, towerH * 0.31, 'sandstone_warm', 'sandstone_warm', [
    [cx - d2, cy - d2, zBase + drumH + towerH * 0.08], [cx + d2, cy - d2, zBase + drumH + towerH * 0.08],
    [cx - d2, cy + d2, zBase + drumH + towerH * 0.08], [cx + d2, cy + d2, zBase + drumH + towerH * 0.08],
  ]);

  if (withJharokhas) {
    const jDist = baseR * 0.96;
    const jZ = zBase + drumH + 0.15;
    lines.push(`_${tag}_jb = box(1.20, 0.80, 0.26, z0=0.0) | bevel(bottom_rim, 0.06, segs=1)
_${tag}_jrf = box(1.38, 0.98, 0.22, z0=1.28) | bevel(bottom_rim, 0.05, segs=1)
_${tag}_jp1 = cyl(0.08, 1.04, segs=8, z0=0.24) | move(-0.44, -0.22, 0)
_${tag}_jp2 = cyl(0.08, 1.04, segs=8, z0=0.24) | move(0.44, -0.22, 0)
_${tag}_jp3 = cyl(0.08, 1.04, segs=8, z0=0.24) | move(-0.15, -0.22, 0)
_${tag}_jp4 = cyl(0.08, 1.04, segs=8, z0=0.24) | move(0.15, -0.22, 0)
_${tag}_jh_dome = revolve([(0,1.50),(0.60,1.50),(0.54,1.74),(0.28,2.00),(0,2.18)], segs=18)
_${tag}_jh = union([_${tag}_jb, _${tag}_jrf, _${tag}_jp1, _${tag}_jp2, _${tag}_jp3, _${tag}_jp4, _${tag}_jh_dome]) | mat("sandstone_dark", color=sandstone_dark, metallic=0.0, roughness=0.64) | smooth(angle=35)
inst(_${tag}_jh, at=${pts3([[cx, cy - jDist, jZ], [cx, cy + jDist, jZ], [cx - jDist, cy, jZ], [cx + jDist, cy, jZ]])}, rot=[(0,0,0),(0,0,180),(0,0,-90),(0,0,90)], group="shikhars/${tag}", name="${tag}_jharokhas")`);
  }

  const zTop = zBase + drumH + towerH;
  const amR = baseR * 0.42;
  const amH = Math.max(0.55, totalH * 0.062);
  lines.push(`${tag}_griva = cyl(${fmt(amR * 0.72)}, 0.56, segs=24, at=(${fmt(cx)}, ${fmt(cy)}, ${fmt(zTop + 0.24)}))
  | mat("sandstone_dark", color=sandstone_dark, metallic=0.0, roughness=0.68)
  | smooth(angle=50)
  | group("shikhars/${tag}")`);
  lines.push(amalakaCode(`${tag}_amalaka`, amR, amH, cx, cy, zTop + 0.42, 22, `shikhars/${tag}`));
  lines.push(`${tag}_kalasha = revolve(${pts2(kalashaProfile(kScale))}, segs=28)
  | move(${fmt(cx)}, ${fmt(cy)}, ${fmt(zTop + 0.42 + amH - 0.05)})
  | mat("gold_kalash", color=gold_kalash, metallic=0.95, roughness=0.16)
  | smooth(angle=60)
  | group("shikhars/${tag}")`);

  const poleH = 4.2 * (kScale / 1.15);
  const poleZ0 = zTop - 0.25;
  const poleY = cy + amR * 0.42;
  lines.push(`_${tag}_mp = cyl(0.052, ${fmt(poleH)}, segs=10, z0=${fmt(poleZ0)}) | move(${fmt(cx)}, ${fmt(poleY)}, 0)
_${tag}_mt = box(0.95, 0.08, 0.08, at=(${fmt(cx)}, ${fmt(poleY)}, ${fmt(poleZ0 + poleH - 0.04)}))
${tag}_pole = union([_${tag}_mp, _${tag}_mt]) | mat("brass_pole", color=brass_pole, metallic=0.90, roughness=0.26) | smooth(angle=50) | group("shikhars/${tag}")`);

  return lines.join('\n\n');
}

function smallGhummatCode(tag, cx, cy, zBase, r, h, matName = 'sandstone_ochre', col = 'sandstone_ochre') {
  const prof = [
    [0, 0], [r, 0], [r * 1.03, h * 0.08], [r, h * 0.24], [r * 1.05, h * 0.30],
    [r * 0.94, h * 0.56], [r * 0.72, h * 0.80], [r * 0.36, h * 0.95], [0, h],
  ];
  return `# --- GHUMMAT: ${tag} ---
${tag}_body = revolve(${pts2(prof)}, segs=32) | move(${fmt(cx)}, ${fmt(cy)}, ${fmt(zBase)}) | mat("${matName}", color=${col}, metallic=0.0, roughness=0.56) | smooth(angle=55) | vcolor(ao=0.26, low=(0.82,0.78,0.74), high=(1.0,0.99,0.98), axis=z, multiply=true) | group("domes/${tag}")
_${tag}_rib = arc_tube(center=(0, 0, ${fmt(h * 0.26)}), rx=${fmt(r * 0.98)}, rz=${fmt(h * 0.73)}, start=8, end=86, r=${fmt(Math.max(0.055, r * 0.032))}) | mat("sandstone_dark", color=sandstone_dark, metallic=0.0, roughness=0.64) | smooth(angle=50)
${tag}_ribs = _${tag}_rib | pattern_radial(16, r=0.0, axis=z) | move(${fmt(cx)}, ${fmt(cy)}, ${fmt(zBase)}) | group("domes/${tag}")
${tag}_kal = revolve(${pts2(kalashaProfile(r * 0.20))}, segs=20) | move(${fmt(cx)}, ${fmt(cy)}, ${fmt(zBase + h - 0.04)}) | mat("gold_kalash", color=gold_kalash, metallic=0.95, roughness=0.16) | smooth(angle=60) | group("domes/${tag}")`;
}

// Sculpted Rear Samaran Bastion (pt4ktx.jpg — pilasters + deep arched niches + scalloped horizontal tiers + cornice!)
function rearBastionCode(tag, cx, yStart, bw, bd, zBase = 2.08, zWallTop = 7.08, samaranH = 3.6) {
  const lines = [`# --- REAR BASTION: ${tag} ---`];
  const cy = yStart + bd / 2;
  lines.push(`_${tag}_raw = box(${fmt(bw)}, ${fmt(bd)}, ${fmt(zWallTop - zBase)}, z0=${fmt(zBase)}) | move(${fmt(cx)}, ${fmt(cy)}, 0) | bevel(vertical, 0.14, segs=1)
_${tag}_niche = box(${fmt(bw * 0.42)}, 0.44, 2.38, z0=${fmt(zBase + 1.25)}) | move(${fmt(cx)}, ${fmt(yStart + bd + 0.08)}, 0)
_${tag}_niche_l = box(0.38, 0.72, 1.95, z0=${fmt(zBase + 1.45)}) | move(${fmt(cx - bw / 2 - 0.06)}, ${fmt(cy)}, 0)
_${tag}_niche_r = box(0.38, 0.72, 1.95, z0=${fmt(zBase + 1.45)}) | move(${fmt(cx + bw / 2 + 0.06)}, ${fmt(cy)}, 0)
${tag}_core = _${tag}_raw | cut(_${tag}_niche) | cut(_${tag}_niche_l) | cut(_${tag}_niche_r) | mat("sandstone_ochre", color=sandstone_ochre, metallic=0.0, roughness=0.62) | smooth(angle=30) | vcolor(ao=0.34, low=(0.74,0.70,0.66), high=(1.0,0.99,0.98), axis=z, multiply=true) | group("rear_bastions/${tag}")`);

  // Corner engaged sculpted pilasters flanking the rear niche
  lines.push(`_${tag}_pil = box(0.42, 0.42, ${fmt(zWallTop - zBase - 0.45)}, z0=${fmt(zBase + 0.45)}) | bevel(vertical, 0.06, segs=1) | mat("sandstone_warm", color=sandstone_warm, metallic=0.0, roughness=0.60)
inst(_${tag}_pil, at=${pts3([
    [cx - bw * 0.42, yStart + bd - 0.04, 0],
    [cx + bw * 0.42, yStart + bd - 0.04, 0],
    [cx - bw * 0.25, yStart + bd + 0.02, 0],
    [cx + bw * 0.25, yStart + bd + 0.02, 0],
  ])}, group="rear_bastions/${tag}", name="${tag}_pilasters")`);

  lines.push(`${tag}_molding = box(${fmt(bw + 0.65)}, ${fmt(bd + 0.65)}, 0.44, z0=${fmt(zWallTop - 0.44)}) | move(${fmt(cx)}, ${fmt(cy)}, 0) | bevel(bottom_rim, 0.10, segs=1) | mat("sandstone_dark", color=sandstone_dark, metallic=0.0, roughness=0.68) | group("rear_bastions/${tag}")`);
  lines.push(`${tag}_plinth = box(${fmt(bw + 0.54)}, ${fmt(bd + 0.54)}, 0.58, z0=${fmt(zBase)}) | move(${fmt(cx)}, ${fmt(cy)}, 0) | bevel(top_rim, 0.09, segs=1) | mat("sandstone_dark", color=sandstone_dark, metallic=0.0, roughness=0.72) | group("rear_bastions/${tag}")`);

  const tiers = 9;
  const sNames = [];
  for (let i = 0; i < tiers; i++) {
    const f = 1 - i * 0.088;
    const sw = (bw + 0.42) * f;
    const sd = (bd + 0.42) * f;
    const z0 = zWallTop + (samaranH / tiers) * i;
    const z1 = z0 + (samaranH / tiers) - 0.025;
    const sn = `_${tag}_s${i}`;
    lines.push(`${sn} = box(${fmt(sw)}, ${fmt(sd)}, ${fmt(z1 - z0)}, z0=${fmt(z0)}) | bevel(top_rim, 0.04, segs=1)`);
    sNames.push(sn);
  }
  lines.push(`${tag}_samaran = union([${sNames.join(', ')}]) | move(${fmt(cx)}, ${fmt(cy)}, 0) | mat("sandstone_ochre", color=sandstone_ochre, metallic=0.0, roughness=0.58) | smooth(angle=28) | vcolor(ao=0.34, low=(0.74,0.70,0.66), high=(1.0,0.99,0.98), axis=z, multiply=true) | group("rear_bastions/${tag}")`);
  lines.push(`${tag}_kal = revolve(${pts2(kalashaProfile(0.46))}, segs=20) | move(${fmt(cx)}, ${fmt(cy)}, ${fmt(zWallTop + samaranH - 0.04)}) | mat("gold_kalash", color=gold_kalash, metallic=0.95, roughness=0.16) | smooth(angle=60) | group("rear_bastions/${tag}")`);
  return lines.join('\n\n');
}

// ---------- 1. WIDE OPEN CREAM MARBLE JAGATI TERRACE ----------
const jagatiScript = `# BAPS Aksharwadi Bhavnagar v3 — Wide Open Marble Terrace w/ molded dado (base Z=0.64 -> Z=2.08)
sandstone_ochre = (0.78, 0.56, 0.39)
sandstone_dark = (0.64, 0.43, 0.30)
marble_cream = (0.94, 0.92, 0.87)
dark_runner = (0.28, 0.25, 0.24)
lawn_green = (0.26, 0.48, 0.22)
steel = (0.82, 0.84, 0.86)

plinth_base = box(37.8, 40.8, 0.44, z0=0.64) | move(0, 1.0, 0) | bevel(top_rim, 0.08, segs=1) | mat("sandstone_dark", color=sandstone_dark, metallic=0.0, roughness=0.74) | group("plinth")
plinth_body = box(36.8, 39.8, 0.82, z0=1.08) | move(0, 1.0, 0) | mat("sandstone_ochre", color=sandstone_ochre, metallic=0.0, roughness=0.64) | vcolor(ao=0.30, low=(0.78,0.74,0.70), high=(1.0,0.99,0.98), axis=z, multiply=true) | group("plinth")
plinth_cap = box(37.2, 40.2, 0.14, z0=1.90) | move(0, 1.0, 0) | bevel(bottom_rim, 0.04, segs=1) | mat("sandstone_dark", color=sandstone_dark, metallic=0.0, roughness=0.68) | group("plinth")
marble_terrace = box(36.6, 39.6, 0.10, z0=2.00) | move(0, 1.0, 0) | mat("marble_cream", color=marble_cream, metallic=0.0, roughness=0.18) | group("plinth")

center_runner = box(2.2, 8.6, 0.025, z0=2.09) | move(0, -14.8, 0) | mat("dark_runner", color=dark_runner, metallic=0.05, roughness=0.22) | group("plinth")

curb_fl = box(12.2, 0.45, 0.44, z0=2.08) | move(-12.2, -18.6, 0) | bevel(top_rim, 0.04, segs=1) | mat("marble_cream", color=marble_cream, metallic=0.0, roughness=0.25) | group("plinth")
curb_fr = box(12.2, 0.45, 0.44, z0=2.08) | move(12.2, -18.6, 0) | bevel(top_rim, 0.04, segs=1) | mat("marble_cream", color=marble_cream, metallic=0.0, roughness=0.25) | group("plinth")
curb_l = box(0.45, 39.2, 0.44, z0=2.08) | move(-18.1, 1.0, 0) | bevel(top_rim, 0.04, segs=1) | mat("marble_cream", color=marble_cream, metallic=0.0, roughness=0.25) | group("plinth")
curb_r = box(0.45, 39.2, 0.44, z0=2.08) | move(18.1, 1.0, 0) | bevel(top_rim, 0.04, segs=1) | mat("marble_cream", color=marble_cream, metallic=0.0, roughness=0.25) | group("plinth")

lawn_fl = box(5.2, 2.2, 0.24, z0=0.64) | move(-13.8, -20.5, 0) | mat("lawn_strip", color=lawn_green, metallic=0.0, roughness=0.90) | group("plinth")
lawn_fr = box(5.2, 2.2, 0.24, z0=0.64) | move(13.8, -20.5, 0) | mat("lawn_strip", color=lawn_green, metallic=0.0, roughness=0.90) | group("plinth")

_fs = [box(10.8, 0.42 * (8 - i) + 0.5, 0.18, at=(0, -18.8 - (0.42 * (8 - i)) / 2, 0.64 + 0.18 * i + 0.09)) for i in range(8)]
front_stairs = union(_fs) | mat("marble_steps", color=marble_cream, metallic=0.0, roughness=0.24) | group("plinth/stairs")

_rail_bar = cyl(0.036, 3.85, segs=12, axis=y) | rot(-22, 0, 0) | move(0, -20.4, 2.15)
_rp1 = cyl(0.036, 0.90, segs=12, z0=0.64) | move(0, -22.1, 0)
_rp2 = cyl(0.036, 0.90, segs=12, z0=2.08) | move(0, -18.7, 0)
_rail_proto = union([_rail_bar, _rp1, _rp2]) | mat("steel_rail", color=steel, metallic=0.92, roughness=0.20) | smooth(angle=50)
inst(_rail_proto, at=[(-5.1, 0, 0), (0, 0, 0), (5.1, 0, 0)], group="plinth/stairs", name="front_handrails")

_rs = [box(5.6, 0.40 * (8 - i) + 0.4, 0.18, at=(0, 20.8 + (0.40 * (8 - i)) / 2, 0.64 + 0.18 * i + 0.09)) for i in range(8)]
rear_stairs = union(_rs) | mat("marble_steps", color=marble_cream, metallic=0.0, roughness=0.26) | group("plinth/stairs")
`;

// ---------- 2. BLENDER-GRADE v3 CARVED COLUMN (12 flutes + 4 plinth niches + 16 pearls + S-brackets + AO!) ----------
const columnScript = `# BAPS Aksharwadi Bhavnagar v3 — Carved Solanki Temple Column (height 5.0m)
sandstone_ochre = (0.78, 0.56, 0.39)
sandstone_dark = (0.64, 0.43, 0.30)
sandstone_warm = (0.85, 0.66, 0.50)
gold_trim = (0.88, 0.70, 0.28)

_b1 = box(1.00, 1.00, 0.22, z0=0.0) | bevel(top_rim, 0.045, segs=1)
_b2 = box(0.86, 0.86, 0.26, z0=0.22) | bevel(sharp, 0.03, segs=1)
_b3_raw = box(0.78, 0.78, 0.26, z0=0.48)
_bn = box(0.32, 0.18, 0.22, at=(0, -0.36, 0.61))
_b3 = _b3_raw | cut(_bn) | cut(_bn | rot(0,0,90)) | cut(_bn | rot(0,0,180)) | cut(_bn | rot(0,0,270))
_b4 = box(0.90, 0.90, 0.16, z0=0.74) | bevel(bottom_rim, 0.04, segs=1)
base_pedestal = union([_b1, _b2, _b3, _b4]) | mat("sandstone_dark", color=sandstone_dark, metallic=0.0, roughness=0.68) | smooth(angle=32) | vcolor(ao=0.38, low=(0.74,0.70,0.66), high=(1.0,0.99,0.98), axis=z, multiply=true) | group("column")

# 12-fluted carved octagonal/dodecagonal lower shaft!
_flute = cyl(0.034, 1.24, segs=8, z0=0.98)
_fpts = [(0.35 * cos(2 * pi * i / 12), 0.35 * sin(2 * pi * i / 12), 0) for i in range(12)]
shaft_oct = cyl(0.36, 1.47, segs=12, z0=0.90) | rot(0, 0, 15) | cut(_flute, at=_fpts) | bevel(sharp, 0.015, segs=1) | mat("sandstone_ochre", color=sandstone_ochre, metallic=0.0, roughness=0.58) | smooth(angle=28) | vcolor(ao=0.34, low=(0.76,0.72,0.68), high=(1.0,0.99,0.98), axis=z, multiply=true) | group("column")

# High-res turned ghat-pallava rings
shaft_turned = revolve([(0.30,2.37),(0.41,2.44),(0.41,2.54),(0.31,2.62),(0.37,2.72),(0.30,2.82),(0.33,2.94),(0.29,3.08),(0.28,3.50),(0.35,3.64),(0.38,3.74),(0.30,3.84),(0.34,3.92),(0.42,4.02),(0.44,4.12),(0.36,4.22)], segs=32) | mat("sandstone_warm", color=sandstone_warm, metallic=0.0, roughness=0.50) | smooth(angle=55) | vcolor(ao=0.30, low=(0.80,0.76,0.72), high=(1.0,0.99,0.98), axis=z, multiply=true) | group("column")

# 16-pearl Kirtimukha lotus collar around upper neck
_pearl = sphere(0.036, segs=10, rings=8) | mat("sandstone_warm", color=sandstone_warm, metallic=0.0, roughness=0.46) | smooth(angle=55)
inst(_pearl, at=[(0.375 * cos(2 * pi * i / 16), 0.375 * sin(2 * pi * i / 16), 3.74) for i in range(16)], group="column", name="collar_beads")

neck_ring = torus(0.33, 0.028, segs=28, rings=10) | move(0, 0, 3.66) | mat("gold_accent", color=gold_trim, metallic=0.88, roughness=0.26) | smooth(angle=60) | group("column")

_ab1 = box(0.84, 0.84, 0.22, z0=4.22) | bevel(bottom_rim, 0.06, segs=2)
_ab2 = box(0.98, 0.98, 0.24, z0=4.44) | bevel(sharp, 0.03, segs=1)
_ab3 = box(1.14, 1.14, 0.32, z0=4.68) | bevel(bottom_rim, 0.05, segs=1)
capital = union([_ab1, _ab2, _ab3]) | mat("sandstone_dark", color=sandstone_dark, metallic=0.0, roughness=0.62) | smooth(angle=32) | vcolor(ao=0.38, low=(0.74,0.70,0.66), high=(1.0,0.99,0.98), axis=z, multiply=true) | group("column")

_bp = [(0.28,3.76),(0.46,3.84),(0.58,4.00),(0.68,4.24),(0.86,4.46),(1.00,4.58),(1.00,4.72),(0.36,4.72),(0.36,4.48),(0.52,4.30),(0.42,4.08),(0.28,3.96)]
brackets = extrude2d(_bp, -0.095, 0.095, plane="xz") | pattern_radial(4, r=0.0, axis=z) | mat("sandstone_warm", color=sandstone_warm, metallic=0.0, roughness=0.54) | smooth(angle=35) | vcolor(ao=0.32, low=(0.78,0.74,0.70), high=(1.0,0.99,0.98), axis=z, multiply=true) | group("column")
`;

// ---------- 3. 7-LOBED CUSPED KIRTITORANA ARCH w/ hanging lotus buds ----------
function buildToranaPts(w = 1.82, rx = 1.62, rz = 1.32, h = 1.55, lobes = 7, steps = 49) {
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

const toranaScript = `# BAPS Aksharwadi Bhavnagar v3 — 7-Lobed Scalloped Sandstone Kirtitorana w/ Lotus Buds
sandstone_ochre = (0.78, 0.56, 0.39)
sandstone_dark = (0.64, 0.43, 0.30)
gold_accent = (0.90, 0.72, 0.28)

torana_body = extrude2d(${pts2(buildToranaPts(1.82, 1.62, 1.32, 1.55, 7, 49))}, -0.19, 0.19, plane="xz") | mat("sandstone_ochre", color=sandstone_ochre, metallic=0.0, roughness=0.58) | smooth(angle=35) | vcolor(ao=0.28, low=(0.80,0.76,0.72), high=(1.0,0.99,0.98), axis=z, multiply=true) | group("torana")
arch_rib_outer = arc_tube(center=(0, -0.20, -1.55), rx=1.68, rz=1.44, start=10, end=170, r=0.046) | mat("sandstone_dark", color=sandstone_dark, metallic=0.0, roughness=0.62) | smooth(angle=55) | group("torana")
arch_rib_back = arc_tube(center=(0, 0.20, -1.55), rx=1.68, rz=1.44, start=10, end=170, r=0.046) | mat("sandstone_dark", color=sandstone_dark, metallic=0.0, roughness=0.62) | smooth(angle=55) | group("torana")
_bud = revolve([(0,0.06),(0.055,0.0),(0.045,-0.08),(0.0,-0.16)], segs=12) | mat("sandstone_dark", color=sandstone_dark, metallic=0.0, roughness=0.58) | smooth(angle=50)
inst(_bud, at=${pts3(cuspBudPositions)}, group="torana", name="cusp_buds")
lotus_drop = revolve([(0,0),(0.14,0),(0.12,-0.10),(0.18,-0.22),(0.11,-0.34),(0.04,-0.46),(0,-0.52)], segs=20) | move(0, 0, -0.18) | mat("gold_accent", color=gold_accent, metallic=0.88, roughness=0.26) | smooth(angle=55) | group("torana")
`;

// ---------- 4. HERO 5-SHIKHAR SUPERSTRUCTURE ----------
const domeOuterProf = [
  [0, 7.06], [5.45, 7.06], [5.45, 9.75], [5.80, 10.05], [5.80, 10.42],
  [5.35, 10.85], [5.02, 11.95], [4.35, 13.25], [3.35, 14.35],
  [2.05, 15.18], [0.80, 15.58], [0, 15.68],
];
const domeInnerProf = [
  [0, 6.70], [4.75, 6.70], [4.75, 8.25], [4.62, 9.25],
  [4.42, 10.20], [4.10, 11.15], [3.75, 11.95], [3.08, 12.75],
  [2.52, 13.35], [1.72, 13.95], [0.72, 14.45], [0, 14.62],
];
const chandProf = [
  [0, 14.62], [0.36, 14.52], [0.18, 14.12], [0.06, 13.92],
  [0.06, 12.25], [0.42, 12.05], [0.78, 11.70], [0.64, 11.35],
  [0.92, 11.10], [0.58, 10.75], [0.28, 10.40], [0, 10.15],
];

const superScript = `# BAPS Aksharwadi Bhavnagar v3 — 5-Shikhar Superstructure + 24-Rib Dome + 4-Sided Corbels + 3 Sculpted Rear Bastions
sandstone_ochre = (0.78, 0.56, 0.39)
sandstone_dark = (0.64, 0.43, 0.30)
sandstone_warm = (0.85, 0.66, 0.50)
terrace_white = (0.93, 0.91, 0.87)
gold_kalash = (0.94, 0.76, 0.28)
brass_pole = (0.82, 0.64, 0.26)

_roof_slab = box(29.6, 31.8, 1.16, z0=7.08) | move(0, 3.3, 0)
_dome_cut = cyl(4.75, 2.2, segs=20, at=(0, -2.5, 7.6))
roof_deck = _roof_slab | cut(_dome_cut) | mat("terrace_white", color=terrace_white, metallic=0.0, roughness=0.52) | smooth(angle=30) | group("entablature")

_chh_out = extrude2d([(-16.0,-13.8),(16.0,-13.8),(16.0,20.4),(-16.0,20.4)], 7.06, 7.36)
_chh_in = extrude2d([(-14.6,-12.4),(14.6,-12.4),(14.6,19.0),(-14.6,19.0)], 6.80, 7.65)
chhajja_eave = _chh_out | cut(_chh_in) | bevel(top_rim, 0.14, segs=1) | mat("sandstone_dark", color=sandstone_dark, metallic=0.0, roughness=0.70) | smooth(angle=30) | vcolor(ao=0.34, low=(0.74,0.70,0.66), high=(1.0,0.99,0.98), axis=z, multiply=true) | group("entablature")

# Carved modillion corbel bracket arrays wrapping ALL 4 sides!
_corb_prof = [(0.0,0.0),(0.84,0.0),(0.84,-0.14),(0.48,-0.32),(0.24,-0.58),(0.0,-0.64)]
_corb_f = extrude2d(_corb_prof, -0.10, 0.10, plane="yz") | mat("sandstone_warm", color=sandstone_warm, metallic=0.0, roughness=0.60)
inst(_corb_f, at=[(-13.6 + i * 2.26, -13.15, 7.08) for i in range(13)], rot=[(0,0,180) for i in range(13)], group="entablature/brackets", name="corbels_f")
inst(_corb_f, at=[(-13.6 + i * 2.26, 19.75, 7.08) for i in range(13)], group="entablature/brackets", name="corbels_b")
inst(_corb_f, at=[(-15.35, -11.4 + i * 2.38, 7.08) for i in range(13)], rot=[(0,0,90) for i in range(13)], group="entablature/brackets", name="corbels_l")
inst(_corb_f, at=[(15.35, -11.4 + i * 2.38, 7.08) for i in range(13)], rot=[(0,0,-90) for i in range(13)], group="entablature/brackets", name="corbels_r")

_par_out = box(29.8, 32.0, 0.52, z0=8.24) | move(0, 3.3, 0)
_par_in = box(28.8, 31.0, 1.0, z0=8.05) | move(0, 3.3, 0)
roof_parapet = _par_out | cut(_par_in) | mat("sandstone_warm", color=sandstone_warm, metallic=0.0, roughness=0.60) | smooth(angle=30) | group("entablature")

_merlon = extrude2d([(-0.28,0.0),(0.28,0.0),(0.28,0.34),(0.0,0.58),(-0.28,0.34)], -0.14, 0.14, plane="xz") | mat("sandstone_ochre", color=sandstone_ochre, metallic=0.0, roughness=0.62)
inst(_merlon, at=[(-13.8 + i * 1.97, -12.6, 8.76) for i in range(15)], group="entablature/merlons", name="merlon_f")
inst(_merlon, at=[(-13.8 + i * 1.97, 19.2, 8.76) for i in range(15)], group="entablature/merlons", name="merlon_b")
_merlon_s = _merlon | rot(0, 0, 90)
inst(_merlon_s, at=[(-14.8, -11.4 + i * 2.1, 8.76) for i in range(15)], group="entablature/merlons", name="merlon_l")
inst(_merlon_s, at=[(14.8, -11.4 + i * 2.1, 8.76) for i in range(15)], group="entablature/merlons", name="merlon_r")

corner_wl = box(4.8, 4.8, 5.0, z0=2.08) | move(-13.4, -10.8, 0) | bevel(vertical, 0.14, segs=1) | mat("sandstone_ochre", color=sandstone_ochre, metallic=0.0, roughness=0.62) | vcolor(ao=0.30, low=(0.78,0.74,0.70), high=(1.0,0.99,0.98), axis=z, multiply=true) | group("entablature")
corner_wr = box(4.8, 4.8, 5.0, z0=2.08) | move(13.4, -10.8, 0) | bevel(vertical, 0.14, segs=1) | mat("sandstone_ochre", color=sandstone_ochre, metallic=0.0, roughness=0.62) | vcolor(ao=0.30, low=(0.78,0.74,0.70), high=(1.0,0.99,0.98), axis=z, multiply=true) | group("entablature")

_d_out = revolve(${pts2(domeOuterProf)}, segs=40)
_d_in = revolve(${pts2(domeInnerProf)}, segs=40)
main_dome_shell = _d_out | cut(_d_in) | move(0, -2.5, 0) | mat("sandstone_ochre", color=sandstone_ochre, metallic=0.0, roughness=0.56) | smooth(angle=55) | vcolor(ao=0.32, low=(0.78,0.74,0.70), high=(1.0,0.99,0.98), axis=z, multiply=true) | group("domes/main_ghummat")

_ext_rib = arc_tube(center=(0, 0, 10.45), rx=5.22, rz=5.12, start=10, end=86, r=0.125) | mat("sandstone_dark", color=sandstone_dark, metallic=0.0, roughness=0.62) | smooth(angle=55)
main_dome_ribs = _ext_rib | pattern_radial(24, r=0.0, axis=z) | move(0, -2.5, 0) | group("domes/main_ghummat")
main_dome_lotus_ring = torus(5.48, 0.18, segs=36, rings=10) | move(0, -2.5, 10.22) | mat("sandstone_warm", color=sandstone_warm, metallic=0.0, roughness=0.58) | smooth(angle=50) | group("domes/main_ghummat")
${amalakaCode('main_dome_amalaka', 1.78, 0.78, 0, -2.5, 15.55, 22, 'domes/main_ghummat')}
main_dome_kalasha = revolve(${pts2(kalashaProfile(1.04))}, segs=26) | move(0, -2.5, 16.25) | mat("gold_kalash", color=gold_kalash, metallic=0.95, roughness=0.16) | smooth(angle=60) | group("domes/main_ghummat")
dome_chandelier = revolve(${pts2(chandProf)}, segs=22) | move(0, -2.5, 0) | mat("gold_kalash", color=gold_kalash, metallic=0.92, roughness=0.18) | smooth(angle=60) | group("domes/main_ghummat")

${smallGhummatCode('front_center_dome', 0.0, -10.8, 8.24, 2.35, 3.1)}
${smallGhummatCode('front_left_dome', -6.8, -10.8, 8.24, 2.15, 2.85)}
${smallGhummatCode('front_right_dome', 6.8, -10.8, 8.24, 2.15, 2.85)}
${smallGhummatCode('side_left_dome', -8.6, -2.5, 8.24, 2.45, 3.2)}
${smallGhummatCode('side_right_dome', 8.6, -2.5, 8.24, 2.45, 3.2)}

${buildShikharCode('mula_shikhar', 0.0, 13.0, 8.24, 4.35, 22.8, 1.22, true)}
${buildShikharCode('left_shikhar', -7.4, 13.0, 8.24, 3.35, 17.6, 0.94, true)}
${buildShikharCode('right_shikhar', 7.4, 13.0, 8.24, 3.35, 17.6, 0.94, true)}
${buildShikharCode('front_corner_l', -13.4, -10.8, 8.24, 2.45, 10.6, 0.68, false)}
${buildShikharCode('front_corner_r', 13.4, -10.8, 8.24, 2.45, 10.6, 0.68, false)}

${rearBastionCode('rb_center', 0.0, 19.0, 4.8, 3.4, 2.08, 7.08, 3.8)}
${rearBastionCode('rb_left', -7.4, 19.0, 3.8, 2.9, 2.08, 7.08, 3.2)}
${rearBastionCode('rb_right', 7.4, 19.0, 3.8, 2.9, 2.08, 7.08, 3.2)}
`;

// ---------- 5. GARBHAGRUHA SANCTUM (clean non-glaring marble/gold shrines + bells) ----------
function sinhasanCode(tag, cx, cy, sw, scaleM) {
  const lotus = (ms) => [[0, 0], [0.28 * ms, 0], [0.32 * ms, 0.12 * ms], [0.22 * ms, 0.22 * ms]];
  const robe = (ms) => [[0.20 * ms, 0.22 * ms], [0.19 * ms, 0.65 * ms], [0.16 * ms, 0.95 * ms], [0.21 * ms, 1.28 * ms], [0.14 * ms, 1.44 * ms], [0.08 * ms, 1.50 * ms], [0.12 * ms, 1.66 * ms], [0.11 * ms, 1.82 * ms], [0, 1.90 * ms]];
  const crown = (ms) => [[0, 1.86 * ms], [0.13 * ms, 1.88 * ms], [0.10 * ms, 2.04 * ms], [0.05 * ms, 2.18 * ms], [0, 2.26 * ms]];
  return `_${tag}_d1 = box(${fmt(sw)}, 2.2, 0.42, z0=2.08) | move(${fmt(cx)}, ${fmt(cy)}, 0) | bevel(top_rim, 0.04, segs=1)
_${tag}_d2 = box(${fmt(sw * 0.88)}, 1.75, 0.44, z0=2.50) | move(${fmt(cx)}, ${fmt(cy + 0.16)}, 0) | bevel(top_rim, 0.04, segs=1)
_${tag}_d3 = box(${fmt(sw * 0.76)}, 1.38, 0.24, z0=2.94) | move(${fmt(cx)}, ${fmt(cy + 0.26)}, 0)
${tag}_dais = union([_${tag}_d1, _${tag}_d2, _${tag}_d3]) | mat("sinhasan_marble", color=marble_white, metallic=0.0, roughness=0.20) | smooth(angle=30) | group("garbhagruha/shrines")
_${tag}_pl = cyl(0.11, 2.65, segs=16, z0=3.18) | move(${fmt(cx - sw * 0.30)}, ${fmt(cy + 0.15)}, 0)
_${tag}_pr = cyl(0.11, 2.65, segs=16, z0=3.18) | move(${fmt(cx + sw * 0.30)}, ${fmt(cy + 0.15)}, 0)
_${tag}_ar = arc_tube(center=(${fmt(cx)}, ${fmt(cy + 0.15)}, 5.10), rx=${fmt(sw * 0.30)}, rz=0.72, start=0, end=180, r=0.09)
_${tag}_rf = box(${fmt(sw * 0.76)}, 0.95, 0.26, z0=5.82) | move(${fmt(cx)}, ${fmt(cy + 0.22)}, 0) | bevel(top_rim, 0.04, segs=1)
${tag}_frame = union([_${tag}_pl, _${tag}_pr, _${tag}_ar, _${tag}_rf]) | mat("sinhasan_gold", color=gold_shrine, metallic=0.94, roughness=0.20) | smooth(angle=45) | group("garbhagruha/shrines")
_${tag}_m1l = revolve(${pts2(lotus(scaleM))}, segs=20)
_${tag}_m1r = revolve(${pts2(robe(scaleM))}, segs=20)
${tag}_m1_body = union([_${tag}_m1l, _${tag}_m1r]) | move(${fmt(cx - sw * 0.14)}, ${fmt(cy + 0.32)}, 3.18) | mat("murti_ivory", color=marble_ivory, metallic=0.05, roughness=0.28) | smooth(angle=55) | group("garbhagruha/shrines")
${tag}_m1_crown = revolve(${pts2(crown(scaleM))}, segs=18) | move(${fmt(cx - sw * 0.14)}, ${fmt(cy + 0.32)}, 3.18) | mat("sinhasan_gold", color=gold_shrine, metallic=0.94, roughness=0.20) | smooth(angle=55) | group("garbhagruha/shrines")
_${tag}_m2l = revolve(${pts2(lotus(scaleM * 0.94))}, segs=20)
_${tag}_m2r = revolve(${pts2(robe(scaleM * 0.94))}, segs=20)
${tag}_m2_body = union([_${tag}_m2l, _${tag}_m2r]) | move(${fmt(cx + sw * 0.14)}, ${fmt(cy + 0.32)}, 3.18) | mat("murti_ivory", color=marble_ivory, metallic=0.05, roughness=0.28) | smooth(angle=55) | group("garbhagruha/shrines")
${tag}_m2_crown = revolve(${pts2(crown(scaleM * 0.94))}, segs=18) | move(${fmt(cx + sw * 0.14)}, ${fmt(cy + 0.32)}, 3.18) | mat("sinhasan_gold", color=gold_shrine, metallic=0.94, roughness=0.20) | smooth(angle=55) | group("garbhagruha/shrines")
${tag}_halo = cyl(${fmt(0.84 * scaleM)}, 0.05, segs=24, axis=y) | move(${fmt(cx)}, ${fmt(cy + 0.72)}, 4.72) | mat("sinhasan_gold", color=gold_shrine, metallic=0.92, roughness=0.22) | smooth(angle=50) | group("garbhagruha/shrines")`;
}

const bellProf = [[0, 0], [0.04, 0], [0.04, -1.25], [0.09, -1.32], [0.11, -1.52], [0.18, -1.70], [0.28, -1.84], [0.22, -1.84], [0.14, -1.70], [0, -1.68]];
const diyaProf = [[0, 0], [0.26, 0], [0.22, 0.08], [0.07, 0.18], [0.05, 0.92], [0.14, 0.98], [0.24, 1.05], [0.18, 1.12], [0.04, 1.14], [0.06, 1.32], [0, 1.38]];

const sanctumScript = `# BAPS Aksharwadi Bhavnagar v3 — Garbhagruha Inner Sanctum (clean non-glaring triple shrines!)
sandstone_ochre = (0.78, 0.56, 0.39)
marble_white = (0.95, 0.93, 0.89)
marble_ivory = (0.92, 0.86, 0.78)
gold_shrine = (0.95, 0.77, 0.28)
bronze_bell = (0.76, 0.56, 0.24)

_outer = box(22.4, 8.6, 5.0, z0=2.08) | move(0, 13.5, 0)
_nc = box(5.4, 5.6, 4.15, z0=2.08) | move(0, 11.4, 0)
_nl = box(4.2, 5.2, 3.80, z0=2.08) | move(-7.4, 11.4, 0)
_nr = box(4.2, 5.2, 3.80, z0=2.08) | move(7.4, 11.4, 0)
garbha_walls = _outer | cut(_nc) | cut(_nl) | cut(_nr) | mat("sandstone_ochre", color=sandstone_ochre, metallic=0.0, roughness=0.64) | smooth(angle=30) | vcolor(ao=0.30, low=(0.78,0.74,0.70), high=(1.0,0.99,0.98), axis=z, multiply=true) | group("garbhagruha")

back_c = box(5.36, 0.16, 4.12, z0=2.08) | move(0, 14.12, 0) | mat("sanctum_marble", color=marble_white, metallic=0.0, roughness=0.22) | group("garbhagruha")
back_l = box(4.16, 0.16, 3.76, z0=2.08) | move(-7.4, 13.92, 0) | mat("sanctum_marble", color=marble_white, metallic=0.0, roughness=0.22) | group("garbhagruha")
back_r = box(4.16, 0.16, 3.76, z0=2.08) | move(7.4, 13.92, 0) | mat("sanctum_marble", color=marble_white, metallic=0.0, roughness=0.22) | group("garbhagruha")

${sinhasanCode('s_center', 0.0, 12.6, 4.4, 1.05)}
${sinhasanCode('s_left', -7.4, 12.5, 3.4, 0.88)}
${sinhasanCode('s_right', 7.4, 12.5, 3.4, 0.88)}

_bell_proto = revolve(${pts2(bellProf)}, segs=20) | mat("brass_bell", color=bronze_bell, metallic=0.94, roughness=0.22) | smooth(angle=55)
inst(_bell_proto, at=[(0, -9.2, 7.08), (-2.2, 6.2, 7.08), (2.2, 6.2, 7.08), (-7.4, 6.8, 7.08), (7.4, 6.8, 7.08)], group="garbhagruha/bells", name="ghantas")

_diya_proto = revolve(${pts2(diyaProf)}, segs=18) | mat("brass_diya", color=gold_shrine, metallic=0.92, roughness=0.22) | smooth(angle=50)
inst(_diya_proto, at=[(-3.1, 8.8, 2.08), (3.1, 8.8, 2.08), (-9.8, 8.8, 2.08), (9.8, 8.8, 2.08), (-2.6, -10.8, 2.08), (2.6, -10.8, 2.08)], group="garbhagruha/diyas", name="diya_stands")
`;

// ---------- 6. v3 BLENDER-GRADE "AKSHAR DWAR" (ropu7g.jpg — pilaster-clustered piers + twin rooftop mini-chhatris!) ----------
const aksharDwarScript = `# BAPS Aksharwadi Bhavnagar v3 — Pilaster-Clustered "AKSHAR DWAR" w/ Twin Chhatris & Makara-Torana Crowns
sandstone_ochre = (0.79, 0.57, 0.40)
sandstone_dark = (0.64, 0.43, 0.30)
sandstone_warm = (0.86, 0.67, 0.50)

_p_base_raw = box(1.56, 2.22, 0.94, z0=0.0) | bevel(top_rim, 0.08, segs=1)
_p_niche_f = box(0.68, 0.40, 0.54, at=(0, -1.04, 0.46))
_p_niche_b = box(0.68, 0.40, 0.54, at=(0, 1.04, 0.46))
_p_base = _p_base_raw | cut(_p_niche_f) | cut(_p_niche_b)
_p_sh1 = box(1.06, 1.72, 3.65, z0=0.94) | bevel(vertical, 0.08, segs=1)
# Engaged corner colonnette shafts turning every pier into an ornate cluster (ropu7g.jpg!)
_pshaft = cyl(0.14, 3.62, segs=10, z0=0.95)
_pshafts = union([_pshaft | move(sx, sy, 0) for sx in (-0.52, 0.52) for sy in (-0.82, 0.82)])
_p_mid = box(1.36, 2.04, 0.42, z0=2.55) | bevel(sharp, 0.05, segs=1)
_p_band = box(1.28, 1.94, 0.24, z0=1.55) | bevel(sharp, 0.03, segs=1)
_p_cap = box(1.50, 2.18, 0.65, z0=4.59) | bevel(bottom_rim, 0.12, segs=1)
_pier = union([_p_base, _p_sh1, _pshafts, _p_band, _p_mid, _p_cap]) | mat("sandstone_ochre", color=sandstone_ochre, metallic=0.0, roughness=0.60) | smooth(angle=32) | vcolor(ao=0.40, low=(0.72,0.68,0.64), high=(1.0,0.99,0.98), axis=z, multiply=true)
inst(_pier, at=[(-7.6, 0, 0), (-3.1, 0, 0), (3.1, 0, 0), (7.6, 0, 0)], group="akshar_dwar/piers", name="piers")

center_lintel = box(7.6, 2.38, 0.72, z0=5.95) | bevel(bottom_rim, 0.12, segs=1) | mat("sandstone_dark", color=sandstone_dark, metallic=0.0, roughness=0.66) | vcolor(ao=0.32, low=(0.78,0.74,0.70), high=(1.0,0.99,0.98), axis=z, multiply=true) | group("akshar_dwar")
center_cornice = box(8.45, 3.05, 0.36, z0=6.67) | bevel(bottom_rim, 0.12, segs=1) | mat("sandstone_warm", color=sandstone_warm, metallic=0.0, roughness=0.58) | group("akshar_dwar")
center_upper = box(6.8, 2.05, 0.75, z0=7.03) | bevel(top_rim, 0.06, segs=1) | mat("sandstone_ochre", color=sandstone_ochre, metallic=0.0, roughness=0.60) | group("akshar_dwar")

# Dentil brackets beneath central chhajja eave
_dent = box(0.24, 0.36, 0.24, z0=6.48) | mat("sandstone_warm", color=sandstone_warm, metallic=0.0, roughness=0.58)
inst(_dent, at=[(-3.6 + i * 0.60, -1.28, 0) for i in range(13)], group="akshar_dwar/dentils", name="dent_f")
inst(_dent, at=[(-3.6 + i * 0.60, 1.28, 0) for i in range(13)], group="akshar_dwar/dentils", name="dent_b")

_side_l = box(5.4, 2.05, 0.60, z0=5.18) | bevel(bottom_rim, 0.10, segs=1) | mat("sandstone_dark", color=sandstone_dark, metallic=0.0, roughness=0.66)
_side_c = box(6.15, 2.75, 0.30, z0=5.78) | bevel(bottom_rim, 0.10, segs=1) | mat("sandstone_warm", color=sandstone_warm, metallic=0.0, roughness=0.58)
_side_unit = union([_side_l, _side_c])
inst(_side_unit, at=[(-5.35, 0, 0), (5.35, 0, 0)], group="akshar_dwar/sides", name="side_lintels")

center_arch = extrude2d(${pts2(buildToranaPts(2.58, 2.38, 1.48, 1.65, 7, 49))}, -0.35, 0.35, plane="xz") | move(0, 0, 5.95) | mat("sandstone_warm", color=sandstone_warm, metallic=0.0, roughness=0.56) | smooth(angle=35) | group("akshar_dwar")
_s_arch = extrude2d(${pts2(buildToranaPts(1.72, 1.56, 1.08, 1.25, 5, 35))}, -0.28, 0.28, plane="xz") | mat("sandstone_warm", color=sandstone_warm, metallic=0.0, roughness=0.56) | smooth(angle=35)
inst(_s_arch, at=[(-5.35, 0, 5.18), (5.35, 0, 5.18)], group="akshar_dwar/sides", name="side_arches")

# Central hollow pierced Makara-Torana crown + radial filigree spokes + beaded spheres
_cm_outer = arc_tube(center=(0, 0, 7.65), rx=2.68, rz=2.88, start=0, end=180, r=0.22)
_cm_inner = arc_tube(center=(0, 0, 7.65), rx=1.74, rz=1.90, start=0, end=180, r=0.16)
_cm_top = revolve([(0,10.50),(0.45,10.50),(0.38,10.88),(0.18,11.20),(0,11.42)], segs=20)
center_makara_crown = union([_cm_outer, _cm_inner, _cm_top]) | mat("sandstone_ochre", color=sandstone_ochre, metallic=0.0, roughness=0.56) | smooth(angle=45) | group("akshar_dwar/crown")

# Twin flanking rooftop miniature Chhatri shrines crowning the center cornice shoulders (EXACT ropu7g.jpg!)
_mc_b = box(1.12, 1.12, 0.65, z0=7.78) | bevel(top_rim, 0.06, segs=1)
_mc_c = box(1.28, 1.28, 0.16, z0=8.43) | bevel(bottom_rim, 0.05, segs=1)
_mc_d = revolve([(0,8.59),(0.52,8.59),(0.48,8.88),(0.26,9.16),(0,9.42)], segs=16)
_mc_unit = union([_mc_b, _mc_c, _mc_d]) | mat("sandstone_dark", color=sandstone_dark, metallic=0.0, roughness=0.58) | smooth(angle=45)
inst(_mc_unit, at=[(-3.12, 0, 0), (3.12, 0, 0)], group="akshar_dwar/crown", name="mini_chhatris")

_spoke = cyl(0.085, 1.04, segs=10) | mat("sandstone_warm", color=sandstone_warm, metallic=0.0, roughness=0.54) | smooth(angle=45)
inst(_spoke, at=[(2.22 * cos(pi * i / 8), 0, 7.65 + 2.38 * sin(pi * i / 8)) for i in range(1, 8)], rot=[(0, 90 - i * 22.5, 0) for i in range(1, 8)], group="akshar_dwar/crown", name="crown_spokes")
_cm_bead = sphere(0.18, segs=12, rings=8) | mat("sandstone_dark", color=sandstone_dark, metallic=0.0, roughness=0.54) | smooth(angle=50)
inst(_cm_bead, at=[(2.22 * cos(pi * i / 8), 0, 7.65 + 2.38 * sin(pi * i / 8)) for i in range(1, 8)], group="akshar_dwar/crown", name="crown_beads")

_sm_out = arc_tube(center=(0, 0, 6.08), rx=1.48, rz=1.55, start=0, end=180, r=0.16)
_sm_in = arc_tube(center=(0, 0, 6.08), rx=0.92, rz=1.02, start=0, end=180, r=0.12)
_sm_top = revolve([(0,7.62),(0.30,7.62),(0.24,7.92),(0,8.22)], segs=16)
_sm_unit = union([_sm_out, _sm_in, _sm_top]) | mat("sandstone_ochre", color=sandstone_ochre, metallic=0.0, roughness=0.56) | smooth(angle=45)
inst(_sm_unit, at=[(-5.35, 0, 0), (5.35, 0, 0)], group="akshar_dwar/crown", name="side_crowns")
_sm_sp = cyl(0.06, 0.56, segs=8) | mat("sandstone_warm", color=sandstone_warm, metallic=0.0, roughness=0.54)
inst(_sm_sp, at=[(-5.35 + 1.20 * cos(pi * i / 4), 0, 6.08 + 1.28 * sin(pi * i / 4)) for i in range(1, 4)], rot=[(0, 90 - i * 45, 0) for i in range(1, 4)], group="akshar_dwar/crown", name="side_spokes_l")
inst(_sm_sp, at=[(5.35 + 1.20 * cos(pi * i / 4), 0, 6.08 + 1.28 * sin(pi * i / 4)) for i in range(1, 4)], rot=[(0, 90 - i * 45, 0) for i in range(1, 4)], group="akshar_dwar/crown", name="side_spokes_r")
`;

// ---------- 7. v3 TERRACOTTA-PINK PARIKRAMA CHHATRI (octagonal base + fluted shafts + ribbed dome!) ----------
const chhatriScript = `# BAPS Aksharwadi Bhavnagar v3 — Terracotta-Pink Octagonal Chhatri Kiosk w/ Ribbed Dome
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
const jaaliScript = `# BAPS Aksharwadi Bhavnagar v3 — Pierced Rear Courtyard Balustrade w/ Pilasters
sandstone_ochre = (0.78, 0.56, 0.39)
sandstone_dark = (0.64, 0.43, 0.30)

_f = box(3.52, 0.22, 0.88, z0=0.0)
_cut = box(3.10, 0.38, 0.52, at=(0, 0, 0.44))
_core = box(3.16, 0.12, 0.56, at=(0, 0, 0.44))
_slot = box(0.18, 0.32, 0.36)
_slots = [(-1.26 + i * 0.36, 0, 0.44) for i in range(8)]
jaali_lattice = _core | cut(_slot, at=_slots) | mat("sandstone_ochre", color=sandstone_ochre, metallic=0.0, roughness=0.66) | group("jaali")
jaali_frame = _f | cut(_cut) | mat("sandstone_dark", color=sandstone_dark, metallic=0.0, roughness=0.70) | vcolor(ao=0.30, low=(0.78,0.74,0.70), high=(1.0,0.99,0.98), axis=z, multiply=true) | group("jaali")
jaali_cap = box(3.68, 0.32, 0.12, z0=0.88) | bevel(top_rim, 0.03, segs=1) | mat("sandstone_ochre", color=sandstone_ochre, metallic=0.0, roughness=0.60) | group("jaali")
`;

// ---------- 9. [NEW] TERRACOTTA-PINK ARCHED CAMPUS COLONNADE BAY (eliminates Minecraft walls!) ----------
const colonnadeBayScript = `# BAPS Aksharwadi Bhavnagar v3 — 4.2m Terracotta-Pink Arched Perimeter Colonnade Bay (n4s8oo.jpg)
terra_pink = (0.71, 0.44, 0.38)
terra_dark = (0.58, 0.34, 0.29)

# Stepped base plinth
bay_base = box(4.2, 0.62, 0.48, z0=0.0) | bevel(top_rim, 0.04, segs=1) | mat("terra_dark", color=terra_dark, metallic=0.0, roughness=0.72) | vcolor(ao=0.30, low=(0.78,0.72,0.70), high=(1.0,0.99,0.98), axis=z, multiply=true) | group("colonnade_bay")

# Twin octagonal carved flanking pillars
_col_b = box(0.56, 0.56, 0.32, z0=0.48) | bevel(top_rim, 0.04, segs=1)
_col_s = cyl(0.20, 2.75, segs=8, z0=0.80)
_col_c = box(0.62, 0.62, 0.34, z0=3.55) | bevel(bottom_rim, 0.05, segs=1)
_col_u = union([_col_b, _col_s, _col_c]) | mat("terra_pink", color=terra_pink, metallic=0.0, roughness=0.66) | smooth(angle=32) | vcolor(ao=0.32, low=(0.78,0.72,0.70), high=(1.0,0.99,0.98), axis=z, multiply=true)
inst(_col_u, at=[(-1.82, 0, 0), (1.82, 0, 0)], group="colonnade_bay", name="pillars")

# Scalloped 5-lobed terracotta arch spanning the bay
bay_arch = extrude2d(${pts2(buildToranaPts(2.10, 1.62, 1.15, 1.25, 5, 35))}, -0.22, 0.22, plane="xz") | move(0, 0, 4.95) | mat("terra_pink", color=terra_pink, metallic=0.0, roughness=0.64) | smooth(angle=35) | group("colonnade_bay")

# Overhanging chhajja eave + fascia cornice + kangura merlons matching n4s8oo.jpg!
bay_eave = box(4.2, 1.18, 0.22, z0=4.95) | bevel(bottom_rim, 0.06, segs=1) | mat("terra_dark", color=terra_dark, metallic=0.0, roughness=0.68) | group("colonnade_bay")
bay_fascia = box(4.2, 0.56, 0.36, z0=5.17) | mat("terra_pink", color=terra_pink, metallic=0.0, roughness=0.66) | group("colonnade_bay")
_km = extrude2d([(-0.22,0.0),(0.22,0.0),(0.22,0.28),(0.0,0.48),(-0.22,0.28)], -0.10, 0.10, plane="xz") | mat("terra_dark", color=terra_dark, metallic=0.0, roughness=0.64)
inst(_km, at=[(-1.75 + i * 0.70, 0.0, 5.53) for i in range(6)], group="colonnade_bay/merlons", name="merlons")
`;

const jobs = [
  ['jagati_plinth', jagatiScript, 900],
  ['carved_column', columnScript, 720],
  ['torana_arch', toranaScript, 720],
  ['jaali_screen', jaaliScript, 700],
  ['mandir_superstructure', superScript, 1024],
  ['garbhagruha_sinhasan', sanctumScript, 900],
  ['akshar_dwar', aksharDwarScript, 1024],
  ['parikrama_chhatri', chhatriScript, 700],
  ['campus_colonnade_bay', colonnadeBayScript, 720],
];

for (const [name, content, size] of jobs) {
  const scPath = path.join(scultaDir, `${name}.sculta`);
  const glbPath = path.join(outDir, `${name}.glb`);
  const pngPath = path.join(previewDir, `${name}.png`);
  fs.writeFileSync(scPath, content, 'utf8');
  console.log(`\n=== Building v3 ${name}.glb ===`);
  const out = execFileSync(scultaBin, [
    'eval', '--strict', '--scene',
    '--out', glbPath,
    '--render', pngPath,
    '--view', 'quad',
    '--size', String(size),
    scPath,
  ], { encoding: 'utf8' });
  const kb = (fs.statSync(glbPath).size / 1024).toFixed(1);
  console.log(out.split('\n').slice(0, 4).join('\n'));
  console.log(`-> Wrote ${glbPath} (${kb} KB)`);
}

console.log('\n-> All 9 v3 Aksharwadi Sculta-3D GLBs built successfully!');
