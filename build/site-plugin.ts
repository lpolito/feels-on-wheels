import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Plugin } from 'vite';
import { site } from '../site.config.ts';
import { loadData } from '../src/data/load.ts';
import { ogImage } from '../src/og.ts';
import { mainPaths, reservedClash, routeTable, type RouteTable } from '../src/state/url.ts';
import { createPageText } from './page-text.ts';
import { aboutLinks, headersFile, headTags, linkify, renderAbout, robotsTxt, sitemapXml, webManifest, type HeadMeta, type PageStrings } from './site.ts';

/** The shell's own head is `/`'s (URL redesign spec §5): the Worker swaps it for every other route's. */
const shellHead = (s: PageStrings, table: RouteTable): HeadMeta => ({
  title: s.titles.home, description: s.titles.homeDescription, path: '', canonical: '', jsonLd: true, noindex: false,
  image: ogImage({ kind: 'wheel', wheel: table.first, path: null }, table, loadData().locale, s.imageAlt),
});

/**
 * Going-public spec §7–§8: fills the shell's head (<!--site:head-->), noscript text (<!--site:noscript-->), About view
 * (<!--site:about-->, URL redesign spec §3), and `/`'s words and links (<!--site:start-->, <!--site:card-->, search
 * pages spec §2) from site.config.ts and en.json, and emits manifest.webmanifest, robots.txt, sitemap.xml and
 * Cloudflare's _headers. en.json's `page` and `titles` are re-read on every use so dev picks up edits.
 */
export function sitePlugin(): Plugin {
  let root = process.cwd();
  let outDir = 'dist';
  const table = () => routeTable(loadData().wheels);
  const strings = (): PageStrings => {
    const en = JSON.parse(readFileSync(join(root, 'src/data/locales/en.json'), 'utf8')) as { page: Omit<PageStrings, 'titles'>; titles: PageStrings['titles'] };
    return { ...en.page, titles: en.titles };
  };
  const manifest = (): string => `${JSON.stringify(webManifest(strings()), null, 2)}\n`;

  return {
    name: 'fw-site',
    configResolved(config) {
      root = config.root;
      outDir = join(config.root, config.build.outDir);
    },
    transformIndexHtml(html) {
      const s = strings();
      const text = createPageText(loadData(), table())({ kind: 'wheel', wheel: table().first, path: null });
      return html
        .replace('<!--site:head-->', headTags(shellHead(s, table()), site, s))
        .replace('<!--site:noscript-->', linkify(s.noscript, aboutLinks(site)))
        .replace('<!--site:about-->', renderAbout(s.about, site))
        .replace('<!--site:start-->', text.start)
        .replace('<!--site:card-->', text.card);
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (!req.url?.split('?')[0]!.endsWith('/manifest.webmanifest')) return next();
        res.setHeader('Content-Type', 'application/manifest+json');
        res.end(manifest());
      });
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'manifest.webmanifest', source: manifest() });
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: robotsTxt(site) });
      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemapXml(site, mainPaths(table())) });
      this.emitFile({ type: 'asset', fileName: '_headers', source: headersFile(site) });
    },
    writeBundle() {
      const locales = readdirSync(join(root, 'src/data/locales')).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5));
      const clash = reservedClash(table(), readdirSync(outDir), locales);
      if (clash.length) this.error(`Top-level word(s) clash with a reserved path or output file: ${clash.join(', ')}`);
    },
  };
}
