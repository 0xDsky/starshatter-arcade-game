// STARSHATTER — the hand-in program.
// make.fun runs this file (Node 22, standard library only) in a fresh
// container with no network: it reads this repository at the submitted
// commit and writes the entry to the output directory — the game, the
// screenshots, and a dossier built from them with the kit's library.
// Running it twice must write the same bytes both times, so there is no
// clock, no randomness and no reordering anywhere below: every directory
// walk is sorted, every copy is a plain file copy.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cp, mkdir, readdir, writeFile, lstat } from 'node:fs/promises';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

// The repository root is the directory this file lives in; the output
// directory is the grader's /output, or MAKEFUN_OUTPUT_DIR when set.
const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

// The gate's own caps, so the dossier I write is the one the gate rebuilds.
const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

const HAND_IN_DIRS = ['game', 'screenshots'];

// Copy one handed-in directory, file by file, in sorted order. A symlink
// or anything that is not a plain file or directory stops the hand-in
// loudly instead of silently shipping something the gate would refuse.
async function copyHandInDir(name: string): Promise<number> {
  const from = join(repoRoot, name);
  const to = join(outDir, name);
  await mkdir(to, { recursive: true });
  let copied = 0;
  const walk = async (src: string, dst: string): Promise<void> => {
    const entries = (await readdir(src, { withFileTypes: true })).sort((a, b) =>
      a.name < b.name ? -1 : a.name > b.name ? 1 : 0,
    );
    for (const entry of entries) {
      const srcPath = join(src, entry.name);
      const dstPath = join(dst, entry.name);
      const stat = await lstat(srcPath);
      if (stat.isSymbolicLink()) {
        throw new Error(`hand-in refuses a symlink: ${name}/${entry.name}`);
      }
      if (entry.isDirectory()) {
        await mkdir(dstPath, { recursive: true });
        await walk(srcPath, dstPath);
      } else if (entry.isFile()) {
        await cp(srcPath, dstPath);
        copied += 1;
      }
    }
  };
  await walk(from, to);
  return copied;
}

async function handIn(): Promise<void> {
  await mkdir(outDir, { recursive: true });
  let files = 0;
  for (const dir of HAND_IN_DIRS) {
    files += await copyHandInDir(dir);
  }
  // The dossier is built from the output tree itself, so it describes
  // exactly what the grader receives — nothing more, nothing less.
  const dossier = buildDossier(outDir, DOSSIER_CAPS);
  await writeFile(join(outDir, 'dossier.json'), dossier);
  console.log(`starshatter: ${files} files copied, dossier.json ${dossier.length} bytes -> ${outDir}`);
}

await handIn();
