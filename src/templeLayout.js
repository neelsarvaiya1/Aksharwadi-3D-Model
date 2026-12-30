/**
 * Aksharwadi BAPS Mandir (Bhavnagar) v4 — Single Source of Truth Campus & Architecture Layout
 *
 * Official BAPS 2006 Vicharan specifications calibrated to real-world photographs:
 *   - Peak height (Mula-Shikhar kalash): 24.40 m world Y (~80 ft; brass T-bar mast top 26.32 m)
 *   - Jagati plinth footprint: 39.0 m (X, 128 ft) x 51.5 m (Z, 169 ft)
 *   - 5 Shikhars | 12 Domes (1 main Ghummat + 6 large hollow + 5 small)
 *   - 136 Carved Pillars | 136 Ornate Arches (Torans: 100 X + 36 Z)
 *   - 20 Gavakshs (carved lattice windows) | 21 Jharukhas (projecting stone balconies)
 *   - 125 Carved Relief Figures (61 pillars + 40 mandovar + 24 inside hollow ghummats)
 *   - 14 Dhwaja poles | 152 Aarti Night clay diyas | 12 Hotspot anchors | 5 Tour steps
 *
 * Coordinate system: glTF Y-up, meters. Front faces +Z (Akshar Dwar), Rear faces -Z (Samaran Bastions).
 * Sculta-3D export mapping: Sculta (x, y, z) -> glTF (x, z, -y).
 *
 * New v4 GLB pivots:
 *   - carved_figure.glb: vertically centered Y in [-0.39, +0.39], back flush Z=0, relief faces +Z.
 *   - gavaksh.glb: centered X, Y in [-0.78, +1.14], back flush Z=0, window faces +Z.
 *   - jharukha.glb: centered X, floor slab top Y=0.16, back flush Z=0, balcony projects +Z.
 *   - clay_lamp_saucer.glb: base at Y=0, saucer top Y=0.054, wick spout points +Z.
 *
 * Structural centering note: large_side_l/r and large_mid_l/r sit at X=+-10.5 (shifted +-1.5m from
 * blueprint +-9.0) so all four supporting pillars frame each hollow dome bay cleanly at the corners
 * rather than terminating beneath the open dome floor cutouts.
 */

export const WALKWAY_Y = 0.64;
export const DECK_Y = 2.08;
export const SOFFIT_Y = 7.08;
export const REAR_SHIFT_Z = -12.0;

export const MANDIR_BOUNDS = {
  minX: -19.5,
  maxX: 19.5,
  minZ: -32.5,
  maxZ: 19.0,
  width: 39.0,
  length: 51.5,
  peakHeight: 24.4,
  rearShiftZ: REAR_SHIFT_Z,
};

export const AKSHAR_DWAR_POS = [0, WALKWAY_Y, 59.5];
export const NILKANTH_VARNI_POS = [0, WALKWAY_Y, 30.0];

export const FRONT_STEPS_RANGE = { minZ: 19.0, maxZ: 22.2, halfWidth: 5.6, steps: 8 };
export const REAR_STEPS_RANGE = { minZ: -35.7, maxZ: -32.5, halfWidth: 2.8, steps: 8 };

export const COMPOUND_BOUNDS = {
  minX: -43.5,
  maxX: 43.5,
  minZ: -58.0,
  maxZ: 76.2,
};

export const GARBHAGRUHA_BOUNDS = {
  minX: -12.6,
  maxX: 12.6,
  minZ: -23.8,
  maxZ: -14.8,
  minY: DECK_Y,
  maxY: SOFFIT_Y,
};

// Symmetric X-gridlines defining the 17-row (R00..R16) Nagara column grid
const X12 = [-17.6, -14.8, -12.0, -9.0, -6.0, -3.0, 3.0, 6.0, 9.0, 12.0, 14.8, 17.6];
const X10_M = [-17.6, -14.8, -12.0, -9.0, -6.0, 6.0, 9.0, 12.0, 14.8, 17.6];
const X8_F = [-12.0, -9.0, -6.0, -3.0, 3.0, 6.0, 9.0, 12.0];
const X4_S = [-17.6, -14.8, 14.8, 17.6];

const COLUMN_ROWS = [
  { id: 'R00_front_porch', z: 14.8, xs: [-3.0, 3.0] },
  { id: 'R01_front_facade', z: 12.2, xs: X8_F },
  { id: 'R02_mukha_mid', z: 9.0, xs: X8_F },
  { id: 'R03_front_gallery', z: 5.8, xs: X12 },
  { id: 'R04_ranga_s', z: 2.6, xs: X10_M },
  { id: 'R05_ranga_ms', z: -0.6, xs: X10_M },
  { id: 'R06_ranga_mn', z: -3.6, xs: X10_M },
  { id: 'R07_ranga_n', z: -6.8, xs: X10_M },
  { id: 'R08_antarala_s', z: -10.0, xs: X12 },
  { id: 'R09_darshan_n', z: -13.2, xs: X12 },
  { id: 'R10_side_amb_1', z: -15.6, xs: X4_S },
  { id: 'R11_side_amb_2', z: -18.0, xs: X4_S },
  { id: 'R12_side_amb_3', z: -20.4, xs: X4_S },
  { id: 'R13_side_amb_4', z: -22.8, xs: X4_S },
  { id: 'R14_rear_inner', z: -25.2, xs: X12 },
  { id: 'R15_rear_outer', z: -27.8, xs: X12 },
  { id: 'R16_rear_porch', z: -30.4, xs: [-3.0, 3.0] },
];

