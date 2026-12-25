/**
 * Aksharwadi BAPS Mandir (Bhavnagar) v2 — Exact Real-Photo Campus Coordinates
 * glTF Y-up, meters. Front faces +Z (Akshar Dwar), Rear faces -Z (3 Samaran Bastions).
 * Matches Sculta v2 export mapping: Sculta (x, y, z) -> glTF (x, z, -y).
 */

export const WALKWAY_Y = 0.64;
export const DECK_Y = 2.08;
export const SOFFIT_Y = 7.08;

export const AKSHAR_DWAR_POS = [0, WALKWAY_Y, 59.5];
export const NILKANTH_VARNI_POS = [0, WALKWAY_Y, 30.0];

// 7-bay carved front facade colonnade + open Rangamandap + side veranda
export const COLUMN_POSITIONS = [
  // Front facade outer bays (glTF z = +10.8, skipping outer corner solid pavilion bases at ±13.4)
  [-9.8, 10.8], [-6.6, 10.8], [-3.4, 10.8], [3.4, 10.8], [6.6, 10.8], [9.8, 10.8],
  // Second gallery row (z = +7.2)
  [-13.4, 7.2], [-9.8, 7.2], [-5.2, 7.2], [5.2, 7.2], [9.8, 7.2], [13.4, 7.2],
  // Rangamandap center row (z = +2.5) — wide 10.4m clear open span under ribbed dome!
  [-13.4, 2.5], [-5.2, 2.5], [5.2, 2.5], [13.4, 2.5],
  // Rangamandap north row (z = -2.2)
  [-13.4, -2.2], [-5.2, -2.2], [5.2, -2.2], [13.4, -2.2],
  // Antarala / Darshan hall row (z = -6.2)
  [-13.4, -6.2], [-9.8, -6.2], [-5.2, -6.2], [-2.8, -6.2], [2.8, -6.2], [5.2, -6.2], [9.8, -6.2], [13.4, -6.2],
  // Rear corner colonnade flank pillars (z = -11.5, -16.8, -18.8)
  [-13.4, -11.5], [13.4, -11.5],
  [-13.4, -16.8], [13.4, -16.8],
  [-11.2, -18.8], [-3.7, -18.8], [3.7, -18.8], [11.2, -18.8],
];

// Scalloped Kirtitorana archways framing front 7-bay facade, interior Rangamandap & rear colonnade!
export const TORANA_PLACEMENTS = [
  // Front 7-bay grand scalloped arcade (z = +10.8)
  { x: -8.2, z: 10.8, rotY: 0, sx: 0.90 },
  { x: -5.0, z: 10.8, rotY: 0, sx: 0.90 },
  { x: 0.0, z: 10.8, rotY: 0, sx: 1.85 }, // wide ceremonial entrance bay!
  { x: 5.0, z: 10.8, rotY: 0, sx: 0.90 },
  { x: 8.2, z: 10.8, rotY: 0, sx: 0.90 },
  // Interior Darshan framing arches (z = -6.2)
  { x: 0.0, z: -6.2, rotY: 0, sx: 1.50 },
  { x: -7.5, z: -6.2, rotY: 0, sx: 1.15 },
  { x: 7.5, z: -6.2, rotY: 0, sx: 1.15 },
  // Side open veranda arches (visible in Back/Side Photos 5 & 6!)
  { x: -13.4, z: 4.85, rotY: Math.PI / 2, sx: 1.25 },
  { x: -13.4, z: 0.15, rotY: Math.PI / 2, sx: 1.25 },
  { x: -13.4, z: -4.2, rotY: Math.PI / 2, sx: 1.05 },
  { x: -13.4, z: -8.85, rotY: Math.PI / 2, sx: 1.35 },
  { x: -13.4, z: -14.15, rotY: Math.PI / 2, sx: 1.35 },
  { x: 13.4, z: 4.85, rotY: Math.PI / 2, sx: 1.25 },
  { x: 13.4, z: 0.15, rotY: Math.PI / 2, sx: 1.25 },
  { x: 13.4, z: -4.2, rotY: Math.PI / 2, sx: 1.05 },
  { x: 13.4, z: -8.85, rotY: Math.PI / 2, sx: 1.35 },
  { x: 13.4, z: -14.15, rotY: Math.PI / 2, sx: 1.35 },
  // Rear colonnade arches recessed BETWEEN the 3 projecting Samaran bastions (Photos 5–7!)
  { x: -3.7, z: -18.8, rotY: 0, sx: 0.96 },
  { x: 3.7, z: -18.8, rotY: 0, sx: 0.96 },
];

// Low slotted rear balustrade framing the rear walkway exit (Photo 7!)
export const JAALI_PLACEMENTS = [
  { x: -13.5, z: -20.6, rotY: 0 },
  { x: -9.5, z: -20.6, rotY: 0 },
  { x: -5.4, z: -20.6, rotY: 0 },
  { x: 5.4, z: -20.6, rotY: 0 },
  { x: 9.5, z: -20.6, rotY: 0 },
  { x: 13.5, z: -20.6, rotY: 0 },
];

// 5 BAPS Dhwaja flags mounted atop all 5 Shikhars' T-bar flagpoles!
export const DHWAJA_POLES = [
  { x: 0.0, y: 31.1, z: -13.78, scale: 1.30 },    // Center Mula-Shikhar
  { x: -7.4, y: 26.2, z: -13.58, scale: 1.0 },    // Left rear Shikhar
  { x: 7.4, y: 26.2, z: -13.58, scale: 1.0 },     // Right rear Shikhar
  { x: -13.4, y: 19.3, z: 10.35, scale: 0.78 },   // Front-left corner Shikhar
  { x: 13.4, y: 19.3, z: 10.35, scale: 0.78 },    // Front-right corner Shikhar
];

