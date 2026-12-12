// Hand-in program for Ink & Ivy. Copies the game and its screenshots to the
// output directory and writes the dossier the judge reads, using the kit's
// own buildDossier so the bytes match the scorer's rebuild exactly.
// Node 22 standard library only; nothing is installed before this runs.

import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(outputDir, { recursive: true });

// The entry is exactly these two trees, copied whole and unchanged.
for (const tree of ['game', 'screenshots']) {
  cpSync(join(repoRoot, tree), join(outputDir, tree), {
    recursive: true,
    dereference: false,
  });
}

const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(outputDir, 'dossier.json'), dossier);

console.log(`Ink & Ivy handed in: dossier.json (${dossier.length} bytes) in ${outputDir}`);
