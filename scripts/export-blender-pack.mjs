/**
 * Export Aksharwadi BAPS Mandir (Bhavnagar) Sculta-3D models into a ready-to-open
 * Blender 4.x folder (exports/blender/) with .obj, .glb, and import instructions.
 * Run: npm run build:blender-pack
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const root = path.resolve(import.meta.dirname, '..');
const scultaDir = path.join(root, 'assets', 'sculta');
const outDir = path.join(root, 'exports', 'blender');
const scultaBin = path.join(root, 'node_modules', '.bin', 'sculta');

fs.mkdirSync(outDir, { recursive: true });

const scripts = fs.readdirSync(scultaDir).filter((f) => f.endsWith('.sculta')).sort();
for (const file of scripts) {
  const base = path.basename(file, '.sculta');
  const scPath = path.join(scultaDir, file);
  const objPath = path.join(outDir, `${base}.obj`);
  const glbPath = path.join(outDir, `${base}.glb`);
  console.log(`Exporting ${base} (.glb + .obj) for Blender...`);
  execFileSync(scultaBin, ['eval', '--strict', '--scene', '--out', objPath, scPath], { stdio: 'inherit' });
  fs.copyFileSync(path.join(root, 'public', 'models', `${base}.glb`), glbPath);
}

const guide = `# Open Aksharwadi BAPS Mandir (v4) in Blender 3D

1. Open **Blender 3.6 / 4.x**.
2. Go to **File → Import → glTF 2.0 (.glb/.gltf)** and select any file in this folder (recommended — preserves smooth normals, instancing, hierarchy groups, and baked crevice AO \`COLOR_0\`):
   - \`mandir_superstructure.glb\` — 5-Shikhar Mandir (24.4 m peak), 12 domes (7 hollow), mandovar bands, eaves corbels, 3 rear Samaran bastions
   - \`jagati_plinth.glb\` — 39.0 × 51.5 m open marble terrace, 7 molded frieze tiers, dark center runner, front/rear stairs & steel rails
   - \`akshar_dwar.glb\` — Free-standing triple-arched Akshar Dwar with ogival scroll-ribbed Makara-Torana crowns & pillared mini-chhatris
   - \`garbhagruha_sinhasan.glb\` — Triple marble/gold Sinhasan shrines, 5 brass hanging bells & 6 sanctuary lampstands
   - \`carved_column.glb\`, \`torana_arch.glb\`, \`jaali_screen.glb\`, \`parikrama_chhatri.glb\`, \`campus_colonnade_bay.glb\`
   - \`carved_figure.glb\` — Stylized standing relief murti in arched stone niche stele (125× instanced)
   - \`gavaksh.glb\` — Carved stone diamond-jaali lattice window (20× instanced)
   - \`jharukha.glb\` — Projecting 4-colonnette carved stone balcony (21× instanced)
   - \`clay_lamp_saucer.glb\` — Traditional terracotta oil lamp saucer (152× instanced)
3. For Cycles baking or custom sculpting, \`*.obj\` meshes are also included alongside every \`.glb\`.
4. To display Sculta's baked crevice Ambient Occlusion in Blender: plug a **Color Attribute (\`Col\`)** node into a **Mix (Multiply)** node feeding **Principled BSDF → Base Color**.
`;
fs.writeFileSync(path.join(outDir, 'OPEN_IN_BLENDER.md'), guide, 'utf8');
console.log(`\n-> Blender pack exported to ${outDir}`);
