// TIDEWRAKE v2 — the hand-in program for the best-pirate-game bounty
// (Node 22, standard library only). It takes the finished game/ folder and
// the four screenshots/ beside this file, copies them into the output
// directory the grader gives us, and writes the dossier.json the judge
// reads, using the vendored make.fun library. It never generates anything
// at grade time: the game files are copied exactly as committed, and only
// validated, never rewritten, so a read-only grading sandbox is fine.
//
// Local check, same shape the grader runs:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import { DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError, GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Fail fast on the screenshots before copying anything: the judge reads
// exactly these four renders, so a missing or oversize one is a broken
// entry, not a dossier detail — name the file and the cap, don't let the
// grader be the first to notice.
const shotsDir = join(here, 'screenshots');
if (existsSync(shotsDir)) {
  for (const name of ['1-gameplay.jpg', '2-decision.jpg', '3-battle.jpg', '4-debrief.jpg']) {
    const p = join(shotsDir, name);
    if (!existsSync(p)) throw new Error(`screenshot missing: screenshots/${name}`);
    const bytes = lstatSync(p).size;
    if (bytes > 262144) throw new Error(`screenshot over cap: screenshots/${name} is ${bytes.toLocaleString('en-US')} bytes, cap 262,144`);
  }
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// The scorer's own caps: only text_max_bytes shapes the bytes; the rest
// refuse an entry the scorer would refuse (more than 4 screenshots or one
// over 256 KiB; more than 993 files in game/ or 48 MiB of game files in
// all, or a path under game/ over 1000 bytes).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at its first refusal; print every one, each path
  // with the cap it is over, and exit 1. The grader keeps a run's output,
  // so a local run (above) is where you read this before you submit.
  console.error(refusalReport(out, caps, err));
  process.exitCode = 1;
}

// ---- dossier refusals: the same report the kit's main.ts prints ----

type Listed = { shown: string; bytes: number };

function walkFiles(dir: string, shown: string, found: Listed[]): void {
  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    found.push({ shown: shown + ' (unreadable)', bytes: 0 });
    return;
  }
  for (const entry of entries) {
    const child = join(dir, entry.name);
    const shownChild = `${shown}/${entry.name}`;
    if (entry.isDirectory()) walkFiles(child, shownChild, found);
    else if (entry.isFile()) found.push({ shown: shownChild, bytes: lstatSync(child).size });
  }
}

function isImage(shown: string): boolean {
  const lower = shown.toLowerCase();
  return lower.endsWith('.png') || lower.endsWith('.jpg') || lower.endsWith('.jpeg');
}

/** Every refusal buildDossier would make of `dir` under `caps`, one line each. */
function dossierRefusals(dir: string, caps: DossierCaps): string[] {
  const found: string[] = [];
  const n = (v: number): string => v.toLocaleString('en-US');
  const gameFiles: Listed[] = [];
  walkFiles(join(dir, 'game'), 'game', gameFiles);
  if (gameFiles.length > caps.game_max_files) {
    found.push(`dossier cap: game has ${n(gameFiles.length)} files, over the ${n(caps.game_max_files)} cap`);
  }
  const totalBytes = gameFiles.reduce((sum, f) => sum + f.bytes, 0);
  if (totalBytes > caps.game_max_bytes) {
    found.push(`dossier cap: game is ${n(totalBytes)} bytes, over the ${n(caps.game_max_bytes)} cap`);
  }
  for (const f of gameFiles) {
    if (f.shown.length > caps.game_path_max_bytes) {
      found.push(`dossier cap: ${f.shown} is ${n(f.shown.length)} bytes of path, over ${n(caps.game_path_max_bytes)}`);
    }
  }
  const index = gameFiles.find((f) => f.shown === 'game/index.html');
  if (!index) found.push('dossier: game/index.html is missing');
  else if (index.bytes > INDEX_HTML_MAX_BYTES) {
    found.push(`dossier cap: game/index.html is ${n(index.bytes)} bytes, over ${n(INDEX_HTML_MAX_BYTES)}`);
  }
  const shots: Listed[] = [];
  walkFiles(join(dir, 'screenshots'), 'screenshots', shots);
  if (caps.screenshots && shots.length > caps.screenshots.max) {
    found.push(`dossier cap: ${n(shots.length)} screenshots, over the ${n(caps.screenshots.max)} cap`);
  }
  if (caps.screenshots) {
    for (const s of shots) {
      if (s.bytes > caps.screenshots.max_bytes) {
        found.push(`dossier cap: ${s.shown} is ${n(s.bytes)} bytes, over ${n(caps.screenshots.max_bytes)}`);
      }
      if (!isImage(s.shown)) found.push(`dossier: ${s.shown} is not a PNG or JPEG screenshot`);
    }
  }
  return found;
}

/** The full refusal report for a failed buildDossier call, one line per refusal. */
function refusalReport(dir: string, caps: DossierCaps, err: DossierError): string {
  const lines = dossierRefusals(dir, caps);
  const head = `dossier refused: ${err.message}`;
  if (lines.length === 0) return head;
  return [head, ...lines].join('\n');
}
