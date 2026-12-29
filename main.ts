// Hands in Glasswake, a curling game where swept ice turns to glass and stays that way for both teams.
// Copies game/ and screenshots/ to /output and writes /output/dossier.json with the vendored library.
// Node 22, standard library only. To try it here:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DossierError, buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const repository = fileURLToPath(new URL('.', import.meta.url));
const output = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The limits the scorer holds an entry to.
const limits: DossierCaps = {
  text_max_bytes: 163_840,
  screenshots: { max: 4, max_bytes: 262_144 },
  game_max_files: 993,
  game_max_bytes: 50_331_648,
  game_path_max_bytes: 1000,
};

/** Replace one output folder, so a file deleted from the repository does not linger in the output. */
function handIn(folder: string): void {
  const target = join(output, folder);
  rmSync(target, { recursive: true, force: true });
  cpSync(join(repository, folder), target, { recursive: true });
}

/** A line per screenshot, to see at a glance what the judge will be shown and in which order. */
function listScreenshots(): string {
  const folder = join(output, 'screenshots');
  return readdirSync(folder)
    .sort()
    .map((name, i) => `  ${i === 0 ? 'cover' : `view ${i + 1}`}: ${name}, ${(statSync(join(folder, name)).size / 1024).toFixed(0)} KiB`)
    .join('\n');
}

mkdirSync(output, { recursive: true });
handIn('game');
handIn('screenshots');

try {
  const dossier = buildDossier(output, limits);
  writeFileSync(join(output, 'dossier.json'), dossier);
  console.log(`Glasswake handed in: dossier.json, ${dossier.length} bytes\n${listScreenshots()}`);
} catch (error) {
  if (!(error instanceof DossierError)) throw error;
  console.error(`No dossier written: ${error.message}`);
  process.exitCode = 1;
}
