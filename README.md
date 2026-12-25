# Aksharwadi BAPS Mandir — Bhavnagar 3D Replica (v2)

Live, GPU-accelerated, photo-matched 3D replica of **BAPS Shri Swaminarayan Mandir (Aksharwadi), Bhavnagar** — built with **[Sculta-3D](https://github.com/wrong-nebula/sculta)** (Blender-grade watertight procedural CAD with baked crevice AO), **Three.js**, and **Babylon.js 9 WebGPU**.

**Live Site:** https://neelsarvaiya1.github.io/Aksharwadi-3D-Model/

## Highlights

- **Blender-Grade Sculta-3D Geometry (`assets/sculta/` → `public/models/*.glb`):**
  - `mandir_superstructure.glb` — **5 curvilinear *pancha-ratha* Nagara *shikhars*** (3 tall rear sanctum *shikhars* w/ *jharokha* balconies & T-bar flag masts + 2 front corner *shikhars*), **24-ribbed honey-ochre *Ghummat* dome** (hollow coffered interior + chandelier), 5 rounded flanking domes, eaves corbel bracket arrays, and **3 flush rear projecting *Samaran* sanctum bastions** with recessed niches & baked crevice AO.
  - `akshar_dwar.glb` — Free-standing open triple-arched ***Akshar Dwar* (`अक्षर द्वार`)** with recessed pier niches, scalloped openings, **radially spoked hollow pierced *Makara-Torana* crowns**, and baked AO.
  - `carved_column.glb` — Fluted 8-groove octagonal shaft, 12-pearl *kirtimukha* lotus collar, gilded ring, 4-way S-curve brackets, and baked AO (`COLOR_0`).
  - `jagati_plinth.glb`, `torana_arch.glb`, `jaali_screen.glb`, `garbhagruha_sinhasan.glb`, `parikrama_chhatri.glb` — all strict watertight (`WT=ok NM=0 B=0`).
- **Hero Sculpture & Real-Photo Campus:** Golden **Nilkanth Varni** murti (`6.35m` tall, one-legged *urdhva-bahu* tapasya pose, rudraksha *mala*, *dhoti*, *kamandalu*), 4 bronze saint statues, 2 water channels, ornate topiary parterre gardens, terracotta-pink *parikrama* colonnades w/ *chhatris*, parking court w/ scooters & curved Gujarati **`BAPS · શ્રી સ્વામિનારાયણ મંદિર · પ્રેરક : મહંત સ્વામી મહારાજ · અક્ષરવાડી`** signboard, rear garden walkway w/ twin spherical trees, and two-sided Bhavnagar skyline.
- **Physics, Atmosphere & Dual Engines:**
  - **Three.js (Default):** Original sandstone/marble/mosaic/paver rock PBR textures + Sobel normal maps, automatic baked Sculta **`COLOR_0` crevice AO**, GPU `InstancedMesh`, cached shadow maps, **Rayleigh + Mie GLSL sky dome** with volumetric clouds & sunbeams across **5 real moods** (`Sunny`, `Overcast`, `Sunset`, `Twilight` w/ pink-magenta LED cornice, `Aarti Night`), coastal wind physics driving 5 flags, GPU particles, 14 circling birds, optional **Web Audio temple bells**, and optional **Visitors**.
  - **Babylon.js 9 (Lazy Switcher):** Native `WebGPUEngine` when available, with WebGL2 fallback.
  - **Walk Physics:** Analytical stair climbing + sliding wall/pedestal collisions (`WASD` + mobile virtual touch joystick).

## Commands

```bash
npm install
npm run dev                  # Local Vite dev server
npm run build                # Production bundle (dist/)
npm run build:models         # Regenerate all 8 Sculta-3D GLBs + 4-view PNG previews
npm run build:blender-pack   # Export all models (.glb + .obj + OPEN_IN_BLENDER.md) to exports/blender/
```