// EXACT 136 Carved Pillars (array of [x, z] at Y = DECK_Y = 2.08m)
export const COLUMN_POSITIONS = COLUMN_ROWS.flatMap(({ z, xs }) => xs.map((x) => [x, z]));

// Helper builders for exact torana span scaling (nominal torana_arch.glb width = 3.64m)
const TORANA_BASE_SPAN = 3.64;
function xToranas(xs, z) {
  const out = [];
  for (let i = 0; i < xs.length - 1; i++) {
    const x0 = xs[i];
    const x1 = xs[i + 1];
    out.push({ x: Number(((x0 + x1) * 0.5).toFixed(3)), y: SOFFIT_Y, z, rotY: 0, sx: Number(((x1 - x0) / TORANA_BASE_SPAN).toFixed(4)) });
  }
  return out;
}
function zToranas(x, zs) {
  const out = [];
  for (let i = 0; i < zs.length - 1; i++) {
    const z0 = zs[i];
    const z1 = zs[i + 1];
    out.push({ x, y: SOFFIT_Y, z: Number(((z0 + z1) * 0.5).toFixed(3)), rotY: Math.PI / 2, sx: Number((Math.abs(z1 - z0) / TORANA_BASE_SPAN).toFixed(4)) });
  }
  return out;
}

const Z_OUTER_VERANDA = [5.8, 2.6, -0.6, -3.6, -6.8, -10.0, -13.2, -15.6, -18.0, -20.4, -22.8, -25.2, -27.8];
const Z_INNER_NAVE = [5.8, 2.6, -0.6, -3.6, -6.8, -10.0];

// EXACT 136 Ornate Arches (100 X-direction + 36 Z-direction, every arch spans two real pillars!)
export const TORANA_PLACEMENTS = [
  // X-direction (100)
  ...xToranas([-3.0, 3.0], 14.8), // R00: 1
  ...xToranas(X8_F, 12.2), // R01: 7
  ...xToranas(X8_F, 9.0), // R02: 7
  ...xToranas(X12, 5.8), // R03: 11
  ...xToranas([-17.6, -14.8, -12.0, -9.0, -6.0], 2.6), // R04L: 4
  ...xToranas([6.0, 9.0, 12.0, 14.8, 17.6], 2.6), // R04R: 4
  ...xToranas([-17.6, -14.8, -12.0, -9.0, -6.0], -0.6), // R05L: 4
  ...xToranas([6.0, 9.0, 12.0, 14.8, 17.6], -0.6), // R05R: 4
  ...xToranas([-17.6, -14.8, -12.0, -9.0, -6.0], -3.6), // R06L: 4
  ...xToranas([6.0, 9.0, 12.0, 14.8, 17.6], -3.6), // R06R: 4
  ...xToranas([-17.6, -14.8, -12.0, -9.0, -6.0], -6.8), // R07L: 4
  ...xToranas([6.0, 9.0, 12.0, 14.8, 17.6], -6.8), // R07R: 4
  ...xToranas(X12, -10.0), // R08: 11
  ...xToranas(X12, -13.2), // R09: 11
  ...xToranas([-17.6, -14.8, -12.0, -9.0, -6.0, -3.0], -25.2), // R14L: 5
  ...xToranas([3.0, 6.0, 9.0, 12.0, 14.8, 17.6], -25.2), // R14R: 5
  ...xToranas([-17.6, -14.8, -12.0, -9.0, -6.0, -3.0], -27.8), // R15L: 5
  ...xToranas([3.0, 6.0, 9.0, 12.0, 14.8, 17.6], -27.8), // R15R: 5
  // Z-direction (36)
  ...zToranas(-17.6, Z_OUTER_VERANDA), // 12
  ...zToranas(17.6, Z_OUTER_VERANDA), // 12
  ...zToranas(-6.0, Z_INNER_NAVE), // 5
  ...zToranas(6.0, Z_INNER_NAVE), // 5
  ...zToranas(-3.0, [14.8, 12.2]), // 1
  ...zToranas(3.0, [14.8, 12.2]), // 1
];

// EXACT 20 Gavakshs (Carved Stone Lattice Windows — gavaksh.glb)
export const GAVAKSH_PLACEMENTS = [
  // Front corner pavilions — front (+Z): 2
  { x: -15.3, y: 4.48, z: 11.82, rotY: 0 },
  { x: 15.3, y: 4.48, z: 11.82, rotY: 0 },
  // Front corner pavilions — outer side (+-X): 2
  { x: -17.82, y: 4.48, z: 9.3, rotY: -Math.PI / 2 },
  { x: 17.82, y: 4.48, z: 9.3, rotY: Math.PI / 2 },
  // Garbhagruha outer side mandovar (+-X): 6
  ...[-16.8, -19.2, -21.6].map((z) => ({ x: -12.62, y: 4.42, z, rotY: -Math.PI / 2 })),
  ...[-16.8, -19.2, -21.6].map((z) => ({ x: 12.62, y: 4.42, z, rotY: Math.PI / 2 })),
  // Garbhagruha rear mandovar (-Z): 6
  ...[-11.1, -6.4, -3.2, 3.2, 6.4, 11.1].map((x) => ({ x, y: 4.42, z: -23.82, rotY: Math.PI })),
  // Rear bastions rb_left / rb_right side flanks (+-X): 4
  { x: -11.32, y: 4.48, z: -29.7, rotY: -Math.PI / 2 },
  { x: -6.68, y: 4.48, z: -29.7, rotY: Math.PI / 2 },
  { x: 6.68, y: 4.48, z: -29.7, rotY: -Math.PI / 2 },
  { x: 11.32, y: 4.48, z: -29.7, rotY: Math.PI / 2 },
];

