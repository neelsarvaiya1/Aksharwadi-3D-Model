# Aksharwadi BAPS Mandir — Bhavnagar 3D Replica

Interactive, hardware-accelerated 3D architectural replica of **BAPS Shri Swaminarayan Mandir (Aksharwadi), Bhavnagar**, combining precision procedural solid modeling with **[Sculta-3D](https://github.com/wrong-nebula/sculta)** and dual real-time rendering engines (**Three.js** & **Babylon.js 9 WebGPU**).

## Highlights

- **Watertight Architectural Geometry (`Sculta-3D`):** All primary temple structures are generated programmatically as strict watertight solids (`WT=ok NM=0 B=0`) in `assets/sculta/` and exported as shared-mesh instanced `.glb` assets:
  - `jagati_plinth.glb` — Stepped *Adhishthana* stone plinth, carved frieze dentils, front ceremonial staircase with *hastihasta* cheek walls & lotus urns, side/rear *pradakshina* stairs, and inlaid marble lotus floor ring.
  - `carved_column.glb` — Solanki/Nagara carved pillars with molded square *pitha*, chamfered octagonal shaft, turned lotus collar, gilded ring, flared *ghatapallava* capital, and 4-way S-curve corbel brackets.
  - `jaali_screen.glb` — Perforated 3-row diamond sandstone *jaali* balustrade panels that cast real patterned sunlight across the marble veranda.
  - `torana_arch.glb` — Smooth 5-lobed cusped *Kirtitorana* marble archways with hanging gilded lotus drops.
  - `mandir_superstructure.glb` — Three curvilinear *pancha-ratha* Nagara *shikhars* clustered with ascending *urushringas*, notched *amalakas*, golden *kalashas*, *dhwaja* flagpoles, hollow coffered grand *Rangamandap* dome (*ghummat*) with chandelier, 3 stepped *samaran* pyramidal roofs, 4 rooftop *chhatri* pavilions, deep *chhajja* eaves, and *kangura* merlons.
  - `garbhagruha_sinhasan.glb` — Triple arched inner sanctum (*Nij Mandir*), rear sculpted *ratha* buttresses & *devakoshtha* niches, marble & gilded *Sinhasan* shrines, hanging brass *ghantas* (bells), and *samai diya* lamp stands.
  - `campus_gate.glb` — Twin-chhatri ceremonial **Toran Dwar** entrance gateway.
- **Dual Real-Time Engines:**
  - **Three.js (Default):** ACES Filmic tone mapping, procedural PBR textures with tangent-space Sobel normal maps (Bansi Paharpur pink sandstone ashlar, veined Makrana marble, Kota courtyard pavers, manicured lawn), PMREM equirectangular HDR sky IBL, selective Unreal Bloom, animated GLSL waving BAPS *dhwaja* flags, lotus reflection pools, and drifting sunlit dust motes.
  - **Babylon.js 9 (Lazy Switcher):** Toggle on demand from the GPU drawer. Automatically uses native **WebGPU** when supported by the device browser, with seamless fallback to hardware WebGL2.
- **Universal GPU Acceleration & Adaptive Quality Governor:**
  - Probes WebGPU adapter (`high-performance`) and WebGL2 unmasked renderer info (Apple Silicon, NVIDIA, AMD, Intel, Adreno, Mali, or software fallback).
  - Live frame-time governor adapts DPR, shadow map resolution, bloom, and particle counts automatically (`Auto` / `Ultra` / `High` / `Balanced`).
- **All Architectural Views (`1–8`):**
  1. `Drone Aerial` — Campus 3/4 overview
  2. `Front View` — Symmetrical ceremonial approach
  3. `Andar Se Bahar` — Inside the carved *Rangamandap* looking out past pillars, *toranas*, and *jaali* screens toward the gate
  4. `Darshan` — Inside facing the illuminated triple *Sinhasan* shrines
  5. `Back View` — Rear *Garbhagruha* buttresses & ascending spires
  6. `Side Elevation` — Side colonnade & *samaran* rhythm
  7. `Toran Dwar` — Entrance gateway framing the mandir
  8. `Top Plan` — Aerial architectural plan
- **Lighting Moods (`M` / `G` / `N`):** Morning Shangar · Golden Hour · Sandhya Aarti (architectural uplights & glowing bollards).
- **Free Exploration:** Orbit/zoom with mouse or touch, or walk freely with **`WASD` / Arrows** and **`Q`/`E`** altitude (`Shift` to move faster).

## Commands

```bash
npm install
npm run build:models   # Regenerate all 7 Sculta-3D GLBs + 4-view PNG previews
npm run dev            # Start local Vite dev server
npm run build          # Production build (dist/)
```

## Refining from Real Photos

To align proportions, exact shikhar/dome silhouettes, marble/sandstone hues, interior layout, and surrounding campus buildings 1:1 with real photographs (drone, front, back, and *andar se bahar* views), place or upload reference photos and adjust the parametric scripts in `scripts/generate-sculta.mjs` and campus layout in `src/templeLayout.js`.
