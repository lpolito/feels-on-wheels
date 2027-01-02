import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import type { Plugin } from 'vite';
import { site } from '../site.config.ts';
import { loadData } from '../src/data/load.ts';
import { mainPaths, reservedClash, routeTable, type Route } from '../src/state/url.ts';
import { createPageText } from './page-text.ts';
import { routeHead, sitePages, type PageContext } from './pages.ts';
import { aboutLinks, headersFile, linkify, redirectsFile, renderAbout, robotsTxt, sitemapXml, webManifest, type PageStrings } from './site.ts';

/**
 * Going-public spec §7–§8: fills the home page's head (<!--site:head-->), noscript text (<!--site:noscript-->), and words
 * and links (<!--site:start-->, <!--site:card-->, search pages spec §2), and About's head and text (<!--site:about-->),
 * from site.config.ts and en.json. Emits manifest.webmanifest, robots.txt, sitemap.xml, and Cloudflare's _headers and
 * _redirects. Once the home page is built, writes every other address's file from it (static pages spec §1). en.json's
 * `page` and `titles` are re-read on every use so dev picks up edits.
 */
export function sitePlugin(): Plugin {
  let root = process.cwd();
  let outDir = 'dist';
  const table = () => routeTable(loadData().wheels);
  const strings = (): PageStrings => {
    const en = JSON.parse(readFileSync(join(root, 'src/data/locales/en.json'), 'utf8')) as { page: Omit<PageStrings, 'titles'>; titles: PageStrings['titles'] };
    return { ...en.page, titles: en.titles };
  };
  const context = (): PageContext => {
    const data = loadData();
    return { table: table(), locale: data.locale, site, strings: strings(), text: createPageText(data, table()) };
  };
  const manifest = (): string => `${JSON.stringify(webManifest(strings()), null, 2)}\n`;

  return {
    name: 'fw-site',
    configResolved(config) {
      root = config.root;
      outDir = join(config.root, config.build.outDir);
    },
    transformIndexHtml(html, { filename }) {
      const ctx = context();
      const route: Route = filename.endsWith('/about.html') ? { kind: 'about' } : { kind: 'wheel', wheel: ctx.table.first, path: null };
      const text = ctx.text(route);
      return html
        .replace('<!--site:head-->', routeHead(route, ctx))
        .replace('<!--site:noscript-->', linkify(ctx.strings.noscript, aboutLinks(site)))
        .replace('<!--site:about-->', renderAbout(ctx.strings.about, site))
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
      this.emitFile({ type: 'asset', fileName: '_redirects', source: redirectsFile() });
    },
    writeBundle() {
      const locales = readdirSync(join(root, 'src/data/locales')).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5));
      const clash = reservedClash(table(), readdirSync(outDir), locales);
      if (clash.length) this.error(`Top-level word(s) clash with a reserved path or output file: ${clash.join(', ')}`);
      // After the check above: a word's own file would look like a clash with it.
      for (const [file, html] of sitePages(readFileSync(join(outDir, 'index.html'), 'utf8'), context())) {
        mkdirSync(dirname(join(outDir, file)), { recursive: true });
        writeFileSync(join(outDir, file), html);
      }
    },
  };
}
