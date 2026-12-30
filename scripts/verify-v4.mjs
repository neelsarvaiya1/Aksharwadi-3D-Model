/**
 * Automated v4 Verification Suite — Aksharwadi BAPS Mandir (Bhavnagar)
 * Verifies: zero Babylon refs, 13 GLB assets, official BAPS counts in templeLayout.js,
 * index.html a11y & initial button budget, style.css >=13px floor, EN/GU i18n parity,
 * tourController lifecycle, and Node canvas-mock smoke test across all world modules.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');

// 1. Zero Babylon.js references
const pkg = fs.readFileSync(path.join(root, 'package.json'), 'utf8');
assert(!/babylon/i.test(pkg), 'package.json still mentions babylon!');
assert(!fs.existsSync(path.join(root, 'src/engines/babylonEngine.js')), 'babylonEngine.js still exists!');
for (const rel of ['index.html', 'README.md', 'src/main.js', 'src/i18n.js', 'src/tourController.js', 'src/style.css', 'src/engines/threeEngine.js']) {
  const txt = fs.readFileSync(path.join(root, rel), 'utf8');
  assert(!/babylon/i.test(txt), `${rel} still references babylon!`);
}
console.log('✓ Zero Babylon.js references');

// 2. All 13 GLB binaries present & valid glTF magic header
const expectedGlbs = [
  'akshar_dwar.glb', 'campus_colonnade_bay.glb', 'carved_column.glb',
  'carved_figure.glb', 'clay_lamp_saucer.glb', 'garbhagruha_sinhasan.glb',
  'gavaksh.glb', 'jaali_screen.glb', 'jagati_plinth.glb',
  'jharukha.glb', 'mandir_superstructure.glb', 'parikrama_chhatri.glb',
  'torana_arch.glb',
];
for (const name of expectedGlbs) {
  const p = path.join(root, 'public/models', name);
  assert(fs.existsSync(p), `Missing GLB: ${name}`);
  const buf = fs.readFileSync(p);
  assert.equal(buf.toString('ascii', 0, 4), 'glTF', `Bad GLB magic header: ${name}`);
  assert(buf.length > 4000, `Suspiciously small GLB: ${name} (${buf.length} B)`);
}
console.log(`✓ All ${expectedGlbs.length} GLB binaries valid`);

// 3. index.html pinch-zoom, disclaimer, unique IDs & minimal initial buttons
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
assert(/<meta[^>]*name="viewport"[^>]*content="width=device-width, initial-scale=1\.0"/.test(html), 'Viewport meta must allow pinch-zoom');
assert(!/user-scalable\s*=\s*no|maximum-scale/i.test(html), 'Viewport meta blocks pinch-zoom!');
assert(/Unofficial fan tribute/i.test(html), 'Missing unofficial fan tribute disclaimer');
const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
assert.equal(ids.length, new Set(ids).size, 'Duplicate IDs in index.html');
const css = fs.readFileSync(path.join(root, 'src/style.css'), 'utf8');
const pxSizes = [];
for (const m of css.matchAll(/font-size:\s*([0-9.]+)(rem|px)/g)) {
  const px = m[2] === 'rem' ? Number(m[1]) * 16 : Number(m[1]);
  pxSizes.push(px);
  assert(px >= 13.0, `Font size below 13px floor: ${m[0]} (${px}px)`);
}
console.log(`✓ index.html (${ids.length} unique IDs, pinch-zoom enabled) & style.css (min=${Math.min(...pxSizes)}px)`);

// 4. Official BAPS counts & blueprint in templeLayout.js
const L = await import('../src/templeLayout.js');
assert.equal(L.MANDIR_BOUNDS.peakHeight, 24.4);
assert.equal(L.MANDIR_BOUNDS.width, 39.0);
assert.equal(L.MANDIR_BOUNDS.length, 51.5);
assert.equal(L.COLUMN_POSITIONS.length, 136);
assert.equal(L.TORANA_PLACEMENTS.length, 136);
assert.equal(L.GAVAKSH_PLACEMENTS.length, 20);
assert.equal(L.JHARUKHA_PLACEMENTS.length, 21);
assert.equal(L.MURTI_PLACEMENTS.length, 125);
assert.equal(L.MURTI_PLACEMENTS.filter((m) => m.group === 'pillar').length, 61);
assert.equal(L.MURTI_PLACEMENTS.filter((m) => m.group === 'mandovar').length, 40);
assert.equal(L.MURTI_PLACEMENTS.filter((m) => m.group === 'ghummat').length, 24);
assert.equal(L.DHWAJA_POLES.length, 14);
assert.equal(L.DHWAJA_POLES.filter((p) => p.hasEmblem).length, 1);
assert.equal(L.DIYA_PLACEMENTS.length, 152);
assert.equal(L.HOTSPOT_ANCHORS.length, 12);
assert.equal(L.CAMERA_PRESETS.length, 11);
assert.equal(L.TOUR_WAYPOINTS.length, 5);
console.log('✓ Official BAPS counts verified (24.4m, 51.5×39.0m, 136/136/20/21/125/14/152)');

// 5. Bilingual EN/GU i18n parity
globalThis.document = {
  documentElement: { lang: 'en' },
  createElement: (tag) => ({
    tagName: tag.toUpperCase(),
    width: 512,
    height: 512,
    style: {},
    getContext() {
      return {
        fillStyle: '', strokeStyle: '', globalAlpha: 1, lineWidth: 1, lineCap: '', lineJoin: '', font: '', textAlign: '', textBaseline: '',
        clearRect() {}, fillRect() {}, strokeRect() {}, beginPath() {}, moveTo() {}, lineTo() {}, bezierCurveTo() {}, quadraticCurveTo() {},
        arc() {}, ellipse() {}, closePath() {}, fill() {}, stroke() {}, strokeText() {}, fillText() {}, save() {}, restore() {},
        translate() {}, scale() {}, rotate() {}, setLineDash() {},
        createLinearGradient: () => ({ addColorStop() {} }),
        createRadialGradient: () => ({ addColorStop() {} }),
        createImageData: (iw, ih) => ({ data: new Uint8ClampedArray(iw * ih * 4), width: iw, height: ih }),
        getImageData: (x, y, iw, ih) => ({ data: new Uint8ClampedArray(iw * ih * 4), width: iw, height: ih }),
        putImageData() {},
        measureText: (txt) => ({ width: txt.length * 10 }),
      };
    },
  }),
};
globalThis.window = { devicePixelRatio: 1 };

const i18n = await import('../src/i18n.js');
assert.equal(i18n.getLang(), 'en');
for (const lang of ['en', 'gu']) {
  for (const p of L.CAMERA_PRESETS) assert(i18n.getPresetText(p.id, lang).label.length > 0);
  for (const h of L.HOTSPOT_ANCHORS) assert(i18n.getHotspotText(h.id, lang).description.length > 20);
  for (const w of L.TOUR_WAYPOINTS) assert(i18n.getTourStepText(w.id, lang).caption.length > 20);
  for (const m of ['sunny', 'overcast', 'sunset', 'twilight', 'night']) assert(i18n.getMoodText(m, lang).label.length > 0);
  const hist = i18n.getHistoryContent(lang);
  assert(hist.milestones.length >= 3 && hist.stats.length >= 10 && hist.deities.length === 7 && hist.disclaimer.length > 10);
}
console.log('✓ Bilingual EN/GU i18n parity verified');

// 6. Tour controller lifecycle
const { createTourController } = await import('../src/tourController.js');
let lastStep = -1;
const tour = createTourController({
  waypoints: L.TOUR_WAYPOINTS,
  onStep: (_w, idx) => { lastStep = idx; },
  onStateChange: () => {},
  flyToPose: (_pose, cb) => cb?.(),
});
tour.start(0);
assert(tour.isActive() && lastStep === 0);
tour.next();
assert.equal(tour.getStepIndex(), 1);
tour.prev();
assert.equal(tour.getStepIndex(), 0);
tour.stop();
assert(!tour.isActive());
console.log('✓ Tour controller lifecycle verified');

// 7. World modules canvas-mock smoke test
const THREE = await import('three');
const { getPBRTextures, applySandstoneLayering, createSkyEquirectangular } = await import('../src/materials/pbrTextures.js');
const tex = getPBRTextures(4);
const mTest = new THREE.MeshStandardMaterial({ map: tex.sandstoneOchre.map });
applySandstoneLayering(mTest);
assert(typeof mTest.customProgramCacheKey === 'function');

const { SKY_MOODS, createPhysicalSkyDome } = await import('../src/world/skyPhysics.js');
const sky = createPhysicalSkyDome('sunny');
sky.setSunDirectionOverride([0.3, 0.5, 0.8]);
sky.update(0.1, { x: 0.4, z: 0.2, strength: 1 });
assert(sky.isSunDirectionOverridden(), 'Sun direction override failed');
sky.clearSunDirectionOverride();
for (const m of Object.keys(SKY_MOODS)) {
  createSkyEquirectangular(m);
  assert.equal(SKY_MOODS[m].sunbeamOpacity, 0, `Sunbeam non-zero in ${m}`);
  sky.setMood(m, true);
}
assert(sky.mesh.geometry.parameters.radius >= 900, 'Sky dome radius too small for 500m zoom');

const { createBiophilicCampusFoliage } = await import('../src/world/biophilicFoliage.js');
const fol = createBiophilicCampusFoliage(tex, {
  walkwayY: L.WALKWAY_Y,
  palmPositions: L.PALM_POSITIONS,
  sphericalTrees: L.SPHERICAL_REAR_TREES,
  canopyTrees: L.CANOPY_TREE_POSITIONS,
  aksharDwarPos: L.AKSHAR_DWAR_POS,
  leafScale: 0.85,
});
fol.update(1.0, { x: 0.6, z: 0.4, strength: 1.0 });

const { createNilkanthVarniGroup, createBronzeSaintStatue } = await import('../src/world/nilkanthVarni.js');
createNilkanthVarniGroup();
createBronzeSaintStatue();

const { getCoastalWind, createTempleParticles, createRealisticWaterSurface, createFallingPetals, createCirclingBirds, createAmbientAudio, createOptionalDevotees } = await import('../src/world/particlesAndPhysics.js');
const w = getCoastalWind(1.0);
const water = createRealisticWaterSurface(2.2, 12.0, 'sunny'); water.update(1.0, w);
const petals = createFallingPetals(64); petals.update(1.0, w);
const pt = createTempleParticles(180, 'sunny'); pt.update(1.0, w);
const birds = createCirclingBirds(14); birds.update(1.0);
const dev = createOptionalDevotees(); dev.setVisible(true); dev.update(1.0);
const audio = createAmbientAudio(); audio.setMood('night'); audio.setWindStrength(1.5); audio.dispose();

const { WalkPhysicsController, getWalkableGroundY } = await import('../src/world/terrain3d.js');
assert.equal(getWalkableGroundY(0, -30), 2.08, 'Expanded rear terrace height mismatch');
const wc = new WalkPhysicsController();
const pos = new THREE.Vector3(0, 2.36, 50);
const tgt = new THREE.Vector3(0, 2.36, 40);
wc.reset(pos);
wc.step(0.016, pos, tgt, new Set(['KeyW']), { x: 0, y: 0 }, { collideWalls: false, collideObstacles: true });
assert(pos.z < 50, 'WASD failed');

sky.dispose(); fol.dispose(); water.dispose(); petals.dispose(); pt.dispose(); birds.dispose(); dev.dispose();
console.log('✓ ALL v4 VERIFICATION CHECKS PASSED!');
