/**
 * Aksharwadi BAPS Mandir (Bhavnagar) v4 — Official-Scale Flagship Three.js Engine
 * 100% Three.js matching verified BAPS 2006 Vicharan specs:
 *   - Peak height ~24.4 m (80 ft), footprint 51.5 × 39.0 m (169 × 128 ft)
 *   - 5 Shikhars, 12 Domes (1 main + 6 large + 5 small), 136 Carved Pillars, 136 Torana Arches
 *   - 20 Gavaksh windows, 21 Jharukha balconies, 125 Sculta-3D relief figures (61 + 40 + 24)
 *   - 14 Swallow-tailed 5-stripe (3 red, 2 white) BAPS Dhwaja flags (emblem on Mula-Shikhar only)
 *   - 152 GPU-instanced terracotta clay diyas + bloom-safe flickering teardrop flames (Aarti Night)
 *   - Procedural Web Audio aarti ambience (bells + shankh + manjra + coastal breeze)
 *   - Unlimited free-roam walkthrough & zoom (0.15 m – 500 m, Ghost/Free-Fly toggle, Q/E fly, double-tap focus)
 *   - Tap-to-learn 3D-to-2D projected hotspot anchors & smooth Guided Darshan Tour camera flights
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

import {
  getPBRTextures,
  createSkyEquirectangular,
  ensureBoxProjectedUVs,
  applySandstoneLayering,
} from '../materials/pbrTextures.js';
import { createBiophilicCampusFoliage } from '../world/biophilicFoliage.js';
import {
  createNilkanthVarniGroup,
  createBronzeSaintStatue,
} from '../world/nilkanthVarni.js';
import {
  createAksharDwarPlaque,
  createBapsCornerSignboard,
} from '../world/signage.js';
import {
  createSurroundingTerrain,
  getWalkableGroundY,
  WalkPhysicsController,
} from '../world/terrain3d.js';
import {
  SKY_MOODS,
  createPhysicalSkyDome,
} from '../world/skyPhysics.js';
import {
  getCoastalWind,
  createTempleParticles,
  createRealisticWaterSurface,
  createFallingPetals,
  createCirclingBirds,
  createAmbientAudio,
  createOptionalDevotees,
} from '../world/particlesAndPhysics.js';
import {
  WALKWAY_Y,
  DECK_Y,
  SOFFIT_Y,
  REAR_SHIFT_Z,
  MANDIR_BOUNDS,
  COMPOUND_BOUNDS,
  AKSHAR_DWAR_POS,
  NILKANTH_VARNI_POS,
  COLUMN_POSITIONS,
  TORANA_PLACEMENTS,
  GAVAKSH_PLACEMENTS,
  JHARUKHA_PLACEMENTS,
  MURTI_PLACEMENTS,
  JAALI_PLACEMENTS,
  COLONNADE_BAY_PLACEMENTS,
  CHHATRI_POSITIONS,
  DHWAJA_POLES,
  DIYA_PLACEMENTS,
  SAINT_STATUE_POSITIONS,
  SANCTUM_LIGHTS,
  UPLIGHT_POSITIONS,
  PALM_POSITIONS,
  SPHERICAL_REAR_TREES,
  CANOPY_TREE_POSITIONS,
  BOLLARD_POSITIONS,
  CAMERA_PRESETS,
  HOTSPOT_ANCHORS,
} from '../templeLayout.js';

/**
 * Builds a V-notched swallow-tail BAPS dhwaja pennant geometry anchored at hoist edge x = 0.
 * Fly extends along +X to `width`, height centered around y = 0 (`-height/2 .. +height/2`).
 */