// EXACT 21 Jharukhas (Projecting Carved Stone Balconies — jharukha.glb, ZERO baked duplicates!)
export const JHARUKHA_PLACEMENTS = [
  // mula_shikhar upper drum (4 cardinal faces): 4
  { x: 0.0, y: 8.70, z: -19.2 + 4.55, rotY: 0, scale: 1.0 },
  { x: 0.0, y: 8.70, z: -19.2 - 4.55, rotY: Math.PI, scale: 1.0 },
  { x: -4.55, y: 8.70, z: -19.2, rotY: -Math.PI / 2, scale: 1.0 },
  { x: 4.55, y: 8.70, z: -19.2, rotY: Math.PI / 2, scale: 1.0 },
  // left_shikhar & right_shikhar upper drums (4 cardinal faces each): 8
  ...[-9.0, 9.0].flatMap((cx) => [
    { x: cx, y: 8.65, z: -19.2 + 3.42, rotY: 0, scale: 0.9 },
    { x: cx, y: 8.65, z: -19.2 - 3.42, rotY: Math.PI, scale: 0.9 },
    { x: cx - 3.42, y: 8.65, z: -19.2, rotY: -Math.PI / 2, scale: 0.9 },
    { x: cx + 3.42, y: 8.65, z: -19.2, rotY: Math.PI / 2, scale: 0.9 },
  ]),
  // Rear Samaran bastions (-Z projecting faces): 3
  { x: -9.0, y: 4.45, z: -31.38, rotY: Math.PI, scale: 0.92 },
  { x: 0.0, y: 5.15, z: -31.78, rotY: Math.PI, scale: 0.88 }, // above rear central doorway!
  { x: 9.0, y: 4.45, z: -31.38, rotY: Math.PI, scale: 0.92 },
  // front_corner_l & front_corner_r upper drums (outer +Z and +-X visible faces): 4
  { x: -15.3, y: 8.50, z: 9.3 + 2.56, rotY: 0, scale: 0.78 },
  { x: -15.3 - 2.56, y: 8.50, z: 9.3, rotY: -Math.PI / 2, scale: 0.78 },
  { x: 15.3, y: 8.50, z: 9.3 + 2.56, rotY: 0, scale: 0.78 },
  { x: 15.3 + 2.56, y: 8.50, z: 9.3, rotY: Math.PI / 2, scale: 0.78 },
  // Outer Rangamandap upper side balconies: 2
  { x: -18.20, y: 5.00, z: -2.1, rotY: -Math.PI / 2, scale: 0.95 },
  { x: 18.20, y: 5.00, z: -2.1, rotY: Math.PI / 2, scale: 0.95 },
];

// EXACT 125 Carved Relief Figures (61 pillars + 40 mandovar + 24 inside hollow ghummats)
const PILLAR_MURTI_Y = Number((DECK_Y + 3.35).toFixed(3)); // 5.43m, just below gold neck ring
const PILLAR_MURTI_OFFSET = 0.34;
const PILLAR_MURTIS = [
  // R00 front porch (facing +Z): 2
  ...[-3.0, 3.0].map((x) => ({ x, y: PILLAR_MURTI_Y, z: 14.8 + PILLAR_MURTI_OFFSET, rotY: 0, rotX: 0, group: 'pillar' })),
  // R01 front 7-bay facade (facing +Z): 8
  ...X8_F.map((x) => ({ x, y: PILLAR_MURTI_Y, z: 12.2 + PILLAR_MURTI_OFFSET, rotY: 0, rotX: 0, group: 'pillar' })),
  // R02 mukhamandap mid row (facing +Z): 8
  ...X8_F.map((x) => ({ x, y: PILLAR_MURTI_Y, z: 9.0 + PILLAR_MURTI_OFFSET, rotY: 0, rotX: 0, group: 'pillar' })),
  // R03 front gallery (facing +Z): 12
  ...X12.map((x) => ({ x, y: PILLAR_MURTI_Y, z: 5.8 + PILLAR_MURTI_OFFSET, rotY: 0, rotX: 0, group: 'pillar' })),
  // R04..R07 outer side verandas (facing outward +-X): 8
  ...[2.6, -0.6, -3.6, -6.8].flatMap((z) => [
    { x: -17.6 - PILLAR_MURTI_OFFSET, y: PILLAR_MURTI_Y, z, rotY: -Math.PI / 2, rotX: 0, group: 'pillar' },
    { x: 17.6 + PILLAR_MURTI_OFFSET, y: PILLAR_MURTI_Y, z, rotY: Math.PI / 2, rotX: 0, group: 'pillar' },
  ]),
  // R08 antarala south (facing +Z): 10
  ...[-14.8, -12.0, -9.0, -6.0, -3.0, 3.0, 6.0, 9.0, 12.0, 14.8].map((x) => ({ x, y: PILLAR_MURTI_Y, z: -10.0 + PILLAR_MURTI_OFFSET, rotY: 0, rotX: 0, group: 'pillar' })),
  // R09 darshan north framing shrines (facing +Z): 8
  ...X8_F.map((x) => ({ x, y: PILLAR_MURTI_Y, z: -13.2 + PILLAR_MURTI_OFFSET, rotY: 0, rotX: 0, group: 'pillar' })),
  // R15 rear outer colonnade (facing -Z): 4
  ...[-14.8, -12.0, 12.0, 14.8].map((x) => ({ x, y: PILLAR_MURTI_Y, z: -27.8 - PILLAR_MURTI_OFFSET, rotY: Math.PI, rotX: 0, group: 'pillar' })),
  // Central axial front portico threshold (Lalatabimba relief centered on portico lintel fascia +Z): 1
  { x: 0.0, y: 7.58, z: 15.82, rotY: 0, rotX: 0, group: 'pillar' },
];

