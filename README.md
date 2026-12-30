# Aksharwadi BAPS Mandir — Bhavnagar 3D Replica (v4)

> **Unofficial fan tribute · Not affiliated with BAPS**  
> **અનધિકૃત ચાહક શ્રદ્ધાંજલિ · BAPS સાથે સંલગ્ન નથી**

Interactive, GPU-accelerated **Three.js** 3D replica of **BAPS Shri Swaminarayan Mandir (Aksharwadi), Bhavnagar, Gujarat**, built with **[Sculta-3D](https://github.com/wrong-nebula/sculta)** watertight procedural CAD (`WT=ok NM=0 B=0` with baked crevice AO) and calibrated to the official **BAPS 2006 Vicharan record**.

**Live Site:** https://neelsarvaiya1.github.io/Aksharwadi-3D-Model/

## Official BAPS Specifications Modeled (v4)

| Specification | Official BAPS Record & v4 Model |
|---|---|
| **Material & Style** | Pink stone from Rajasthan · Nagara (*Nagradi*) style |
| **Foundation Stone** | **15 January 2002** (performed by Pramukh Swami Maharaj) |
| **Murti-Pratishtha** | **19 May 2006 (V.S. 2062, Vaishakh vad 7)** |
| **Dimensions** | **80 ft high (~24.4 m) · 169 ft long (~51.5 m) · 128 ft wide (~39.0 m)** |
| **Shikhars** | **5** curvilinear *rekha-prasada* shikhars |
| **Domes** | **12** exact (**1** main Ghummat + **6** large + **5** small) |
| **Carved Pillars** | **136** GPU-instanced carved pillars |
| **Ornate Arches (Torans)** | **136** GPU-instanced 7-lobed *torana* arches |
| **Gavakshs (Windows)** | **20** carved diamond-lattice stone windows |
| **Jharukhas (Balconies)** | **21** projecting carved stone balconies |
| **Carved Murtis** | **125** exact (**61** on pillars · **40** in *mandovar* · **24** inside hollow *ghummats*) |
| **Installed Deities** | Akshar Purushottam Maharaj, Ghanshyam Maharaj, Harikrishna Maharaj, Radha Krishna Dev, Ram Panchayatan, Shiv Panchayatan, Guru Parampara |
| **Devotees Attending** | **31,000+** devotees at the murti-pratishtha |

## v4 Highlights

- **13 Strict-Watertight Sculta-3D GLB Models (`assets/sculta/` → `public/models/*.glb`):**
  - `mandir_superstructure.glb` — 5 Nagara shikhars (24.40 m peak), 12 domes (7 hollow with roof cutouts), brass T-bar flag masts, and 3 rear *Samaran* bastions.
  - `jagati_plinth.glb` — 39.0 m × 51.5 m (*128 ft × 169 ft*) 7-tier molded plinth frieze with front & rear 8-step stairs and steel handrails.
  - `akshar_dwar.glb` — Triple-arched *Akshar Dwar* with scalloped Makara-Torana crowns and open mini-chhatris.
  - `carved_column.glb` (`×136`), `torana_arch.glb` (`×136`), `carved_figure.glb` (`×125`), `gavaksh.glb` (`×20`), `jharukha.glb` (`×21`), `clay_lamp_saucer.glb` (`×152`).
  - `garbhagruha_sinhasan.glb`, `jaali_screen.glb`, `campus_colonnade_bay.glb`, `parikrama_chhatri.glb`.
- **Swallow-Tail Flags & Aarti Night:**
  - **14 swallow-tailed BAPS flags (*dhwaja*)** with 5 horizontal stripes (3 red, 2 white) and gust-coupled cloth wave shader across 5 shikhars, 6 large domes, and 3 rear bastions.
  - **152 Aarti Night terracotta clay diyas** with bloom-safe flickering teardrop flames along the front steps, terrace curb, axial walkway, water channels, Nilkanth Varni pedestal ring, Akshar Dwar, rear walkway, and sanctum shrines.
  - **Procedural Web Audio Aarti Ambience** (muted by default until toggled): resonant bronze temple bells, soft *shankh* conch swell, rhythmic *manjra* pulse, and coastal Bhavnagar breeze with zero external audio files.
- **Interactive Learning & Bilingual EN / GU UX:**
  - **English / Gujarati (`ગુજરાતી / EN`) switch** translating HUD chrome, 11 camera presets, 5 lighting moods, GPU quality labels, 12 hotspot cards, Guided Darshan Tour steps, History Card, and disclaimer (`Noto Sans Gujarati` typography).
  - **12 Tap-to-Learn Hotspots (`Labels`)**: *Shikhar*, *Ghummat*, *Kalash*, *Amalak*, *Akshar Dwar*, *Nilkanth Varni*, *Gavaksh*, *Jharukha*, *Samaran Bastions*, *Garbhagruha*, *Mandovar*, and *Jagati* — with bilingual descriptions and one-tap **Zoom Here**.
  - **Guided Darshan Tour (`Tour`)**: Akshar Dwar → Nilkanth Varni → Grand Marble Steps → Garbhagruha Darshan → clockwise *Pradakshina*, with Play / Pause / Prev / Next controls and live captions.
  - **History Card (`History`)**: Verified BAPS consecration dates, dimensions, exact architectural counts, installed deities, and tribute note.
- **Mobile-First, Accessible HUD:**
  - Uncluttered opening screen with **6 compact triggers** (`Settings`, `Views`, `ગુજરાતી`, `Tour`, `Labels`, `History`). Lighting moods, GPU quality, sliders, Auto Orbit, Aarti Sound, Visitors, and Free-Fly / Ghost live inside `Settings`.
  - Pinch-zoom enabled (`user-scalable=no` removed), `>= 13px` minimum text sizing (`14px` primary buttons & copy), and keyboard focus rings.
- **100% Three.js Rendering & Unlimited Walkthrough:**
  - Pure Three.js `0.188.0` WebGL2 pipeline with ACES Filmic tone mapping, 1024px PBR sandstone/paver textures, Sobel normals, GLSL Rayleigh/Mie sky dome across 5 moods (`Sunny Day`, `Overcast`, `Sunset`, `Twilight`, `Aarti Night`), biophilic foliage, water channels, falling petals, birds, Nilkanth Varni murti, and coastal Bhavnagar skyline.
  - **Unlimited `0.15 m–500 m` zoom & walkthrough** across the campus and interior domes, with **Free-Fly / Ghost** toggle for passing freely through walls and domes.

## Controls

- **Orbit / Zoom / Pan:** Drag to orbit · Scroll or pinch to zoom (`0.15 m–500 m`) · Right-drag or two-finger pan
- **Double-tap / Double-click:** Focus & zoom onto any architectural point
- **Walk / Fly:** `WASD` move · `Shift` sprint · `Q / E` descend / ascend · Mobile touch joystick
- **Shortcuts:** `1–9`, `0`, `-` switch the 11 camera presets · `O` toggles Auto Orbit · `Esc` closes History modal

## Commands

```bash
npm install                  # Install dependencies (Three.js, Vite, Sculta-3D)
npm run dev                  # Local Vite dev server
npm run build:models         # Regenerate all 13 strict-watertight Sculta-3D GLBs + previews
npm run build                # Production bundle (dist/)
npm run preview              # Preview production bundle locally
npm run build:blender-pack   # Export all 13 models (.glb + .obj + guide) to exports/blender/
```

## Disclaimer

This project is an **unofficial fan tribute** created for cultural appreciation, education, and 3D architectural exploration. It is **not affiliated with, endorsed by, or officially connected to BAPS** (Bochasanwasi Akshar Purushottam Swaminarayan Sanstha). Historical dates and structural counts cite the publicly available official BAPS 2006 Vicharan record.

આ પ્રોજેક્ટ સાંસ્કૃતિક પ્રશંસા, શિક્ષણ અને 3D સ્થાપત્ય અભ્યાસ માટે બનાવેલી **અનધિકૃત ચાહક શ્રદ્ધાંજલિ** છે. તે **BAPS સાથે સંલગ્ન કે અધિકૃત રીતે જોડાયેલ નથી**.
