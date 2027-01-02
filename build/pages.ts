import type { SiteConfig } from '../site.config.ts';
import type { Locale } from '../src/data/types.ts';
import { routeMeta } from '../src/meta.ts';
import { ogImage } from '../src/og.ts';
import { allPaths, formatRoute, mainRoute, parsePath, type Route, type RouteTable } from '../src/state/url.ts';
import type { PageText } from './page-text.ts';
import { headTags, type PageStrings } from './site.ts';

/**
 * The file each address is served from (static pages spec §1), made from the built home page: the same page with that
 * address's head tags (URL redesign spec §6) and its words and links (search pages spec §2). The app reads the address
 * and takes over from there.
 */
export interface PageContext {
  table: RouteTable;
  locale: Locale;
  site: SiteConfig;
  strings: PageStrings;
  /** Each route's words and links (search pages spec §2). */
  text: (route: Route) => PageText;
}

/** Replaces a marked part of the home page, markers included, with `replacement` (which carries its own markers). */
export function replaceMarked(html: string, name: 'head' | keyof PageText, replacement: string): string {
  const open = `<!--${name}-->`;
  const close = `<!--/${name}-->`;
  const start = html.indexOf(open);
  const end = html.indexOf(close, start);
  if (start < 0 || end < 0) throw new Error(`build: the home page is missing its ${open} or ${close} marker`);
  return html.slice(0, start) + replacement + html.slice(end + close.length);
}

/** A route's head tags: its title, description, main address, and preview image. Not found never goes in search. */
export function routeHead(route: Route, ctx: PageContext): string {
  const { table, locale, site, strings } = ctx;
  const found = route.kind !== 'notFound';
  const { title, description } = routeMeta(route, table, locale);
  return headTags({
    title,
    description,
    path: found ? formatRoute(table, route).slice(1) : '',
    canonical: found ? formatRoute(table, mainRoute(table, route)).slice(1) : '',
    jsonLd: route.kind === 'wheel' && route.wheel === table.first && route.path === null,
    noindex: !found,
    image: ogImage(route, table, locale, strings.imageAlt),
  }, site, strings);
}

export function pageHtml(shell: string, route: Route, ctx: PageContext): string {
  const text = ctx.text(route);
  let html = replaceMarked(shell, 'head', routeHead(route, ctx));
  html = replaceMarked(html, 'start', text.start);
  html = replaceMarked(html, 'card', text.card);
  return route.kind === 'about' ? html.replace('data-route="wheel"', 'data-route="about"') : html;
}

/**
 * Each file's name and HTML, for every address but `/`, which is the built home page itself. Cloudflare serves
 * `angry.html` at `/angry`, and `404.html`, with a 404 status, at any address with no file (wrangler.jsonc).
 */
export function sitePages(shell: string, ctx: PageContext): Map<string, string> {
  const { table } = ctx;
  const page = (path: string): string => pageHtml(shell, parsePath(table, path).route, ctx);
  return new Map([
    ...allPaths(table).filter((path) => path !== '/').map((path): [string, string] => [`${path.slice(1)}.html`, page(path)]),
    ['404.html', page('/404')],
  ]);
}
