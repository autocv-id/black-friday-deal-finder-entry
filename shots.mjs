// Takes the four screenshots for Checked Friday with headless Chromium.
// Usage: node shots.mjs   (serve.ts must be running on port 8091)
// Screenshots are PNG from Chromium; converted to JPEG (quality 82) so each
// stays well under the 256 KiB cap, then written to screenshots/.

import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';

const CHROME = `${process.env.HOME}/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome`;
const BASE = 'http://localhost:8091';
const SHOTS = [
  { file: '1-board', hash: '#/', width: 1280, height: 800 },
  { file: '2-filtered', hash: '#/?min=40&sort=off', width: 1280, height: 800 },
  { file: '3-detail', hash: '#/deal/airpods-pro-3-amazon', width: 1280, height: 800 },
  { file: '4-phone', hash: '#/', width: 390, height: 844 },
];

for (const s of SHOTS) {
  const png = `/tmp/bf-shot-${s.file}.png`;
  execFileSync(CHROME, [
    '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
    '--virtual-time-budget=4000',
    `--window-size=${s.width},${s.height}`, `--screenshot=${png}`,
    `${BASE}/${s.hash}`,
  ], { stdio: 'ignore' });
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', png, '-q:v', '3', `screenshots/${s.file}.jpg`]);
  console.log(s.file, 'done');
}
console.log('all screenshots written');
