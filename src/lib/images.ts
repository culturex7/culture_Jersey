import 'server-only';
import { readdir } from 'node:fs/promises';
import path from 'node:path';

/** Lists the images bundled in /public/images so the admin can pick one. */
export async function bundledImages(): Promise<string[]> {
  const base = path.join(process.cwd(), 'public', 'images');
  const out: string[] = [];
  for (const dir of ['', 'products']) {
    try {
      for (const f of await readdir(path.join(base, dir))) if (/\.(jpe?g|png|webp|svg)$/i.test(f)) out.push(`/images/${dir ? dir + '/' : ''}${f}`);
    } catch { /* folder may not exist */ }
  }
  return out;
}
