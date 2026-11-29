// Silat Duel — entrypoint (Node 22, standard library only).
//
// Game-nya adalah file statis di game/ (game/index.html + modul ES, tanpa
// library dan tanpa permintaan jaringan). Program ini menyalin game/ dan
// screenshots/ dari samping file ini ke /output lalu menulis
// /output/dossier.json — ringkasan yang dibaca juri — dengan library
// make.fun yang sudah di-vendor.
//
// Di luar container grader, MAKEFUN_OUTPUT_DIR menggantikan /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// Batas yang dipakai scorer: hanya text_max_bytes yang membentuk isi dossier;
// sisanya menolak entri yang scorer juga akan tolak (lebih dari 4 screenshot
// atau satu di atas 256 KiB; lebih dari 993 file di game/ atau 48 MiB, atau
// path di bawah game/ di atas 1000 byte).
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
  console.error(reportRefusals(out, err));
  process.exitCode = 1;
}

// Pemeriksaan cepat sebelum buildDossier menolak: menghitung file di game/,
// memastikan index.html ada dan tidak kebesaran, dan memeriksa screenshot
// (jumlah, ukuran, dan format PNG/JPEG dari 8 byte pertamanya). buildDossier
// sendiri yang memutuskan; fungsi ini hanya menjelaskan alasannya.
function reportRefusals(dir: string, err: Error): string {
  const problems: string[] = [];
  const fmt = (n: number) => n.toLocaleString('en-US');
  const gameDir = join(dir, 'game');
  const shotsDir = join(dir, 'screenshots');

  let entries = 0;
  let bytes = 0;
  const walk = (path: string) => {
    for (const e of readdirSync(path, { withFileTypes: true })) {
      const full = join(path, e.name);
      entries++;
      if (e.isDirectory()) walk(full);
      else if (e.isFile()) bytes += lstatSync(full).size;
      else problems.push(`dossier: game/${e.name} bukan file biasa`);
    }
  };
  try {
    walk(gameDir);
  } catch {
    problems.push('dossier: game/ tidak bisa dibaca');
  }
  if (entries > caps.game_max_files) {
    problems.push(`dossier cap: game/ berisi ${fmt(entries)} entri (maks ${fmt(caps.game_max_files)})`);
  }
  if (bytes > caps.game_max_bytes) {
    problems.push(`dossier cap: game/ berukuran ${fmt(bytes)} byte (maks ${fmt(caps.game_max_bytes)})`);
  }
  const indexPath = join(gameDir, 'index.html');
  if (!existsSync(indexPath)) {
    problems.push('dossier: game/index.html hilang');
  } else if (lstatSync(indexPath).size > INDEX_HTML_MAX_BYTES) {
    problems.push(`dossier cap: game/index.html ${fmt(lstatSync(indexPath).size)} byte (maks ${fmt(INDEX_HTML_MAX_BYTES)})`);
  }

  try {
    const shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) problems.push('dossier: screenshots/ kosong');
    if (shots.length > DOSSIER_MAX_IMAGES) {
      problems.push(`dossier cap: screenshots/ berisi ${shots.length} file (maks ${DOSSIER_MAX_IMAGES})`);
    }
    const pngHead = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shots) {
      const full = join(shotsDir, name);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        problems.push(`dossier: screenshots/${name}: nama tidak valid`);
      }
      if (lstatSync(full).size > DOSSIER_MAX_BYTES) {
        problems.push(`dossier cap: screenshots/${name} ${fmt(lstatSync(full).size)} byte (maks ${fmt(DOSSIER_MAX_BYTES)})`);
      }
      const head = readFileSync(full).subarray(0, 8);
      const isPng = head.equals(pngHead);
      const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!isPng && !isJpeg) problems.push(`dossier: screenshots/${name} bukan PNG atau JPEG`);
    }
  } catch {
    problems.push('dossier: screenshots/ tidak bisa dibaca');
  }

  const lines = [
    'main.ts: dossier.json tidak ditulis:',
    ...problems.map((p) => `  ${p}`),
    `(buildDossier berhenti di: ${err.message})`,
  ];
  return lines.join('\n');
}
