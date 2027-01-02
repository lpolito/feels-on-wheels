import { describe, expect, test } from 'vitest';
import { createPageText } from '../../build/page-text';
import { pageHtml, replaceMarked, routeHead, sitePages, type PageContext } from '../../build/pages';
import { escapeHtml, type PageStrings } from '../../build/site';
import { site } from '../../site.config';
import { loadData } from '../../src/data/load';
import { page, titles } from '../../src/data/locales/en.json';
import { allPaths, parsePath, routeTable } from '../../src/state/url';

// Static pages spec §1: the build writes a file for each address, from the built home page.

const SHELL = [
  '<!doctype html>',
  '<html lang="en" dir="ltr">',
  '<head>',
  '  <meta charset="utf-8">',
  '  <!--head-->',
  '  <title>Shell title</title>',
  '  <script type="application/ld+json">{}</script>',
  '  <!--/head-->',
  '</head>',
  '<body><div id="app">',
  '<!--start--><fw-hint>Shell start</fw-hint><!--/start-->',
  '<!--card--><fw-card hidden></fw-card><!--/card-->',
  '</div></body>',
  '</html>',
  '',
].join('\n');

const data = loadData();
const table = routeTable(data.wheels);
const ctx: PageContext = {
  table,
  locale: data.locale,
  site,
  strings: { ...(page as unknown as Omit<PageStrings, 'titles'>), titles },
  text: createPageText(data, table),
};

const get = (path: string, c = ctx): string => pageHtml(SHELL, parsePath(table, path).route, c);

const titleOf = (html: string): string | undefined => /<title>([^<]*)<\/title>/.exec(html)?.[1];
const metaOf = (html: string, attr: string, key: string): string | undefined =>
  new RegExp(`<meta ${attr}="${key}" content="([^"]*)">`).exec(html)?.[1];
const canonicalOf = (html: string): string | undefined => /<link rel="canonical" href="([^"]*)">/.exec(html)?.[1];
const NOINDEX = '<meta name="robots" content="noindex">';

describe("a page's head", () => {
  test('a word: its title, its definition, its main address, and no JSON-LD', () => {
    const html = get('/happy/cheerful/playful');
    expect(html).toContain('<title>Playful · Feels on Wheels</title>');
    expect(html).not.toContain('Shell title');
    expect(metaOf(html, 'name', 'description')).toBe(escapeHtml(data.locale.feelings['playful']!.definition!));
    expect(canonicalOf(html)).toBe(`${site.url}happy/cheerful/playful`);
    expect(metaOf(html, 'property', 'og:url')).toBe(`${site.url}happy/cheerful/playful`);
    expect(html).not.toContain('application/ld+json');
    expect(html.match(/<!--head-->/g)).toHaveLength(1);
    expect(html.match(/<!--\/head-->/g)).toHaveLength(1);
  });

  test("a feeling on another wheel: the feelings wheel's address is its main one, and its preview is its own (search pages spec §1)", () => {
    const html = get('/emoji/angry');
    expect(canonicalOf(html)).toBe(`${site.url}angry`);
    expect(metaOf(html, 'property', 'og:url')).toBe(`${site.url}emoji/angry`);
    expect(metaOf(html, 'property', 'og:image')).toBe(`${site.url}og/emoji-angry.png`);
  });

  test('About: its title, description, and address', () => {
    const html = routeHead({ kind: 'about' }, ctx);
    expect(titleOf(html)).toBe(escapeHtml(titles.about));
    expect(metaOf(html, 'name', 'description')).toBe(escapeHtml(titles.aboutDescription));
    expect(canonicalOf(html)).toBe(`${site.url}about`);
  });

  test.each([
    ['/sad/lonely', 'og/core-sad.png'],
    ['/body', 'og/body-whole-body.png'],
  ])('%s has its preview image %s', (path, file) => {
    expect(metaOf(get(path), 'property', 'og:image')).toBe(`${site.url}${file}`);
  });

  test.each([
    ['/body', 'Body sensations · Feels on Wheels', titles.wheelDescriptions.body],
    ['/body/chest/tight-chest', 'Tight chest · Feels on Wheels', 'A tight chest can come with feelings like anxious, trapped, overwhelmed, or resentful.'],
    ['/body/chest', 'Chest · Feels on Wheels', 'Chest: what you might notice, and the feelings it can come with.'],
  ])('%s has its title and description (URL redesign spec §6)', (path, title, description) => {
    const html = get(path);
    expect(titleOf(html)).toBe(escapeHtml(title));
    expect(metaOf(html, 'name', 'description')).toBe(escapeHtml(description));
    expect(canonicalOf(html)).toBe(`${site.url}${path.slice(1)}`);
  });

  test('a real page is kept out of search only while the site is', () => {
    expect(get('/happy', { ...ctx, site: { ...site, indexable: false } })).toContain(NOINDEX);
    expect(get('/happy', { ...ctx, site: { ...site, indexable: true } })).not.toContain(NOINDEX);
  });
});