function createSwallowTailFlagGeometry(width = 2.6, height = 1.05, segX = 24, segY = 8) {
  const positions = [];
  const uvs = [];
  const indices = [];
  const notchDepth = width * 0.34;

  for (let iy = 0; iy <= segY; iy++) {
    const v = iy / segY; // 0 bottom .. 1 top
    const distFromCenter = Math.abs(v - 0.5) * 2.0; // 0 at center notch .. 1 at top/bottom tips
    // Slight graceful taper toward tips plus V-notch swallow-tail cutout along fly edge
    const xMax = width - notchDepth * (1.0 - distFromCenter);
    const yHalf = (height * 0.5) * (1.0 - 0.08 * (1.0 - distFromCenter));
    const y = (v - 0.5) * 2.0 * yHalf;

    for (let ix = 0; ix <= segX; ix++) {
      const u = ix / segX;
      const x = u * xMax;
      // Gently taper vertical span from hoist (1.0) to fly tip (0.86)
      const yTaper = y * (1.0 - 0.14 * u);
      positions.push(x, yTaper, 0);
      uvs.push(u, v);
    }
  }

  const stride = segX + 1;
  for (let iy = 0; iy < segY; iy++) {
    for (let ix = 0; ix < segX; ix++) {
      const a = iy * stride + ix;
      const b = a + 1;
      const c = (iy + 1) * stride + ix;
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export class ThreeTempleEngine {
  constructor(container, gpuInfo, governor) {
    this.container = container;
    this.gpuInfo = gpuInfo;
    this.governor = governor;

    this.disposed = false;
    this.mood = 'sunny';
    this.currentPresetId = 'drone';
    this.autoOrbit = false;
    this.ghostMode = false;
    this.hotspotsVisible = false;
    this.clock = new THREE.Clock();
    this.elapsed = 0;

    // Live simulation controls
    this.windMultiplier = 1.0;
    this.sunElevationOverride = null;

    // External UI hook (pauses/stops Guided Tour when user grabs camera)
    this.onUserControlStart = null;

    // Animated world refs
    this.flagUniforms = [];
    this.flickerLights = [];
    this.bollardGlows = [];
    this.uplights = [];
    this.diyaGlowLights = [];
    this.diyaFlameUniforms = null;
    this.waterSurfaces = [];
    this.hangingBells = [];
    this.foliage = null;
    this.fallingPetals = null;
    this.ledStripMat = null;
    this.skyDome = null;
    this.particles = null;
    this.birds = null;
    this.devotees = null;
    this.audio = createAmbientAudio();

    // Free-roam controls & Physics
    this.camAnim = null;
    this.keys = new Set();
    this.touchMoveVec = { x: 0, y: 0 };
    this.walkPhysics = new WalkPhysicsController();
    this.raycaster = new THREE.Raycaster();
    this.pickableMeshes = [];
    this._lastTapTime = 0;
    this._lastTapPos = { x: 0, y: 0 };
    this._pointerDownPos = { x: 0, y: 0 };
    this._projVec = new THREE.Vector3();
    this._wasElevated = false;
    this._archStats = {
      peakHeightM: MANDIR_BOUNDS.peakHeight,
      lengthM: MANDIR_BOUNDS.length,
      widthM: MANDIR_BOUNDS.width,
      shikhars: 5,
      domes: 12,
      pillars: 0,
      toranas: 0,
      gavakshs: 0,
      jharukhas: 0,
      murtis: 0,
      murtisPillar: 0,
      murtisMandovar: 0,
      murtisGhummat: 0,
      dhwajas: 0,
      diyas: 0,
    };

    // WebGL2 Renderer
    const preset = this.governor.preset;
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      stencil: false,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, preset.dprCap));
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.needsUpdate = true;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0xd4e5f4, 0.0019);

    // Wide clip range for 0.15 m macro inspection up to 500 m sky aerials
    this.camera = new THREE.PerspectiveCamera(
      46,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.05,
      1600
    );
    const p0 = CAMERA_PRESETS[0];
    this.camera.position.set(...p0.position);

    // Unrestricted Free-Roam OrbitControls
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(...p0.target);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.enablePan = true;
    this.controls.screenSpacePanning = true;
    this.controls.panSpeed = 1.2;
    this.controls.zoomSpeed = 1.3;
    this.controls.minDistance = 0.15;
    this.controls.maxDistance = 500;
    this.controls.maxPolarAngle = Math.PI;
    this.controls.addEventListener('start', () => {
      if (this.camAnim) {
        const cb = this.camAnim.onCancel;
        this.camAnim = null;
        cb?.();
      }
      this.autoOrbit = false;
      this.onUserControlStart?.();
    });
    this.controls.update();

    // Subtle crisp post-processing (high threshold so clay diyas stay warm without washout!)
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(container.clientWidth, container.clientHeight),
      0.06,
      0.38,
      0.94
    );
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());

    // PMREM IBL Generator
    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    this.pmrem.compileEquirectangularShader();
    this.envTarget = null;

    // 1024px Rock & Facade PBR Suite
    this.textures = getPBRTextures(Math.min(preset.anisotropy, this.renderer.capabilities.getMaxAnisotropy()));
    this.materials = this._createMaterials();

    // Physical Sky Dome (r=950, centered on camera every frame) + 3D Saurashtra Terrain
    this.skyDome = createPhysicalSkyDome('sunny');
    this.scene.add(this.skyDome.mesh);
    const terrain = createSurroundingTerrain();
    this.scene.add(terrain);
    this.pickableMeshes.push(terrain);

    this._setupLights();

    // Input, blur cleanup & Double-Tap Raycast Focus listeners
    this._onResize = () => this.resize();
    this._onKeyDown = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      this.keys.add(e.code);
    };
    this._onKeyUp = (e) => this.keys.delete(e.code);
    this._onBlur = () => this.keys.clear();
    this._onDblClick = (e) => this._focusAtScreenPoint(e.clientX, e.clientY);
    this._onPointerDown = (e) => {
      this._pointerDownPos.x = e.clientX;
      this._pointerDownPos.y = e.clientY;
    };
    this._onPointerUp = (e) => {
      if (e.pointerType !== 'touch') return;
      const moveDist = Math.hypot(e.clientX - this._pointerDownPos.x, e.clientY - this._pointerDownPos.y);
      if (moveDist > 12) return;
      const now = performance.now();
      const tapDist = Math.hypot(e.clientX - this._lastTapPos.x, e.clientY - this._lastTapPos.y);
      if (now - this._lastTapTime < 340 && tapDist < 36) {
        this._focusAtScreenPoint(e.clientX, e.clientY);
        this._lastTapTime = 0;
      } else {
        this._lastTapTime = now;
        this._lastTapPos.x = e.clientX;
        this._lastTapPos.y = e.clientY;
      }
    };

    window.addEventListener('resize', this._onResize);
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);
    this.renderer.domElement.addEventListener('dblclick', this._onDblClick);
    this.renderer.domElement.addEventListener('pointerdown', this._onPointerDown);
    this.renderer.domElement.addEventListener('pointerup', this._onPointerUp);
  }

  _focusAtScreenPoint(clientX, clientY) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );
    this.raycaster.setFromCamera(ndc, this.camera);
    const hits = this.raycaster.intersectObjects(this.pickableMeshes, true);
    if (!hits.length) return;
    const hitPt = hits[0].point.clone();
    const curDist = this.camera.position.distanceTo(hitPt);
    const desiredDist = THREE.MathUtils.clamp(curDist * 0.50, 0.35, 120.0);
    const dir = this.camera.position.clone().sub(hitPt).normalize();
    const toPos = hitPt.clone().addScaledVector(dir, desiredDist);
    if (!this.ghostMode) {
      const floorY = getWalkableGroundY(toPos.x, toPos.z) + 0.35;
      if (toPos.y < floorY) toPos.y = floorY;
    }

    this.autoOrbit = false;
    this.onUserControlStart?.();
    this.camAnim = {
      t: 0,
      dur: 0.72,
      fromPos: this.camera.position.clone(),
      toPos,
      fromTarget: this.controls.target.clone(),
      toTarget: hitPt,
      fromFov: this.camera.fov,
      toFov: this.camera.fov,
      onDone: null,
      onCancel: null,
    };
  }

  _createMaterials() {
    const t = this.textures;

    const sandstoneOchre = new THREE.MeshStandardMaterial({
      color: 0xfbf2eb,
      map: t.sandstoneOchre.map,
      normalMap: t.sandstoneOchre.normalMap,
      normalScale: new THREE.Vector2(1.25, 1.25),
      bumpMap: t.sandstoneOchre.bumpMap,
      bumpScale: 0.045,
      roughnessMap: t.sandstoneOchre.roughnessMap,
      roughness: 0.72,
      metalness: 0.02,
    });
    applySandstoneLayering(sandstoneOchre);

    const sandstonePink = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: t.sandstonePink.map,
      normalMap: t.sandstonePink.normalMap,
      normalScale: new THREE.Vector2(1.18, 1.18),
      bumpMap: t.sandstonePink.bumpMap,
      bumpScale: 0.04,
      roughnessMap: t.sandstonePink.roughnessMap,
      roughness: 0.74,
      metalness: 0.02,
    });
    applySandstoneLayering(sandstonePink);

    const sandstoneDark = new THREE.MeshStandardMaterial({
      color: 0xf5e9df,
      map: t.sandstoneDark.map,
      normalMap: t.sandstoneDark.normalMap,
      normalScale: new THREE.Vector2(1.3, 1.3),
      bumpMap: t.sandstoneDark.bumpMap,
      bumpScale: 0.05,
      roughnessMap: t.sandstoneDark.roughnessMap,
      roughness: 0.78,
      metalness: 0.02,
    });
    applySandstoneLayering(sandstoneDark);

    const sandstoneWarm = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: t.sandstoneWarm.map,
      normalMap: t.sandstoneWarm.normalMap,
      normalScale: new THREE.Vector2(1.1, 1.1),
      bumpMap: t.sandstoneWarm.bumpMap,
      bumpScale: 0.036,
      roughnessMap: t.sandstoneWarm.roughnessMap,
      roughness: 0.66,
      metalness: 0.02,
    });
    applySandstoneLayering(sandstoneWarm);

    return {
      sandstoneOchre,
      sandstonePink,
      sandstoneDark,
      sandstoneWarm,
      clayTerracotta: new THREE.MeshStandardMaterial({
        color: 0xa44c2b,
        roughness: 0.86,
        metalness: 0.0,
      }),
      lampOil: new THREE.MeshStandardMaterial({
        color: 0x241406,
        roughness: 0.14,
        metalness: 0.10,
      }),
      darkCavity: new THREE.MeshStandardMaterial({
        color: 0x2d1d16,
        roughness: 0.92,
        metalness: 0.0,
      }),
      marble: new THREE.MeshPhysicalMaterial({
        color: 0xfffdf8,
        map: t.marble.map,
        normalMap: t.marble.normalMap,
        normalScale: new THREE.Vector2(0.32, 0.32),
        bumpMap: t.marble.bumpMap,
        bumpScale: 0.012,
        roughnessMap: t.marble.roughnessMap,
        roughness: 0.22,
        metalness: 0.02,
        clearcoat: 0.55,
        clearcoatRoughness: 0.16,
      }),
      terraceWhite: new THREE.MeshStandardMaterial({
        color: 0xf4f0e8,
        map: t.marble.map,
        roughness: 0.52,
        metalness: 0.02,
      }),
      darkRunner: new THREE.MeshStandardMaterial({
        color: 0x3b3533,
        roughness: 0.26,
        metalness: 0.08,
      }),
      steel: new THREE.MeshStandardMaterial({
        color: 0xd8dde2,
        metalness: 0.92,
        roughness: 0.18,
      }),
      gold: new THREE.MeshPhysicalMaterial({
        color: 0xf0c454,
        map: t.brushedGold?.map || null,
        normalMap: t.brushedGold?.normalMap || null,
        normalScale: new THREE.Vector2(0.45, 0.45),
        roughnessMap: t.brushedGold?.roughnessMap || null,
        metalness: 0.96,
        roughness: 0.20,
        clearcoat: 0.28,
        clearcoatRoughness: 0.18,
        emissive: 0x000000,
        emissiveIntensity: 0.0,
      }),
      bronze: new THREE.MeshStandardMaterial({
        color: 0xb67e36,
        metalness: 0.88,
        roughness: 0.28,
      }),
      darkStone: new THREE.MeshStandardMaterial({
        color: 0x45413e,
        bumpMap: t.sandstoneDark.bumpMap,
        bumpScale: 0.02,
        roughness: 0.72,
        metalness: 0.04,
      }),
      prabha: new THREE.MeshStandardMaterial({
        color: 0xe6b450,
        metalness: 0.90,
        roughness: 0.24,
        emissive: 0x553608,
        emissiveIntensity: 0.12,
      }),
      walkway: new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: (t.walkwayPattern || t.pavers).map,
        normalMap: (t.walkwayPattern || t.pavers).normalMap,
        normalScale: new THREE.Vector2(0.68, 0.68),
        bumpMap: (t.walkwayPattern || t.pavers).bumpMap,
        bumpScale: 0.025,
        roughnessMap: (t.walkwayPattern || t.pavers).roughnessMap,
        roughness: 0.66,
      }),
      diamondMosaic: new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: (t.diamondMosaic || t.pavers).map,
        normalMap: (t.diamondMosaic || t.pavers).normalMap,
        normalScale: new THREE.Vector2(0.55, 0.55),
        bumpMap: (t.diamondMosaic || t.pavers).bumpMap,
        bumpScale: 0.02,
        roughnessMap: (t.diamondMosaic || t.pavers).roughnessMap,
        roughness: 0.54,
      }),
      interlockPaver: new THREE.MeshStandardMaterial({
        color: 0xd4d2ce,
        map: (t.interlockPaver || t.pavers).map,
        normalMap: (t.interlockPaver || t.pavers).normalMap,
        normalScale: new THREE.Vector2(0.65, 0.65),
        bumpMap: (t.interlockPaver || t.pavers).bumpMap,
        bumpScale: 0.025,
        roughnessMap: (t.interlockPaver || t.pavers).roughnessMap,
        roughness: 0.80,
      }),
      lawn: new THREE.MeshStandardMaterial({
        map: t.lawn.map,
        normalMap: t.lawn.normalMap,
        bumpMap: t.lawn.bumpMap,
        bumpScale: 0.03,
        roughness: 0.92,
      }),
    };
  }

  _upgradeMeshMaterial(mesh, defaultUvScale = 0.26, forceTerra = false) {
    ensureBoxProjectedUVs(mesh.geometry, defaultUvScale);
    const name = (mesh.material?.name || mesh.name || '').toLowerCase();

    let baseMat;
    if (forceTerra) {
      baseMat = /dark/.test(name) ? this.materials.sandstoneDark : this.materials.sandstonePink;
    } else if (/lamp_oil|oil_dark/.test(name)) {
      baseMat = this.materials.lampOil;
    } else if (/clay_terracotta|terracotta/.test(name)) {
      baseMat = this.materials.clayTerracotta;
    } else if (/cavity|aperture|recess/.test(name)) {
      baseMat = this.materials.darkCavity;
    } else if (/gold|kalash|diya_stand|brass_diya/.test(name)) {
      baseMat = this.materials.gold;
    } else if (/prabha|saffron_glow/.test(name)) {
      baseMat = this.materials.prabha;
    } else if (/bell|brass|bronze/.test(name)) {
      baseMat = this.materials.bronze;
    } else if (/steel/.test(name)) {
      baseMat = this.materials.steel;
    } else if (/dark_runner/.test(name)) {
      baseMat = this.materials.darkRunner;
    } else if (/lawn/.test(name)) {
      baseMat = this.materials.lawn;
    } else if (/terrace_white/.test(name)) {
      baseMat = this.materials.terraceWhite;
    } else if (/marble|murti_ivory/.test(name)) {
      baseMat = this.materials.marble;
    } else if (/dark/.test(name)) {
      baseMat = this.materials.sandstoneDark;
    } else if (/warm|trim/.test(name)) {
      baseMat = this.materials.sandstoneWarm;
    } else if (/terra/.test(name)) {
      baseMat = this.materials.sandstonePink;
    } else {
      baseMat = this.materials.sandstoneOchre;
    }

    if (mesh.geometry?.attributes?.color) {
      if (!baseMat.userData._aoVariant) {
        const aoMat = baseMat.clone();
        aoMat.vertexColors = true;
        if (baseMat.userData.__aksharSandstoneLayered) {
          applySandstoneLayering(aoMat);
        }
        baseMat.userData._aoVariant = aoMat;
      }
      mesh.material = baseMat.userData._aoVariant;
    } else {
      mesh.material = baseMat;
    }
    mesh.castShadow = !/clay_terracotta|lamp_oil/.test(name);
    mesh.receiveShadow = true;
  }

  _setupLights() {
    this.hemiLight = new THREE.HemisphereLight(0x8cc2f2, 0xa6896d, 0.95);
    this.scene.add(this.hemiLight);

    // Tight architectural key light covering full 51.5 × 39.0 m v4 mandir + front forecourt
    this.sunLight = new THREE.DirectionalLight(0xfff4df, 3.05);
    this.sunLight.position.set(44, 68, 52);
    this.sunLight.castShadow = true;
    const sSize = Math.min(2048, this.governor.preset.shadowSize);
    this.sunLight.shadow.mapSize.set(sSize, sSize);
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 250;
    const d = 80;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.00035;
    this.sunLight.shadow.normalBias = 0.04;
    this.scene.add(this.sunLight);

    this.fillLight = new THREE.DirectionalLight(0x9ac4f0, 0.58);
    this.fillLight.position.set(-48, 28, -50);
    this.scene.add(this.fillLight);

    for (const cfg of SANCTUM_LIGHTS) {
      const pt = new THREE.PointLight(cfg.color, cfg.intensity * 0.25, cfg.distance, 1.8);
      pt.position.set(cfg.x, cfg.y, cfg.z);
      pt.userData.baseIntensity = cfg.intensity;
      this.scene.add(pt);
      this.flickerLights.push(pt);
    }

    for (const [x, y, z] of UPLIGHT_POSITIONS) {
      const ul = new THREE.PointLight(0xffaa4d, 0, 26, 1.6);
      ul.position.set(x, y, z);
      this.scene.add(ul);
      this.uplights.push(ul);
    }

    // Soft localized warm amber pools along steps, Nilkanth Varni & Akshar Dwar for Aarti Night
    const diyaPoolAnchors = [
      [0, 1.8, 21.8, 12],
      [-5.2, 1.5, 22.0, 9],
      [5.2, 1.5, 22.0, 9],
      [0, 2.2, 30.0, 14],
      [0, 2.2, 59.5, 13],
      [0, 1.8, -33.5, 12],
    ];
    for (const [x, y, z, dist] of diyaPoolAnchors) {
      const dl = new THREE.PointLight(0xff9d3a, 0, dist, 1.9);
      dl.position.set(x, y, z);
      this.scene.add(dl);
      this.diyaGlowLights.push(dl);
    }
  }

  async load(onProgress) {
    const loader = new GLTFLoader();
    const files = [
      'jagati_plinth',
      'carved_column',
      'jaali_screen',
      'torana_arch',
      'mandir_superstructure',
      'garbhagruha_sinhasan',
      'akshar_dwar',
      'parikrama_chhatri',
      'campus_colonnade_bay',
      'carved_figure',
      'gavaksh',
      'jharukha',
      'clay_lamp_saucer',
    ];

    let loadedCount = 0;
    const assets = {};
    await Promise.all(
      files.map(async (name) => {
        const gltf = await loader.loadAsync(`${import.meta.env.BASE_URL}models/${name}.glb`);
        assets[name] = gltf.scene;
        loadedCount++;
        onProgress?.(loadedCount / files.length, `Loaded ${name.replace(/_/g, ' ')}`);
      })
    );

    const templeRoot = new THREE.Group();
    templeRoot.name = 'aksharwadi_mandir_v4';
    this.scene.add(templeRoot);

    // 1. Static hero Sculta-3D v4 Mandir modules (24.4 m peak, 51.5 × 39.0 m, 5 shikhars, 12 domes)
    for (const key of ['jagati_plinth', 'mandir_superstructure', 'garbhagruha_sinhasan']) {
      const root = assets[key];
      const uvScale = key === 'jagati_plinth' ? 0.16 : 0.26;
      root.traverse((obj) => {
        if (obj.isMesh) {
          this._upgradeMeshMaterial(obj, uvScale);
          if (key === 'garbhagruha_sinhasan' && /ghanta|bell/i.test(obj.name)) {
            this.hangingBells.push(obj);
          }
        }
      });
      templeRoot.add(root);
      this.pickableMeshes.push(root);
    }

    // 2. Exact GPU-Instanced BAPS Counts:
    //    136 Carved Pillars + 136 Torana Arches + 20 Gavakshs + 21 Jharukhas + 125 Murtis (61+40+24)!
    this._addInstancedProto(
      assets.carved_column,
      COLUMN_POSITIONS.map(([cx, cz]) => ({ x: cx, y: DECK_Y, z: cz, rotY: 0, sx: 1 })),
      0.48,
      'colonnade_136_pillars',
      templeRoot
    );
    this._addInstancedProto(
      assets.torana_arch,
      TORANA_PLACEMENTS.map((p) => ({
        x: p.x,
        y: p.y ?? SOFFIT_Y,
        z: p.z,
        rotY: p.rotY || 0,
        sx: p.sx || 1,
        sz: p.sz || 1,
      })),
      0.52,
      'toranas_136_arches',
      templeRoot
    );
    this._addInstancedProto(
      assets.gavaksh,
      GAVAKSH_PLACEMENTS.map((p) => ({
        x: p.x,
        y: p.y,
        z: p.z,
        rotY: p.rotY || 0,
        scale: p.scale || 1,
      })),
      0.65,
      'gavaksh_20_windows',
      templeRoot
    );
    this._addInstancedProto(
      assets.jharukha,
      JHARUKHA_PLACEMENTS.map((p) => ({
        x: p.x,
        y: p.y,
        z: p.z,
        rotY: p.rotY || 0,
        scale: p.scale || 1,
      })),
      0.60,
      'jharukha_21_balconies',
      templeRoot
    );
    this._addInstancedProto(
      assets.carved_figure,
      MURTI_PLACEMENTS.map((p) => ({
        x: p.x,
        y: p.y,
        z: p.z,
        rotY: p.rotY || 0,
        rotX: p.rotX || 0,
        scale: p.scale || 1,
      })),
      0.72,
      'murtis_125_reliefs',
      templeRoot
    );
    this._addInstancedProto(
      assets.jaali_screen,
      JAALI_PLACEMENTS.map((p) => ({ x: p.x, y: p.y ?? DECK_Y, z: p.z, rotY: p.rotY || 0, sx: p.sx || 1 })),
      0.62,
      'rear_balustrade_instanced',
      templeRoot
    );

    // Track exact runtime architectural stats
    this._archStats.pillars = COLUMN_POSITIONS.length;
    this._archStats.toranas = TORANA_PLACEMENTS.length;
    this._archStats.gavakshs = GAVAKSH_PLACEMENTS.length;
    this._archStats.jharukhas = JHARUKHA_PLACEMENTS.length;
    this._archStats.murtis = MURTI_PLACEMENTS.length;
    this._archStats.murtisPillar = MURTI_PLACEMENTS.filter((m) => m.group === 'pillar').length;
    this._archStats.murtisMandovar = MURTI_PLACEMENTS.filter((m) => m.group === 'mandovar').length;
    this._archStats.murtisGhummat = MURTI_PLACEMENTS.filter((m) => m.group === 'ghummat').length;

    // 3. Tasteful Twilight/Night Pink-Magenta LED Cornice wrapping v4 Mandir roofline
    this._addMagentaLedCornice(templeRoot);

    // 4. Free-Standing Triple-Arched AKSHAR DWAR + Suspended "अक्षर द्वार" Plaque
    const aksharDwar = assets.akshar_dwar;
    aksharDwar.traverse((obj) => {
      if (obj.isMesh) this._upgradeMeshMaterial(obj, 0.28);
    });
    aksharDwar.position.set(...AKSHAR_DWAR_POS);
    this.scene.add(aksharDwar);
    this.pickableMeshes.push(aksharDwar);

    const plaque = createAksharDwarPlaque();
    plaque.position.set(AKSHAR_DWAR_POS[0], WALKWAY_Y + 4.95, AKSHAR_DWAR_POS[2]);
    this.scene.add(plaque);

    // 5. Golden Nilkanth Varni Murti + 4 Bronze Saint Statues
    const nilkanth = createNilkanthVarniGroup(this.materials.gold, this.materials.darkStone);
    nilkanth.position.set(...NILKANTH_VARNI_POS);
    this.scene.add(nilkanth);
    this.pickableMeshes.push(nilkanth);

    for (const [sx, sy, sz, rotY] of SAINT_STATUE_POSITIONS) {
      const st = createBronzeSaintStatue(this.materials.bronze, this.materials.darkStone);
      st.position.set(sx, sy, sz);
      st.rotation.y = rotY;
      this.scene.add(st);
      this.pickableMeshes.push(st);
    }

    // 6. Curved White Gujarati BAPS Corner Signboard in Parking Court
    const sign = createBapsCornerSignboard();
    sign.position.set(27.5, 0.0, 68.5);
    sign.rotation.y = -0.36;
    this.scene.add(sign);

    // 7. 14 Swallow-Tailed 5-Stripe Red/White BAPS Dhwaja Flags + 9 Secondary Brass Masts
    this._addSwallowTailDhwajaFlags();
    this._archStats.dhwajas = DHWAJA_POLES.length;

    // 8. 152 GPU-Instanced Terracotta Clay Diyas + Flickering Bloom-Safe Teardrop Flames
    this._addClayDiyas(assets.clay_lamp_saucer);
    this._archStats.diyas = DIYA_PLACEMENTS.length;

    // 9. Campus Grounds (rear shifted -12m!), Arched Colonnades, Chhatris, Scooters & Bhavnagar Skyline
    this._buildFullCampus(assets.parikrama_chhatri, assets.campus_colonnade_bay);

    // 10. GPU-Instanced Biophilic Foliage, Feathered Palms, Potted Nursery Palms, Parterres & Benches
    const leafScale = this.governor.preset.id === 'eco' ? 0.45 : this.governor.preset.id === 'balanced' ? 0.65 : this.governor.preset.id === 'high' ? 0.88 : 1.0;
    this.foliage = createBiophilicCampusFoliage(this.textures, {
      walkwayY: WALKWAY_Y,
      palmPositions: PALM_POSITIONS,
      sphericalTrees: SPHERICAL_REAR_TREES,
      canopyTrees: CANOPY_TREE_POSITIONS,
      aksharDwarPos: AKSHAR_DWAR_POS,
      leafScale,
    });
    this.scene.add(this.foliage.group);

    // 11. Subtle Interior Particles, Tumbling Blossom Petals, Birds & Optional Devotees
    this.particles = createTempleParticles(Math.max(100, Math.floor(this.governor.preset.dustCount * 0.9)), this.mood);
    this.scene.add(this.particles.group);

    this.fallingPetals = createFallingPetals(leafScale < 0.8 ? 42 : 72);
    this.scene.add(this.fallingPetals.group);

    this.birds = createCirclingBirds(14);
    this.scene.add(this.birds.group);

    this.devotees = createOptionalDevotees();
    this.scene.add(this.devotees.group);

    // Apply initial crisp Sunny mood & bake shadows once
    this.setMood(this.mood);
    this.renderer.shadowMap.needsUpdate = true;
    onProgress?.(1, 'Ready');
  }

  _addInstancedProto(protoRoot, transforms, uvScale, groupName, parent, forceTerra = false) {
    protoRoot.updateMatrixWorld(true);
    const meshes = [];
    protoRoot.traverse((obj) => {
      if (obj.isMesh) {
        this._upgradeMeshMaterial(obj, uvScale, forceTerra);
        meshes.push(obj);
      }
    });
    const grp = new THREE.Group();
    grp.name = groupName;
    const dummy = new THREE.Object3D();
    const mat = new THREE.Matrix4();
    for (const src of meshes) {
      const inst = new THREE.InstancedMesh(src.geometry, src.material, transforms.length);
      inst.name = `${groupName}_${src.name || 'part'}`;
      inst.castShadow = src.castShadow;
      inst.receiveShadow = src.receiveShadow;
      for (let i = 0; i < transforms.length; i++) {
        const t = transforms[i];
        dummy.position.set(t.x, t.y, t.z);
        dummy.rotation.set(t.rotX || 0, t.rotY || 0, 0);
        const s = t.scale ?? 1;
        dummy.scale.set(t.sx ?? s, s, t.sz ?? s);
        dummy.updateMatrix();
        mat.multiplyMatrices(dummy.matrix, src.matrixWorld);
        inst.setMatrixAt(i, mat);
      }
      inst.instanceMatrix.needsUpdate = true;
      grp.add(inst);
      this.pickableMeshes.push(inst);
    }
    parent.add(grp);
  }

  _addMagentaLedCornice(parent) {
    this.ledStripMat = new THREE.MeshStandardMaterial({
      color: 0xff62c8,
      emissive: 0xff3ab8,
      emissiveIntensity: 0.0,
      roughness: 0.2,
    });
    // Wraps exact v4 roof deck edge (X: ±19.05, Z: -32.15..+15.45)
    const minX = -19.05;
    const maxX = 19.05;
    const minZ = MANDIR_BOUNDS.minZ + 0.35; // -32.15
    const maxZ = 15.45;
    const w = maxX - minX;
    const d = maxZ - minZ;
    const cz = (minZ + maxZ) * 0.5;
    const y = 8.22;
    const edges = [
      [0, y, maxZ, w, 0.14, 0.16],
      [0, y, minZ, w, 0.14, 0.16],
      [minX, y, cz, 0.16, 0.14, d],
      [maxX, y, cz, 0.16, 0.14, d],
    ];
    for (const [x, py, z, bw, bh, bd] of edges) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), this.ledStripMat);
      bar.position.set(x, py, z);
      parent.add(bar);
    }
  }

  _addSwallowTailDhwajaFlags() {
    const flagGeo = createSwallowTailFlagGeometry(2.65, 1.05, 24, 8);
    const mastGeo = new THREE.CylinderGeometry(0.032, 0.042, 1.0, 8);
    const mastMat = new THREE.MeshStandardMaterial({
      color: 0xc89a42,
      metalness: 0.90,
      roughness: 0.26,
    });
    const tBarGeo = new THREE.BoxGeometry(0.46, 0.04, 0.04);

    for (const pole of DHWAJA_POLES) {
      // Attach slim brass mast + T-bar finial on the 9 secondary poles that have bakedMast: false
      if (pole.bakedMast === false && typeof pole.baseY === 'number' && typeof pole.poleTopY === 'number') {
        const h = Math.max(0.6, pole.poleTopY - pole.baseY);
        const mast = new THREE.Mesh(mastGeo, mastMat);
        mast.scale.set(1, h, 1);
        mast.position.set(pole.x, pole.baseY + h * 0.5, pole.z);
        this.scene.add(mast);

        const bar = new THREE.Mesh(tBarGeo, mastMat);
        bar.position.set(pole.x, pole.poleTopY, pole.z);
        this.scene.add(bar);
      }

      const uTime = { value: 0 };
      const uWind = { value: 1.0 };
      const uPhase = { value: Math.random() * 12 };
      const uHasEmblem = { value: pole.hasEmblem ? 1.0 : 0.0 };

      const mat = new THREE.ShaderMaterial({
        side: THREE.DoubleSide,
        uniforms: { uTime, uWind, uPhase, uHasEmblem },
        vertexShader: `
          uniform float uTime;
          uniform float uWind;
          uniform float uPhase;
          varying vec2 vUv;
          varying float vWave;
          void main() {
            vUv = uv;
            vec3 p = position;
            float env = smoothstep(0.0, 0.9, vUv.x);
            float w = clamp(uWind, 0.15, 3.0);
            float wave1 = sin(p.x * 2.5 - uTime * (3.6 + w * 1.6) + uPhase);
            float wave2 = cos(p.x * 5.2 - uTime * (6.1 + w * 2.2) + uPhase + p.y * 2.4);
            p.z += (wave1 * (0.14 + 0.11 * w) + wave2 * 0.04 * w) * env;
            p.y += cos(p.x * 2.1 - uTime * 3.0 + uPhase) * 0.055 * env;
            vWave = wave1 * 0.5 + 0.5;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
          }
        `,
        fragmentShader: `
          uniform float uHasEmblem;
          varying vec2 vUv;
          varying float vWave;
          void main() {
            // Official BAPS flag: 5 horizontal stripes (3 red #c21f28, 2 white #f8f5ef)
            vec3 red = vec3(0.761, 0.122, 0.157);
            vec3 white = vec3(0.973, 0.961, 0.937);
            float stripeIdx = floor(clamp(vUv.y, 0.0, 0.999) * 5.0);
            float isWhite = step(0.5, mod(stripeIdx, 2.0));
            vec3 col = mix(red, white, isWhite);

            // Crisp white disc fimbriated red on Mula-Shikhar flag (subtle BAPS kalash emblem mark)
            if (uHasEmblem > 0.5) {
              vec2 d = (vUv - vec2(0.32, 0.5)) * vec2(1.9, 1.0);
              float dist = length(d);
              if (dist < 0.25) {
                col = dist > 0.205 ? red : white;
                // Subtle stylized shikhar-lotus emblem silhouette at disc center
                float spire = step(abs(d.x), mix(0.08, 0.012, clamp((d.y + 0.09) / 0.20, 0.0, 1.0)))
                  * step(-0.09, d.y) * step(d.y, 0.11);
                float baseDot = step(abs(d.x), 0.105) * step(-0.115, d.y) * step(d.y, -0.075);
                if (spire > 0.5 || baseDot > 0.5) col = red;
              }
            }
            // Subtle silk cloth fold shading from wave normal
            col *= 0.90 + 0.18 * vWave;
            gl_FragColor = vec4(col, 1.0);
          }
        `,
      });
      this.flagUniforms.push({ uTime, uWind });
      const flag = new THREE.Mesh(flagGeo, mat);
      flag.name = `dhwaja_${pole.id || 'flag'}`;
      flag.position.set(pole.x, pole.y, pole.z);
      flag.scale.setScalar(pole.scale || 1.0);
      flag.castShadow = true;
      this.scene.add(flag);
    }
  }

  _addClayDiyas(saucerProto) {
    // 1. 152 GPU-instanced terracotta clay saucers (zero metallic override!)
    this._addInstancedProto(
      saucerProto,
      DIYA_PLACEMENTS.map((d) => ({ x: d.x, y: d.y, z: d.z, rotY: d.rotY || 0, scale: 1.0 })),
      1.0,
      'clay_diyas_152',
      this.scene
    );

    // 2. 152 bloom-safe AdditiveBlending teardrop flame billboards perched right at each wick spout tip
    const count = DIYA_PLACEMENTS.length;
    const baseGeo = new THREE.PlaneGeometry(0.11, 0.18);
    const instGeo = new THREE.InstancedBufferGeometry();
    instGeo.index = baseGeo.index;
    instGeo.attributes.position = baseGeo.attributes.position;
    instGeo.attributes.uv = baseGeo.attributes.uv;

    const offsets = new Float32Array(count * 3);
    const seeds = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const d = DIYA_PLACEMENTS[i];
      const ry = d.rotY || 0;
      // Local spout tip in glTF Y-up is (0, 0.056, +0.086)
      offsets[i * 3] = d.x + Math.sin(ry) * 0.086;
      offsets[i * 3 + 1] = d.y + 0.095;
      offsets[i * 3 + 2] = d.z + Math.cos(ry) * 0.086;
      seeds[i] = ((i * 1.6180339) % 1.0) * 6.28318;
    }
    instGeo.setAttribute('aOffset', new THREE.InstancedBufferAttribute(offsets, 3));
    instGeo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 1));
    instGeo.instanceCount = count;

    this.diyaFlameUniforms = {
      uTime: { value: 0 },
      uIntensity: { value: 0.0 },
      uWind: { value: new THREE.Vector2(0.0, 0.0) },
    };
    const flameMat = new THREE.ShaderMaterial({
      uniforms: this.diyaFlameUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        attribute vec3 aOffset;
        attribute float aSeed;
        uniform float uTime;
        uniform vec2 uWind;
        varying vec2 vUv;
        varying float vFlicker;
        void main() {
          vUv = uv;
          float f = 0.86 + 0.14 * sin(uTime * 11.5 + aSeed * 3.1) * cos(uTime * 7.3 + aSeed * 1.7);
          vFlicker = f;
          vec3 camRight = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
          vec3 camUp = vec3(0.0, 1.0, 0.0);
          float hScale = 0.9 + 0.25 * f;
          vec3 local = position * vec3(1.0, hScale, 1.0);
          float sway = (sin(uTime * 6.4 + aSeed * 2.0) * 0.015 + uWind.x * 0.018) * uv.y;
          vec3 worldPos = aOffset + camRight * (local.x + sway) + camUp * local.y;
          gl_Position = projectionMatrix * viewMatrix * vec4(worldPos, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uIntensity;
        varying vec2 vUv;
        varying float vFlicker;
        void main() {
          if (uIntensity < 0.01) discard;
          vec2 p = vUv - vec2(0.5, 0.24);
          // Teardrop flame silhouette
          float taper = mix(1.0, 2.35, clamp(vUv.y, 0.0, 1.0));
          float d = length(vec2(p.x * taper, p.y * 1.3));
          float core = smoothstep(0.28, 0.02, d);
          float halo = smoothstep(0.52, 0.05, d) * 0.42;
          vec3 innerCol = vec3(1.0, 0.92, 0.62);
          vec3 outerCol = vec3(1.0, 0.44, 0.08);
          vec3 col = mix(outerCol, innerCol, core) * (core + halo) * vFlicker * uIntensity;
          float alpha = clamp((core + halo) * uIntensity, 0.0, 0.95);
          if (alpha < 0.01) discard;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });

    const flames = new THREE.Mesh(instGeo, flameMat);
    flames.name = 'diya_flames_152';
    flames.frustumCulled = false;
    flames.renderOrder = 18;
    this.scene.add(flames);
    baseGeo.dispose();
  }

  _buildScooter(bodyMat, trimMat, tireMat, chromeMat) {
    const sc = new THREE.Group();
    for (const wz of [-0.52, 0.52]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.12, 14), tireMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(0, 0.22, wz);
      wheel.castShadow = true;
      sc.add(wheel);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.13, 10), chromeMat);
      rim.rotation.z = Math.PI / 2;
      rim.position.set(0, 0.22, wz);
      sc.add(rim);
    }
    const deck = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 0.64), trimMat);
    deck.position.set(0, 0.32, 0.05);
    sc.add(deck);
    const rearBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.26, 0.58, 6, 12), bodyMat);
    rearBody.rotation.x = Math.PI / 2;
    rearBody.scale.set(0.95, 1.0, 0.72);
    rearBody.position.set(0, 0.56, -0.34);
    rearBody.castShadow = true;
    sc.add(rearBody);
    const seat = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.52, 6, 10), trimMat);
    seat.rotation.x = Math.PI / 2;
    seat.scale.set(1.05, 1.0, 0.45);
    seat.position.set(0, 0.78, -0.30);
    sc.add(seat);
    const apron = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.72, 10), bodyMat);
    apron.position.set(0, 0.66, 0.42);
    apron.rotation.x = -0.22;
    apron.castShadow = true;
    sc.add(apron);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.68, 8), chromeMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, 1.05, 0.34);
    sc.add(bar);
    const cowl = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), bodyMat);
    cowl.scale.set(1.2, 0.85, 0.9);
    cowl.position.set(0, 1.05, 0.40);
    sc.add(cowl);
    for (const sx of [-0.28, 0.28]) {
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 6), chromeMat);
      stalk.position.set(sx, 1.13, 0.34);
      stalk.rotation.z = sx > 0 ? -0.35 : 0.35;
      sc.add(stalk);
      const mir = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), trimMat);
      mir.scale.set(1.3, 0.9, 0.35);
      mir.position.set(sx * 1.15, 1.21, 0.34);
      sc.add(mir);
    }
    return sc;
  }

  _buildFullCampus(chhatriProto, colonnadeBayProto) {
    const campus = new THREE.Group();
    campus.name = 'aksharwadi_campus_v4';

    // 1. Elevated campus slab extended rearward to COMPOUND_BOUNDS.minZ (-58.0 .. +64.5)
    const slabMinZ = COMPOUND_BOUNDS.minZ; // -58.0
    const slabMaxZ = 64.5;
    const slabD = slabMaxZ - slabMinZ;
    const walkwayBase = new THREE.Mesh(new THREE.BoxGeometry(92, WALKWAY_Y, slabD), this.materials.walkway);
    walkwayBase.position.set(0, WALKWAY_Y / 2, (slabMinZ + slabMaxZ) * 0.5);
    walkwayBase.receiveShadow = true;
    campus.add(walkwayBase);
    this.pickableMeshes.push(walkwayBase);

    // 2. Foreground diagonal diamond-mosaic plaza + 4 broad Akshar Dwar steps + steel handrails (±3.1m & ±5.8m)
    const foreMosaic = new THREE.Mesh(new THREE.BoxGeometry(36, 0.04, 11), this.materials.diamondMosaic);
    foreMosaic.position.set(-4, 0.02, 70.5);
    foreMosaic.receiveShadow = true;
    campus.add(foreMosaic);

    for (let i = 0; i < 4; i++) {
      const step = new THREE.Mesh(
        new THREE.BoxGeometry(28, 0.16, 0.55 * (4 - i)),
        i % 2 === 0 ? this.materials.sandstonePink : this.materials.walkway
      );
      step.position.set(0, 0.08 + i * 0.16, 64.5 + (0.55 * (4 - i)) / 2);
      step.receiveShadow = true;
      campus.add(step);
    }
    for (const rx of [-3.1, 3.1, -5.8, 5.8]) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 2.3, 10), this.materials.steel);
      bar.position.set(rx, 1.05, 65.5);
      bar.rotation.x = Math.PI * 0.41;
      campus.add(bar);
      for (const [pz, py] of [[66.5, 0.45], [64.5, 1.05]]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.9, 10), this.materials.steel);
        post.position.set(rx, py, pz);
        campus.add(post);
      }
    }

    // 3. Grey Interlocking Paver Parking Court + Contoured Scooters + Orange Traffic Cones
    const parking = new THREE.Mesh(new THREE.BoxGeometry(34, 0.05, 14), this.materials.interlockPaver);
    parking.position.set(27, 0.025, 69.5);
    parking.receiveShadow = true;
    campus.add(parking);

    const scBlue = new THREE.MeshStandardMaterial({ color: 0x263242, roughness: 0.34, metalness: 0.45 });
    const scMaroon = new THREE.MeshStandardMaterial({ color: 0x7c2a28, roughness: 0.34, metalness: 0.35 });
    const scWhite = new THREE.MeshStandardMaterial({ color: 0xe6e4de, roughness: 0.36, metalness: 0.25 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x242220, roughness: 0.78 });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x181818, roughness: 0.92 });
    const mats = [scBlue, scMaroon, scWhite];
    for (let i = 0; i < 6; i++) {
      const sc = this._buildScooter(mats[i % 3], trimMat, tireMat, this.materials.steel);
      sc.position.set(17.2 + (i % 3) * 2.9, 0.05, 66.8 + Math.floor(i / 3) * 3.8);
      sc.rotation.y = 0.28 + (i % 2) * 0.14;
      campus.add(sc);
    }

    const coneMat = new THREE.MeshStandardMaterial({ color: 0xef5a24, roughness: 0.55 });
    const bandMat = new THREE.MeshStandardMaterial({ color: 0xf4f4f0, roughness: 0.35 });
    for (const [cx, cz] of [[14.5, 67.2], [14.8, 70.0], [15.1, 72.8]]) {
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.32), coneMat);
      base.position.set(cx, 0.07, cz);
      campus.add(base);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.46, 12), coneMat);
      cone.position.set(cx, 0.32, cz);
      cone.castShadow = true;
      campus.add(cone);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.078, 0.08, 12), bandMat);
      band.position.set(cx, 0.35, cz);
      campus.add(band);
    }

    // 4. Outer compound wall + metal railings + Aksharwadi Marg road
    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(360, 14),
      new THREE.MeshStandardMaterial({ color: 0x363942, roughness: 0.88 })
    );
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0.01, 83.5);
    road.receiveShadow = true;
    campus.add(road);

    const fenceMat = new THREE.MeshStandardMaterial({ color: 0x3a2e28, metalness: 0.78, roughness: 0.35 });
    for (const [fx, fw] of [[-26, 38], [26, 38]]) {
      const w = new THREE.Mesh(new THREE.BoxGeometry(fw, 1.4, 0.55), this.materials.sandstonePink);
      w.position.set(fx, 0.7, 76.2);
      w.castShadow = true;
      campus.add(w);
      const g = new THREE.Mesh(new THREE.BoxGeometry(fw, 1.0, 0.08), fenceMat);
      g.position.set(fx, 1.9, 76.2);
      campus.add(g);
    }

    // 5. Realistic GLSL Animated Reflecting Water Channels flanking Nilkanth Varni
    for (const sx of [-7.2, 7.2]) {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.34, 12.6), this.materials.darkStone);
      curb.position.set(sx, WALKWAY_Y + 0.17, 31.0);
      curb.receiveShadow = true;
      campus.add(curb);

      const water = createRealisticWaterSurface(2.2, 12.0, this.mood);
      water.mesh.position.set(sx, WALKWAY_Y + 0.355, 31.0);
      campus.add(water.mesh);
      this.waterSurfaces.push(water);
    }

    // 6. Rear Cream-Tiled Axial Walkway & Grey Interlocking Aprons (shifted rearward to -35.7 .. -58.0!)
    const rearD = 22.3;
    const rearCZ = -35.7 - rearD * 0.5;
    const rearPath = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.10, rearD), this.materials.terraceWhite);
    rearPath.position.set(0, WALKWAY_Y + 0.05, rearCZ);
    rearPath.receiveShadow = true;
    campus.add(rearPath);
    this.pickableMeshes.push(rearPath);

    for (const side of [-1, 1]) {
      const rApron = new THREE.Mesh(new THREE.BoxGeometry(19, 0.06, rearD), this.materials.interlockPaver);
      rApron.position.set(side * 14.5, WALKWAY_Y + 0.03, rearCZ);
      rApron.receiveShadow = true;
      campus.add(rApron);
    }

    // 7. Terracotta-Pink Front Wings, Covered Parikrama & Rear Sabha (shifted -12m rearward!)
    const backingMat = new THREE.MeshStandardMaterial({ color: 0x623b32, roughness: 0.88 });
    const buildings = [
      { x: -30.5, z: 54.5, w: 25.0, h: 5.2, d: 14.6, mat: backingMat },
      { x: 30.5, z: 54.5, w: 25.0, h: 5.2, d: 14.6, mat: backingMat },
      { x: -42.5, z: 2.0, w: 5.4, h: 5.15, d: 90.0, mat: backingMat },
      { x: 42.5, z: 2.0, w: 5.4, h: 5.15, d: 90.0, mat: backingMat },
      { x: -24, z: -56.0 + REAR_SHIFT_Z, w: 32, h: 11.2, d: 12, mat: this.materials.sandstonePink },
      { x: 24, z: -56.0 + REAR_SHIFT_Z, w: 32, h: 11.2, d: 12, mat: this.materials.sandstonePink },
    ];
    for (const b of buildings) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), b.mat);
      m.position.set(b.x, WALKWAY_Y + b.h / 2, b.z);
      m.castShadow = true;
      m.receiveShadow = true;
      campus.add(m);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.8, 0.42, b.d + 0.8), this.materials.sandstoneDark);
      roof.position.set(b.x, WALKWAY_Y + b.h + 0.21, b.z);
      campus.add(roof);
      const top = new THREE.Mesh(new THREE.BoxGeometry(b.w - 0.6, 0.14, b.d - 0.6), this.materials.terraceWhite);
      top.position.set(b.x, WALKWAY_Y + b.h + 0.46, b.z);
      campus.add(top);
    }

    // 3 Framed Sandstone Windows on the front-right parking wing (n4s8oo.jpg!)
    const winGlass = new THREE.MeshStandardMaterial({ color: 0x2a333c, roughness: 0.25, metalness: 0.5 });
    for (const wx of [24.2, 30.5, 36.8]) {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.9, 0.22), this.materials.sandstoneWarm);
      frame.position.set(wx, WALKWAY_Y + 2.8, 61.95);
      campus.add(frame);
      const pane = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.4, 0.26), winGlass);
      pane.position.set(wx, WALKWAY_Y + 2.8, 61.98);
      campus.add(pane);
    }

    // GPU-Instanced Arched Terracotta-Pink Sculta Colonnade Bays
    this._addInstancedProto(
      colonnadeBayProto,
      COLONNADE_BAY_PLACEMENTS.map((p) => ({ x: p.x, y: WALKWAY_Y, z: p.z, rotY: p.rotY || 0, sx: 1 })),
      0.38,
      'campus_colonnade_bays',
      campus,
      true
    );

    // GPU-Instanced Terracotta-Pink Octagonal Ribbed Chhatri Kiosks (using exact CHHATRI_POSITIONS!)
    this._addInstancedProto(
      chhatriProto,
      CHHATRI_POSITIONS.map((p) => ({ x: p.x, y: p.y, z: p.z, rotY: 0, sx: 1 })),
      0.36,
      'parikrama_chhatris',
      campus,
      true
    );

    // 8. Brass garden path bollard lamps (uses shifted v4 BOLLARD_POSITIONS)
    const postMat = new THREE.MeshStandardMaterial({ color: 0x3b312a, metalness: 0.78, roughness: 0.34 });
    for (const [bx, bz] of BOLLARD_POSITIONS) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 1.0, 10), postMat);
      post.position.set(bx, WALKWAY_Y + 0.5, bz);
      campus.add(post);
      const lMat = new THREE.MeshStandardMaterial({
        color: 0xffdf9e,
        emissive: 0xffa838,
        emissiveIntensity: 0.15,
      });
      const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.28, 10), lMat);
      lamp.position.set(bx, WALKWAY_Y + 1.12, bz);
      campus.add(lamp);
      this.bollardGlows.push(lMat);
    }

    // 9. Realistic Textured Two-Sided Bhavnagar Skyline (rear shifted cleanly past -68m Sabha!)
    const aptGreyMat = new THREE.MeshStandardMaterial({
      map: this.textures.apartmentFacadeGrey?.map || null,
      normalMap: this.textures.apartmentFacadeGrey?.normalMap || null,
      bumpMap: this.textures.apartmentFacadeGrey?.bumpMap || null,
      bumpScale: 0.04,
      color: this.textures.apartmentFacadeGrey ? 0xffffff : 0x8e9ba8,
      roughness: 0.84,
    });
    const aptPeachMat = new THREE.MeshStandardMaterial({
      map: this.textures.apartmentFacadePeach?.map || null,
      normalMap: this.textures.apartmentFacadePeach?.normalMap || null,
      bumpMap: this.textures.apartmentFacadePeach?.bumpMap || null,
      bumpScale: 0.04,
      color: this.textures.apartmentFacadePeach ? 0xffffff : 0xc99c7f,
      roughness: 0.84,
    });
    const roofCapMat = new THREE.MeshStandardMaterial({ color: 0xb7b2aa, roughness: 0.9 });
    for (let i = 0; i < 6; i++) {
      const bx = -58 + i * 22;
      const bw = 18;
      const bh = 28 + (i % 2) * 5;
      const bz = -96 + REAR_SHIFT_Z - (i % 2) * 8;
      const bldg = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 12), i % 2 === 0 ? aptGreyMat : aptPeachMat);
      bldg.position.set(bx, bh / 2, bz);
      campus.add(bldg);
      const band = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.45, bh * 0.96, 4.4), i % 2 === 0 ? aptPeachMat : aptGreyMat);
      band.position.set(bx + (i % 2 === 0 ? 4.2 : -4.2), bh / 2, bz + 5.6);
      campus.add(band);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.5, 0.8, 12.5), roofCapMat);
      cap.position.set(bx, bh + 0.4, bz);
      campus.add(cap);
    }

    const glassMat = new THREE.MeshPhysicalMaterial({
      map: this.textures.commercialGlass?.map || null,
      normalMap: this.textures.commercialGlass?.normalMap || null,
      roughnessMap: this.textures.commercialGlass?.roughnessMap || null,
      color: this.textures.commercialGlass ? 0xffffff : 0x4b6a7c,
      roughness: 0.22,
      metalness: 0.72,
      clearcoat: 0.45,
    });
    const whiteTrim = new THREE.MeshStandardMaterial({ color: 0xe6e7e9, roughness: 0.62 });
    const redAccent = new THREE.MeshStandardMaterial({ color: 0x7b332d, roughness: 0.68 });
    for (const [cx, cz, cw, ch] of [[42, 108, 16, 22], [18, 118, 14, 15], [-46, 106, 18, 16]]) {
      const block = new THREE.Mesh(new THREE.BoxGeometry(cw, ch, 12), glassMat);
      block.position.set(cx, ch / 2, cz);
      campus.add(block);
      const frame = new THREE.Mesh(new THREE.BoxGeometry(cw * 0.28, ch + 0.8, 12.6), whiteTrim);
      frame.position.set(cx - cw * 0.30, ch / 2, cz);
      campus.add(frame);
      const accent = new THREE.Mesh(new THREE.BoxGeometry(cw * 0.18, ch + 0.8, 12.6), redAccent);
      accent.position.set(cx + cw * 0.38, ch / 2, cz);
      campus.add(accent);
    }

    this.scene.add(campus);
  }

  _applySunVector() {
    const cfg = SKY_MOODS[this.mood] || SKY_MOODS.sunny;
    if (this.sunElevationOverride !== null) {
      const el = THREE.MathUtils.degToRad(this.sunElevationOverride);
      const az = THREE.MathUtils.degToRad(cfg.sunAzimuthDeg ?? 38);
      const sx = Math.sin(az) * Math.cos(el);
      const sy = Math.sin(el);
      const sz = Math.cos(az) * Math.cos(el);
      this.sunLight.position.set(sx * 95, Math.max(14, sy * 95), sz * 95);
      this.skyDome?.setSunDirectionOverride?.([sx, sy, sz]);
      this.renderer.shadowMap.needsUpdate = true;
      return;
    }

    this.skyDome?.clearSunDirectionOverride?.();
    const dir = Array.isArray(cfg.sunDir) ? cfg.sunDir : [0.45, 0.73, 0.51];
    if (dir[1] < 0.08) {
      this.sunLight.position.set(0.42 * 90, 0.54 * 90, -0.73 * 90);
    } else {
      this.sunLight.position.set(dir[0] * 95, Math.max(16, dir[1] * 95), dir[2] * 95);
    }
    this.renderer.shadowMap.needsUpdate = true;
  }

  setMood(moodId) {
    const cfg = SKY_MOODS[moodId] || SKY_MOODS.sunny;
    this.mood = moodId;

    this.skyDome?.setMood(moodId, true);
    this.particles?.setMood?.(moodId, true);
    this.birds?.setMood?.(moodId, true);
    this.audio?.setMood?.(moodId);
    for (const w of this.waterSurfaces) w.setMood(moodId, true);

    const skyTex = createSkyEquirectangular(moodId);
    const newEnv = this.pmrem.fromEquirectangular(skyTex);
    skyTex.dispose();
    this.scene.environment = newEnv.texture;
    if (this.envTarget) this.envTarget.dispose();
    this.envTarget = newEnv;

    this._applySunVector();
    this.sunLight.color.setHex(cfg.sunColor);
    this.sunLight.intensity = cfg.sunIntensity;
    this.hemiLight.color.setHex(cfg.hemiSky);
    this.hemiLight.groundColor.setHex(cfg.hemiGround);
    this.hemiLight.intensity = cfg.hemiIntensity;
    this.scene.fog.color.setHex(cfg.fogColor);
    this.scene.fog.density = cfg.fogDensity;
    this.renderer.toneMappingExposure = cfg.exposure;
    this.bloomPass.strength = cfg.bloomStrength;

    const nf = typeof cfg.uplightFactor === 'number' ? cfg.uplightFactor : 0.0;
    for (const ul of this.uplights) ul.intensity = nf * 68;
    for (const bm of this.bollardGlows) bm.emissiveIntensity = 0.12 + nf * 2.2;
    this.materials.gold.emissiveIntensity = 0.0;
    this.materials.prabha.emissiveIntensity = 0.08 + nf * 0.35;

    // Enhance Aarti Night / Twilight warm flickering clay diyas!
    const diyaFactor = moodId === 'night' ? 1.15 : moodId === 'twilight' ? 0.85 : moodId === 'sunset' ? 0.32 : 0.0;
    if (this.diyaFlameUniforms) this.diyaFlameUniforms.uIntensity.value = diyaFactor;
    for (const dl of this.diyaGlowLights) dl.intensity = diyaFactor * (moodId === 'night' ? 24 : 10);

    if (this.ledStripMat) {
      const ledColor = cfg.ledAccentColor ?? 0xff3b9a;
      const ledInt = typeof cfg.ledAccentIntensity === 'number' ? cfg.ledAccentIntensity : 0.0;
      this.ledStripMat.color.setHex(ledColor);
      this.ledStripMat.emissive.setHex(ledColor);
      this.ledStripMat.emissiveIntensity = moodId === 'twilight' ? Math.max(2.6, ledInt * 2.6) : moodId === 'night' ? ledInt * 1.8 : 0.0;
    }
    this.renderer.shadowMap.needsUpdate = true;
  }

  setWindStrength(val) {
    this.windMultiplier = THREE.MathUtils.clamp(Number(val) || 1.0, 0.1, 3.0);
    this.audio?.setWindStrength?.(this.windMultiplier);
  }
  setWindMultiplier(val) { this.setWindStrength(val); }

  setSunElevationOverride(deg) {
    this.sunElevationOverride = deg == null ? null : THREE.MathUtils.clamp(Number(deg), 8, 78);
    this._applySunVector();
  }

  setGhostMode(enabled) {
    this.ghostMode = Boolean(enabled);
    if (!this.ghostMode) {
      const floorY = getWalkableGroundY(this.camera.position.x, this.camera.position.z) + 0.35;
      if (this.camera.position.y < floorY) this.camera.position.y = floorY;
      this.walkPhysics.reset(this.camera.position);
    }
  }

  setHotspotsVisible(visible) {
    this.hotspotsVisible = Boolean(visible);
  }

  getProjectedHotspots() {
    if (!this.hotspotsVisible || this.disposed) return [];
    const w = this.container.clientWidth || 1;
    const h = this.container.clientHeight || 1;
    this.camera.updateMatrixWorld();
    const out = [];
    for (const anchor of HOTSPOT_ANCHORS) {
      this._projVec.set(anchor.position[0], anchor.position[1], anchor.position[2]);
      this._projVec.project(this.camera);
      const inFront = this._projVec.z >= -1 && this._projVec.z <= 1;
      const onScreen = inFront && this._projVec.x >= -1.04 && this._projVec.x <= 1.04 && this._projVec.y >= -1.04 && this._projVec.y <= 1.04;
      out.push({
        id: anchor.id,
        x: (this._projVec.x * 0.5 + 0.5) * w,
        y: (-this._projVec.y * 0.5 + 0.5) * h,
        visible: onScreen,
      });
    }
    return out;
  }

  getArchitectureStats() {
    return { ...this._archStats };
  }

  flyToPose(pose, onDone = null) {
    if (!pose || !pose.position || !pose.target) {
      onDone?.();
      return;
    }
    this.autoOrbit = false;
    const toPos = new THREE.Vector3(...pose.position);
    const toTarget = new THREE.Vector3(...pose.target);
    const dur = Math.max(0.25, Number(pose.dur ?? 1.15));
    const toFov = pose.fov ?? this.camera.fov;
    this.camAnim = {
      t: 0,
      dur,
      fromPos: this.camera.position.clone(),
      toPos,
      fromTarget: this.controls.target.clone(),
      toTarget,
      fromFov: this.camera.fov,
      toFov,
      onDone: typeof onDone === 'function' ? onDone : null,
      onCancel: null,
    };
  }

  setCameraPreset(presetId, instant = false) {
    const p = CAMERA_PRESETS.find((x) => x.id === presetId);
    if (!p) return;
    this.currentPresetId = presetId;
    this.autoOrbit = false;
    const toPos = new THREE.Vector3(...p.position);
    const toTarget = new THREE.Vector3(...p.target);
    if (instant) {
      this.camera.position.copy(toPos);
      this.controls.target.copy(toTarget);
      this.camera.fov = p.fov;
      this.camera.updateProjectionMatrix();
      this.controls.update();
      this.walkPhysics.reset(toPos);
      this.camAnim = null;
      return;
    }
    this.flyToPose({ position: p.position, target: p.target, fov: p.fov, dur: 1.05 });
  }

  setAutoOrbit(enabled) {
    this.autoOrbit = enabled;
    if (enabled) this.camAnim = null;
  }

  setDevoteesVisible(visible) {
    if (this.devotees) this.devotees.group.visible = visible;
  }

  setAudioMuted(muted) {
    if (!muted) {
      this.audio.setMood?.(this.mood);
      this.audio.setWindStrength?.(this.windMultiplier);
      this.audio.setMuted(false);
    } else {
      this.audio.setMuted(true);
    }
  }

  setTouchMove(x, y) {
    this.touchMoveVec.x = x;
    this.touchMoveVec.y = y;
  }

  applyQuality(preset) {
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, preset.dprCap));
    this.composer.setSize(this.container.clientWidth, this.container.clientHeight);
    this.bloomPass.enabled = preset.enableBloom;
    const targetShadow = Math.min(2048, preset.shadowSize);
    if (this.sunLight.shadow.mapSize.x !== targetShadow) {
      this.sunLight.shadow.mapSize.set(targetShadow, targetShadow);
      if (this.sunLight.shadow.map) {
        this.sunLight.shadow.map.dispose();
        this.sunLight.shadow.map = null;
      }
      this.renderer.shadowMap.needsUpdate = true;
    }
  }
  setQualityPreset(preset) { this.applyQuality(preset); }

  update() {
    if (this.disposed) return;
    const dt = Math.min(0.1, this.clock.getDelta());
    this.elapsed += dt;
    this.governor.recordFrame(dt);

    const baseWind = getCoastalWind(this.elapsed);
    const wind = {
      x: baseWind.x * this.windMultiplier,
      z: baseWind.z * this.windMultiplier,
      strength: baseWind.strength * this.windMultiplier,
    };

    // Keep physical sky dome centered on camera for infinite horizon freedom up to 500 m
    if (this.skyDome?.mesh) this.skyDome.mesh.position.copy(this.camera.position);

    this.skyDome?.update(this.elapsed, wind);
    this.foliage?.update?.(this.elapsed, wind);
    for (const w of this.waterSurfaces) w.update(this.elapsed, wind);
    this.fallingPetals?.update?.(this.elapsed, wind);
    this.particles?.update?.(this.elapsed, wind);
    this.birds?.update?.(this.elapsed);
    this.devotees?.update?.(this.elapsed);

    for (const fu of this.flagUniforms) {
      fu.uTime.value = this.elapsed;
      fu.uWind.value = wind.strength;
    }

    if (this.diyaFlameUniforms) {
      this.diyaFlameUniforms.uTime.value = this.elapsed;
      this.diyaFlameUniforms.uWind.value.set(wind.x, wind.z);
    }

    for (let i = 0; i < this.hangingBells.length; i++) {
      const b = this.hangingBells[i];
      b.rotation.z = Math.sin(this.elapsed * 1.45 + i * 1.9) * 0.014 * Math.min(2.2, wind.strength);
    }

    for (let i = 0; i < this.flickerLights.length; i++) {
      const l = this.flickerLights[i];
      const base = l.userData.baseIntensity || 3.5;
      const mult = this.mood === 'night' ? 1.15 : this.mood === 'twilight' ? 0.85 : 0.25;
      l.intensity = base * mult * (0.95 + Math.sin(this.elapsed * 4.5 + i * 1.7) * 0.05);
    }

    // Subtle organic shimmer on Aarti Night diya pools
    if (this.mood === 'night' || this.mood === 'twilight') {
      const basePool = this.mood === 'night' ? 27.6 : 8.5;
      for (let i = 0; i < this.diyaGlowLights.length; i++) {
        this.diyaGlowLights[i].intensity = basePool * (0.93 + 0.07 * Math.sin(this.elapsed * 6.8 + i * 2.1));
      }
    }

    if (this.camAnim) {
      this.camAnim.t += dt / this.camAnim.dur;
      const raw = Math.min(1, this.camAnim.t);
      const e = raw < 0.5 ? 4 * raw * raw * raw : 1 - Math.pow(-2 * raw + 2, 3) / 2;
      this.camera.position.lerpVectors(this.camAnim.fromPos, this.camAnim.toPos, e);
      this.controls.target.lerpVectors(this.camAnim.fromTarget, this.camAnim.toTarget, e);
      this.camera.fov = this.camAnim.fromFov + (this.camAnim.toFov - this.camAnim.fromFov) * e;
      this.camera.updateProjectionMatrix();
      if (raw >= 1) {
        const done = this.camAnim.onDone;
        this.camAnim = null;
        this.walkPhysics.reset(this.camera.position);
        done?.();
      }
    } else if (this.autoOrbit) {
      const offset = this.camera.position.clone().sub(this.controls.target);
      offset.applyAxisAngle(THREE.Object3D.DEFAULT_UP, dt * 0.14);
      this.camera.position.copy(this.controls.target).add(offset);
    } else {
      const hasWalk = this.keys.has('KeyW') || this.keys.has('KeyS') || this.keys.has('KeyA') || this.keys.has('KeyD')
        || this.keys.has('ArrowUp') || this.keys.has('ArrowDown') || this.keys.has('ArrowLeft') || this.keys.has('ArrowRight')
        || Math.hypot(this.touchMoveVec.x, this.touchMoveVec.y) > 0.08;
      const hasFly = this.keys.has('KeyQ') || this.keys.has('KeyE');
      if (hasFly) {
        const flySpeed = (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') ? 22 : 11) * dt;
        const dy = (this.keys.has('KeyE') ? 1 : 0) - (this.keys.has('KeyQ') ? 1 : 0);
        this.camera.position.y += dy * flySpeed;
        this.controls.target.y += dy * flySpeed;
      }

      const groundHere = getWalkableGroundY(this.camera.position.x, this.camera.position.z);
      const isElevated = this.ghostMode || this.camera.position.y > groundHere + 3.2;

      // Reset spring-damper smoothly whenever descending from flight into walk range
      if (this._wasElevated && !isElevated) {
        this.walkPhysics.reset(this.camera.position);
      }
      this._wasElevated = isElevated;

      if (hasWalk) {
        if (isElevated) {
          const sprint = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') ? 2.1 : 1.0;
          const fwd = new THREE.Vector3().subVectors(this.controls.target, this.camera.position);
          if (!this.ghostMode) fwd.y = 0;
          if (fwd.lengthSq() < 1e-4) fwd.set(0, 0, -1);
          else fwd.normalize();
          const right = new THREE.Vector3().crossVectors(fwd, THREE.Object3D.DEFAULT_UP).normalize();
          const mf = (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0) - (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0) + this.touchMoveVec.y;
          const mr = (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) - (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0) + this.touchMoveVec.x;
          const speed = this.ghostMode ? 18 : 16;
          const step = new THREE.Vector3().addScaledVector(fwd, mf).addScaledVector(right, mr).multiplyScalar(speed * sprint * dt);
          this.camera.position.add(step);
          this.controls.target.add(step);
        } else {
          // Unrestricted outer campus walking (no outer wall box trap!)
          this.walkPhysics.step(dt, this.camera.position, this.controls.target, this.keys, this.touchMoveVec, {
            collideWalls: false,
            collideObstacles: true,
          });
        }
      }
    }

    // Floor safety clamp (bypassed cleanly in Free-Fly / Ghost mode)
    if (!this.ghostMode) {
      const minGroundY = getWalkableGroundY(this.camera.position.x, this.camera.position.z) + 0.35;
      if (this.camera.position.y < minGroundY) this.camera.position.y = minGroundY;
    }

    this.controls.update();

    if (this.governor.preset.enableBloom) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  resize() {
    if (this.disposed) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.composer.setSize(w, h);
  }

  getApiLabel() {
    return this.gpuInfo.webgpuAvailable ? 'Three.js v4 · WebGL2 (GPU)' : 'Three.js v4 · WebGL2';
  }

  dispose() {
    this.disposed = true;
    this.audio.dispose?.();
    this.skyDome?.dispose?.();
    this.foliage?.dispose?.();
    for (const w of this.waterSurfaces) w.dispose?.();
    this.fallingPetals?.dispose?.();
    this.particles?.dispose?.();
    this.birds?.dispose?.();
    this.devotees?.dispose?.();
    window.removeEventListener('resize', this._onResize);
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('blur', this._onBlur);
    this.renderer.domElement.removeEventListener('dblclick', this._onDblClick);
    this.renderer.domElement.removeEventListener('pointerdown', this._onPointerDown);
    this.renderer.domElement.removeEventListener('pointerup', this._onPointerUp);
    this.controls.dispose();
    this.composer.dispose();
    if (this.envTarget) this.envTarget.dispose();
    this.pmrem.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