const MANDOVAR_MURTI_Y = 4.45;
const MANDOVAR_MURTIS = [
  // Front corner pavilions +Z (2 flanking each gavaksh x 2): 4
  ...[-16.9, -13.7, 13.7, 16.9].map((x) => ({ x, y: MANDOVAR_MURTI_Y, z: 11.82, rotY: 0, rotX: 0, group: 'mandovar' })),
  // Front corner pavilions outer +-X (2 flanking each gavaksh x 2): 4
  ...[7.7, 10.9].flatMap((z) => [
    { x: -17.82, y: MANDOVAR_MURTI_Y, z, rotY: -Math.PI / 2, rotX: 0, group: 'mandovar' },
    { x: 17.82, y: MANDOVAR_MURTI_Y, z, rotY: Math.PI / 2, rotX: 0, group: 'mandovar' },
  ]),
  // Front corner pavilions inner & rear faces: 4
  { x: -12.78, y: MANDOVAR_MURTI_Y, z: 9.3, rotY: Math.PI / 2, rotX: 0, group: 'mandovar' },
  { x: 12.78, y: MANDOVAR_MURTI_Y, z: 9.3, rotY: -Math.PI / 2, rotX: 0, group: 'mandovar' },
  { x: -15.3, y: MANDOVAR_MURTI_Y, z: 6.78, rotY: Math.PI, rotX: 0, group: 'mandovar' },
  { x: 15.3, y: MANDOVAR_MURTI_Y, z: 6.78, rotY: Math.PI, rotX: 0, group: 'mandovar' },
  // Garbhagruha outer side mandovar (+-X, between gavakshs): 8
  ...[-15.6, -18.0, -20.4, -22.8].flatMap((z) => [
    { x: -12.62, y: MANDOVAR_MURTI_Y, z, rotY: -Math.PI / 2, rotX: 0, group: 'mandovar' },
    { x: 12.62, y: MANDOVAR_MURTI_Y, z, rotY: Math.PI / 2, rotX: 0, group: 'mandovar' },
  ]),
  // Garbhagruha rear mandovar (-Z): 8
  ...[-12.2, -8.8, -4.8, -1.6, 1.6, 4.8, 8.8, 12.2].map((x) => ({ x, y: MANDOVAR_MURTI_Y, z: -23.82, rotY: Math.PI, rotX: 0, group: 'mandovar' })),
  // Rear Samaran bastions rear (-Z, 2 per bastion): 6
  { x: -10.6, y: MANDOVAR_MURTI_Y, z: -31.42, rotY: Math.PI, rotX: 0, group: 'mandovar' },
  { x: -7.4, y: MANDOVAR_MURTI_Y, z: -31.42, rotY: Math.PI, rotX: 0, group: 'mandovar' },
  { x: -1.6, y: MANDOVAR_MURTI_Y, z: -31.82, rotY: Math.PI, rotX: 0, group: 'mandovar' },
  { x: 1.6, y: MANDOVAR_MURTI_Y, z: -31.82, rotY: Math.PI, rotX: 0, group: 'mandovar' },
  { x: 7.4, y: MANDOVAR_MURTI_Y, z: -31.42, rotY: Math.PI, rotX: 0, group: 'mandovar' },
  { x: 10.6, y: MANDOVAR_MURTI_Y, z: -31.42, rotY: Math.PI, rotX: 0, group: 'mandovar' },
  // Rear Samaran bastions side flanks (1 per flank x 3 bastions): 6
  { x: -11.32, y: MANDOVAR_MURTI_Y, z: -28.7, rotY: -Math.PI / 2, rotX: 0, group: 'mandovar' },
  { x: -6.68, y: MANDOVAR_MURTI_Y, z: -28.7, rotY: Math.PI / 2, rotX: 0, group: 'mandovar' },
  { x: -2.22, y: MANDOVAR_MURTI_Y, z: -29.9, rotY: -Math.PI / 2, rotX: 0, group: 'mandovar' },
  { x: 2.22, y: MANDOVAR_MURTI_Y, z: -29.9, rotY: Math.PI / 2, rotX: 0, group: 'mandovar' },
  { x: 6.68, y: MANDOVAR_MURTI_Y, z: -28.7, rotY: -Math.PI / 2, rotX: 0, group: 'mandovar' },
  { x: 11.32, y: MANDOVAR_MURTI_Y, z: -28.7, rotY: Math.PI / 2, rotX: 0, group: 'mandovar' },
];

function domeMurtiRing(cx, cz, r, y, count, tiltX = 0.34, startAngle = 0) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const a = startAngle + (i * Math.PI * 2) / count;
    const dx = Math.sin(a) * r;
    const dz = Math.cos(a) * r;
    out.push({
      x: Number((cx + dx).toFixed(3)),
      y,
      z: Number((cz + dz).toFixed(3)),
      rotY: Number(Math.atan2(-dx, -dz).toFixed(4)), // face inward toward dome center
      rotX: tiltX, // tilt downward toward visitors standing beneath dome
      group: 'ghummat',
    });
  }
  return out;
}

