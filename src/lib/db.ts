import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const DATA_DIR = join(process.cwd(), 'data');

/** Lit data/<nom>.json */
export function read<T = any>(nom: string): T {
  return JSON.parse(readFileSync(join(DATA_DIR, `${nom}.json`), 'utf-8'));
}

/** Écrit data/<nom>.json (remplace tout le fichier) */
export function write(nom: string, donnees: unknown): void {
  writeFileSync(join(DATA_DIR, `${nom}.json`), JSON.stringify(donnees, null, 2) + '\n');
}
