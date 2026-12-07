import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { API_ROOT } from '../../config/env.js';

export async function loadCatalog(file = path.join(API_ROOT, 'seed-data', 'catalog.json')) {
  return JSON.parse(await readFile(file, 'utf8'));
}
