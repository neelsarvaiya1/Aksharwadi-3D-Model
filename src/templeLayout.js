/**
 * Shared architectural coordinates for BAPS Shri Swaminarayan Mandir (Aksharwadi), Bhavnagar.
 * Coordinate system: glTF Y-up, meters. Front faces +Z, Rear (Garbhagruha) faces -Z.
 * Matches exact Sculta-3D export mapping: Sculta (x, y, z) -> glTF (x, z, -y).
 */

export const DECK_Y = 2.44;
export const SOFFIT_Y = 7.44;

// Carved column placements on the raised Jagati deck (Y = 2.44 -> 7.44)
// Inner Rangamandap bay centered at (0, *, +3.2) stays wide open for Darshan & Andar-Se-Bahar views!
export const COLUMN_POSITIONS = [
  // Front Mukhamandap portico (Sculta y = -14.2 -> glTF z = +14.2) & projecting extension (+16.4)
  [-4.4, 16.4], [4.4, 16.4],
  [-11.0, 14.2], [-6.6, 14.2], [-4.4, 14.2], [4.4, 14.2], [6.6, 14.2], [11.0, 14.2],
  // Front gallery row (z = +9.8)
  [-11.0, 9.8], [-6.6, 9.8], [-2.2, 9.8], [2.2, 9.8], [6.6, 9.8], [11.0, 9.8],
  // Rangamandap South (z = +7.4) — open center 8.8m wide span framed by paired columns
  [-11.0, 7.4], [-5.2, 7.4], [5.2, 7.4], [11.0, 7.4],
  // Rangamandap Mid flanks (z = +3.2) — outer wings support Samaran domes
  [-11.0, 3.2], [-5.2, 3.2], [5.2, 3.2], [11.0, 3.2],
  // Rangamandap North (z = -1.2)
  [-11.0, -1.2], [-5.2, -1.2], [5.2, -1.2], [11.0, -1.2],
  // Antarala / Darshan hall row (z = -5.6)
  [-11.0, -5.6], [-6.6, -5.6], [-2.8, -5.6], [2.8, -5.6], [6.6, -5.6], [11.0, -5.6],
  // Sanctum approach flanks (z = -9.8) — align with outer edge of Garbhagruha
  [-11.0, -9.8], [-5.2, -9.8], [5.2, -9.8], [11.0, -9.8],
  // Rear Pradakshina colonnade corners (z = -19.6)
  [-11.0, -19.6], [-6.6, -19.6], [6.6, -19.6], [11.0, -19.6],
];

// Scalloped Kirtitorana archways (top flush at SOFFIT_Y = 7.44)
// rotY in radians (0 = spans X axis, Math.PI/2 = spans Z axis)
export const TORANA_PLACEMENTS = [
  // Front portico outer grand arches
  { x: -8.8, z: 14.2, rotY: 0, sx: 1.0 },
  { x: 8.8, z: 14.2, rotY: 0, sx: 1.0 },
  { x: 0, z: 16.4, rotY: 0, sx: 2.0 }, // wide ceremonial entrance arch!
  // Front gallery flanking arches
  { x: -8.8, z: 9.8, rotY: 0, sx: 1.0 },
  { x: -4.4, z: 9.8, rotY: 0, sx: 1.0 },
  { x: 0, z: 9.8, rotY: 0, sx: 1.0 },
  { x: 4.4, z: 9.8, rotY: 0, sx: 1.0 },
  { x: 8.8, z: 9.8, rotY: 0, sx: 1.0 },
  // Interior Rangamandap North framing arches toward Darshan
  { x: -4.7, z: -5.6, rotY: 0, sx: 0.88 },
  { x: 0, z: -5.6, rotY: 0, sx: 1.28 },
  { x: 4.7, z: -5.6, rotY: 0, sx: 0.88 },
  // Rangamandap side arches (looking out to gardens!)
  { x: -5.2, z: 5.3, rotY: Math.PI / 2, sx: 0.96 },
  { x: -5.2, z: 1.0, rotY: Math.PI / 2, sx: 1.0 },
  { x: 5.2, z: 5.3, rotY: Math.PI / 2, sx: 0.96 },
  { x: 5.2, z: 1.0, rotY: Math.PI / 2, sx: 1.0 },
  // Outer veranda side arches
  { x: -11.0, z: 5.3, rotY: Math.PI / 2, sx: 0.96 },
  { x: -11.0, z: 1.0, rotY: Math.PI / 2, sx: 1.0 },
  { x: 11.0, z: 5.3, rotY: Math.PI / 2, sx: 0.96 },
  { x: 11.0, z: 1.0, rotY: Math.PI / 2, sx: 1.0 },
];

