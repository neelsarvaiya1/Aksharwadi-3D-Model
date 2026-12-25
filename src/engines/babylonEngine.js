/**
 * Alternate Rendering Engine — Babylon.js 9 (Native WebGPU -> WebGL2 fallback)
 * Loaded lazily on demand when the user switches Engine to Babylon.js.
 * Shares the exact same 7 Sculta-3D GLBs, campus coordinates, lighting moods & camera presets.
 */
import {
  Engine,
  WebGPUEngine,
  Scene,
  ArcRotateCamera,
  Vector3,
  Color3,
  Color4,
  HemisphericLight,
  DirectionalLight,
  PointLight,
  ShadowGenerator,
  MeshBuilder,
  StandardMaterial,
  PBRMaterial,
  GlowLayer,
  SceneLoader,
  TransformNode,
} from '@babylonjs/core';
import '@babylonjs/loaders/glTF';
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

const B_MOODS = {
  morning: {
    clear: [0.64, 0.80, 0.94, 1],
    fog: [0.82, 0.90, 0.96],
    sunDir: [-0.55, -0.78, -0.45],
    sunColor: [1.0, 0.96, 0.88],
    sunInt: 2.8,
    hemiInt: 1.0,
    glow: 0.25,
    night: 0.0,
  },
  golden: {
    clear: [0.84, 0.62, 0.48, 1],
    fog: [0.86, 0.66, 0.51],
    sunDir: [0.72, -0.34, -0.45],
    sunColor: [1.0, 0.72, 0.44],
    sunInt: 3.1,
    hemiInt: 0.78,
    glow: 0.42,
    night: 0.25,
  },
  night: {
    clear: [0.05, 0.07, 0.16, 1],
    fog: [0.06, 0.08, 0.16],
    sunDir: [0.4, -0.7, 0.4],
    sunColor: [0.42, 0.55, 0.85],
    sunInt: 0.55,
    hemiInt: 0.32,
    glow: 0.85,
    night: 1.0,
  },
};

export class BabylonTempleEngine {
  constructor(container, gpuInfo, governor) {
    this.container = container;
    this.gpuInfo = gpuInfo;
    this.governor = governor;
    this.disposed = false;
    this.isWebGPU = false;
    this.mood = 'golden';
    this.autoOrbit = false;
    this.elapsed = 0;
    this.currentPresetId = 'drone';
    this.camAnim = null;
    this.uplights = [];
    this.bollardMats = [];
    this.flags = [];

    this.canvas = document.createElement('canvas');
    this.canvas.style.width = '100%';
    this.canvas.style.height = '100%';
    this.canvas.style.display = 'block';
    this.container.appendChild(this.canvas);
    this._onResize = () => this.resize();
    window.addEventListener('resize', this._onResize);
  }

  async init() {
    // Prefer native WebGPU hardware acceleration when available
    if (this.gpuInfo.webgpuAvailable) {
      try {
        const supported = await WebGPUEngine.IsSupportedAsync;
        if (supported) {
          const wgpu = new WebGPUEngine(this.canvas, {
            antialias: true,
            powerPreference: 'high-performance',
            adaptToDeviceRatio: true,
          });
          await wgpu.initAsync();
          this.engine = wgpu;
          this.isWebGPU = true;
        }
      } catch {
        this.isWebGPU = false;
      }
    }

    if (!this.engine) {
      this.engine = new Engine(this.canvas, true, {
        powerPreference: 'high-performance',
        stencil: false,
      });
    }

    this.scene = new Scene(this.engine);
    this.scene.useRightHandedSystem = true; // Match Three.js & Sculta glTF exactly!
    this.scene.fogMode = Scene.FOGMODE_EXP2;
    this.scene.fogDensity = 0.0042;

    const p0 = CAMERA_PRESETS[0];
    this.camera = new ArcRotateCamera('cam', 0.72, 1.05, 68, new Vector3(...p0.target), this.scene);
    this.camera.setPosition(new Vector3(...p0.position));
    this.camera.setTarget(new Vector3(...p0.target));
    this.camera.lowerRadiusLimit = 2.0;
    this.camera.upperRadiusLimit = 155;
    this.camera.maxZ = 450;
    this.camera.minZ = 0.2;
    this.camera.attachControl(this.canvas, true);
    this.camera.wheelDeltaPercentage = 0.015;
    this.camera.inertia = 0.9;

    // Lights
    this.hemi = new HemisphericLight('hemi', new Vector3(0, 1, 0), this.scene);
    this.hemi.groundColor = new Color3(0.45, 0.30, 0.22);

    this.sun = new DirectionalLight('sun', new Vector3(0.72, -0.34, -0.45), this.scene);
    this.sun.position = new Vector3(-60, 28, 36);

    const sSize = Math.min(2048, this.governor.preset.shadowSize);
    this.shadows = new ShadowGenerator(sSize, this.sun);
    this.shadows.usePercentageCloserFiltering = true;
    this.shadows.filteringQuality = ShadowGenerator.QUALITY_MEDIUM;

    this.glow = new GlowLayer('glow', this.scene, { blurKernelSize: 32 });
    this.glow.intensity = 0.4;

    for (const cfg of SANCTUM_LIGHTS) {
      const pl = new PointLight('sanctum', new Vector3(cfg.x, cfg.y, cfg.z), this.scene);
      pl.diffuse = Color3.FromHexString('#' + cfg.color.toString(16).padStart(6, '0'));
      pl.intensity = cfg.intensity * 0.09;
      pl.range = cfg.distance;
    }

    for (const [x, y, z] of UPLIGHT_POSITIONS) {
      const ul = new PointLight('uplight', new Vector3(x, y, z), this.scene);
      ul.diffuse = new Color3(1.0, 0.68, 0.32);
      ul.intensity = 0;
      ul.range = 24;
      this.uplights.push(ul);
    }
  }

