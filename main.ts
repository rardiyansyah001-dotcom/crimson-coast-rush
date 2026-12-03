// CRIMSON COAST RUSH — the entry's hand-in program.
// One job: copy game/ and screenshots/ from this repository to the
// output directory and write the dossier the gate compares byte for
// byte, using the kit's buildDossier. Runs twice; writes the same bytes.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { buildDossier } from './vendor/makefun-game.ts';

const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const repoDir = new URL('.', import.meta.url).pathname;

mkdirSync(outDir, { recursive: true });
if (!existsSync(`${repoDir}game`) || !existsSync(`${repoDir}screenshots`)) {
  throw new Error('game/ and screenshots/ must sit beside main.ts');
}
cpSync(`${repoDir}game`, `${outDir}/game`, { recursive: true });
cpSync(`${repoDir}screenshots`, `${outDir}/screenshots`, { recursive: true });
writeFileSync(
  `${outDir}/dossier.json`,
  buildDossier(outDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
  }),
);