// Perforated Sandstone Jaali balustrade screens lining the Jagati deck edge (leaving stair openings!)
export const JAALI_PLACEMENTS = [
  // Front edge (z = +16.6), open X in [-4.5, +4.5] for grand front stairs
  { x: -11.4, z: 16.6, rotY: 0 },
  { x: -7.4, z: 16.6, rotY: 0 },
  { x: 7.4, z: 16.6, rotY: 0 },
  { x: 11.4, z: 16.6, rotY: 0 },
  // Rear edge (z = -20.6), open X in [-2.6, +2.6] for rear stairs
  { x: -11.2, z: -20.6, rotY: 0 },
  { x: -7.2, z: -20.6, rotY: 0 },
  { x: -4.2, z: -20.6, rotY: 0, sx: 0.52 },
  { x: 4.2, z: -20.6, rotY: 0, sx: 0.52 },
  { x: 7.2, z: -20.6, rotY: 0 },
  { x: 11.2, z: -20.6, rotY: 0 },
  // Left edge (x = -13.7), open Z in [0.9, 5.5] for left stairs
  { x: -13.7, z: 14.0, rotY: Math.PI / 2 },
  { x: -13.7, z: 10.0, rotY: Math.PI / 2 },
  { x: -13.7, z: 7.0, rotY: Math.PI / 2, sx: 0.60 },
  { x: -13.7, z: -1.8, rotY: Math.PI / 2 },
  { x: -13.7, z: -5.8, rotY: Math.PI / 2 },
  { x: -13.7, z: -9.8, rotY: Math.PI / 2 },
  { x: -13.7, z: -13.8, rotY: Math.PI / 2 },
  { x: -13.7, z: -17.8, rotY: Math.PI / 2 },
  // Right edge (x = +13.7)
  { x: 13.7, z: 14.0, rotY: Math.PI / 2 },
  { x: 13.7, z: 10.0, rotY: Math.PI / 2 },
  { x: 13.7, z: 7.0, rotY: Math.PI / 2, sx: 0.60 },
  { x: 13.7, z: -1.8, rotY: Math.PI / 2 },
  { x: 13.7, z: -5.8, rotY: Math.PI / 2 },
  { x: 13.7, z: -9.8, rotY: Math.PI / 2 },
  { x: 13.7, z: -13.8, rotY: Math.PI / 2 },
  { x: 13.7, z: -17.8, rotY: Math.PI / 2 },
];

// Dhwaja (BAPS Saffron-Red waving flags) mounted atop the 3 Nagara shikhar flagpoles
export const DHWAJA_POLES = [
  { x: 0.0, y: 31.8, z: -15.32, scale: 1.35 },
  { x: -7.6, y: 25.0, z: -15.10, scale: 1.0 },
  { x: 7.6, y: 25.0, z: -15.10, scale: 1.0 },
];

// Warm architectural uplight / lantern positions (active in Golden Hour & Sandhya Aarti!)
export const SANCTUM_LIGHTS = [
  { x: 0, y: 5.5, z: -12.6, color: 0xffc878, intensity: 28, distance: 16 },
  { x: -7.6, y: 5.1, z: -12.5, color: 0xffbe68, intensity: 18, distance: 12 },
  { x: 7.6, y: 5.1, z: -12.5, color: 0xffbe68, intensity: 18, distance: 12 },
  { x: 0, y: 12.2, z: 3.2, color: 0xffd28a, intensity: 36, distance: 22 }, // inside Rangamandap dome chandelier!
];

export const UPLIGHT_POSITIONS = [
  // Front facade warm wash
  [-8.5, 3.0, 17.8], [8.5, 3.0, 17.8],
  // Rear 3 shikhar uplights
  [-7.6, 9.5, -19.2], [0, 9.8, -19.8], [7.6, 9.5, -19.2],
];

// Garden trees (Royal Palms lining avenue + lush Ashoka/Neem groves around campus)
export const PALM_POSITIONS = [
  [-9.5, 25], [9.5, 25], [-9.5, 31], [9.5, 31], [-9.5, 37], [9.5, 37],
  [-24, 18], [24, 18], [-24, 4], [24, 4], [-24, -12], [24, -12],
];

export const CANOPY_TREE_POSITIONS = [
  [-29, 28, 1.2], [29, 28, 1.1], [-33, 12, 1.35], [33, 12, 1.25],
  [-32, -4, 1.15], [32, -4, 1.3], [-28, -22, 1.25], [28, -22, 1.15],
  [-18, -32, 1.4], [0, -35, 1.2], [18, -32, 1.35],
  [-38, 36, 1.1], [38, 36, 1.2], [-39, -24, 1.3], [39, -24, 1.25],
];

// Garden path brass bollard lamps
export const BOLLARD_POSITIONS = [
  [-5.8, 24], [5.8, 24], [-5.8, 30], [5.8, 30], [-5.8, 36], [5.8, 36], [-5.8, 41], [5.8, 41],
  [-20, 12], [20, 12], [-20, 0], [20, 0], [-20, -14], [20, -14],
];

// Curated camera presets covering every view requested by the user
export const CAMERA_PRESETS = [
  {
    id: 'drone',
    label: 'Drone Aerial',
    hint: 'Campus 3/4 overview',
    position: [44, 30, 48],
    target: [0, 8.5, -2],
    fov: 46,
  },
  {
    id: 'front',
    label: 'Front View',
    hint: 'Main ceremonial approach',
    position: [0, 9.5, 42],
    target: [0, 11.5, -4],
    fov: 45,
  },
  {
    id: 'inside-out',
    label: 'Andar Se Bahar',
    hint: 'Rangamandap looking out',
    position: [0, 4.55, 0.2],
    target: [0, 4.3, 44],
    fov: 58,
  },
  {
    id: 'sanctum',
    label: 'Darshan',
    hint: 'Inside facing Sinhasan',
    position: [0, 4.45, 7.6],
    target: [0, 5.2, -13.5],
    fov: 52,
  },
  {
    id: 'back',
    label: 'Back View',
    hint: 'Rear Garbhagruha & shikhars',
    position: [12, 13, -46],
    target: [0, 12.5, -8],
    fov: 46,
  },
  {
    id: 'side',
    label: 'Side Elevation',
    hint: 'Profile & samaran rhythm',
    position: [44, 12.5, 2],
    target: [0, 10.5, -1],
    fov: 44,
  },
  {
    id: 'gate',
    label: 'Toran Dwar',
    hint: 'Entrance gate framing mandir',
    position: [0, 4.2, 62],
    target: [0, 10.0, 2],
    fov: 48,
  },
  {
    id: 'top',
    label: 'Top Plan',
    hint: 'Aerial architectural plan',
    position: [0, 78, 8],
    target: [0, 0, -2],
    fov: 44,
  },
];