// 24 murtis inside the 7 hollow domes (matching actual dome centers in mandir_superstructure.glb!)
const GHUMMAT_MURTIS = [
  ...domeMurtiRing(0.0, -2.1, 4.30, 9.30, 12, 0.34, 0), // main_ghummat: 12
  ...domeMurtiRing(-7.5, 7.4, 1.90, 8.45, 2, 0.32, Math.PI * 0.5), // large_front_l: 2
  ...domeMurtiRing(7.5, 7.4, 1.90, 8.45, 2, 0.32, Math.PI * 0.5), // large_front_r: 2
  ...domeMurtiRing(-10.5, -2.1, 2.00, 8.50, 2, 0.32, Math.PI * 0.5), // large_side_l: 2
  ...domeMurtiRing(10.5, -2.1, 2.00, 8.50, 2, 0.32, Math.PI * 0.5), // large_side_r: 2
  ...domeMurtiRing(-10.5, -11.6, 1.84, 8.42, 2, 0.32, Math.PI * 0.5), // large_mid_l: 2
  ...domeMurtiRing(10.5, -11.6, 1.84, 8.42, 2, 0.32, Math.PI * 0.5), // large_mid_r: 2
];

export const MURTI_PLACEMENTS = [
  ...PILLAR_MURTIS, // 61
  ...MANDOVAR_MURTIS, // 40
  ...GHUMMAT_MURTIS, // 24
];

// Low slotted rear balustrade flanking rear marble stairs (Z = -32.5 edge)
export const JAALI_PLACEMENTS = [
  { x: -16.0, y: DECK_Y, z: -32.15, rotY: 0 },
  { x: -11.5, y: DECK_Y, z: -32.15, rotY: 0 },
  { x: -6.8, y: DECK_Y, z: -32.15, rotY: 0 },
  { x: 6.8, y: DECK_Y, z: -32.15, rotY: 0 },
  { x: 11.5, y: DECK_Y, z: -32.15, rotY: 0 },
  { x: 16.0, y: DECK_Y, z: -32.15, rotY: 0 },
];

// EXACT 14 Dhwaja Poles (derived directly from rebuilt mandir_superstructure.glb node bounds!)
// 5 shikhars (hasEmblem: true ONLY on mula_shikhar) + 6 large domes + 3 rear Samaran bastions
export const DHWAJA_POLES = [
  // 5 primary Shikhars (Y sits below the brass T-bar crosspiece; poleTopY from mandir_superstructure.glb)
  { id: 'mula_shikhar', x: 0.0, y: 25.68, z: -19.644, poleTopY: 26.32, baseY: 24.40, scale: 1.25, hasEmblem: true, bakedMast: true },
  { id: 'left_shikhar', x: -9.0, y: 21.92, z: -19.538, poleTopY: 22.47, baseY: 20.80, scale: 0.95, hasEmblem: false, bakedMast: true },
  { id: 'right_shikhar', x: 9.0, y: 21.92, z: -19.538, poleTopY: 22.47, baseY: 20.80, scale: 0.95, hasEmblem: false, bakedMast: true },
  { id: 'front_corner_l', x: -15.3, y: 18.62, z: 9.048, poleTopY: 19.12, baseY: 17.60, scale: 0.72, hasEmblem: false, bakedMast: true },
  { id: 'front_corner_r', x: 15.3, y: 18.62, z: 9.048, poleTopY: 19.12, baseY: 17.60, scale: 0.72, hasEmblem: false, bakedMast: true },
  // 6 large dome flags (baseY = exact kalash top from rebuilt GLB)
  { id: 'large_front_l', x: -7.5, y: 12.96, z: 7.4, poleTopY: 13.18, baseY: 12.60, scale: 0.40, hasEmblem: false, bakedMast: false },
  { id: 'large_front_r', x: 7.5, y: 12.96, z: 7.4, poleTopY: 13.18, baseY: 12.60, scale: 0.40, hasEmblem: false, bakedMast: false },
  { id: 'large_side_l', x: -10.5, y: 13.16, z: -2.1, poleTopY: 13.38, baseY: 12.80, scale: 0.40, hasEmblem: false, bakedMast: false },
  { id: 'large_side_r', x: 10.5, y: 13.16, z: -2.1, poleTopY: 13.38, baseY: 12.80, scale: 0.40, hasEmblem: false, bakedMast: false },
  { id: 'large_mid_l', x: -10.5, y: 12.66, z: -11.6, poleTopY: 12.88, baseY: 12.30, scale: 0.40, hasEmblem: false, bakedMast: false },
  { id: 'large_mid_r', x: 10.5, y: 12.66, z: -11.6, poleTopY: 12.88, baseY: 12.30, scale: 0.40, hasEmblem: false, bakedMast: false },
  // 3 rear Samaran bastion tiny flags
  { id: 'rb_center', x: 0.0, y: 11.84, z: -29.9, poleTopY: 12.04, baseY: 11.562, scale: 0.30, hasEmblem: false, bakedMast: false },
  { id: 'rb_left', x: -9.0, y: 11.34, z: -29.7, poleTopY: 11.54, baseY: 11.062, scale: 0.30, hasEmblem: false, bakedMast: false },
  { id: 'rb_right', x: 9.0, y: 11.34, z: -29.7, poleTopY: 11.54, baseY: 11.062, scale: 0.30, hasEmblem: false, bakedMast: false },
];

// EXACT 152 Aarti Night Clay Oil Lamps (clay_lamp_saucer.glb — blueprint §8)
function linspace(a, b, n) {
  if (n === 1) return [(a + b) * 0.5];
  return Array.from({ length: n }, (_, i) => Number((a + ((b - a) * i) / (n - 1)).toFixed(3)));
}