// 4 flanking bronze devotional statues beside the 2 water channels (Photos 1 & 2!)
export const BRONZE_STATUE_POSITIONS = [
  [-8.6, WALKWAY_Y, 26.8, Math.PI * 0.5],
  [-8.6, WALKWAY_Y, 35.2, Math.PI * 0.5],
  [8.6, WALKWAY_Y, 26.8, -Math.PI * 0.5],
  [8.6, WALKWAY_Y, 35.2, -Math.PI * 0.5],
];

// Warm sanctum interior lights + central hollow dome chandelier light
export const SANCTUM_LIGHTS = [
  { x: 0, y: 5.2, z: -11.4, color: 0xffc864, intensity: 46, distance: 18 },
  { x: -7.4, y: 4.9, z: -11.3, color: 0xffb852, intensity: 32, distance: 14 },
  { x: 7.4, y: 4.9, z: -11.3, color: 0xffb852, intensity: 32, distance: 14 },
  { x: 0, y: 11.4, z: 2.5, color: 0xffd282, intensity: 42, distance: 24 },
];

// 5 high-impact uplights washing the 5 shikhars & facade at twilight/night
export const UPLIGHT_POSITIONS = [
  [-8.5, 2.8, 12.6], [8.5, 2.8, 12.6],
  [-7.4, 8.8, -16.8], [0, 9.2, -17.4], [7.4, 8.8, -16.8],
];

// Royal/Coconut Palms framing campus gardens & rear corner vistas (Photos 1, 2, 5, 6, 7)
export const PALM_POSITIONS = [
  [-11.2, 58.0], [11.2, 58.0],
  [-30, 38], [30, 38], [-32, 24], [32, 24],
  [-30, 8], [30, 8], [-28, -8], [28, -8],
  [-9.8, -26.5], [9.8, -26.5], [-16.0, -30.5], [16.0, -30.5], // Rear Photo 5-7 young palms!
];

// Lush Neem/Ficus canopy trees (including twin spherical trees in Rear Photo 7!)
export const SPHERICAL_REAR_TREES = [
  [-11.5, -36.5, 1.35],
  [11.5, -36.5, 1.35],
];

export const CANOPY_TREE_POSITIONS = [
  [-34, 42, 1.4], [-36, 26, 1.5], [-28, 14, 1.65], // Huge left banyan/neem grove (Photo 1/2!)
  [34, 42, 1.2], [36, 18, 1.35], [31, 4, 1.3],
  [-36, -18, 1.45], [36, -18, 1.4],
  [-28, -32, 1.4], [28, -32, 1.35],
  [31, 64, 1.45], // Right corner tree behind BAPS signboard (Photo 2!)
];

// Campus path garden bollard lamps
export const BOLLARD_POSITIONS = [
  [-5.2, 52], [5.2, 52], [-5.2, 44], [5.2, 44],
  [-5.2, 36], [5.2, 36], [-5.2, 24], [5.2, 24],
  [-3.8, -28], [3.8, -28], [-3.8, -36], [3.8, -36],
];

// Curated camera presets matched 1:1 to your 7 REAL photographs!
export const CAMERA_PRESETS = [
  {
    id: 'drone',
    label: 'Drone Overview',
    hint: 'Full Aksharwadi campus (Photos 1–2)',
    position: [30, 32, 86],
    target: [0, 7.5, 16],
    fov: 46,
  },
  {
    id: 'akshar-dwar',
    label: 'Akshar Dwar',
    hint: 'Triple-arched entrance (Photo 3)',
    position: [0, 3.2, 74],
    target: [0, 5.8, 30],
    fov: 50,
  },
  {
    id: 'nilkanth',
    label: 'Nilkanth Varni',
    hint: 'Golden murti & 5 shikhars (Photo 4)',
    position: [0, 3.5, 42.5],
    target: [0, 5.8, 14],
    fov: 44,
  },
  {
    id: 'front',
    label: 'Front Terrace',
    hint: 'Wide marble steps & 7-bay arcade',
    position: [0, 5.2, 27.5],
    target: [0, 7.5, -2],
    fov: 48,
  },
  {
    id: 'inside-out',
    label: 'Andar Se Bahar',
    hint: 'Rangamandap looking out to Akshar Dwar',
    position: [0, 4.15, -0.5],
    target: [0, 3.9, 55],
    fov: 58,
  },
  {
    id: 'sanctum',
    label: 'Darshan',
    hint: 'Inside facing golden Sinhasan shrines',
    position: [0, 4.05, 5.5],
    target: [0, 4.6, -12.5],
    fov: 52,
  },
  {
    id: 'back',
    label: 'Rear Shikhars',
    hint: '3 Samaran bastions & side flank (Photos 5–6)',
    position: [24, 16.5, -42],
    target: [0, 12.0, -8],
    fov: 46,
  },
  {
    id: 'back-walkway',
    label: 'Rear Garden',
    hint: 'Axial back walkway & twin trees (Photo 7)',
    position: [0, 3.2, -46],
    target: [0, 9.2, -10],
    fov: 52,
  },
  {
    id: 'top',
    label: 'Top Plan',
    hint: 'Aerial architectural plan',
    position: [0, 108, 20],
    target: [0, 0, 16],
    fov: 46,
  },
];
