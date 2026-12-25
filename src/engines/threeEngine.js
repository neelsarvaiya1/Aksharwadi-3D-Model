/**
 * Primary Rendering Engine — Three.js (High-Performance GPU PBR Pipeline)
 * Features:
 * - Parallel loading of all 7 Sculta-3D watertight architectural GLBs
 * - Box-projected UVs + procedural PBR sandstone ashlar / Makrana marble / gold materials
 * - Dynamic PMREM equirectangular sky IBL (Morning Shangar / Golden Hour / Sandhya Aarti)
 * - Selective UnrealBloomPass for golden kalashas, sanctum diyas & night uplighting
 * - Animated GLSL waving BAPS Dhwaja flags, lotus reflection pools, drifting dust motes
 * - Lush campus grounds: compound walls, royal palms, canopy trees, bollards, Aksharwadi Marg
 * - Smooth camera preset transitions + OrbitControls + WASD free-walk exploration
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
  DECK_Y,
  SOFFIT_Y,
  COLUMN_POSITIONS,
  TORANA_PLACEMENTS,
  JAALI_PLACEMENTS,
  DHWAJA_POLES,
  SANCTUM_LIGHTS,
  UPLIGHT_POSITIONS,
  PALM_POSITIONS,
  CANOPY_TREE_POSITIONS,
  BOLLARD_POSITIONS,
  CAMERA_PRESETS,
} from '../templeLayout.js';

const MOOD_CONFIG = {
  morning: {
    sunPos: [52, 68, 46],
    sunColor: 0xfff5e4,
    sunIntensity: 3.1,
    hemiSky: 0x8cc2f2,
    hemiGround: 0xa6896d,
    hemiIntensity: 1.05,
    fogColor: 0xd5e6f4,
    fogDensity: 0.0038,
    exposure: 1.02,
    bloomStrength: 0.16,
    nightFactor: 0.0,
    waterTint: 0x2c6f82,
  },
  golden: {
    sunPos: [-64, 24, 38],
    sunColor: 0xffb973,
    sunIntensity: 3.4,
    hemiSky: 0x9aa4c4,
    hemiGround: 0x6b4735,
    hemiIntensity: 0.85,
    fogColor: 0xdba982,
    fogDensity: 0.0046,
    exposure: 1.06,
    bloomStrength: 0.24,
    nightFactor: 0.25,
    waterTint: 0x3b6572,
  },
  night: {
    sunPos: [-40, 48, -32],
    sunColor: 0x6f8cd6,
    sunIntensity: 0.55,
    hemiSky: 0x1a284f,
    hemiGround: 0x2a1b14,
    hemiIntensity: 0.42,
    fogColor: 0x0e1326,
    fogDensity: 0.0058,
    exposure: 1.18,
    bloomStrength: 0.52,
    nightFactor: 1.0,
    waterTint: 0x0e1d2b,
  },
};

export class ThreeTempleEngine {
  constructor(container, gpuInfo, governor, callbacks = {}) {
    this.container = container;
    this.gpuInfo = gpuInfo;
    this.governor = governor;
    this.callbacks = callbacks;

    this.disposed = false;
    this.mood = 'golden';
    this.currentPresetId = 'drone';
    this.autoOrbit = false;
    this.clock = new THREE.Clock();
    this.elapsed = 0;

    // Animated references
    this.flagUniforms = [];
    this.flickerLights = [];
    this.bollardGlows = [];
    this.uplights = [];
    this.waterMeshes = [];
    this.dustPoints = null;
    this.palmCrowns = [];

    // Camera transition state
    this.camAnim = null;
    this.keys = new Set();

    // Setup WebGL2 renderer with max hardware preference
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
    this.renderer.toneMappingExposure = MOOD_CONFIG.golden.exposure;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(this.renderer.domElement);

    // Scene & Camera
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(MOOD_CONFIG.golden.fogColor, MOOD_CONFIG.golden.fogDensity);

    this.camera = new THREE.PerspectiveCamera(
      46,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.2,
      460
    );
    const startPreset = CAMERA_PRESETS[0];
    this.camera.position.set(...startPreset.position);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(...startPreset.target);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.maxDistance = 155;
    this.controls.minDistance = 2.0;
    this.controls.maxPolarAngle = Math.PI * 0.495;
    this.controls.addEventListener('start', () => {
      this.camAnim = null;
      this.autoOrbit = false;
    });
    this.controls.update();

    // Post-processing (selective Bloom for gold kalashas & Sandhya Aarti glow)
    this.composer = new EffectComposer(this.renderer);
    this.renderPass = new RenderPass(this.scene, this.camera);
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(container.clientWidth, container.clientHeight),
      MOOD_CONFIG.golden.bloomStrength,
      0.55,
      0.86
    );
    this.outputPass = new OutputPass();
    this.composer.addPass(this.renderPass);
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(this.outputPass);

    // PMREM Generator for realistic sky IBL reflections on marble & gold
    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    this.pmrem.compileEquirectangularShader();
    this.envTarget = null;

    // Shared PBR textures & materials
    this.textures = getPBRTextures(Math.min(preset.anisotropy, this.renderer.capabilities.getMaxAnisotropy()));
    this.materials = this._createMaterials();

    // Lights
    this._setupLights();
    this.setMood('golden');

    // Bind listeners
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
      sandstonePink: new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: t.sandstonePink.map,
        normalMap: t.sandstonePink.normalMap,
        normalScale: new THREE.Vector2(0.85, 0.85),
        roughnessMap: t.sandstonePink.roughnessMap,
        roughness: 0.72,
        metalness: 0.02,
      }),
      sandstoneDark: new THREE.MeshStandardMaterial({
        color: 0xf4ebe6,
        map: t.sandstoneDark.map,
        normalMap: t.sandstoneDark.normalMap,
        normalScale: new THREE.Vector2(1.0, 1.0),
        roughnessMap: t.sandstoneDark.roughnessMap,
        roughness: 0.78,
        metalness: 0.02,
      }),
      sandstoneWarm: new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: t.sandstoneWarm.map,
        normalMap: t.sandstoneWarm.normalMap,
        normalScale: new THREE.Vector2(0.75, 0.75),
        roughnessMap: t.sandstoneWarm.roughnessMap,
        roughness: 0.66,
        metalness: 0.02,
      }),
      marble: new THREE.MeshPhysicalMaterial({
        color: 0xfffdf8,
        map: t.marble.map,
        normalMap: t.marble.normalMap,
        normalScale: new THREE.Vector2(0.28, 0.28),
        roughnessMap: t.marble.roughnessMap,
        roughness: 0.22,
        metalness: 0.02,
        clearcoat: 0.65,
        clearcoatRoughness: 0.14,
      }),
      marbleMatte: new THREE.MeshStandardMaterial({
        color: 0xf7f2e9,
        map: t.marble.map,
        normalMap: t.marble.normalMap,
        normalScale: new THREE.Vector2(0.35, 0.35),
        roughness: 0.42,
        metalness: 0.02,
      }),
      gold: new THREE.MeshStandardMaterial({
        color: 0xf4c44e,
        metalness: 0.96,
        roughness: 0.18,
        emissive: 0x3a2402,
        emissiveIntensity: 0.15,
      }),
      bronze: new THREE.MeshStandardMaterial({
        color: 0xc48b3b,
        metalness: 0.92,
        roughness: 0.26,
      }),
      prabha: new THREE.MeshStandardMaterial({
        color: 0xffb347,
        metalness: 0.85,
        roughness: 0.22,
        emissive: 0xff9426,
        emissiveIntensity: 1.4,
      }),
      kota: new THREE.MeshStandardMaterial({
        color: 0xd0c6b7,
        map: t.pavers.map,
        normalMap: t.pavers.normalMap,
        normalScale: new THREE.Vector2(0.55, 0.55),
        roughness: 0.68,
        metalness: 0.02,
      }),
    };
  }

  _upgradeMeshMaterial(mesh, defaultUvScale = 0.28) {
    ensureBoxProjectedUVs(mesh.geometry, defaultUvScale);
    const name = (mesh.material?.name || mesh.name || '').toLowerCase();

    if (/gold|kalash|diya|brass_diya/.test(name)) {
      mesh.material = this.materials.gold;
    } else if (/prabha|saffron_glow/.test(name)) {
      mesh.material = this.materials.prabha;
    } else if (/bell|brass|bronze/.test(name)) {
      mesh.material = this.materials.bronze;
    } else if (/marble_cream|marble_steps|sinhasan_marble|sanctum_marble|marble_dome/.test(name)) {
      mesh.material = this.materials.marble;
    } else if (/column_carved|torana_marble|column_bracket|murti_ivory|gate_marble/.test(name)) {
      mesh.material = this.materials.marbleMatte;
    } else if (/dark|base|apron|kota/.test(name)) {
      mesh.material = /kota|apron/.test(name) ? this.materials.kota : this.materials.sandstoneDark;
    } else if (/warm|trim|inlay/.test(name)) {
      mesh.material = this.materials.sandstoneWarm;
    } else {
      mesh.material = this.materials.sandstonePink;
    }
    mesh.castShadow = true;
    mesh.receiveShadow = true;
  }

  _setupLights() {
    this.hemiLight = new THREE.HemisphereLight(0x9aa4c4, 0x6b4735, 0.85);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffb973, 3.4);
    this.sunLight.position.set(-64, 24, 38);
    this.sunLight.castShadow = true;
    const sSize = this.governor.preset.shadowSize;
    this.sunLight.shadow.mapSize.set(sSize, sSize);
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 210;
    const d = 54;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.00045;
    this.sunLight.shadow.normalBias = 0.04;
    this.scene.add(this.sunLight);

    // Subtle cool sky rim fill from opposite horizon for crisp carving readability
    this.fillLight = new THREE.DirectionalLight(0x8ab4e8, 0.45);
    this.fillLight.position.set(45, 22, -45);
    this.scene.add(this.fillLight);

    // Sanctum & Rangamandap interior warm lights
    for (const cfg of SANCTUM_LIGHTS) {
      const pt = new THREE.PointLight(cfg.color, cfg.intensity, cfg.distance, 1.5);
      pt.position.set(cfg.x, cfg.y, cfg.z);
      pt.userData.baseIntensity = cfg.intensity;
      this.scene.add(pt);
      this.flickerLights.push(pt);
    }

    // Architectural uplights washing shikhars & colonnade at twilight/night
    for (const [x, y, z] of UPLIGHT_POSITIONS) {
      const ul = new THREE.PointLight(0xffae52, 0, 26, 1.5);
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
      'campus_gate',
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
    templeRoot.name = 'aksharwadi_mandir';
    this.scene.add(templeRoot);

    // 1. Static Hero Modules built by Sculta-3D
    for (const key of ['jagati_plinth', 'mandir_superstructure', 'garbhagruha_sinhasan']) {
      const root = assets[key];
      const uvScale = key === 'jagati_plinth' ? 0.16 : 0.24;
      root.traverse((obj) => {
        if (obj.isMesh) {
          this._upgradeMeshMaterial(obj, uvScale);
        }
      });
      templeRoot.add(root);
    }

    // 2. GPU-Instanced Carved Solanki Columns (40 placements -> ~6 draw calls!)
    this._addInstancedProto(
      assets.carved_column,
      COLUMN_POSITIONS.map(([cx, cz]) => ({ x: cx, y: DECK_Y, z: cz, rotY: 0, sx: 1 })),
      0.45,
      'colonnade_instanced',
      templeRoot
    );

    // 3. GPU-Instanced Scalloped Kirtitorana Archways (top flush at SOFFIT_Y = 7.44)
    this._addInstancedProto(
      assets.torana_arch,
      TORANA_PLACEMENTS.map((p) => ({ x: p.x, y: SOFFIT_Y, z: p.z, rotY: p.rotY || 0, sx: p.sx || 1 })),
      0.5,
      'toranas_instanced',
      templeRoot
    );

    // 4. GPU-Instanced Perforated Sandstone Jaali Parapet Screens
    this._addInstancedProto(
      assets.jaali_screen,
      JAALI_PLACEMENTS.map((p) => ({ x: p.x, y: DECK_Y, z: p.z, rotY: p.rotY || 0, sx: p.sx || 1 })),
      0.65,
      'jaali_instanced',
      templeRoot
    );

    // 5. Ceremonial Toran Dwar Entrance Gate at Z = +44
    const gate = assets.campus_gate;
    gate.traverse((obj) => {
      if (obj.isMesh) this._upgradeMeshMaterial(obj, 0.22);
    });
    gate.position.set(0, 0, 44);
    this.scene.add(gate);

    // 6. Animated BAPS Saffron-Red Waving Dhwaja Flags atop all 3 Shikhars
    this._addDhwajaFlags();

    // 7. Campus Environment: Plaza, Compound Walls, Lotus Pools, Palms, Canopy Trees, Bollards, Distant Bhavnagar Skyline
    this._buildCampus();

    // 8. Golden incense / sunlit dust motes inside Rangamandap
    this._buildDustMotes();

    // Ensure shadows match current mood and bake once
    this.setMood(this.mood);
    this.renderer.shadowMap.needsUpdate = true;
    onProgress?.(1, 'Ready');
  }

  _addInstancedProto(protoRoot, transforms, uvScale, groupName, parent) {
    protoRoot.updateMatrixWorld(true);
    const meshes = [];
    protoRoot.traverse((obj) => {
      if (obj.isMesh) {
        this._upgradeMeshMaterial(obj, uvScale);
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

  _addDhwajaFlags() {
    const flagGeo = new THREE.PlaneGeometry(3.2, 1.3, 24, 6);
    // Triangular tapering pennant silhouette anchored at x=0
    const pos = flagGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i) + 1.6;
      const y = pos.getY(i);
      const t = x / 3.2;
      pos.setX(i, x);
      pos.setY(i, y * (1 - t * 0.78));
    }
    flagGeo.computeVertexNormals();

    for (const pole of DHWAJA_POLES) {
      const uTime = { value: 0 };
      const uPhase = { value: Math.random() * 10 };
      const mat = new THREE.ShaderMaterial({
        side: THREE.DoubleSide,
        uniforms: { uTime, uPhase },
        vertexShader: `
          uniform float uTime;
          uniform float uPhase;
          varying vec2 vUv;
          void main() {
            vUv = uv;
            vec3 p = position;
            float env = smoothstep(0.0, 0.9, p.x / 3.2);
            p.z += sin(p.x * 2.5 - uTime * 4.2 + uPhase) * 0.24 * env;
            p.y += cos(p.x * 1.9 - uTime * 3.1 + uPhase) * 0.08 * env;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
          }
        `,
        fragmentShader: `
          varying vec2 vUv;
          void main() {
            vec3 saffron = vec3(0.95, 0.38, 0.08);
            vec3 whiteBand = vec3(0.98, 0.95, 0.88);
            vec3 deepRed = vec3(0.76, 0.14, 0.09);
            float b = vUv.y;
            vec3 col = b > 0.62 ? whiteBand : (b > 0.25 ? saffron : deepRed);
            float border = step(0.92, vUv.y) + step(vUv.y, 0.06);
            col = mix(col, vec3(0.94, 0.74, 0.22), clamp(border, 0.0, 1.0) * 0.6);
            gl_FragColor = vec4(col, 1.0);
          }
        `,
      });
      this.flagUniforms.push(uTime);
      const flag = new THREE.Mesh(flagGeo, mat);
      flag.position.set(pole.x, pole.y - 0.7, pole.z);
      flag.scale.setScalar(pole.scale);
      flag.castShadow = true;
      this.scene.add(flag);
    }
  }

  _buildCampus() {
    const campus = new THREE.Group();
    campus.name = 'aksharwadi_campus';

    // Expansive Bhavnagar ground base
    const earth = new THREE.Mesh(
      new THREE.CircleGeometry(240, 64),
      new THREE.MeshStandardMaterial({ color: 0x6f6858, roughness: 0.95, metalness: 0.0 })
    );
    earth.rotation.x = -Math.PI / 2;
    earth.position.y = -0.06;
    earth.receiveShadow = true;
    campus.add(earth);

    // Main campus manicured lawn rectangle (inside compound walls)
    const lawn = new THREE.Mesh(
      new THREE.PlaneGeometry(86, 86),
      new THREE.MeshStandardMaterial({
        map: this.textures.lawn.map,
        roughness: 0.92,
        metalness: 0.0,
      })
    );
    lawn.rotation.x = -Math.PI / 2;
    lawn.position.set(0, -0.02, 2);
    lawn.receiveShadow = true;
    campus.add(lawn);

    // Ceremonial sandstone courtyard plaza & approach avenue from Toran Dwar -> front stairs
    const plaza = new THREE.Mesh(
      new THREE.BoxGeometry(50, 0.08, 62),
      this.materials.kota
    );
    plaza.position.set(0, -0.01, -2);
    plaza.receiveShadow = true;
    campus.add(plaza);

    const avenue = new THREE.Mesh(
      new THREE.BoxGeometry(11.6, 0.09, 32),
      this.materials.kota
    );
    avenue.position.set(0, -0.005, 36);
    avenue.receiveShadow = true;
    campus.add(avenue);

    // Red-pink sandstone avenue curb stripes
    for (const sx of [-6.0, 6.0]) {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.16, 26), this.materials.sandstoneDark);
      curb.position.set(sx, 0.06, 33);
      curb.receiveShadow = true;
      campus.add(curb);
    }

    // Aksharwadi Marg outer road framing the front gate
    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(240, 14),
      new THREE.MeshStandardMaterial({ color: 0x383a40, roughness: 0.88, metalness: 0.04 })
    );
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0.01, 56);
    road.receiveShadow = true;
    campus.add(road);

    // Subtle road centerline dashes
    const dashMat = new THREE.MeshStandardMaterial({ color: 0xe8dfc8, roughness: 0.8 });
    for (let x = -72; x <= 72; x += 8) {
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.22), dashMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(x, 0.02, 56);
      campus.add(dash);
    }

    // Flanking Reflective Lotus Pools along ceremonial entrance avenue
    for (const sx of [-15.5, 15.5]) {
      const rim = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.42, 16.0), this.materials.sandstoneWarm);
      rim.position.set(sx, 0.21, 30.5);
      rim.castShadow = true;
      rim.receiveShadow = true;
      campus.add(rim);

      const basinFloor = new THREE.Mesh(
        new THREE.BoxGeometry(9.6, 0.1, 14.8),
        new THREE.MeshStandardMaterial({ color: 0x164454, roughness: 0.8 })
      );
      basinFloor.position.set(sx, 0.12, 30.5);
      campus.add(basinFloor);

      const water = new THREE.Mesh(
        new THREE.PlaneGeometry(9.6, 14.8),
        new THREE.MeshPhysicalMaterial({
          color: MOOD_CONFIG.golden.waterTint,
          roughness: 0.06,
          metalness: 0.12,
          clearcoat: 1.0,
          clearcoatRoughness: 0.04,
          reflectivity: 0.9,
          transparent: true,
          opacity: 0.86,
        })
      );
      water.rotation.x = -Math.PI / 2;
      water.position.set(sx, 0.34, 30.5);
      campus.add(water);
      this.waterMeshes.push(water);

      // Floating lotus pads & subtle pink lotus blossoms
      const padMat = new THREE.MeshStandardMaterial({ color: 0x2f6d3b, roughness: 0.7 });
      const flowerMat = new THREE.MeshStandardMaterial({ color: 0xf48fb1, roughness: 0.45 });
      for (let i = 0; i < 6; i++) {
        const px = sx + Math.sin(i * 2.1) * 3.1;
        const pz = 26.5 + i * 1.65;
        const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.02, 14), padMat);
        pad.position.set(px, 0.36, pz);
        campus.add(pad);
        if (i % 2 === 0) {
          const bloom = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.22, 8), flowerMat);
          bloom.rotation.x = Math.PI;
          bloom.position.set(px, 0.46, pz);
          campus.add(bloom);
        }
      }
    }

    // Perimeter carved sandstone compound walls extending from the Toran Dwar gate
    const wallSpecs = [
      // Front left & right walls
      { x: -26.0, z: 44.0, w: 34.4, d: 0.9, h: 2.6 },
      { x: 26.0, z: 44.0, w: 34.4, d: 0.9, h: 2.6 },
      // Rear wall
      { x: 0, z: -41.0, w: 86.4, d: 0.9, h: 2.6 },
      // Left & right walls
      { x: -43.0, z: 1.5, w: 0.9, d: 85.8, h: 2.6 },
      { x: 43.0, z: 1.5, w: 0.9, d: 85.8, h: 2.6 },
    ];
    for (const ws of wallSpecs) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(ws.w, ws.h, ws.d), this.materials.sandstonePink);
      wall.position.set(ws.x, ws.h / 2, ws.z);
      wall.castShadow = true;
      wall.receiveShadow = true;
      campus.add(wall);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(ws.w + 0.2, 0.26, ws.d + 0.28), this.materials.sandstoneWarm);
      cap.position.set(ws.x, ws.h + 0.13, ws.z);
      campus.add(cap);
    }

    // Rhythmic stone compound piers
    for (let x = -43; x <= 43; x += 8.6) {
      if (Math.abs(x) < 10) continue;
      for (const z of [44, -41]) {
        const pier = new THREE.Mesh(new THREE.BoxGeometry(1.15, 3.3, 1.15), this.materials.sandstoneDark);
        pier.position.set(x, 1.65, z);
        pier.castShadow = true;
        campus.add(pier);
      }
    }

    // Royal Palm Trees (procedural curved trunks + frond rosettes!)
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6f5542, roughness: 0.92 });
    const frondMat = new THREE.MeshStandardMaterial({ color: 0x2d6634, roughness: 0.68, side: THREE.DoubleSide });
    for (let i = 0; i < PALM_POSITIONS.length; i++) {
      const [px, pz] = PALM_POSITIONS[i];
      const h = 9.5 + (i % 3) * 1.6;
      const g = new THREE.Group();
      g.position.set(px, 0, pz);

      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.34, h, 8), trunkMat);
      trunk.position.y = h / 2;
      trunk.castShadow = true;
      g.add(trunk);

      const crown = new THREE.Group();
      crown.position.y = h;
      for (let f = 0; f < 9; f++) {
        const angle = (f / 9) * Math.PI * 2;
        const frond = new THREE.Mesh(new THREE.ConeGeometry(0.55, 3.8, 4), frondMat);
        frond.scale.set(0.7, 1, 0.2);
        frond.position.set(Math.cos(angle) * 1.55, -0.15, Math.sin(angle) * 1.55);
        frond.rotation.z = -Math.PI * 0.42;
        frond.rotation.y = -angle;
        frond.castShadow = true;
        crown.add(frond);
      }
      g.add(crown);
      this.palmCrowns.push(crown);
      campus.add(g);
    }

    // Lush Ashoka / Neem Canopy Trees around outer lawns
    const foliageMat1 = new THREE.MeshStandardMaterial({ color: 0x2f6331, roughness: 0.86 });
    const foliageMat2 = new THREE.MeshStandardMaterial({ color: 0x3b7638, roughness: 0.84 });
    for (let i = 0; i < CANOPY_TREE_POSITIONS.length; i++) {
      const [tx, tz, sc] = CANOPY_TREE_POSITIONS[i];
      const tg = new THREE.Group();
      tg.position.set(tx, 0, tz);
      tg.scale.setScalar(sc);

      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.42, 4.2, 8), trunkMat);
      tr.position.y = 2.1;
      tr.castShadow = true;
      tg.add(tr);

      const c1 = new THREE.Mesh(new THREE.DodecahedronGeometry(2.8, 1), i % 2 === 0 ? foliageMat1 : foliageMat2);
      c1.position.set(0, 5.2, 0);
      c1.scale.set(1.15, 0.88, 1.05);
      c1.castShadow = true;
      tg.add(c1);

      const c2 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.9, 1), i % 2 === 0 ? foliageMat2 : foliageMat1);
      c2.position.set(1.3, 4.4, 0.7);
      c2.castShadow = true;
      tg.add(c2);

      const c3 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.8, 1), foliageMat1);
      c3.position.set(-1.1, 4.6, -0.8);
      c3.castShadow = true;
      tg.add(c3);

      campus.add(tg);
    }

    // Brass garden path bollard lamps (glow brightly at Golden Hour & Sandhya Aarti!)
    const bollardPostMat = new THREE.MeshStandardMaterial({ color: 0x3d332c, metalness: 0.75, roughness: 0.35 });
    for (const [bx, bz] of BOLLARD_POSITIONS) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 1.05, 10), bollardPostMat);
      post.position.set(bx, 0.52, bz);
      post.castShadow = true;
      campus.add(post);

      const lanternMat = new THREE.MeshStandardMaterial({
        color: 0xffdf9e,
        emissive: 0xffaa3b,
        emissiveIntensity: 0.3,
        roughness: 0.2,
      });
      const globe = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.28, 10), lanternMat);
      globe.position.set(bx, 1.15, bz);
      campus.add(globe);
      this.bollardGlows.push(lanternMat);

      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.16, 10), bollardPostMat);
      cap.position.set(bx, 1.36, bz);
      campus.add(cap);
    }

    // Soft distant Bhavnagar city building silhouettes (framing aerial drone horizon)
    const cityMat = new THREE.MeshStandardMaterial({ color: 0xc2b2a3, roughness: 0.92, metalness: 0.0 });
    for (let i = 0; i < 36; i++) {
      const ang = (i / 36) * Math.PI * 2;
      const dist = 95 + (i % 5) * 16;
      const w = 10 + (i % 4) * 5;
      const h = 7 + (i % 6) * 4.5;
      const bldg = new THREE.Mesh(new THREE.BoxGeometry(w, h, 10 + (i % 3) * 4), cityMat);
      bldg.position.set(Math.cos(ang) * dist, h / 2, Math.sin(ang) * dist);
      bldg.rotation.y = -ang;
      campus.add(bldg);
    }

    this.scene.add(campus);
  }

  _buildDustMotes() {
    const count = this.governor.preset.dustCount;
    if (count <= 0) return;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 24;
      positions[i * 3 + 1] = DECK_Y + 0.4 + Math.random() * 10.5;
      positions[i * 3 + 2] = -10 + Math.random() * 28;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xffdf9e,
      size: 0.09,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.dustPoints = new THREE.Points(geo, mat);
    this.scene.add(this.dustPoints);
  }

  setMood(moodId) {
    const cfg = MOOD_CONFIG[moodId] || MOOD_CONFIG.golden;
    this.mood = moodId;

    // Update procedural HDR sky environment & background
    const skyTex = createSkyEquirectangular(moodId);
    const newEnv = this.pmrem.fromEquirectangular(skyTex);
    this.scene.background = skyTex;
    this.scene.environment = newEnv.texture;
    if (this.envTarget) this.envTarget.dispose();
    this.envTarget = newEnv;

    this.sunLight.position.set(...cfg.sunPos);
    this.sunLight.color.setHex(cfg.sunColor);
    this.sunLight.intensity = cfg.sunIntensity;
    this.hemiLight.color.setHex(cfg.hemiSky);
    this.hemiLight.groundColor.setHex(cfg.hemiGround);
    this.hemiLight.intensity = cfg.hemiIntensity;
    this.scene.fog.color.setHex(cfg.fogColor);
    this.scene.fog.density = cfg.fogDensity;
    this.renderer.toneMappingExposure = cfg.exposure;
    this.bloomPass.strength = cfg.bloomStrength;

    // Update architectural uplights, bollard glow, gold emissive shimmer, water tint
    const nf = cfg.nightFactor;
    for (const ul of this.uplights) {
      ul.intensity = nf * 95;
    }
    for (const bm of this.bollardGlows) {
      bm.emissiveIntensity = 0.25 + nf * 2.8;
    }
    this.materials.gold.emissiveIntensity = 0.14 + nf * 0.45;
    this.materials.prabha.emissiveIntensity = 1.0 + nf * 1.4;
    for (const wm of this.waterMeshes) {
      wm.material.color.setHex(cfg.waterTint);
    }
    if (this.dustPoints) {
      this.dustPoints.material.opacity = moodId === 'morning' ? 0.35 : 0.6;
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
    if (this.dustPoints) {
      this.dustPoints.visible = preset.dustCount > 0;
    }
  }

  _updateWalkControls(dt) {
    if (this.keys.size === 0) return;
    const speed = (this.keys.has('ShiftLeft') ? 22 : 10) * dt;
    const forward = new THREE.Vector3();
    this.camera.getWorldDirection(forward);
    forward.y = 0;
    if (forward.lengthSq() > 0) forward.normalize();
    const right = new THREE.Vector3().crossVectors(forward, THREE.Object3D.DEFAULT_UP).normalize();
    const delta = new THREE.Vector3();

    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) delta.addScaledVector(forward, speed);
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) delta.addScaledVector(forward, -speed);
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) delta.addScaledVector(right, speed);
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) delta.addScaledVector(right, -speed);
    if (this.keys.has('KeyE')) delta.y += speed * 0.7;
    if (this.keys.has('KeyQ')) delta.y -= speed * 0.7;

    if (delta.lengthSq() > 0) {
      this.camAnim = null;
      this.camera.position.add(delta);
      this.controls.target.add(delta);
      this.camera.position.y = Math.max(1.2, this.camera.position.y);
    }
  }

  update() {
    if (this.disposed) return;
    const dt = Math.min(0.1, this.clock.getDelta());
    this.elapsed += dt;
    this.governor.recordFrame(dt);

    // Animate waving BAPS flags
    for (const u of this.flagUniforms) u.value = this.elapsed;

    // Gentle Bhavnagar breeze on royal palm crowns
    for (let i = 0; i < this.palmCrowns.length; i++) {
      this.palmCrowns[i].rotation.z = Math.sin(this.elapsed * 0.9 + i) * 0.025;
      this.palmCrowns[i].rotation.x = Math.cos(this.elapsed * 0.7 + i * 1.3) * 0.02;
    }

    // Subtle warm sanctum & chandelier diya flicker
    for (let i = 0; i < this.flickerLights.length; i++) {
      const l = this.flickerLights[i];
      const base = l.userData.baseIntensity || 20;
      const mult = this.mood === 'night' ? 1.45 : this.mood === 'golden' ? 1.15 : 0.7;
      l.intensity = base * mult * (0.94 + Math.sin(this.elapsed * 5.2 + i * 1.7) * 0.06);
    }

    // Drifting golden dust motes
    if (this.dustPoints && this.dustPoints.visible) {
      this.dustPoints.rotation.y = this.elapsed * 0.018;
      this.dustPoints.position.y = Math.sin(this.elapsed * 0.35) * 0.22;
    }

    // Smooth camera preset easing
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
    }

    this._updateWalkControls(dt);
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