export const DIYA_PLACEMENTS = [
  // 1. Front grand marble steps edges (8 steps x 2 sides = 16)
  ...Array.from({ length: 8 }, (_, i) => {
    const z = Number((22.0 - i * 0.40).toFixed(3));
    const y = Number((WALKWAY_Y + (i + 1) * 0.18).toFixed(3));
    return [
      { x: -5.35, y, z, rotY: Math.PI * 0.5, group: 'front_steps' },
      { x: 5.35, y, z, rotY: -Math.PI * 0.5, group: 'front_steps' },
    ];
  }).flat(),
  // 2. Terrace parapet curb (front 14 + sides 26 + rear 8 = 48)
  ...linspace(-18.4, -6.2, 7).map((x) => ({ x, y: DECK_Y + 0.42, z: 18.78, rotY: 0, group: 'terrace_curb' })),
  ...linspace(6.2, 18.4, 7).map((x) => ({ x, y: DECK_Y + 0.42, z: 18.78, rotY: 0, group: 'terrace_curb' })),
  ...linspace(-30.0, 17.5, 13).flatMap((z) => [
    { x: -19.04, y: DECK_Y + 0.42, z, rotY: -Math.PI * 0.5, group: 'terrace_curb' },
    { x: 19.04, y: DECK_Y + 0.42, z, rotY: Math.PI * 0.5, group: 'terrace_curb' },
  ]),
  ...linspace(-17.8, -4.4, 4).map((x) => ({ x, y: DECK_Y + 0.16, z: -32.24, rotY: Math.PI, group: 'terrace_curb' })),
  ...linspace(4.4, 17.8, 4).map((x) => ({ x, y: DECK_Y + 0.16, z: -32.24, rotY: Math.PI, group: 'terrace_curb' })),
  // 3. Axial walkway borders (10 per side = 20)
  ...linspace(23.5, 55.5, 10).flatMap((z) => [
    { x: -5.2, y: WALKWAY_Y, z, rotY: Math.PI * 0.5, group: 'walkway' },
    { x: 5.2, y: WALKWAY_Y, z, rotY: -Math.PI * 0.5, group: 'walkway' },
  ]),
  // 4. Floating leaf-diyas inside 2 reflecting water channels (6 per channel = 12)
  ...linspace(26.0, 36.0, 6).flatMap((z) => [
    { x: -7.2, y: WALKWAY_Y + 0.04, z, rotY: 0, group: 'water_channel' },
    { x: 7.2, y: WALKWAY_Y + 0.04, z, rotY: 0, group: 'water_channel' },
  ]),
  // 5. Nilkanth Varni circular pedestal ring (r = 2.35m, every 22.5 deg = 16)
  ...Array.from({ length: 16 }, (_, i) => {
    const a = (i * Math.PI * 2) / 16;
    return {
      x: Number((NILKANTH_VARNI_POS[0] + Math.sin(a) * 2.35).toFixed(3)),
      y: WALKWAY_Y + 0.02,
      z: Number((NILKANTH_VARNI_POS[2] + Math.cos(a) * 2.35).toFixed(3)),
      rotY: Number(a.toFixed(4)),
      group: 'nilkanth_ring',
    };
  }),
  // 6. Akshar Dwar piers (8) + 4 entrance steps (8) = 16
  ...[-7.6, -3.1, 3.1, 7.6].flatMap((x) => [
    { x, y: WALKWAY_Y, z: 59.5 + 1.28, rotY: 0, group: 'akshar_dwar' },
    { x, y: WALKWAY_Y, z: 59.5 - 1.28, rotY: Math.PI, group: 'akshar_dwar' },
  ]),
  ...Array.from({ length: 4 }, (_, i) => {
    const z = Number((66.3 - i * 0.5).toFixed(3));
    const y = Number(((i + 1) * 0.16).toFixed(3));
    return [
      { x: -3.1, y, z, rotY: Math.PI * 0.5, group: 'akshar_steps' },
      { x: 3.1, y, z, rotY: -Math.PI * 0.5, group: 'akshar_steps' },
    ];
  }).flat(),
  // 7. Rear walkway borders (6 per side = 12)
  ...linspace(-36.5, -51.5, 6).flatMap((z) => [
    { x: -2.8, y: WALKWAY_Y, z, rotY: Math.PI * 0.5, group: 'rear_walkway' },
    { x: 2.8, y: WALKWAY_Y, z, rotY: -Math.PI * 0.5, group: 'rear_walkway' },
  ]),
  // 8. Garbhagruha shrines (6) + front arcade threshold (6) = 12
  ...[-10.5, -7.5, -1.9, 1.9, 7.5, 10.5].map((x) => ({ x, y: DECK_Y, z: -16.8, rotY: 0, group: 'sanctum' })),
  ...[-9.0, -6.0, -3.0, 3.0, 6.0, 9.0].map((x) => ({ x, y: DECK_Y, z: 12.8, rotY: 0, group: 'front_arcade' })),
];

// 4 flanking bronze saint statues beside the 2 water channels (exact export preserved + alias)
export const BRONZE_STATUE_POSITIONS = [
  [-8.6, WALKWAY_Y, 26.8, Math.PI * 0.5],
  [-8.6, WALKWAY_Y, 35.2, Math.PI * 0.5],
  [8.6, WALKWAY_Y, 26.8, -Math.PI * 0.5],
  [8.6, WALKWAY_Y, 35.2, -Math.PI * 0.5],
];
export const SAINT_STATUE_POSITIONS = BRONZE_STATUE_POSITIONS;

// Warm sanctum & dome fill lights aligned to v4 Garbhagruha (-19.2) and Main Ghummat (-2.1)
export const SANCTUM_LIGHTS = [
  { x: 0, y: 5.0, z: -17.6, color: 0xffd088, intensity: 4.6, distance: 12 },
  { x: -9.0, y: 4.8, z: -17.6, color: 0xffc676, intensity: 3.3, distance: 10 },
  { x: 9.0, y: 4.8, z: -17.6, color: 0xffc676, intensity: 3.3, distance: 10 },
  { x: 0, y: 10.6, z: -2.1, color: 0xffe0b0, intensity: 3.2, distance: 15 },
];

