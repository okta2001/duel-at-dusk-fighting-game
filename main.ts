// Duel at Dusk — a two-player rooftop fighting game, handed in by this program (Node 22, standard
// library only). The game is this directory's game/ folder: plain static files a desktop browser
// loads offline (game/index.html and its ES modules, no library, no network request). The program
// copies game/ and screenshots/ from beside this file to /output and writes /output/dossier.json,
// the summary the judge reads, with the vendored make.fun library. Before copying it refuses to
// hand in a broken entry: no game/index.html, no screenshots, or a missing vendor library stops
// the run with a plain message instead of a half-empty /output.
//
// Serve it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { closeSync, lstatSync, openSync, readdirSync, readSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import { DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError, GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Duel at Dusk's own pre-flight: the three things this entry cannot be handed in without.
const missing: string[] = [];
if (!existsSync(join(here, 'game', 'index.html'))) missing.push('game/index.html (the page the browser opens)');
if (!existsSync(join(here, 'vendor', 'makefun-game.ts'))) missing.push('vendor/makefun-game.ts (the dossier library)');
const shotDir = join(here, 'screenshots');
const shotNames = existsSync(shotDir) ? readdirSync(shotDir).filter((n) => !n.startsWith('.')) : [];
if (shotNames.length === 0) missing.push('screenshots/ holding at least one image (the first by name is the cover)');
if (missing.length > 0) {
  console.error(`main.ts: refusing to hand in Duel at Dusk; missing ${missing.join('; ')}`);
  process.exit(1);
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes the bytes; the others refuse an entry the
// scorer would refuse (more than 4 screenshots or one over 256 KiB; more than 993 files in game/ or 48 MiB of game
// files, in all, or a path under game/ over 1000 bytes: game/ counts beside /output's own 1000-entry cap, its
// screenshots/ and dossier.json).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
try {
  writeFileSync(
    join(out, 'dossier.json'),
    buildDossier(out, caps),
  );
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at its first refusal; print every one, each path with the cap it is over, and exit 1. The
  // grader keeps a run's output from you, so a local run (above) is where you read this before you submit.
  console.error(refusalReport(out, 'game', caps, err));
  process.exitCode = 1;
}

// ---- dossier refusals, listed in full when buildDossier stops at the first ----

/** Walk one directory tree: every entry's path relative to `base`, with byte sizes for files. */
function walkTree(base: string, rel: string, out: { path: string; bytes: number; dir: boolean }[]): void {
  for (const e of readdirSync(rel === '' ? base : join(base, rel), { withFileTypes: true })) {
    const path = rel === '' ? e.name : `${rel}/${e.name}`;
    if (e.isDirectory()) {
      out.push({ path, bytes: 0, dir: true });
      walkTree(base, path, out);
    } else if (e.isFile()) {
      out.push({ path, bytes: lstatSync(join(base, path)).size, dir: false });
    } else {
      out.push({ path, bytes: 0, dir: false });
    }
  }
}

/** Every reason buildDossier would refuse this entry, one per line, so a local run shows them all at once. */
function refusalReport(dir: string, caps: DossierCaps, err: Error): string {
  const lines: string[] = [];
  const gameDir = join(dir, 'game');
  const entries: { path: string; bytes: number; dir: boolean }[] = [];
  if (existsSync(gameDir)) walkTree(gameDir, '', entries);
  else lines.push('dossier: game/ is missing (a directory of static files, its index.html at its root)');
  const files = entries.filter((e) => !e.dir);
  if (entries.length > (caps.game_max_files ?? 993)) lines.push(`dossier cap: game/ has ${entries.length} files and directories (max ${caps.game_max_files ?? 993})`);
  const totalBytes = files.reduce((sum, f) => sum + f.bytes, 0);
  if (totalBytes > (caps.game_max_bytes ?? 50331648)) lines.push(`dossier cap: game/'s files come to ${totalBytes} bytes (max ${caps.game_max_bytes ?? 50331648})`);
  const index = files.find((f) => f.path === 'index.html');
  if (!index) lines.push('dossier: game/index.html is missing (the page a browser opens)');
  else if (index.bytes > INDEX_HTML_MAX_BYTES) lines.push(`dossier cap: game/index.html is ${index.bytes} bytes (max ${INDEX_HTML_MAX_BYTES})`);
  const shotsDir = join(dir, 'screenshots');
  const shots = existsSync(shotsDir) ? readdirSync(shotsDir).filter((n) => !n.startsWith('.')).sort() : [];
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (shots.length === 0) lines.push('dossier: screenshots/ holds no image (the first by name is the cover)');
  if (shots.length > maxShots) lines.push(`dossier cap: screenshots/ has ${shots.length} files (max ${maxShots})`);
  const pngHead = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  for (const name of shots) {
    const path = join(shotsDir, name);
    if (lstatSync(path).size > maxShotBytes) lines.push(`dossier cap: screenshots/${name} is ${lstatSync(path).size} bytes (max ${maxShotBytes})`);
    const head = Buffer.alloc(8);
    const fd = openSync(path, 'r');
    try { readSync(fd, head, 0, 8, 0); } finally { closeSync(fd); }
    const isPng = pngHead.every((b, i) => head[i] === b);
    const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
    if (!isPng && !isJpeg) lines.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG`);
  }
  if (lines.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [`main.ts: no dossier.json written: buildDossier refuses this entry (${lines.length} reasons):`, ...lines.map((l) => `  ${l}`), `(buildDossier stopped at the first it met: ${err.message})`].join('\n');
}