describe("the page's words and links (search pages spec §2)", () => {
  const empty = ['<!--start--><fw-hint hidden></fw-hint><!--/start-->', '<!--card--><fw-card hidden></fw-card><!--/card-->'];

  test("a word's page has its card's words once, and none of the home page's start message", () => {
    const html = get('/angry');
    const definition = escapeHtml(data.locale.feelings['angry']!.definition);
    expect(html.split('<body>')[1]!.split(definition)).toHaveLength(2);
    expect(html).toMatch(/<!--card--><fw-card data-open>/);
    expect(html).toContain('href="/angry/resentful"');
    expect(html).toContain(empty[0]);
    expect(html).not.toContain('Shell start');
  });

  test("another wheel's own page has its start message, and no card", () => {
    const html = get('/body');
    expect(html).toContain('What do you notice in your body?');
    expect(html).toContain('href="/body/chest"');
    expect(html).toContain(empty[1]);
    expect(html).not.toContain('Shell start');
  });
});

describe('the files', () => {
  const files = sitePages(SHELL, ctx);

  test('a file for every address but the home page and About, which Vite builds, and 404.html, and no others', () => {
    const expected = allPaths(table).filter((p) => p !== '/' && p !== '/about').map((p) => `${p.slice(1)}.html`);
    expect([...files.keys()].sort()).toEqual([...expected, '404.html'].sort());
    expect(files.has('happy/cheerful/playful.html')).toBe(true);
  });

  test("each file holds its own address's page", () => {
    for (const path of ['/angry', '/body', '/body/chest/tight-chest', '/emoji/angry']) expect(files.get(`${path.slice(1)}.html`), path).toBe(get(path));
  });

  test('404.html says not found, has neither a card nor a start message, and stays out of search when the site is in it', () => {
    const html = sitePages(SHELL, { ...ctx, site: { ...site, indexable: true } }).get('404.html')!;
    expect(titleOf(html)).toBe('Not found · Feels on Wheels');
    expect(html).toContain(NOINDEX);
    expect(html).not.toContain('application/ld+json');
    expect(html).toContain('<fw-hint hidden></fw-hint>');
    expect(html).toContain('<fw-card hidden></fw-card>');
    expect(html).not.toContain('Shell start');
  });
});

describe('replaceMarked', () => {
  test('replaces everything between the markers, keeping the markers', () => {
    const out = replaceMarked(SHELL, 'head', '<!--head-->\n  <title>New</title>\n  <!--/head-->');
    expect(out).toContain('<title>New</title>');
    expect(out).not.toContain('Shell title');
    expect(out.startsWith('<!doctype html>')).toBe(true);
    expect(out).toContain('<div id="app">');
  });

  test('throws when a marker is missing', () => {
    expect(() => replaceMarked(SHELL.replace('<!--/head-->', ''), 'head', 'x')).toThrow();
    expect(() => replaceMarked(SHELL.replace('<!--head-->', ''), 'head', 'x')).toThrow();
    expect(() => replaceMarked('<html></html>', 'card', 'x')).toThrow();
  });
});
