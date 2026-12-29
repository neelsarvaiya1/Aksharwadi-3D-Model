/**
 * Alternate Rendering Engine — Babylon.js 9 (Native WebGPU -> WebGL2 fallback)
 * Synced to Aksharwadi v2 layout: all 8 Sculta-3D GLBs (5-Shikhar Mandir, Akshar Dwar,
 * 3 rear Samaran bastions, terracotta chhatris), 5 moods, 5 Dhwaja flags & 9 camera presets.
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
  SANCTUM_LIGHTS,
  UPLIGHT_POSITIONS,
  PALM_POSITIONS,
  SPHERICAL_REAR_TREES,
  CANOPY_TREE_POSITIONS,
  CAMERA_PRESETS,
} from '../templeLayout.js';

const B_MOODS = {
  sunny: { clear: [0.56, 0.78, 0.96, 1], fog: [0.76, 0.88, 0.97], sunDir: [-0.45, -0.78, -0.40], sunColor: [1, 0.97, 0.9], sunInt: 3.0, hemiInt: 1.0, glow: 0.08, night: 0.0 },
  overcast: { clear: [0.78, 0.80, 0.82, 1], fog: [0.79, 0.81, 0.83], sunDir: [-0.2, -0.9, -0.2], sunColor: [0.92, 0.93, 0.95], sunInt: 1.4, hemiInt: 1.3, glow: 0.06, night: 0.0 },
  sunset: { clear: [0.85, 0.62, 0.46, 1], fog: [0.86, 0.66, 0.5], sunDir: [0.24, -0.28, 0.92], sunColor: [1.0, 0.72, 0.44], sunInt: 3.1, hemiInt: 0.76, glow: 0.16, night: 0.2 },
  twilight: { clear: [0.20, 0.16, 0.30, 1], fog: [0.24, 0.18, 0.32], sunDir: [0.2, -0.22, 0.9], sunColor: [0.85, 0.48, 0.62], sunInt: 1.15, hemiInt: 0.52, glow: 0.28, night: 0.7 },
  night: { clear: [0.04, 0.06, 0.14, 1], fog: [0.05, 0.07, 0.16], sunDir: [0.4, -0.7, 0.4], sunColor: [0.42, 0.55, 0.85], sunInt: 0.52, hemiInt: 0.32, glow: 0.34, night: 1.0 },
};

export class BabylonTempleEngine {
  constructor(container, gpuInfo, governor) {
    this.container = container;
    this.gpuInfo = gpuInfo;
    this.governor = governor;
    this.disposed = false;
    this.isWebGPU = false;
    this.mood = 'sunny';
    this.autoOrbit = false;
    this.elapsed = 0;
    this.windMultiplier = 1.0;
    this.currentPresetId = 'drone';
    this.camAnim = null;
    this.uplights = [];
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
    if (this.gpuInfo.webgpuAvailable) {
      try {
        const supported = await WebGPUEngine.IsSupportedAsync;
        if (supported) {
          const wgpu = new WebGPUEngine(this.canvas, { antialias: true, powerPreference: 'high-performance', adaptToDeviceRatio: true });
          await wgpu.initAsync();
          this.engine = wgpu;
          this.isWebGPU = true;
        }
      } catch {
        this.isWebGPU = false;
      }
    }
    if (!this.engine) {
      this.engine = new Engine(this.canvas, true, { powerPreference: 'high-performance', stencil: false });
    }

    this.scene = new Scene(this.engine);
    this.scene.useRightHandedSystem = true;
    this.scene.fogMode = Scene.FOGMODE_EXP2;
    this.scene.fogDensity = 0.0022;

    const p0 = CAMERA_PRESETS[0];
    this.camera = new ArcRotateCamera('cam', 0.4, 1.1, 88, new Vector3(...p0.target), this.scene);
    this.camera.setPosition(new Vector3(...p0.position));
    this.camera.setTarget(new Vector3(...p0.target));
    this.camera.lowerRadiusLimit = 0.6;
    this.camera.upperRadiusLimit = 260;
    this.camera.maxZ = 480;
    this.camera.minZ = 0.15;
    this.camera.attachControl(this.canvas, true);

    this.hemi = new HemisphericLight('hemi', new Vector3(0, 1, 0), this.scene);
    this.hemi.groundColor = new Color3(0.45, 0.30, 0.22);

    this.sun = new DirectionalLight('sun', new Vector3(-0.45, -0.78, -0.40), this.scene);
    this.sun.position = new Vector3(-36, 62, -32);

    this.shadows = new ShadowGenerator(Math.min(2048, this.governor.preset.shadowSize), this.sun);
    this.shadows.usePercentageCloserFiltering = true;

    this.glow = new GlowLayer('glow', this.scene, { blurKernelSize: 24 });

    for (const cfg of SANCTUM_LIGHTS) {
      const pl = new PointLight('sanctum', new Vector3(cfg.x, cfg.y, cfg.z), this.scene);
      pl.diffuse = Color3.FromHexString('#' + cfg.color.toString(16).padStart(6, '0'));
      pl.intensity = cfg.intensity * 0.04;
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
      'jagati_plinth', 'carved_column', 'jaali_screen', 'torana_arch',
      'mandir_superstructure', 'garbhagruha_sinhasan', 'akshar_dwar', 'parikrama_chhatri',
      'campus_colonnade_bay',
    ];
    const containers = {};
    for (let i = 0; i < files.length; i++) {
      const name = files[i];
      containers[name] = await SceneLoader.LoadAssetContainerAsync(base, `${name}.glb`, this.scene);
      onProgress?.((i + 1) / files.length, `Babylon loaded ${name.replace(/_/g, ' ')}`);
    }

    const prep = (meshes) => {
      for (const m of meshes) {
        if (m.getTotalVertices && m.getTotalVertices() > 0) {
          m.receiveShadows = true;
          this.shadows.addShadowCaster(m, false);
        }
      }
    };

    for (const key of ['jagati_plinth', 'mandir_superstructure', 'garbhagruha_sinhasan']) {
      const res = containers[key].instantiateModelsToScene(undefined, false);
      prep(res.rootNodes.flatMap((n) => n.getChildMeshes(false)));
    }

    const adNode = new TransformNode('akshar_dwar', this.scene);
    adNode.position.set(...AKSHAR_DWAR_POS);
    for (const rn of containers.akshar_dwar.instantiateModelsToScene(undefined, false).rootNodes) {
      rn.parent = adNode;
      prep(rn.getChildMeshes(false));
    }

    for (const [cx, cz] of COLUMN_POSITIONS) {
      const n = new TransformNode('col', this.scene);
      n.position.set(cx, DECK_Y, cz);
      for (const rn of containers.carved_column.instantiateModelsToScene(undefined, false).rootNodes) {
        rn.parent = n;
        prep(rn.getChildMeshes(false));
      }
    }
    for (const p of TORANA_PLACEMENTS) {
      const n = new TransformNode('tor', this.scene);
      n.position.set(p.x, SOFFIT_Y, p.z);
      n.rotation.y = p.rotY || 0;
      n.scaling.set(p.sx || 1, 1, 1);
      for (const rn of containers.torana_arch.instantiateModelsToScene(undefined, false).rootNodes) {
        rn.parent = n;
        prep(rn.getChildMeshes(false));
      }
    }
    for (const p of JAALI_PLACEMENTS) {
      const n = new TransformNode('jaali', this.scene);
      n.position.set(p.x, DECK_Y, p.z);
      n.rotation.y = p.rotY || 0;
      for (const rn of containers.jaali_screen.instantiateModelsToScene(undefined, false).rootNodes) {
        rn.parent = n;
        prep(rn.getChildMeshes(false));
      }
    }

    // 5 Dhwaja flags
    const flagMat = new StandardMaterial('baps_flag', this.scene);
    flagMat.diffuseColor = new Color3(0.95, 0.36, 0.08);
    flagMat.backFaceCulling = false;
    for (const pole of DHWAJA_POLES) {
      const f = MeshBuilder.CreatePlane('flag', { width: 2.8 * pole.scale, height: 1.0 * pole.scale }, this.scene);
      f.position.set(pole.x + 1.4 * pole.scale, pole.y - 0.55, pole.z);
      f.material = flagMat;
      this.flags.push(f);
    }

    // Golden Nilkanth Varni landmark pedestal + figure silhouette
    const goldMat = new PBRMaterial('gold_nv', this.scene);
    goldMat.albedoColor = new Color3(0.96, 0.77, 0.30);
    goldMat.metallic = 0.94;
    goldMat.roughness = 0.2;
    const ped = MeshBuilder.CreateCylinder('nv_ped', { diameter: 3.4, height: 1.15, tessellation: 20 }, this.scene);
    ped.position.set(NILKANTH_VARNI_POS[0], WALKWAY_Y + 0.57, NILKANTH_VARNI_POS[2]);
    const fig = MeshBuilder.CreateCylinder('nv_fig', { diameterTop: 0.75, diameterBottom: 0.55, height: 4.8, tessellation: 14 }, this.scene);
    fig.position.set(NILKANTH_VARNI_POS[0], WALKWAY_Y + 3.55, NILKANTH_VARNI_POS[2]);
    fig.material = goldMat;

    this._buildCampus(containers.parikrama_chhatri, containers.campus_colonnade_bay);
    this.setMood(this.mood);
    onProgress?.(1, 'Ready');
  }

  _buildCampus(chhatriCont, bayCont) {
    const earth = MeshBuilder.CreateGround('earth', { width: 320, height: 320 }, this.scene);
    earth.position.y = -0.02;
    const eMat = new StandardMaterial('earthM', this.scene);
    eMat.diffuseColor = new Color3(0.55, 0.50, 0.42);
    earth.material = eMat;

    const walkway = MeshBuilder.CreateBox('walkway', { width: 96, height: WALKWAY_Y, depth: 110.5 }, this.scene);
    walkway.position.set(0, WALKWAY_Y / 2, 9.25);
    const wMat = new StandardMaterial('wM', this.scene);
    wMat.diffuseColor = new Color3(0.84, 0.74, 0.62);
    walkway.material = wMat;
    walkway.receiveShadows = true;

    const terraMat = new StandardMaterial('terra', this.scene);
    terraMat.diffuseColor = new Color3(0.71, 0.44, 0.38);
    // Recessed solid backing volumes behind the arched Sculta colonnade bays + rear Sabha buildings
    for (const [x, z, w, h, d] of [
      [-30.5, 54.5, 25.0, 5.2, 14.2], [30.5, 54.5, 25.0, 5.2, 14.2],
      [-42.8, 8.0, 5.2, 5.0, 76], [42.8, 8.0, 5.2, 5.0, 76],
      [-24, -56, 32, 11.5, 12], [24, -56, 32, 11.5, 12],
    ]) {
      const m = MeshBuilder.CreateBox('b', { width: w, height: h, depth: d }, this.scene);
      m.position.set(x, WALKWAY_Y + h / 2, z);
      m.material = terraMat;
    }

    if (bayCont) {
      for (const p of COLONNADE_BAY_PLACEMENTS) {
        const bn = new TransformNode('cbay', this.scene);
        bn.position.set(p.x, WALKWAY_Y, p.z);
        bn.rotation.y = p.rotY || 0;
        for (const rn of bayCont.instantiateModelsToScene(undefined, false).rootNodes) rn.parent = bn;
      }
    }

    for (const [cx, cy, cz] of [[-20, 6.0, 48], [20, 6.0, 48], [-42.5, 5.6, 12], [42.5, 5.6, 12]]) {
      const n = new TransformNode('ch', this.scene);
      n.position.set(cx, WALKWAY_Y + cy, cz);
      for (const rn of chhatriCont.instantiateModelsToScene(undefined, false).rootNodes) rn.parent = n;
    }

    const leafMat = new StandardMaterial('leaf', this.scene);
    leafMat.diffuseColor = new Color3(0.18, 0.40, 0.19);
    for (const [px, pz] of PALM_POSITIONS) {
      const t = MeshBuilder.CreateCylinder('pt', { height: 8.5, diameter: 0.45, tessellation: 6 }, this.scene);
      t.position.set(px, WALKWAY_Y + 4.25, pz);
      const c = MeshBuilder.CreateSphere('pc', { diameter: 4.2, segments: 6 }, this.scene);
      c.scaling.y = 0.35;
      c.position.set(px, WALKWAY_Y + 8.5, pz);
      c.material = leafMat;
    }
    for (const [tx, tz, sc] of [...SPHERICAL_REAR_TREES, ...CANOPY_TREE_POSITIONS]) {
      const c = MeshBuilder.CreateSphere('tc', { diameter: 5.2 * sc, segments: 8 }, this.scene);
      c.position.set(tx, WALKWAY_Y + 4.6 * sc, tz);
      c.material = leafMat;
    }
  }

  setMood(moodId) {
    const cfg = B_MOODS[moodId] || B_MOODS.sunny;
    this.mood = moodId;
    this.scene.clearColor = new Color4(...cfg.clear);
    this.scene.fogColor = new Color3(...cfg.fog);
    this.sun.direction = new Vector3(...cfg.sunDir).normalize();
    this.sun.diffuse = new Color3(...cfg.sunColor);
    this.sun.intensity = cfg.sunInt;
    this.hemi.intensity = cfg.hemiInt;
    this.glow.intensity = cfg.glow;
    for (const ul of this.uplights) ul.intensity = cfg.night * 3.2;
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
    this.camAnim = { t: 0, dur: 1.1, fromPos: this.camera.position.clone(), toPos, fromTarget: this.camera.target.clone(), toTarget };
  }

  setAutoOrbit(enabled) { this.autoOrbit = enabled; }
  setDevoteesVisible() {}
  setAudioMuted() {}
  setTouchMove() {}
  setWindMultiplier(v) { this.windMultiplier = Number(v) || 1.0; }
  setSunElevationOverride(deg) {
    if (deg == null) { this.setMood(this.mood); return; }
    const el = (deg * Math.PI) / 180;
    const az = 0.65;
    this.sun.direction = new Vector3(-Math.sin(az) * Math.cos(el), -Math.sin(el), -Math.cos(az) * Math.cos(el)).normalize();
  }
  applyQuality(preset) { this.engine?.setHardwareScalingLevel(1 / Math.min(window.devicePixelRatio || 1, preset.dprCap)); }

  update() {
    if (this.disposed || !this.scene) return;
    const dt = Math.min(0.1, this.engine.getDeltaTime() / 1000);
    this.elapsed += dt;
    this.governor.recordFrame(dt);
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

  resize() { this.engine?.resize(); }
  getApiLabel() { return this.isWebGPU ? 'Babylon.js 9 · WebGPU' : 'Babylon.js 9 · WebGL2'; }
  dispose() {
    this.disposed = true;
    window.removeEventListener('resize', this._onResize);
    this.scene?.dispose();
    this.engine?.dispose();
    this.canvas.remove();
  }
}