  async load(onProgress) {
    if (!this.engine) await this.init();
    const base = `${import.meta.env.BASE_URL}models/`;
    const files = [
      'jagati_plinth',
      'carved_column',
      'jaali_screen',
      'torana_arch',
      'mandir_superstructure',
      'garbhagruha_sinhasan',
      'campus_gate',
    ];

    const containers = {};
    for (let i = 0; i < files.length; i++) {
      const name = files[i];
      containers[name] = await SceneLoader.LoadAssetContainerAsync(base, `${name}.glb`, this.scene);
      onProgress?.((i + 1) / files.length, `Babylon loaded ${name.replace(/_/g, ' ')}`);
    }

    const prepMeshes = (meshes, cast = true) => {
      for (const m of meshes) {
        if (m.getTotalVertices && m.getTotalVertices() > 0) {
          m.receiveShadows = true;
          if (cast) this.shadows.addShadowCaster(m, false);
        }
      }
    };

    // Static temple assets
    for (const key of ['jagati_plinth', 'mandir_superstructure', 'garbhagruha_sinhasan']) {
      const res = containers[key].instantiateModelsToScene(undefined, false);
      prepMeshes(res.rootNodes.flatMap((n) => n.getChildMeshes(false)));
    }

    // Entrance gate at Z = +44
    const gateRes = containers.campus_gate.instantiateModelsToScene(undefined, false);
    const gateRoot = new TransformNode('gate_root', this.scene);
    gateRoot.position.set(0, 0, 44);
    for (const rn of gateRes.rootNodes) {
      rn.parent = gateRoot;
      prepMeshes(rn.getChildMeshes(false));
    }

    // Columns
    for (const [cx, cz] of COLUMN_POSITIONS) {
      const res = containers.carved_column.instantiateModelsToScene(undefined, false);
      const node = new TransformNode('col', this.scene);
      node.position.set(cx, DECK_Y, cz);
      for (const rn of res.rootNodes) {
        rn.parent = node;
        prepMeshes(rn.getChildMeshes(false), true);
      }
    }

    // Kirtitorana arches
    for (const p of TORANA_PLACEMENTS) {
      const res = containers.torana_arch.instantiateModelsToScene(undefined, false);
      const node = new TransformNode('tor', this.scene);
      node.position.set(p.x, SOFFIT_Y, p.z);
      node.rotation.y = p.rotY;
      node.scaling.set(p.sx || 1, 1, 1);
      for (const rn of res.rootNodes) {
        rn.parent = node;
        prepMeshes(rn.getChildMeshes(false), true);
      }
    }

    // Perforated Jaali balustrades
    for (const p of JAALI_PLACEMENTS) {
      const res = containers.jaali_screen.instantiateModelsToScene(undefined, false);
      const node = new TransformNode('jaali', this.scene);
      node.position.set(p.x, DECK_Y, p.z);
      node.rotation.y = p.rotY;
      node.scaling.set(p.sx || 1, 1, 1);
      for (const rn of res.rootNodes) {
        rn.parent = node;
        prepMeshes(rn.getChildMeshes(false), true);
      }
    }

    // Flags
    const flagMat = new StandardMaterial('baps_flag', this.scene);
    flagMat.diffuseColor = new Color3(0.95, 0.36, 0.08);
    flagMat.emissiveColor = new Color3(0.28, 0.08, 0.02);
    flagMat.backFaceCulling = false;
    for (const pole of DHWAJA_POLES) {
      const f = MeshBuilder.CreatePlane('flag', { width: 3.1 * pole.scale, height: 1.0 * pole.scale }, this.scene);
      f.position.set(pole.x + 1.55 * pole.scale, pole.y - 0.65, pole.z);
      f.material = flagMat;
      this.flags.push(f);
    }

    this._buildCampus();
    this.setMood(this.mood);
    onProgress?.(1, 'Ready');
  }

