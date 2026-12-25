/**
 * Aksharwadi BAPS Mandir (Bhavnagar) v2 — Three.js Photorealistic Flagship Engine
 * Integrates:
 *   - All 8 watertight Sculta-3D v2 GLBs (5-Shikhar Mandir, 3 Rear Samaran Bastions, Akshar Dwar, etc.)
 *   - Original real-photo rock & sandstone PBR suite + diamond mosaic + interlocking pavers
 *   - Sculpted Golden Nilkanth Varni Murti + 4 Bronze Saint Statues + Exact Bilingual Signage
 *   - 3D Bhavnagar/Saurashtra Terrain + Stair/Collision Walk Physics (WASD + Mobile Joystick)
 *   - Rayleigh+Mie Physical Sky Dome + Volumetric Cumulus Clouds + Sunbeams + Magenta LED Cornice
 *   - GPU Particle System (incense motes, aarti embers, water mist) + Coastal Wind + Circling Birds
 *   - Optional Web Audio Temple Bells + Optional Devotee Walkers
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
} from '../materials/pbrTextures.js';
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
  WalkPhysicsController,
} from '../world/terrain3d.js';
import {
  SKY_MOODS,
  createPhysicalSkyDome,
  createVolumetricSunbeams,
} from '../world/skyPhysics.js';
import {
  getCoastalWind,
  createTempleParticles,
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
    this.mood = 'sunset';
    this.currentPresetId = 'drone';
    this.autoOrbit = false;
    this.clock = new THREE.Clock();
    this.elapsed = 0;

    // Animated world refs
    this.flagUniforms = [];
    this.flickerLights = [];
    this.bollardGlows = [];
    this.uplights = [];
    this.waterMats = [];
    this.palmCrowns = [];
    this.ledStripMat = null;
    this.skyDome = null;
    this.sunbeams = null;
    this.particles = null;
    this.birds = null;
    this.devotees = null;
    this.audio = createAmbientAudio();

    // Controls & Walk Physics
    this.camAnim = null;
    this.keys = new Set();
    this.touchMoveVec = { x: 0, y: 0 };
    this.walkPhysics = new WalkPhysicsController();

    // WebGL2 Renderer (high-performance GPU preference, cached shadows!)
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
    this.scene.fog = new THREE.FogExp2(0xd8a882, 0.0036);

    this.camera = new THREE.PerspectiveCamera(
      46,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.2,
      460
    );
    const p0 = CAMERA_PRESETS[0];
    this.camera.position.set(...p0.position);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(...p0.target);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.maxDistance = 175;
    this.controls.minDistance = 1.6;
    this.controls.maxPolarAngle = Math.PI * 0.495;
    this.controls.addEventListener('start', () => {
      this.camAnim = null;
      this.autoOrbit = false;
    });
    this.controls.update();

    // Post-processing (selective Unreal Bloom)
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(container.clientWidth, container.clientHeight),
      0.22,
      0.5,
      0.86
    );
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());

    // PMREM IBL Generator
    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    this.pmrem.compileEquirectangularShader();
    this.envTarget = null;

    // Shared real-photo PBR textures & materials
    this.textures = getPBRTextures(Math.min(preset.anisotropy, this.renderer.capabilities.getMaxAnisotropy()));
    this.materials = this._createMaterials();

    // Physical Sky Dome + Sunbeams + Terrain
    this.skyDome = createPhysicalSkyDome('sunset');
    this.scene.add(this.skyDome.mesh);
    this.sunbeams = createVolumetricSunbeams('sunset');
    this.scene.add(this.sunbeams.group);
    this.scene.add(createSurroundingTerrain());

    this._setupLights();

    this._onResize = () => this.resize();
    this._onKeyDown = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      this.keys.add(e.code);
    };
    this._onKeyUp = (e) => this.keys.delete(e.code);
    window.addEventListener('resize', this._onResize);
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
  }

  _createMaterials() {
    const t = this.textures;
    return {
      sandstoneOchre: new THREE.MeshStandardMaterial({
        color: 0xf7eee6,
        map: (t.sandstoneOchre || t.sandstoneWarm).map,
        normalMap: (t.sandstoneOchre || t.sandstoneWarm).normalMap,
        normalScale: new THREE.Vector2(0.95, 0.95),
        roughnessMap: (t.sandstoneOchre || t.sandstoneWarm).roughnessMap,
        roughness: 0.72,
        metalness: 0.02,
      }),
      sandstonePink: new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: t.sandstonePink.map,
        normalMap: t.sandstonePink.normalMap,
        normalScale: new THREE.Vector2(0.85, 0.85),
        roughnessMap: t.sandstonePink.roughnessMap,
        roughness: 0.74,
        metalness: 0.02,
      }),
      sandstoneDark: new THREE.MeshStandardMaterial({
        color: 0xf2e4da,
        map: t.sandstoneDark.map,
        normalMap: t.sandstoneDark.normalMap,
        normalScale: new THREE.Vector2(1.05, 1.05),
        roughnessMap: t.sandstoneDark.roughnessMap,
        roughness: 0.78,
        metalness: 0.02,
      }),
      sandstoneWarm: new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: t.sandstoneWarm.map,
        normalMap: t.sandstoneWarm.normalMap,
        normalScale: new THREE.Vector2(0.8, 0.8),
        roughnessMap: t.sandstoneWarm.roughnessMap,
        roughness: 0.66,
        metalness: 0.02,
      }),
      marble: new THREE.MeshPhysicalMaterial({
        color: 0xfffdf8,
        map: t.marble.map,
        normalMap: t.marble.normalMap,
        normalScale: new THREE.Vector2(0.24, 0.24),
        roughnessMap: t.marble.roughnessMap,
        roughness: 0.22,
        metalness: 0.02,
        clearcoat: 0.55,
        clearcoatRoughness: 0.16,
      }),
      terraceWhite: new THREE.MeshStandardMaterial({
        color: 0xf4f0e8,
        roughness: 0.54,
        metalness: 0.02,
      }),
      darkRunner: new THREE.MeshStandardMaterial({
        color: 0x3b3533,
        roughness: 0.28,
        metalness: 0.08,
      }),
      steel: new THREE.MeshStandardMaterial({
        color: 0xd8dde2,
        metalness: 0.92,
        roughness: 0.18,
      }),
      gold: new THREE.MeshStandardMaterial({
        color: 0xf4c44e,
        metalness: 0.96,
        roughness: 0.18,
        emissive: 0x3a2402,
        emissiveIntensity: 0.12,
      }),
      bronze: new THREE.MeshStandardMaterial({
        color: 0xb67e36,
        metalness: 0.88,
        roughness: 0.28,
      }),
      darkStone: new THREE.MeshStandardMaterial({
        color: 0x45413e,
        roughness: 0.72,
        metalness: 0.04,
      }),
      prabha: new THREE.MeshStandardMaterial({
        color: 0xffb347,
        metalness: 0.85,
        roughness: 0.2,
        emissive: 0xff9426,
        emissiveIntensity: 1.5,
      }),
      walkway: new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: (t.walkwayPattern || t.pavers).map,
        normalMap: (t.walkwayPattern || t.pavers).normalMap,
        normalScale: new THREE.Vector2(0.5, 0.5),
        roughness: 0.66,
      }),
      diamondMosaic: new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: (t.diamondMosaic || t.pavers).map,
        normalMap: (t.diamondMosaic || t.pavers).normalMap,
        normalScale: new THREE.Vector2(0.45, 0.45),
        roughness: 0.58,
      }),
      interlockPaver: new THREE.MeshStandardMaterial({
        color: 0xd4d2ce,
        map: (t.interlockPaver || t.pavers).map,
        normalMap: (t.interlockPaver || t.pavers).normalMap,
        normalScale: new THREE.Vector2(0.55, 0.55),
        roughness: 0.78,
      }),
      lawn: new THREE.MeshStandardMaterial({
        map: t.lawn.map,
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

    // Apply baked Sculta-3D crevice AO (COLOR_0) strictly on meshes that carry it
    if (mesh.geometry?.attributes?.color) {
      if (!baseMat.userData._aoVariant) {
        const aoMat = baseMat.clone();
        aoMat.vertexColors = true;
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
    this.hemiLight = new THREE.HemisphereLight(0xb2bdd9, 0x6e4a35, 0.9);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffb46e, 3.2);
    this.sunLight.position.set(-18, 22, -74);
    this.sunLight.castShadow = true;
    const sSize = this.governor.preset.shadowSize;
    this.sunLight.shadow.mapSize.set(sSize, sSize);
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 250;
    const d = 76;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.05;
    this.scene.add(this.sunLight);

    this.fillLight = new THREE.DirectionalLight(0x8ab4e8, 0.45);
    this.fillLight.position.set(48, 26, 52);
    this.scene.add(this.fillLight);

    for (const cfg of SANCTUM_LIGHTS) {
      const pt = new THREE.PointLight(cfg.color, cfg.intensity, cfg.distance, 1.5);
      pt.position.set(cfg.x, cfg.y, cfg.z);
      pt.userData.baseIntensity = cfg.intensity;
      this.scene.add(pt);
      this.flickerLights.push(pt);
    }

    for (const [x, y, z] of UPLIGHT_POSITIONS) {
      const ul = new THREE.PointLight(0xffaa4d, 0, 28, 1.5);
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
    templeRoot.name = 'aksharwadi_mandir_v2';
    this.scene.add(templeRoot);

    // 1. Hero static Sculta-3D v2 Mandir modules
    for (const key of ['jagati_plinth', 'mandir_superstructure', 'garbhagruha_sinhasan']) {
      const root = assets[key];
      const uvScale = key === 'jagati_plinth' ? 0.16 : 0.24;
      root.traverse((obj) => {
        if (obj.isMesh) this._upgradeMeshMaterial(obj, uvScale);
      });
      templeRoot.add(root);
    }

    // 2. GPU-Instanced Carved Columns, Toranas & Rear Slotted Balustrades
    this._addInstancedProto(
      assets.carved_column,
      COLUMN_POSITIONS.map(([cx, cz]) => ({ x: cx, y: DECK_Y, z: cz, rotY: 0, sx: 1 })),
      0.44,
      'colonnade_instanced',
      templeRoot
    );
    this._addInstancedProto(
      assets.torana_arch,
      TORANA_PLACEMENTS.map((p) => ({ x: p.x, y: SOFFIT_Y, z: p.z, rotY: p.rotY || 0, sx: p.sx || 1 })),
      0.48,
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

    // 3. Twilight/Sunset Pink-Magenta LED Cornice Strip around Mandir Roofline (EXACT Photo 4!)
    this._addMagentaLedCornice(templeRoot);

    // 4. Free-Standing Open Triple-Arched AKSHAR DWAR + Suspended "अक्षर द्वार" Plaque!
    const aksharDwar = assets.akshar_dwar;
    aksharDwar.traverse((obj) => {
      if (obj.isMesh) this._upgradeMeshMaterial(obj, 0.25);
    });
    aksharDwar.position.set(...AKSHAR_DWAR_POS);
    this.scene.add(aksharDwar);

    const plaque = createAksharDwarPlaque();
    plaque.position.set(AKSHAR_DWAR_POS[0], WALKWAY_Y + 4.95, AKSHAR_DWAR_POS[2]);
    this.scene.add(plaque);

    // 5. Colossal Golden Nilkanth Varni Murti on axis + 4 Flanking Bronze Saint Statues
    const nilkanth = createNilkanthVarniGroup(this.materials.gold, this.materials.darkStone);
    nilkanth.position.set(...NILKANTH_VARNI_POS);
    this.scene.add(nilkanth);

    for (const [sx, sy, sz, rotY] of BRONZE_STATUE_POSITIONS) {
      const st = createBronzeSaintStatue(this.materials.bronze, this.materials.darkStone);
      st.position.set(sx, sy, sz);
      st.rotation.y = rotY;
      this.scene.add(st);
    }

    // 6. Curved White Gujarati BAPS Corner Signboard in Parking Court (Photo 2!)
    const sign = createBapsCornerSignboard();
    sign.position.set(27.5, 0.0, 68.5);
    sign.rotation.y = -0.36;
    this.scene.add(sign);

    // 7. 5 Animated Waving BAPS Dhwaja Flags atop all 5 Shikhars
    this._addDhwajaFlags();

    // 8. Complete Real-Photo Campus Grounds, Colonnades, Chhatris, Gardens, Scooters & Dual Skyline
    this._buildFullCampus(assets.parikrama_chhatri);

    // 9. GPU Particle System, Circling Birds & Optional Devotee Walkers
    this.particles = createTempleParticles(Math.max(120, this.governor.preset.dustCount * 2), this.mood);
    this.scene.add(this.particles.group);

    this.birds = createCirclingBirds(14);
    this.scene.add(this.birds.group);

    this.devotees = createOptionalDevotees();
    this.scene.add(this.devotees.group);

    // Apply initial mood & bake shadows once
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
    const flagGeo = new THREE.PlaneGeometry(2.8, 1.05, 20, 5);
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
            p.z += sin(p.x * 2.6 - uTime * (3.6 + uWind * 1.4) + uPhase) * (0.14 + 0.12 * uWind) * env;
            p.y += cos(p.x * 2.0 - uTime * 3.0 + uPhase) * 0.06 * env;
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

  _buildFullCampus(chhatriProto) {
    const campus = new THREE.Group();
    campus.name = 'aksharwadi_campus_v2';

    // 1. Elevated campus slab (Y = WALKWAY_Y = 0.64 across Z = -46 .. +64.5)
    const walkwayBase = new THREE.Mesh(new THREE.BoxGeometry(96, WALKWAY_Y, 110.5), this.materials.walkway);
    walkwayBase.position.set(0, WALKWAY_Y / 2, 9.25);
    walkwayBase.receiveShadow = true;
    campus.add(walkwayBase);

    // 2. Foreground diagonal diamond-mosaic plaza (Z = 64.5 .. 74) + 4 broad Akshar Dwar steps!
    const foreMosaic = new THREE.Mesh(new THREE.BoxGeometry(36, 0.04, 11), this.materials.diamondMosaic);
    foreMosaic.position.set(-4, 0.02, 70.5);
    foreMosaic.receiveShadow = true;
    campus.add(foreMosaic);

    // 4 broad terracotta-trimmed steps up to Akshar Dwar forecourt (Z = 66.5 -> 64.5, Y = 0 -> 0.64)
    for (let i = 0; i < 4; i++) {
      const step = new THREE.Mesh(
        new THREE.BoxGeometry(28, 0.16, 0.55 * (4 - i)),
        i % 2 === 0 ? this.materials.sandstonePink : this.materials.walkway
      );
      step.position.set(0, 0.08 + i * 0.16, 64.5 + (0.55 * (4 - i)) / 2);
      step.receiveShadow = true;
      campus.add(step);
    }
    // Stainless steel handrails flanking Akshar Dwar entry steps (Photo 3!)
    for (const rx of [-5.8, 5.8]) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.3, 8), this.materials.steel);
      bar.position.set(rx, 1.05, 65.5);
      bar.rotation.x = Math.PI * 0.41;
      campus.add(bar);
      for (const [pz, py] of [[66.5, 0.45], [64.5, 1.05]]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.9, 8), this.materials.steel);
        post.position.set(rx, py, pz);
        campus.add(post);
      }
    }

    // 3. Grey Interlocking Paver Parking Court (front-right, Photo 2!) + Scooters!
    const parking = new THREE.Mesh(new THREE.BoxGeometry(34, 0.05, 14), this.materials.interlockPaver);
    parking.position.set(27, 0.025, 69.5);
    parking.receiveShadow = true;
    campus.add(parking);

    // Subtle parked two-wheelers/scooters (Photo 2!)
    const scooterBodyMat = new THREE.MeshStandardMaterial({ color: 0x2a2f38, roughness: 0.4, metalness: 0.4 });
    const scooterAltMat = new THREE.MeshStandardMaterial({ color: 0x7b2c2a, roughness: 0.4, metalness: 0.3 });
    for (let i = 0; i < 6; i++) {
      const sx = 17 + (i % 3) * 2.8;
      const sz = 66.5 + Math.floor(i / 3) * 3.8;
      const sc = new THREE.Group();
      sc.position.set(sx, 0.05, sz);
      sc.rotation.y = 0.25 + (i % 2) * 0.1;
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.72, 1.55), i % 2 === 0 ? scooterBodyMat : scooterAltMat);
      b.position.y = 0.56;
      b.castShadow = true;
      sc.add(b);
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.85), this.materials.darkStone);
      seat.position.set(0, 0.94, 0.15);
      sc.add(seat);
      campus.add(sc);
    }

    // 4. Outer Waghawadi compound wall + dark metal sliding gates + Aksharwadi Marg road
    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(280, 14),
      new THREE.MeshStandardMaterial({ color: 0x35373e, roughness: 0.88 })
    );
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0.01, 83.5);
    road.receiveShadow = true;
    campus.add(road);

    const fenceMat = new THREE.MeshStandardMaterial({ color: 0x3a2e28, metalness: 0.75, roughness: 0.35 });
    for (const [fx, fw] of [[-26, 38], [26, 38]]) {
      const w = new THREE.Mesh(new THREE.BoxGeometry(fw, 1.4, 0.55), this.materials.sandstonePink);
      w.position.set(fx, 0.7, 76.2);
      w.castShadow = true;
      campus.add(w);
      const g = new THREE.Mesh(new THREE.BoxGeometry(fw, 1.0, 0.08), fenceMat);
      g.position.set(fx, 1.9, 76.2);
      campus.add(g);
    }

    // 5. Flanking Rectangular Reflecting Water Channels beside Nilkanth Varni (Photos 1 & 2!)
    for (const sx of [-7.2, 7.2]) {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.34, 12.6), this.materials.darkStone);
      curb.position.set(sx, WALKWAY_Y + 0.17, 31.0);
      curb.receiveShadow = true;
      campus.add(curb);

      const waterMat = new THREE.MeshPhysicalMaterial({
        color: 0x205262,
        roughness: 0.05,
        metalness: 0.18,
        clearcoat: 1.0,
        clearcoatRoughness: 0.03,
        transparent: true,
        opacity: 0.88,
      });
      const water = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 12.0), waterMat);
      water.rotation.x = -Math.PI / 2;
      water.position.set(sx, WALKWAY_Y + 0.35, 31.0);
      campus.add(water);
      this.waterMats.push(waterMat);
    }

    // 6. Ornate Symmetrical Curved Topiary Parterre Gardens (Photos 1 & 2!)
    const hedgeGreen = new THREE.MeshStandardMaterial({ color: 0x2d622a, roughness: 0.88 });
    const hedgeLime = new THREE.MeshStandardMaterial({ color: 0x7ea428, roughness: 0.86 });
    const hedgeBurgundy = new THREE.MeshStandardMaterial({ color: 0x562a34, roughness: 0.86 });

    for (const side of [-1, 1]) {
      // Main lush curved lawn beds flanking the grand walkway
      const gBed = new THREE.Mesh(new THREE.BoxGeometry(19.5, 0.10, 22.0), this.materials.lawn);
      gBed.position.set(side * 20.5, WALKWAY_Y + 0.05, 37.5);
      gBed.receiveShadow = true;
      campus.add(gBed);

      // Ornamental concentric hedge rings + specimen mini-tree
      for (const [hx, hz, r] of [[side * 16.5, 30.0, 3.2], [side * 22.5, 42.0, 3.8], [side * 17.0, 48.0, 2.8]]) {
        const ring1 = new THREE.Mesh(new THREE.TorusGeometry(r, 0.42, 8, 28), hedgeGreen);
        ring1.rotation.x = Math.PI / 2;
        ring1.position.set(hx, WALKWAY_Y + 0.35, hz);
        campus.add(ring1);
        const ring2 = new THREE.Mesh(new THREE.TorusGeometry(r * 0.62, 0.28, 8, 24), hedgeLime);
        ring2.rotation.x = Math.PI / 2;
        ring2.position.set(hx, WALKWAY_Y + 0.38, hz);
        campus.add(ring2);
        const bush = new THREE.Mesh(new THREE.SphereGeometry(r * 0.36, 12, 8), side > 0 ? hedgeGreen : hedgeBurgundy);
        bush.scale.y = 0.72;
        bush.position.set(hx, WALKWAY_Y + 0.9, hz);
        bush.castShadow = true;
        campus.add(bush);
      }

      // Square brick-bordered planters along path edges
      for (const pz of [28, 35, 42, 49, 55]) {
        const pBox = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.42, 2.1), this.materials.sandstoneDark);
        pBox.position.set(side * 10.6, WALKWAY_Y + 0.21, pz);
        pBox.castShadow = true;
        campus.add(pBox);
        const shrub = new THREE.Mesh(new THREE.DodecahedronGeometry(0.75, 1), hedgeGreen);
        shrub.position.set(side * 10.6, WALKWAY_Y + 0.78, pz);
        shrub.castShadow = true;
        campus.add(shrub);
      }
    }

    // 7. Rear Cream-Tiled Axial Walkway, Linear Shrub Beds & Grey Paver Aprons (Photo 7!)
    const rearPath = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.10, 26), this.materials.terraceWhite);
    rearPath.position.set(0, WALKWAY_Y + 0.05, -35.5);
    rearPath.receiveShadow = true;
    campus.add(rearPath);

    for (const side of [-1, 1]) {
      const rApron = new THREE.Mesh(new THREE.BoxGeometry(19, 0.06, 22), this.materials.interlockPaver);
      rApron.position.set(side * 14.5, WALKWAY_Y + 0.03, -35.5);
      rApron.receiveShadow = true;
      campus.add(rApron);

      const hedgeRow = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.65, 18), hedgeGreen);
      hedgeRow.position.set(side * 3.4, WALKWAY_Y + 0.35, -34.5);
      hedgeRow.castShadow = true;
      campus.add(hedgeRow);

      // Raised brown planter holding the twin iconic spherical green trees (Photo 7!)
      const sp = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.65, 4.8), this.materials.sandstoneDark);
      sp.position.set(side * 11.5, WALKWAY_Y + 0.32, -36.5);
      sp.castShadow = true;
      campus.add(sp);
    }

    // 8. Terracotta-Pink Covered Perimeter Colonnades + Front Hall Wings + Rear Dharmashala (Photos 1 & 2!)
    const buildings = [
      // Left & Right front campus wings flanking Akshar Dwar courtyard
      { x: -30.5, z: 54.5, w: 26, h: 6.2, d: 15 },
      { x: 30.5, z: 54.5, w: 26, h: 6.2, d: 15 },
      // Left & Right covered Parikrama colonnades
      { x: -42.5, z: 8.0, w: 5.8, h: 5.2, d: 78 },
      { x: 42.5, z: 8.0, w: 5.8, h: 5.2, d: 78 },
      // Rear 2-story pink Sabha/Dharmashala complex sitting well behind the back walkway
      { x: -24, z: -56.0, w: 32, h: 11.5, d: 12 },
      { x: 24, z: -56.0, w: 32, h: 11.5, d: 12 },
    ];
    for (const b of buildings) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), this.materials.sandstonePink);
      m.position.set(b.x, WALKWAY_Y + b.h / 2, b.z);
      m.castShadow = true;
      m.receiveShadow = true;
      campus.add(m);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.7, 0.42, b.d + 0.7), this.materials.sandstoneDark);
      roof.position.set(b.x, WALKWAY_Y + b.h + 0.21, b.z);
      campus.add(roof);
      const top = new THREE.Mesh(new THREE.BoxGeometry(b.w - 0.6, 0.16, b.d - 0.6), this.materials.terraceWhite);
      top.position.set(b.x, WALKWAY_Y + b.h + 0.46, b.z);
      campus.add(top);
    }

    // GPU-Instanced Terracotta-Pink Chhatri Kiosks atop perimeter colonnades (Photos 1 & 2!)
    this._addInstancedProto(
      chhatriProto,
      [
        { x: -20, y: WALKWAY_Y + 6.62, z: 48.0 },
        { x: 20, y: WALKWAY_Y + 6.62, z: 48.0 },
        { x: -42.5, y: WALKWAY_Y + 5.62, z: 32.0 },
        { x: -42.5, y: WALKWAY_Y + 5.62, z: 12.0 },
        { x: -42.5, y: WALKWAY_Y + 5.62, z: -12.0 },
        { x: 42.5, y: WALKWAY_Y + 5.62, z: 32.0 },
        { x: 42.5, y: WALKWAY_Y + 5.62, z: 12.0 },
        { x: 42.5, y: WALKWAY_Y + 5.62, z: -12.0 },
      ],
      0.35,
      'parikrama_chhatris',
      campus,
      true
    );

    // 9. Palms, Twin Spherical Rear Trees & Lush Neem Groves
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b523e, roughness: 0.92 });
    const leafMat1 = new THREE.MeshStandardMaterial({ color: 0x2b622d, roughness: 0.82 });
    const leafMat2 = new THREE.MeshStandardMaterial({ color: 0x3b7b35, roughness: 0.8, side: THREE.DoubleSide });

    for (let i = 0; i < PALM_POSITIONS.length; i++) {
      const [px, pz] = PALM_POSITIONS[i];
      const h = (pz < -20 ? 5.2 : 9.8) + (i % 3) * 1.4;
      const g = new THREE.Group();
      g.position.set(px, WALKWAY_Y, pz);
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.32, h, 8), trunkMat);
      tr.position.y = h / 2;
      tr.castShadow = true;
      g.add(tr);

      const crown = new THREE.Group();
      crown.position.y = h;
      for (let f = 0; f < 9; f++) {
        const ang = (f / 9) * Math.PI * 2;
        const frond = new THREE.Mesh(new THREE.ConeGeometry(0.55, 3.8, 4), leafMat2);
        frond.scale.set(0.68, 1, 0.18);
        frond.position.set(Math.cos(ang) * 1.5, -0.15, Math.sin(ang) * 1.5);
        frond.rotation.z = -Math.PI * 0.42;
        frond.rotation.y = -ang;
        frond.castShadow = true;
        crown.add(frond);
      }
      g.add(crown);
      this.palmCrowns.push(crown);
      campus.add(g);
    }

    // Twin iconic spherical clipped trees in Rear Photo 7!
    for (const [tx, tz, sc] of SPHERICAL_REAR_TREES) {
      const tg = new THREE.Group();
      tg.position.set(tx, WALKWAY_Y + 0.65, tz);
      tg.scale.setScalar(sc);
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.4, 3.4, 8), trunkMat);
      tr.position.y = 1.7;
      tg.add(tr);
      const sphere = new THREE.Mesh(new THREE.SphereGeometry(2.9, 16, 12), leafMat1);
      sphere.position.y = 4.5;
      sphere.scale.set(1.06, 0.88, 1.06);
      sphere.castShadow = true;
      tg.add(sphere);
      campus.add(tg);
    }

    for (let i = 0; i < CANOPY_TREE_POSITIONS.length; i++) {
      const [tx, tz, sc] = CANOPY_TREE_POSITIONS[i];
      const tg = new THREE.Group();
      tg.position.set(tx, WALKWAY_Y, tz);
      tg.scale.setScalar(sc);
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.46, 4.4, 8), trunkMat);
      tr.position.y = 2.2;
      tg.add(tr);
      for (const [cx, cy, cz, r] of [[0, 5.4, 0, 3.1], [1.6, 4.5, 0.9, 2.2], [-1.5, 4.7, -0.9, 2.1]]) {
        const c = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), i % 2 === 0 ? leafMat1 : leafMat2);
        c.position.set(cx, cy, cz);
        c.castShadow = true;
        tg.add(c);
      }
      campus.add(tg);
    }

    // 10. Brass garden path bollard lamps
    const postMat = new THREE.MeshStandardMaterial({ color: 0x3b312a, metalness: 0.78, roughness: 0.34 });
    for (const [bx, bz] of BOLLARD_POSITIONS) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 1.0, 8), postMat);
      post.position.set(bx, WALKWAY_Y + 0.5, bz);
      campus.add(post);
      const lMat = new THREE.MeshStandardMaterial({
        color: 0xffdf9e,
        emissive: 0xffa838,
        emissiveIntensity: 0.3,
      });
      const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.28, 8), lMat);
      lamp.position.set(bx, WALKWAY_Y + 1.12, bz);
      campus.add(lamp);
      this.bollardGlows.push(lMat);
    }

    // 11. Two-Sided Real Bhavnagar Skyline!
    // Behind Mandir (-Z): Iconic tall grey-blue & peach residential apartment towers (Photos 1 & 2!)
    const aptGrey = new THREE.MeshStandardMaterial({ color: 0x8e9ba8, roughness: 0.85 });
    const aptPeach = new THREE.MeshStandardMaterial({ color: 0xc99c7f, roughness: 0.84 });
    for (let i = 0; i < 6; i++) {
      const bx = -58 + i * 22;
      const bw = 18;
      const bh = 28 + (i % 2) * 5;
      const bldg = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 12), i % 2 === 0 ? aptGrey : aptPeach);
      bldg.position.set(bx, bh / 2, -96 - (i % 2) * 8);
      campus.add(bldg);
      const band = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.3, bh * 0.9, 4.2), i % 2 === 0 ? aptPeach : aptGrey);
      band.position.set(bx, bh / 2, -90.5 - (i % 2) * 8);
      campus.add(band);
    }

    // Front/Right side (+Z, seen looking past Mandir in Back Shots Photos 5 & 6!): glass commercial buildings
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x4b6a7c, roughness: 0.18, metalness: 0.72 });
    const whiteTrim = new THREE.MeshStandardMaterial({ color: 0xe6e7e9, roughness: 0.65 });
    const redAccent = new THREE.MeshStandardMaterial({ color: 0x7b332d, roughness: 0.7 });
    for (const [cx, cz, cw, ch] of [[42, 108, 16, 22], [18, 118, 14, 15], [-46, 106, 18, 16]]) {
      const block = new THREE.Mesh(new THREE.BoxGeometry(cw, ch, 12), glassMat);
      block.position.set(cx, ch / 2, cz);
      campus.add(block);
      const frame = new THREE.Mesh(new THREE.BoxGeometry(cw * 0.35, ch + 0.6, 12.6), whiteTrim);
      frame.position.set(cx - cw * 0.25, ch / 2, cz);
      campus.add(frame);
      const accent = new THREE.Mesh(new THREE.BoxGeometry(cw * 0.22, ch + 0.6, 12.6), redAccent);
      accent.position.set(cx + cw * 0.35, ch / 2, cz);
      campus.add(accent);
    }

    this.scene.add(campus);
  }

  setMood(moodId) {
    const cfg = SKY_MOODS[moodId] || SKY_MOODS.sunset;
    this.mood = moodId;

    this.skyDome?.setMood(moodId, true);
    this.sunbeams?.setMood(moodId, true);
    this.particles?.setMood?.(moodId, true);
    this.birds?.setMood?.(moodId, true);

    // Update HDR IBL reflection map matching real sky mood
    const skyTex = createSkyEquirectangular(moodId);
    const newEnv = this.pmrem.fromEquirectangular(skyTex);
    skyTex.dispose();
    this.scene.environment = newEnv.texture;
    if (this.envTarget) this.envTarget.dispose();
    this.envTarget = newEnv;

    const dir = Array.isArray(cfg.sunDir) ? cfg.sunDir : [0.32, 0.15, 0.93];
    if (dir[1] < 0.08) {
      // Soft moonlight key angle above the horizon for twilight & Sandhya Aarti night
      this.sunLight.position.set(0.42 * 90, 0.54 * 90, -0.73 * 90);
    } else {
      this.sunLight.position.set(dir[0] * 95, Math.max(16, dir[1] * 95), dir[2] * 95);
    }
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
    for (const ul of this.uplights) ul.intensity = nf * 95;
    for (const bm of this.bollardGlows) bm.emissiveIntensity = 0.25 + nf * 3.0;
    this.materials.gold.emissiveIntensity = 0.12 + nf * 0.42;
    this.materials.prabha.emissiveIntensity = 1.2 + nf * 1.4;
    if (this.ledStripMat) {
      const ledColor = cfg.ledAccentColor ?? 0xff3b9a;
      const ledInt = typeof cfg.ledAccentIntensity === 'number' ? cfg.ledAccentIntensity : 0.0;
      this.ledStripMat.color.setHex(ledColor);
      this.ledStripMat.emissive.setHex(ledColor);
      this.ledStripMat.emissiveIntensity = moodId === 'twilight' ? Math.max(3.2, ledInt * 3.2) : ledInt * 3.2;
    }
    this.renderer.shadowMap.needsUpdate = true;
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
      dur: 1.15,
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
    if (this.sunLight.shadow.mapSize.x !== preset.shadowSize) {
      this.sunLight.shadow.mapSize.set(preset.shadowSize, preset.shadowSize);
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

    const wind = getCoastalWind(this.elapsed);

    // Update dynamic physical sky, sunbeams, particles, birds, devotees
    this.skyDome?.update(this.elapsed, wind);
    this.sunbeams?.update?.(this.elapsed);
    this.particles?.update?.(this.elapsed, wind);
    this.birds?.update?.(this.elapsed);
    this.devotees?.update?.(this.elapsed);

    // Waving 5 BAPS Dhwaja flags + swaying palms
    for (const fu of this.flagUniforms) {
      fu.uTime.value = this.elapsed;
      fu.uWind.value = wind.strength;
    }
    for (let i = 0; i < this.palmCrowns.length; i++) {
      this.palmCrowns[i].rotation.z = Math.sin(this.elapsed * 0.9 + i) * 0.03 * wind.strength;
      this.palmCrowns[i].rotation.x = Math.cos(this.elapsed * 0.7 + i * 1.3) * 0.025 * wind.strength;
    }

    // Subtle warm sanctum & chandelier diya flicker
    for (let i = 0; i < this.flickerLights.length; i++) {
      const l = this.flickerLights[i];
      const base = l.userData.baseIntensity || 24;
      const mult = this.mood === 'night' || this.mood === 'twilight' ? 1.55 : this.mood === 'sunset' ? 1.2 : 0.75;
      l.intensity = base * mult * (0.94 + Math.sin(this.elapsed * 5.2 + i * 1.7) * 0.06);
    }

    // Smooth camera preset fly-to vs orbit vs Physics walk controller
    if (this.camAnim) {
      this.camAnim.t += dt / this.camAnim.dur;
      const raw = Math.min(1, this.camAnim.t);
      const e = raw < 0.5 ? 4 * raw * raw * raw : 1 - Math.pow(-2 * raw + 2, 3) / 2;
      this.camera.position.lerpVectors(this.camAnim.fromPos, this.camAnim.toPos, e);
      this.controls.target.lerpVectors(this.camAnim.fromTarget, this.camAnim.toTarget, e);
      this.camera.fov = this.camAnim.fromFov + (this.camAnim.toFov - this.camAnim.fromFov) * e;
      this.camera.updateProjectionMatrix();
      if (raw >= 1) this.camAnim = null;
    } else if (this.autoOrbit) {
      const offset = this.camera.position.clone().sub(this.controls.target);
      offset.applyAxisAngle(THREE.Object3D.DEFAULT_UP, dt * 0.14);
      this.camera.position.copy(this.controls.target).add(offset);
    } else {
      const hasWalk = this.keys.size > 0 || Math.hypot(this.touchMoveVec.x, this.touchMoveVec.y) > 0.08;
      if (hasWalk) {
        this.walkPhysics.step(dt, this.camera.position, this.controls.target, this.keys, this.touchMoveVec);
      }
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
    return this.gpuInfo.webgpuAvailable ? 'Three.js · WebGL2 (GPU)' : 'Three.js · WebGL2';
  }

  dispose() {
    this.disposed = true;
    this.audio.dispose?.();
    this.skyDome?.dispose?.();
    this.sunbeams?.dispose?.();
    this.particles?.dispose?.();
    this.birds?.dispose?.();
    this.devotees?.dispose?.();
    window.removeEventListener('resize', this._onResize);
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    this.controls.dispose();
    this.composer.dispose();
    if (this.envTarget) this.envTarget.dispose();
    this.pmrem.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
