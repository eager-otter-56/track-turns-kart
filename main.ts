import { chmodSync, copyFileSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const REPO_ROOT = dirname(fileURLToPath(import.meta.url));
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyDirectoryTree(srcDir: string, dstDir: string): void {
  mkdirSync(dstDir, { recursive: true, mode: 0o755 });
  const entries = readdirSync(srcDir, { withFileTypes: true }).sort((a, b) =>
    a.name < b.name ? -1 : a.name > b.name ? 1 : 0,
  );
  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue;
    const srcPath = join(srcDir, entry.name);
    const dstPath = join(dstDir, entry.name);
    if (entry.isDirectory()) {
      copyDirectoryTree(srcPath, dstPath);
    } else if (entry.isFile()) {
      copyFileSync(srcPath, dstPath);
      chmodSync(dstPath, 0o644);
    }
  }
}

function main(): void {
  mkdirSync(OUTPUT_DIR, { recursive: true, mode: 0o755 });

  const gameSrc = join(REPO_ROOT, 'game');
  const shotsSrc = join(REPO_ROOT, 'screenshots');
  if (!statSync(gameSrc, { throwIfNoEntry: false })?.isDirectory()) {
    console.error('Refused: missing game/ directory at repository root.');
    process.exit(1);
  }
  if (!statSync(shotsSrc, { throwIfNoEntry: false })?.isDirectory()) {
    console.error('Refused: missing screenshots/ directory at repository root.');
    process.exit(1);
  }

  copyDirectoryTree(gameSrc, join(OUTPUT_DIR, 'game'));
  copyDirectoryTree(shotsSrc, join(OUTPUT_DIR, 'screenshots'));

  let dossierBytes: Uint8Array;
  try {
    dossierBytes = buildDossier(OUTPUT_DIR, CAPS);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`DossierError${err.limit ? ` (${err.limit})` : ''}: ${err.message}`);
      process.exit(1);
    }
    throw err;
  }

  const dossierPath = join(OUTPUT_DIR, 'dossier.json');
  writeFileSync(dossierPath, dossierBytes, { mode: 0o644 });
  chmodSync(dossierPath, 0o644);
}

main();