  _buildCampus() {
    const lawnMat = new StandardMaterial('lawn', this.scene);
    lawnMat.diffuseColor = new Color3(0.28, 0.44, 0.21);
    lawnMat.specularColor = Color3.Black();

    const ground = MeshBuilder.CreateGround('ground', { width: 280, height: 280 }, this.scene);
    ground.position.y = -0.04;
    const gMat = new StandardMaterial('earth', this.scene);
    gMat.diffuseColor = new Color3(0.42, 0.39, 0.33);
    gMat.specularColor = Color3.Black();
    ground.material = gMat;
    ground.receiveShadows = true;

    const lawn = MeshBuilder.CreateGround('lawn', { width: 86, height: 86 }, this.scene);
    lawn.position.set(0, -0.01, 2);
    lawn.material = lawnMat;
    lawn.receiveShadows = true;

    const kotaMat = new StandardMaterial('kota', this.scene);
    kotaMat.diffuseColor = new Color3(0.76, 0.68, 0.58);
    const plaza = MeshBuilder.CreateBox('plaza', { width: 50, height: 0.08, depth: 62 }, this.scene);
    plaza.position.set(0, 0.0, -2);
    plaza.material = kotaMat;
    plaza.receiveShadows = true;

    const avenue = MeshBuilder.CreateBox('ave', { width: 11.6, height: 0.09, depth: 32 }, this.scene);
    avenue.position.set(0, 0.01, 36);
    avenue.material = kotaMat;
    avenue.receiveShadows = true;

    const wallMat = new StandardMaterial('wall', this.scene);
    wallMat.diffuseColor = new Color3(0.78, 0.56, 0.45);
    const walls = [
      [-26, 44, 34.4, 0.9], [26, 44, 34.4, 0.9],
      [0, -41, 86.4, 0.9], [-43, 1.5, 0.9, 85.8], [43, 1.5, 0.9, 85.8],
    ];
    for (const [x, z, w, d] of walls) {
      const m = MeshBuilder.CreateBox('w', { width: w, height: 2.6, depth: d }, this.scene);
      m.position.set(x, 1.3, z);
      m.material = wallMat;
      m.receiveShadows = true;
    }

    // Lotus pools
    const waterMat = new PBRMaterial('water', this.scene);
    waterMat.albedoColor = new Color3(0.18, 0.38, 0.46);
    waterMat.roughness = 0.06;
    waterMat.metallic = 0.25;
    for (const sx of [-15.5, 15.5]) {
      const pool = MeshBuilder.CreateBox('pool', { width: 10.6, height: 0.4, depth: 15.8 }, this.scene);
      pool.position.set(sx, 0.2, 30.5);
      pool.material = wallMat;
      const w = MeshBuilder.CreateGround('w', { width: 9.6, height: 14.8 }, this.scene);
      w.position.set(sx, 0.42, 30.5);
      w.material = waterMat;
    }

    // Road
    const road = MeshBuilder.CreateGround('road', { width: 240, height: 14 }, this.scene);
    road.position.set(0, 0.02, 56);
    const rMat = new StandardMaterial('r', this.scene);
    rMat.diffuseColor = new Color3(0.22, 0.23, 0.26);
    road.material = rMat;

    // Palms & Canopy trees
    const trunkMat = new StandardMaterial('trunk', this.scene);
    trunkMat.diffuseColor = new Color3(0.42, 0.32, 0.24);
    const leafMat = new StandardMaterial('leaf', this.scene);
    leafMat.diffuseColor = new Color3(0.19, 0.42, 0.20);
    for (const [px, pz] of PALM_POSITIONS) {
      const t = MeshBuilder.CreateCylinder('pt', { height: 9.5, diameterTop: 0.35, diameterBottom: 0.65, tessellation: 7 }, this.scene);
      t.position.set(px, 4.75, pz);
      t.material = trunkMat;
      const c = MeshBuilder.CreateSphere('pc', { diameter: 4.4, segments: 6 }, this.scene);
      c.scaling.y = 0.35;
      c.position.set(px, 9.5, pz);
      c.material = leafMat;
    }
    for (const [tx, tz, sc] of CANOPY_TREE_POSITIONS) {
      const t = MeshBuilder.CreateCylinder('ct', { height: 4.2 * sc, diameter: 0.6 * sc, tessellation: 7 }, this.scene);
      t.position.set(tx, 2.1 * sc, tz);
      t.material = trunkMat;
      const c = MeshBuilder.CreateIcoSphere('cc', { radius: 2.8 * sc, subdivisions: 2 }, this.scene);
      c.position.set(tx, 5.2 * sc, tz);
      c.material = leafMat;
    }

    for (const [bx, bz] of BOLLARD_POSITIONS) {
      const bm = new StandardMaterial('bm', this.scene);
      bm.diffuseColor = new Color3(1, 0.85, 0.55);
      bm.emissiveColor = new Color3(1, 0.65, 0.2);
      const b = MeshBuilder.CreateCylinder('bol', { height: 1.2, diameter: 0.28, tessellation: 8 }, this.scene);
      b.position.set(bx, 0.6, bz);
      b.material = bm;
      this.bollardMats.push(bm);
    }
  }

