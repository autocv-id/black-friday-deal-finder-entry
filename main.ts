// Checked Friday — black-friday-deal-finder-01 entrypoint (Node 22, stdlib only).
//
// The deal finder itself lives in app/ (plain static files: index.html + ES modules
// + CSS, no build step, no network at runtime; every deal links out to its store).
// screenshots/ holds 3-4 PNG/JPEG captures of the app running (first by name is
// the cover; shots.json documents the views). This file is only the hand-in step:
// it stages app/ and screenshots/ under the output directory and asks the vendored
// make.fun helper to write dossier.json, the summary the judge reads (screenshots,
// first-load files and bytes, and source).
//
// Do not touch vendor/makefun-frontend.ts: the scorer re-runs its own copy and
// requires dossier.json to be byte-for-byte identical to what that copy writes.
// Run locally with:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// (outside the grader container, MAKEFUN_OUTPUT_DIR stands in for /output).

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

// Where the entry lives, and where the staged output goes.
const entryDir = fileURLToPath(new URL('.', import.meta.url));
const targetDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps (reference/gate.json). Only text_max_bytes shapes the bytes
// written; the rest mirror what the scorer refuses outright: more than 4
// screenshots or one over 256 KiB; more than 993 files/directories in app/, or
// more than 16 MiB of app files (app/ counts against /output's own 1000-entry
// cap, alongside its screenshots/ and dossier.json).
const DOSSIER_LIMITS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
};

function copyIfPresent(sourceName: string): void {
  const source = join(entryDir, sourceName);
  if (!existsSync(source)) return;
  cpSync(source, join(targetDir, sourceName), { recursive: true });
}

function stageOutput(): void {
  mkdirSync(targetDir, { recursive: true });
  mkdirSync(join(targetDir, 'screenshots'), { recursive: true });
  copyIfPresent('app');
  copyIfPresent('screenshots');
}

function writeDossier(): void {
  const summary = buildDossier(targetDir, DOSSIER_LIMITS);
  writeFileSync(join(targetDir, 'dossier.json'), summary);
}

stageOutput();
writeDossier();
