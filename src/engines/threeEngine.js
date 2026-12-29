/**
 * Aksharwadi BAPS Mandir (Bhavnagar) v3 — Photorealistic Flagship Three.js Engine
 * Upgrades:
 *   - 9 watertight Sculta-3D v3 GLBs (incl. NEW arched terracotta-pink campus_colonnade_bay.glb!)
 *   - ZERO interior glare / volumetric sunbeams removed; crisp 3-point key lighting & tight PCFSoft shadows
 *   - 1024px layered rock/paver PBR + bumpMap + normalMap + applySandstoneLayering() + brushedGold Nilkanth Varni
 *   - Full GPU-instanced biophilic foliage (alpha-cutout leaf cards, feathered palms, sculpted parterres, pots, benches)
 *   - Contoured multi-part scooters, orange cones, window-gridded Bhavnagar apartments & curtain-wall glass towers
 *   - GLSL realistic water ripple simulation, coastal wind field, bell pendulum sway & falling petals
 *   - TRUE FREE-ROAM CAMERA: upward look, Q/E fly, WASD/joystick stairs, double-tap raycast focus & ground safety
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
  AKSHAR_DWAR_POS,
  NILKANTH_VARNI_POS,
  COLUMN_POSITIONS,
  TORANA_PLACEMENTS,
  JAALI_PLACEMENTS,
  COLONNADE_BAY_PLACEMENTS,
  DHWAJA_POLES,
  BRONZE_STATUE_POSITIONS,
  SANCTUM_LIGHTS,
  UPLIGHT_POSITIONS,
  PALM_POSITIONS,
  SPHERICAL_REAR_TREES,
  CANOPY_TREE_POSITIONS,
  BOLLARD_POSITIONS,
  CAMERA_PRESETS,
} from '../templeLayout.js';

export class ThreeTempleEngine {
  constructor(container, gpuInfo, governor) {
    this.container = container;
    this.gpuInfo = gpuInfo;
    this.governor = governor;

    this.disposed = false;
    this.mood = 'sunny';
    this.currentPresetId = 'drone';
    this.autoOrbit = false;
    this.clock = new THREE.Clock();
    this.elapsed = 0;

    // Live simulation controls
    this.windMultiplier = 1.0;
    this.sunElevationOverride = null;

    // Animated world refs
    this.flagUniforms = [];
    this.flickerLights = [];
    this.bollardGlows = [];
    this.uplights = [];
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

    this.camera = new THREE.PerspectiveCamera(
      46,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.15,
      480
    );
    const p0 = CAMERA_PRESETS[0];
    this.camera.position.set(...p0.position);

    // True Free-Roam OrbitControls (unrestricted zoom, upward look, screen-space pan!)
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(...p0.target);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.enablePan = true;
    this.controls.screenSpacePanning = true;
    this.controls.panSpeed = 1.15;
    this.controls.zoomSpeed = 1.25;
    this.controls.minDistance = 0.6;
    this.controls.maxDistance = 260;
    this.controls.maxPolarAngle = Math.PI * 0.86; // allows looking UP at shikhars & Nilkanth Varni!
    this.controls.addEventListener('start', () => {
      this.camAnim = null;
      this.autoOrbit = false;
    });
    this.controls.update();

    // Subtle crisp post-processing (high threshold so stone never glows/washes out!)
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

    // Physical Sky Dome + 3D Saurashtra Terrain (NO volumetric sunbeams!)
    this.skyDome = createPhysicalSkyDome('sunny');
    this.scene.add(this.skyDome.mesh);
    const terrain = createSurroundingTerrain();
    this.scene.add(terrain);
    this.pickableMeshes.push(terrain);

    this._setupLights();

    // Input & Free-Roam Double-Tap Raycast Focus listeners
    this._onResize = () => this.resize();
    this._onKeyDown = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      this.keys.add(e.code);
    };
    this._onKeyUp = (e) => this.keys.delete(e.code);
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
    const desiredDist = THREE.MathUtils.clamp(curDist * 0.52, 2.2, 22.0);
    const dir = this.camera.position.clone().sub(hitPt).normalize();
    const toPos = hitPt.clone().addScaledVector(dir, desiredDist);
    const floorY = getWalkableGroundY(toPos.x, toPos.z) + 0.45;
    if (toPos.y < floorY) toPos.y = floorY;

    this.autoOrbit = false;
    this.camAnim = {
      t: 0,
      dur: 0.72,
      fromPos: this.camera.position.clone(),
      toPos,
      fromTarget: this.controls.target.clone(),
      toTarget: hitPt,
      fromFov: this.camera.fov,
      toFov: this.camera.fov,
    };
  }

  _createMaterials() {
    const t = this.textures;

    const sandstoneOchre = new THREE.MeshStandardMaterial({
      color: 0xfbf4ec,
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
      // Museum-grade brushed 24K gold for Nilkanth Varni & kalashas (zero orange blowout!)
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
      // Calm golden shrine accent (no blinding emissive glare!)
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
    } else if (/gold|kalash|diya/.test(name)) {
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
    mesh.castShadow = true;
    mesh.receiveShadow = true;
  }

  _setupLights() {
    // Ground-bounce Bhavnagar hemisphere fill
    this.hemiLight = new THREE.HemisphereLight(0x8cc2f2, 0xa6896d, 0.95);
    this.scene.add(this.hemiLight);

    // Primary crisp architectural key light w/ tight shadow frustum
    this.sunLight = new THREE.DirectionalLight(0xfff4df, 3.05);
    this.sunLight.position.set(44, 68, 52);
    this.sunLight.castShadow = true;
    const sSize = Math.min(2048, this.governor.preset.shadowSize);
    this.sunLight.shadow.mapSize.set(sSize, sSize);
    this.sunLight.shadow.camera.near = 12;
    this.sunLight.shadow.camera.far = 230;
    const d = 68;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.00035;
    this.sunLight.shadow.normalBias = 0.04;
    this.scene.add(this.sunLight);

    // Cool sky-bounce rim/fill light so shaded carvings retain razor relief
    this.fillLight = new THREE.DirectionalLight(0x9ac4f0, 0.58);
    this.fillLight.position.set(-48, 28, -50);
    this.scene.add(this.fillLight);

    // Soft glare-free sanctum fill lights (zero outward washout!)
    for (const cfg of SANCTUM_LIGHTS) {
      const pt = new THREE.PointLight(cfg.color, cfg.intensity * 0.25, cfg.distance, 1.8);
      pt.position.set(cfg.x, cfg.y, cfg.z);
      pt.userData.baseIntensity = cfg.intensity;
      this.scene.add(pt);
      this.flickerLights.push(pt);
    }

    for (const [x, y, z] of UPLIGHT_POSITIONS) {
      const ul = new THREE.PointLight(0xffaa4d, 0, 24, 1.6);
      ul.position.set(x, y, z);
      this.scene.add(ul);
      this.uplights.push(ul);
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
    templeRoot.name = 'aksharwadi_mandir_v3';
    this.scene.add(templeRoot);

    // 1. Hero static Sculta-3D v3 Mandir modules
    for (const key of ['jagati_plinth', 'mandir_superstructure', 'garbhagruha_sinhasan']) {
      const root = assets[key];
      const uvScale = key === 'jagati_plinth' ? 0.16 : 0.26;
      root.traverse((obj) => {
        if (obj.isMesh) {
          this._upgradeMeshMaterial(obj, uvScale);
          // Collect hanging bells for gentle wind pendulum simulation
          if (key === 'garbhagruha_sinhasan' && /bell|ghanta/i.test(obj.name)) {
            this.hangingBells.push(obj);
          }
        }
      });
      templeRoot.add(root);
      this.pickableMeshes.push(root);
    }

    // 2. GPU-Instanced 12-Fluted Carved Columns, 7-Lobed Toranas & Rear Slotted Balustrades
    this._addInstancedProto(
      assets.carved_column,
      COLUMN_POSITIONS.map(([cx, cz]) => ({ x: cx, y: DECK_Y, z: cz, rotY: 0, sx: 1 })),
      0.48,
      'colonnade_instanced',
      templeRoot
    );
    this._addInstancedProto(
      assets.torana_arch,
      TORANA_PLACEMENTS.map((p) => ({ x: p.x, y: SOFFIT_Y, z: p.z, rotY: p.rotY || 0, sx: p.sx || 1 })),
      0.52,
      'toranas_instanced',
      templeRoot
    );
    this._addInstancedProto(
      assets.jaali_screen,
      JAALI_PLACEMENTS.map((p) => ({ x: p.x, y: DECK_Y, z: p.z, rotY: p.rotY || 0, sx: p.sx || 1 })),
      0.62,
      'rear_balustrade_instanced',
      templeRoot
    );

    // 3. Tasteful Twilight/Night Pink-Magenta LED Cornice Strip (strictly OFF during Sunny/Overcast!)
    this._addMagentaLedCornice(templeRoot);

    // 4. Free-Standing Open Triple-Arched AKSHAR DWAR + Suspended "अक्षर द्वार" Plaque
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

    // 5. Ultra-Crisp v3 Golden Nilkanth Varni Murti + 4 Bronze Saint Statues
    const nilkanth = createNilkanthVarniGroup(this.materials.gold, this.materials.darkStone);
    nilkanth.position.set(...NILKANTH_VARNI_POS);
    this.scene.add(nilkanth);
    this.pickableMeshes.push(nilkanth);

    for (const [sx, sy, sz, rotY] of BRONZE_STATUE_POSITIONS) {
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

    // 7. 5 Animated Waving BAPS Dhwaja Flags atop all 5 Shikhars
    this._addDhwajaFlags();

    // 8. Non-Boxy Campus Grounds, Arched Colonnades, Chhatris, Contoured Scooters & Textured Skyline
    this._buildFullCampus(assets.parikrama_chhatri, assets.campus_colonnade_bay);

    // 9. GPU-Instanced Biophilic Foliage, Feathered Palms, Potted Nursery Palms, Parterres & Benches
    const leafScale = this.governor.preset.id === 'balanced' ? 0.65 : this.governor.preset.id === 'high' ? 0.88 : 1.0;
    this.foliage = createBiophilicCampusFoliage(this.textures, {
      walkwayY: WALKWAY_Y,
      palmPositions: PALM_POSITIONS,
      sphericalTrees: SPHERICAL_REAR_TREES,
      canopyTrees: CANOPY_TREE_POSITIONS,
      aksharDwarPos: AKSHAR_DWAR_POS,
      leafScale,
    });
    this.scene.add(this.foliage.group);

    // 10. Subtle Interior Particles (no glare!), Tumbling Blossom Petals, Birds & Optional Devotees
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
      inst.castShadow = true;
      inst.receiveShadow = true;
      for (let i = 0; i < transforms.length; i++) {
        const t = transforms[i];
        dummy.position.set(t.x, t.y, t.z);
        dummy.rotation.set(0, t.rotY || 0, 0);
        dummy.scale.set(t.sx || 1, 1, 1);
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
    const edges = [
      [0, 8.22, 12.66, 29.8, 0.14, 0.16],
      [0, 8.22, -19.26, 29.8, 0.14, 0.16],
      [-14.86, 8.22, -3.3, 0.16, 0.14, 32.0],
      [14.86, 8.22, -3.3, 0.16, 0.14, 32.0],
    ];
    for (const [x, y, z, w, h, d] of edges) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), this.ledStripMat);
      bar.position.set(x, y, z);
      parent.add(bar);
    }
  }

  _addDhwajaFlags() {
    const flagGeo = new THREE.PlaneGeometry(2.8, 1.05, 22, 6);
    const pos = flagGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      pos.setX(i, pos.getX(i) + 1.4);
    }
    flagGeo.computeVertexNormals();

    for (const pole of DHWAJA_POLES) {
      const uTime = { value: 0 };
      const uWind = { value: 1.0 };
      const uPhase = { value: Math.random() * 10 };
      const mat = new THREE.ShaderMaterial({
        side: THREE.DoubleSide,
        uniforms: { uTime, uWind, uPhase },
        vertexShader: `
          uniform float uTime;
          uniform float uWind;
          uniform float uPhase;
          varying vec2 vUv;
          void main() {
            vUv = uv;
            vec3 p = position;
            float env = smoothstep(0.0, 0.9, p.x / 2.8);
            float w = clamp(uWind, 0.15, 3.0);
            p.z += sin(p.x * 2.6 - uTime * (3.6 + w * 1.4) + uPhase) * (0.14 + 0.11 * w) * env;
            p.z += cos(p.x * 5.2 - uTime * (6.2 + w * 2.1) + uPhase) * 0.035 * w * env;
            p.y += cos(p.x * 2.0 - uTime * 3.0 + uPhase) * 0.055 * env;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
          }
        `,
        fragmentShader: `
          varying vec2 vUv;
          void main() {
            vec3 whiteBand = vec3(0.97, 0.95, 0.90);
            vec3 saffron = vec3(0.95, 0.36, 0.09);
            vec3 crimson = vec3(0.75, 0.13, 0.09);
            float b = vUv.y;
            vec3 col = b > 0.62 ? whiteBand : (b > 0.25 ? saffron : crimson);
            gl_FragColor = vec4(col, 1.0);
          }
        `,
      });
      this.flagUniforms.push({ uTime, uWind });
      const flag = new THREE.Mesh(flagGeo, mat);
      flag.position.set(pole.x, pole.y - 0.55, pole.z);
      flag.scale.setScalar(pole.scale);
      flag.castShadow = true;
      this.scene.add(flag);
    }
  }

  _buildScooter(bodyMat, trimMat, tireMat, chromeMat) {
    const sc = new THREE.Group();
    // Wheels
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
    // Floorboard
    const deck = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 0.64), trimMat);
    deck.position.set(0, 0.32, 0.05);
    sc.add(deck);
    // Curved rear body fairing
    const rearBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.26, 0.58, 6, 12), bodyMat);
    rearBody.rotation.x = Math.PI / 2;
    rearBody.scale.set(0.95, 1.0, 0.72);
    rearBody.position.set(0, 0.56, -0.34);
    rearBody.castShadow = true;
    sc.add(rearBody);
    // Sculpted seat
    const seat = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.52, 6, 10), trimMat);
    seat.rotation.x = Math.PI / 2;
    seat.scale.set(1.05, 1.0, 0.45);
    seat.position.set(0, 0.78, -0.30);
    sc.add(seat);
    // Front curved apron + steering column
    const apron = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.72, 10), bodyMat);
    apron.position.set(0, 0.66, 0.42);
    apron.rotation.x = -0.22;
    apron.castShadow = true;
    sc.add(apron);
    // Handlebar + headlight + mirrors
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
    campus.name = 'aksharwadi_campus_v3';

    // 1. Elevated campus slab (Y = WALKWAY_Y = 0.64)
    const walkwayBase = new THREE.Mesh(new THREE.BoxGeometry(96, WALKWAY_Y, 110.5), this.materials.walkway);
    walkwayBase.position.set(0, WALKWAY_Y / 2, 9.25);
    walkwayBase.receiveShadow = true;
    campus.add(walkwayBase);
    this.pickableMeshes.push(walkwayBase);

    // 2. Foreground diagonal diamond-mosaic plaza + 4 broad Akshar Dwar steps + steel handrails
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
    for (const rx of [-5.8, 5.8]) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.3, 10), this.materials.steel);
      bar.position.set(rx, 1.05, 65.5);
      bar.rotation.x = Math.PI * 0.41;
      campus.add(bar);
      for (const [pz, py] of [[66.5, 0.45], [64.5, 1.05]]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.9, 10), this.materials.steel);
        post.position.set(rx, py, pz);
        campus.add(post);
      }
    }

    // 3. Grey Interlocking Paver Parking Court + Contoured Scooters + Orange Traffic Cones (n4s8oo.jpg!)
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

    // Orange safety cones with white reflective collars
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
      new THREE.PlaneGeometry(280, 14),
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

    // 5. Realistic GLSL Animated Reflecting Water Channels flanking Nilkanth Varni!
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

    // 6. Rear Cream-Tiled Axial Walkway & Grey Interlocking Aprons (8ekiki.jpg — plants added by biophilicFoliage.js!)
    const rearPath = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.10, 26), this.materials.terraceWhite);
    rearPath.position.set(0, WALKWAY_Y + 0.05, -35.5);
    rearPath.receiveShadow = true;
    campus.add(rearPath);
    this.pickableMeshes.push(rearPath);

    for (const side of [-1, 1]) {
      const rApron = new THREE.Mesh(new THREE.BoxGeometry(19, 0.06, 22), this.materials.interlockPaver);
      rApron.position.set(side * 14.5, WALKWAY_Y + 0.03, -35.5);
      rApron.receiveShadow = true;
      campus.add(rApron);
    }

    // 7. Terracotta-Pink Front Wings, Covered Parikrama & Rear Sabha (backed behind GPU-instanced Sculta Arched Bays!)
    const backingMat = new THREE.MeshStandardMaterial({ color: 0x623b32, roughness: 0.88 });
    const buildings = [
      { x: -30.5, z: 54.5, w: 25.0, h: 5.2, d: 14.6, mat: backingMat },
      { x: 30.5, z: 54.5, w: 25.0, h: 5.2, d: 14.6, mat: backingMat },
      { x: -42.5, z: 8.0, w: 5.4, h: 5.15, d: 76.0, mat: backingMat },
      { x: 42.5, z: 8.0, w: 5.4, h: 5.15, d: 76.0, mat: backingMat },
      { x: -24, z: -56.0, w: 32, h: 11.2, d: 12, mat: this.materials.sandstonePink },
      { x: 24, z: -56.0, w: 32, h: 11.2, d: 12, mat: this.materials.sandstonePink },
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

    // GPU-Instanced Arched Terracotta-Pink Sculta Colonnade Bays!
    this._addInstancedProto(
      colonnadeBayProto,
      COLONNADE_BAY_PLACEMENTS.map((p) => ({ x: p.x, y: WALKWAY_Y, z: p.z, rotY: p.rotY || 0, sx: 1 })),
      0.38,
      'campus_colonnade_bays',
      campus,
      true
    );

    // GPU-Instanced Terracotta-Pink Octagonal Ribbed Chhatri Kiosks!
    this._addInstancedProto(
      chhatriProto,
      [
        { x: -20, y: WALKWAY_Y + 5.62, z: 48.0 },
        { x: 20, y: WALKWAY_Y + 5.62, z: 48.0 },
        { x: -42.5, y: WALKWAY_Y + 5.56, z: 32.0 },
        { x: -42.5, y: WALKWAY_Y + 5.56, z: 12.0 },
        { x: -42.5, y: WALKWAY_Y + 5.56, z: -12.0 },
        { x: 42.5, y: WALKWAY_Y + 5.56, z: 32.0 },
        { x: 42.5, y: WALKWAY_Y + 5.56, z: 12.0 },
        { x: 42.5, y: WALKWAY_Y + 5.56, z: -12.0 },
      ],
      0.36,
      'parikrama_chhatris',
      campus,
      true
    );

    // 8. Brass garden path bollard lamps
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

    // 9. Realistic Textured Two-Sided Bhavnagar Skyline!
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
      const bz = -96 - (i % 2) * 8;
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

    // Modern curtain-wall glass commercial towers (pt4ktx.jpg!)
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
      this.skyDome?.uniforms?.uSunDir?.value?.set(sx, sy, sz).normalize();
      this.renderer.shadowMap.needsUpdate = true;
      return;
    }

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
    if (this.ledStripMat) {
      const ledColor = cfg.ledAccentColor ?? 0xff3b9a;
      const ledInt = typeof cfg.ledAccentIntensity === 'number' ? cfg.ledAccentIntensity : 0.0;
      this.ledStripMat.color.setHex(ledColor);
      this.ledStripMat.emissive.setHex(ledColor);
      this.ledStripMat.emissiveIntensity = moodId === 'twilight' ? Math.max(2.6, ledInt * 2.6) : moodId === 'night' ? ledInt * 1.8 : 0.0;
    }
    this.renderer.shadowMap.needsUpdate = true;
  }

  setWindMultiplier(val) {
    this.windMultiplier = THREE.MathUtils.clamp(Number(val) || 1.0, 0.1, 3.0);
  }

  setSunElevationOverride(deg) {
    this.sunElevationOverride = deg == null ? null : THREE.MathUtils.clamp(Number(deg), 8, 78);
    this._applySunVector();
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
    this.camAnim = {
      t: 0,
      dur: 1.05,
      fromPos: this.camera.position.clone(),
      toPos,
      fromTarget: this.controls.target.clone(),
      toTarget,
      fromFov: this.camera.fov,
      toFov: p.fov,
    };
  }

  setAutoOrbit(enabled) {
    this.autoOrbit = enabled;
    if (enabled) this.camAnim = null;
  }

  setDevoteesVisible(visible) {
    if (this.devotees) this.devotees.group.visible = visible;
  }

  setAudioMuted(muted) {
    if (!muted) this.audio.start();
    this.audio.setMuted(muted);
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

    // Update sky, biophilic foliage, water ripples, petals, particles, birds & devotees
    this.skyDome?.update(this.elapsed, wind);
    this.foliage?.update?.(this.elapsed, wind);
    for (const w of this.waterSurfaces) w.update(this.elapsed, wind);
    this.fallingPetals?.update?.(this.elapsed, wind);
    this.particles?.update?.(this.elapsed, wind);
    this.birds?.update?.(this.elapsed);
    this.devotees?.update?.(this.elapsed);

    // Waving BAPS Dhwaja cloth flags
    for (const fu of this.flagUniforms) {
      fu.uTime.value = this.elapsed;
      fu.uWind.value = wind.strength;
    }

    // Gentle pendulum sway physics on hanging brass sanctum bells
    for (let i = 0; i < this.hangingBells.length; i++) {
      const b = this.hangingBells[i];
      b.rotation.z = Math.sin(this.elapsed * 1.45 + i * 1.9) * 0.014 * Math.min(2.2, wind.strength);
    }

    // Calm glare-free sanctum fill flicker
    for (let i = 0; i < this.flickerLights.length; i++) {
      const l = this.flickerLights[i];
      const base = l.userData.baseIntensity || 3.5;
      const mult = this.mood === 'night' ? 1.15 : this.mood === 'twilight' ? 0.85 : 0.25;
      l.intensity = base * mult * (0.95 + Math.sin(this.elapsed * 4.5 + i * 1.7) * 0.05);
    }

    // Smooth camera preset / double-tap focus vs auto-orbit vs true free-roam walk & Q/E fly!
    if (this.camAnim) {
      this.camAnim.t += dt / this.camAnim.dur;
      const raw = Math.min(1, this.camAnim.t);
      const e = raw < 0.5 ? 4 * raw * raw * raw : 1 - Math.pow(-2 * raw + 2, 3) / 2;
      this.camera.position.lerpVectors(this.camAnim.fromPos, this.camAnim.toPos, e);
      this.controls.target.lerpVectors(this.camAnim.fromTarget, this.camAnim.toTarget, e);
      this.camera.fov = this.camAnim.fromFov + (this.camAnim.toFov - this.camAnim.fromFov) * e;
      this.camera.updateProjectionMatrix();
      if (raw >= 1) {
        this.walkPhysics.reset(this.camera.position);
        this.camAnim = null;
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
        const flySpeed = (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') ? 16 : 9) * dt;
        const dy = (this.keys.has('KeyE') ? 1 : 0) - (this.keys.has('KeyQ') ? 1 : 0);
        this.camera.position.y += dy * flySpeed;
        this.controls.target.y += dy * flySpeed;
      }
      if (hasWalk) {
        const sprint = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') ? 1.85 : 1.0;
        const isElevated = this.camera.position.y > getWalkableGroundY(this.camera.position.x, this.camera.position.z) + 3.2;
        if (isElevated) {
          // Smooth unrestricted free-fly horizontal movement when elevated above eye height
          const fwd = new THREE.Vector3().subVectors(this.controls.target, this.camera.position);
          fwd.y = 0;
          if (fwd.lengthSq() < 1e-4) fwd.set(0, 0, -1);
          else fwd.normalize();
          const right = new THREE.Vector3().crossVectors(fwd, THREE.Object3D.DEFAULT_UP).normalize();
          let mf = (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0) - (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0) + this.touchMoveVec.y;
          let mr = (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) - (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0) + this.touchMoveVec.x;
          const step = new THREE.Vector3().addScaledVector(fwd, mf).addScaledVector(right, mr).multiplyScalar(14 * sprint * dt);
          this.camera.position.add(step);
          this.controls.target.add(step);
        } else {
          this.walkPhysics.step(dt, this.camera.position, this.controls.target, this.keys, this.touchMoveVec);
        }
      }
    }

    // Ground/terrain clearance clamp so upward orbit NEVER clips underground
    const minGroundY = getWalkableGroundY(this.camera.position.x, this.camera.position.z) + 0.35;
    if (this.camera.position.y < minGroundY) {
      this.camera.position.y = minGroundY;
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
    return this.gpuInfo.webgpuAvailable ? 'Three.js v3 · WebGL2 (GPU)' : 'Three.js v3 · WebGL2';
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
