import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import type { Plugin } from 'vite';

const SW_ENTRY = 'src/sw/sw.ts';
const SW_FILE = 'sw.js';
/**
 * `_headers` and `_redirects` are read by Cloudflare and never served, and one missing file fails the whole install.
 * Every page but the home page and About is left out too: the home page opens any word offline, and saving the other 449
 * would download them all on a first visit (static pages spec §4).
 */
const SKIP = /(^|\/)(\.DS_Store|sw\.js|_headers|_redirects)$|\.map$|(^|\/)og\/|^(?!(index|about)\.html$).*\.html$/;

export interface BuiltFile { path: string; content: string | Uint8Array }

/**
 * Pages are cached under the address they're served at, not their file name: Cloudflare redirects `index.html` to
 * `/`, and a cached redirect can't answer a page load. The home page is `./`, which always comes first.
 */
const PAGE_ADDRESSES: Record<string, string | null> = { 'index.html': null, 'about.html': 'about' };

/** Precache list (relative to the worker's scope, root first) and a version derived from every file's content. */
export function precacheManifest(files: BuiltFile[]): { files: string[]; version: string } {
  const kept = files.filter((f) => !SKIP.test(f.path)).sort((a, b) => a.path.localeCompare(b.path));
  const hash = createHash('sha256');
  for (const f of kept) hash.update(f.path).update('\0').update(f.content).update('\0');
  const urls = kept.flatMap((f) => {
    const address = f.path in PAGE_ADDRESSES ? PAGE_ADDRESSES[f.path] : f.path;
    return address === null ? [] : [`./${address}`];
  });
  return { files: ['./', ...urls.sort()], version: hash.digest('hex').slice(0, 12) };
}

function listFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? listFiles(full) : [full];
  });
}

/**
 * Emits src/sw/sw.ts as an unhashed /sw.js. After the bundle is written (so index.html and public/
 * files exist), injects the precache list and a content-hash version into it.
 */
export function swPlugin(): Plugin {
  return {
    name: 'fw-service-worker',
    apply: 'build',
    buildStart() {
      this.emitFile({ type: 'chunk', id: SW_ENTRY, fileName: SW_FILE });
    },
    writeBundle(options) {
      const outDir = options.dir!;
      const files = listFiles(outDir).map((full) => ({
        path: relative(outDir, full).split('\\').join('/'),
        content: readFileSync(full),
      }));
      const { files: precache, version } = precacheManifest(files);
      const swPath = join(outDir, SW_FILE);
      const code = readFileSync(swPath, 'utf8');
      if (!code.includes('__PRECACHE__')) this.error(`${SW_FILE} has no __PRECACHE__ placeholder`);
      writeFileSync(swPath, code.replaceAll('__PRECACHE__', JSON.stringify(precache)).replaceAll('__VERSION__', JSON.stringify(version)));
    },
  };
}