// 5 uplights washing the 5 shikhars & front facade at twilight / Aarti Night
export const UPLIGHT_POSITIONS = [
  [-9.5, 2.8, 13.8], [9.5, 2.8, 13.8],
  [-9.0, 8.8, -23.0], [0, 9.2, -23.8], [9.0, 8.8, -23.0],
];

// GPU-instanced terracotta-pink arched colonnade bays (rear shifted -12m clear of Z=-32.5!)
export const COLONNADE_BAY_PLACEMENTS = [
  // Front-left wing facing Akshar Dwar walkway
  ...[-41.5, -37.3, -33.1, -28.9, -24.7, -20.5].map((x) => ({ x, z: 62.0, rotY: 0 })),
  ...[-41.5, -37.3, -33.1, -28.9, -24.7, -20.5].map((x) => ({ x, z: 47.0, rotY: Math.PI })),
  // Front-right wing (inner face open colonnade; parking face closed wall w/ 3 windows handled by M4)
  ...[20.5, 24.7, 28.9, 33.1, 37.3, 41.5].map((x) => ({ x, z: 47.0, rotY: Math.PI })),
  // Left Parikrama colonnade facing garden (+X), extended rearward to Z = -41.0
  ...Array.from({ length: 21 }, (_, i) => ({ x: -39.6, z: -41.0 + i * 4.2, rotY: Math.PI / 2 })),
  // Right Parikrama colonnade facing garden (-X), extended rearward to Z = -41.0
  ...Array.from({ length: 21 }, (_, i) => ({ x: 39.6, z: -41.0 + i * 4.2, rotY: -Math.PI / 2 })),
];

// 8 Terracotta-pink rooftop Parikrama chhatris (rear shifted -12m!)
export const CHHATRI_POSITIONS = [
  { x: -20, y: WALKWAY_Y + 5.62, z: 48.0 },
  { x: 20, y: WALKWAY_Y + 5.62, z: 48.0 },
  { x: -42.5, y: WALKWAY_Y + 5.56, z: 32.0 },
  { x: -42.5, y: WALKWAY_Y + 5.56, z: 12.0 },
  { x: -42.5, y: WALKWAY_Y + 5.56, z: -24.0 },
  { x: 42.5, y: WALKWAY_Y + 5.56, z: 32.0 },
  { x: 42.5, y: WALKWAY_Y + 5.56, z: 12.0 },
  { x: 42.5, y: WALKWAY_Y + 5.56, z: -24.0 },
];

// Royal/Coconut Palms framing campus gardens & rear corner vistas (rear shifted -12m!)
export const PALM_POSITIONS = [
  [-11.2, 58.0], [11.2, 58.0],
  [-30, 38], [30, 38], [-32, 24], [32, 24],
  [-30, 8], [30, 8], [-29, -12], [29, -12],
  [-9.8, -38.5], [9.8, -38.5], [-16.0, -42.5], [16.0, -42.5],
];

// Twin symmetrical spherical Neem/Ficus rear trees (8ekiki.jpg, shifted -12m to Z = -48.5!)
export const SPHERICAL_REAR_TREES = [
  [-11.5, -48.5, 1.35],
  [11.5, -48.5, 1.35],
];

export const CANOPY_TREE_POSITIONS = [
  [-34, 42, 1.4], [-36, 26, 1.5], [-28, 14, 1.65],
  [34, 42, 1.2], [36, 18, 1.35], [31, 4, 1.3],
  [-36, -30, 1.45], [36, -30, 1.4],
  [-28, -44, 1.4], [28, -44, 1.35],
  [31, 64, 1.45],
];

// Campus garden path bollard lamps (rear shifted -12m!)
export const BOLLARD_POSITIONS = [
  [-5.2, 52], [5.2, 52], [-5.2, 44], [5.2, 44],
  [-5.2, 36], [5.2, 36], [-5.2, 24], [5.2, 24],
  [-3.8, -40], [3.8, -40], [-3.8, -48], [3.8, -48],
];

// 11 Curated camera presets recalibrated for 51.5 x 39.0m footprint & 24.4m peak height
export const CAMERA_PRESETS = [
  {
    id: 'drone',
    label: 'Drone Overview',
    hint: 'Full Aksharwadi campus (double-tap anywhere to zoom)',
    position: [34, 30, 88],
    target: [0, 7.2, 10],
    fov: 46,
  },
  {
    id: 'akshar-dwar',
    label: 'Akshar Dwar',
    hint: 'Triple-arched entrance & diamond mosaic plaza',
    position: [0, 3.2, 74],
    target: [0, 5.6, 24],
    fov: 50,
  },
  {
    id: 'nilkanth',
    label: 'Nilkanth Varni',
    hint: 'Golden murti & 5 shikhars along axial walkway',
    position: [0, 3.5, 42.5],
    target: [0, 6.2, 6],
    fov: 45,
  },
  {
    id: 'nilkanth-closeup',
    label: 'Nilkanth Close-up',
    hint: 'Face, gold mala, pleated dhoti & kamandalu',
    position: [0.45, 4.95, 34.4],
    target: [0, 4.45, 30.0],
    fov: 38,
  },
  {
    id: 'pillar-carving',
    label: 'Pillar Carving',
    hint: 'Fluted Solanki column, relief murti & 7-lobed torana',
    position: [6.5, 4.8, 17.6],
    target: [3.0, 5.0, 12.2],
    fov: 40,
  },
  {
    id: 'front',
    label: 'Front Terrace',
    hint: 'Wide 39m marble terrace, 8 steps & 7-bay carved arcade',
    position: [0, 5.4, 28.5],
    target: [0, 7.2, -6],
    fov: 48,
  },
  {
    id: 'inside-out',
    label: 'Andar Se Bahar',
    hint: 'Rangamandap beneath hollow Ghummat looking to Akshar Dwar',
    position: [0, 4.2, -2.1],
    target: [0, 4.0, 56],
    fov: 58,
  },
  {
    id: 'sanctum',
    label: 'Darshan',
    hint: 'Inside facing triple Sinhasan shrines & hanging bells',
    position: [0, 4.05, -2.2],
    target: [0, 4.5, -18.8],
    fov: 52,
  },
  {
    id: 'back',
    label: 'Rear Shikhars',
    hint: '3 Samaran bastions, side colonnade & 24.4m spires',
    position: [28, 16.0, -50],
    target: [0, 10.5, -14],
    fov: 46,
  },
  {
    id: 'back-walkway',
    label: 'Rear Garden',
    hint: 'Axial rear walkway, potted palms & twin neem trees',
    position: [0, 3.2, -55],
    target: [0, 8.8, -19],
    fov: 52,
  },
  {
    id: 'top',
    label: 'Top Plan',
    hint: 'Aerial architectural plan (51.5m x 39.0m, 12 domes)',
    position: [0, 118, 12],
    target: [0, 0, 8],
    fov: 46,
  },
];