  setMood(moodId) {
    const cfg = B_MOODS[moodId] || B_MOODS.golden;
    this.mood = moodId;
    this.scene.clearColor = new Color4(...cfg.clear);
    this.scene.fogColor = new Color3(...cfg.fog);
    this.sun.direction = new Vector3(...cfg.sunDir).normalize();
    this.sun.diffuse = new Color3(...cfg.sunColor);
    this.sun.intensity = cfg.sunInt;
    this.hemi.intensity = cfg.hemiInt;
    this.glow.intensity = cfg.glow;
    for (const ul of this.uplights) ul.intensity = cfg.night * 4.5;
    for (const bm of this.bollardMats) {
      bm.emissiveColor = new Color3(1.0, 0.65, 0.2).scale(0.35 + cfg.night * 1.4);
    }
  }

  setCameraPreset(presetId, instant = false) {
    const p = CAMERA_PRESETS.find((x) => x.id === presetId);
    if (!p) return;
    this.currentPresetId = presetId;
    this.autoOrbit = false;
    const toPos = new Vector3(...p.position);
    const toTarget = new Vector3(...p.target);
    if (instant) {
      this.camera.setPosition(toPos);
      this.camera.setTarget(toTarget);
      this.camAnim = null;
      return;
    }
    this.camAnim = {
      t: 0,
      dur: 1.1,
      fromPos: this.camera.position.clone(),
      toPos,
      fromTarget: this.camera.target.clone(),
      toTarget,
    };
  }

  setAutoOrbit(enabled) {
    this.autoOrbit = enabled;
  }

  applyQuality(preset) {
    this.engine?.setHardwareScalingLevel(1 / Math.min(window.devicePixelRatio || 1, preset.dprCap));
  }

  update() {
    if (this.disposed || !this.scene) return;
    const dt = Math.min(0.1, this.engine.getDeltaTime() / 1000);
    this.elapsed += dt;
    this.governor.recordFrame(dt);

    // Subtle waving flag motion
    for (let i = 0; i < this.flags.length; i++) {
      this.flags[i].rotation.y = Math.sin(this.elapsed * 3.8 + i) * 0.14;
    }

    if (this.camAnim) {
      this.camAnim.t += dt / this.camAnim.dur;
      const raw = Math.min(1, this.camAnim.t);
      const e = raw < 0.5 ? 4 * raw * raw * raw : 1 - Math.pow(-2 * raw + 2, 3) / 2;
      this.camera.setPosition(Vector3.Lerp(this.camAnim.fromPos, this.camAnim.toPos, e));
      this.camera.setTarget(Vector3.Lerp(this.camAnim.fromTarget, this.camAnim.toTarget, e));
      if (raw >= 1) this.camAnim = null;
    } else if (this.autoOrbit) {
      this.camera.alpha += dt * 0.14;
    }

    this.scene.render();
  }

  resize() {
    this.engine?.resize();
  }

  getApiLabel() {
    return this.isWebGPU ? 'Babylon.js 9 · WebGPU' : 'Babylon.js 9 · WebGL2';
  }

  dispose() {
    this.disposed = true;
    window.removeEventListener('resize', this._onResize);
    this.scene?.dispose();
    this.engine?.dispose();
    this.canvas.remove();
  }
}