// EXACT 12 Tap-to-Learn Hotspot Anchors (matching PROJECT.md & blueprint §9)
export const HOTSPOT_ANCHORS = [
  {
    id: 'shikhar',
    position: [0.0, 17.5, -19.2],
    camera: { position: [14, 18, -3], target: [0.0, 17.0, -19.2], fov: 44 },
  },
  {
    id: 'ghummat',
    position: [0.0, 13.8, -2.1],
    camera: { position: [12, 16, 13], target: [0.0, 12.2, -2.1], fov: 44 },
  },
  {
    id: 'kalash',
    position: [0.0, 23.6, -19.2],
    camera: { position: [5.5, 24.4, -12.5], target: [0.0, 23.5, -19.2], fov: 38 },
  },
  {
    id: 'amalak',
    position: [0.0, 22.1, -19.2],
    camera: { position: [5.8, 22.8, -13.0], target: [0.0, 22.1, -19.2], fov: 38 },
  },
  {
    id: 'akshar-dwar',
    position: [0.0, 9.2, 59.5],
    camera: { position: [0.0, 5.5, 74.5], target: [0.0, 6.5, 59.5], fov: 48 },
  },
  {
    id: 'nilkanth-varni',
    position: [0.0, 5.0, 30.0],
    camera: { position: [3.2, 4.8, 35.8], target: [0.0, 4.4, 30.0], fov: 40 },
  },
  {
    id: 'gavaksh',
    position: [-15.3, 4.5, 11.9],
    camera: { position: [-15.3, 4.7, 17.8], target: [-15.3, 4.5, 11.9], fov: 38 },
  },
  {
    id: 'jharukha',
    position: [0.0, 10.0, -14.5],
    camera: { position: [5.2, 10.8, -7.5], target: [0.0, 10.0, -14.5], fov: 40 },
  },
  {
    id: 'samaran-bastions',
    position: [9.0, 9.6, -29.8],
    camera: { position: [17.5, 11.8, -40.5], target: [9.0, 7.6, -29.8], fov: 44 },
  },
  {
    id: 'garbhagruha',
    position: [0.0, 4.4, -19.2],
    camera: { position: [0.0, 4.1, -5.5], target: [0.0, 4.3, -19.2], fov: 48 },
  },
  {
    id: 'mandovar',
    position: [12.7, 4.6, -18.5],
    camera: { position: [22.0, 5.2, -18.5], target: [12.7, 4.5, -18.5], fov: 42 },
  },
  {
    id: 'jagati',
    position: [11.5, 1.4, 19.0],
    camera: { position: [17.5, 3.2, 26.5], target: [10.0, 1.35, 19.0], fov: 44 },
  },
];

// EXACT 5 Guided Darshan Tour steps (pradakshina orbits clockwise from above: +Z -> -X -> -Z -> +X -> +Z)
export const TOUR_WAYPOINTS = [
  {
    id: 'akshar-dwar',
    durationMs: 7000,
    camera: { position: [0, 3.4, 74.5], target: [0, 5.8, 30.0], fov: 50 },
  },
  {
    id: 'nilkanth-varni',
    durationMs: 6500,
    camera: { position: [2.8, 4.2, 37.0], target: [0, 4.6, 29.5], fov: 42 },
  },
  {
    id: 'steps',
    durationMs: 6500,
    camera: { position: [0, 5.2, 26.5], target: [0, 6.8, -4.0], fov: 48 },
  },
  {
    id: 'darshan',
    durationMs: 7500,
    camera: { position: [0, 4.05, -2.2], target: [0, 4.5, -18.8], fov: 52 },
  },
  {
    id: 'pradakshina',
    durationMs: 18000,
    subWaypoints: [
      { position: [0, 11.5, 33.0], target: [0, 7.2, -6.0], fov: 48 }, // +Z Front
      { position: [-30.0, 12.0, -5.0], target: [0, 7.8, -8.0], fov: 48 }, // -X Left flank
      { position: [0, 12.5, -48.0], target: [0, 9.0, -14.0], fov: 48 }, // -Z Rear bastions
      { position: [30.0, 12.0, -5.0], target: [0, 7.8, -8.0], fov: 48 }, // +X Right flank
      { position: [0, 11.5, 33.0], target: [0, 7.2, -6.0], fov: 48 }, // +Z Return
    ],
  },
];
