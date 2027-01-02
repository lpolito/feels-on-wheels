// @vitest-environment happy-dom
import { beforeEach, describe, expect, test } from 'vitest';
import { createPageText, type PageText } from '../../build/page-text';
import { loadData } from '../../src/data/load';
import { setLocale } from '../../src/i18n';
import { buildLayout, homes, type Layout } from '../../src/model/layout';
import { allPaths, formatRoute, mainPaths, parsePath, routeTable, stateFor } from '../../src/state/url';
import '../../src/ui/card';
import type { FwCard } from '../../src/ui/card';
import { cardModel } from '../../src/ui/card-model';

// Search pages spec §2: each page's HTML has the words and links its card or start message has.

const data = loadData();
const { wheels, feelings, locale } = data;
const table = routeTable(wheels);
const pageText = createPageText(data, table);
const at = (path: string): PageText => pageText(parsePath(table, path).route);

/** Parses one element without connecting it, so a defined element doesn't draw itself over its HTML. */
function parse(html: string): HTMLElement {
  const box = document.createElement('div');
  box.innerHTML = html;
  expect(box.children).toHaveLength(1);
  return box.children[0] as HTMLElement;
}

const linksOf = (el: HTMLElement): string[][] =>
  [...el.querySelectorAll('a')].map((a) => [words(a), a.getAttribute('href')!]);

/** An element's words, without the arrows the card draws between and after links. */
const words = (el: Element): string => el.textContent!.replace(/[›\s]+/g, ' ').trim();

/** What a card says, in order: its headings, sentences, list items, and links with their addresses. */
function said(card: HTMLElement): string[] {
  return [...card.querySelectorAll('h1, [role="heading"], h2, .fw-definition, li, a')].map((el) =>
    `${el.matches('h1, [role="heading"]') ? 'h1' : el.localName} ${words(el)} ${el.getAttribute('href') ?? ''}`.trim());
}

beforeEach(() => setLocale(locale));

describe("a word's page", () => {
  const core = buildLayout(wheels[0]!);
  const home = homes(core);
  const layouts = new Map<string, Layout>(wheels.map((w, i) => [w.id, i === 0 ? core : buildLayout(w, home)]));

  test.each(wheels.map((w) => w.id))('every page of the %s wheel says what its card says, with the same links', (id) => {
    const layout = layouts.get(id)!;
    const card = document.createElement('fw-card') as FwCard;
    card.hrefFor = (wheel, path) => formatRoute(table, { kind: 'wheel', wheel, path });
    document.body.append(card);
    let pages = 0;
    for (const path of table.wheels.get(id)!.keys()) {
      card.model = cardModel(layout, feelings, stateFor(layout, path)!, id === table.first ? undefined : { wheel: table.first, home });
      const text = pageText({ kind: 'wheel', wheel: id, path });
      const el = parse(text.card);
      expect(el.localName).toBe('fw-card');
      expect(el.hidden).toBe(false);
      expect(said(el), `${id}: ${path}`).toEqual(said(card));
      expect(parse(text.start).hidden, `${id}: ${path} has no start message`).toBe(true);
      pages++;
    }
    expect(pages).toBe(layout.segments.length);
    card.remove();
  });

  test('labels with special characters are escaped', () => {
    const odd = structuredClone(locale);
    odd.feelings['angry']!.label = 'A <b>"bold"</b> & odd one';
    const { card } = createPageText({ ...data, locale: odd }, table)({ kind: 'wheel', wheel: 'core', path: 'angry' });
    expect(parse(card).querySelector('h1')!.textContent).toBe('A <b>"bold"</b> & odd one');
    expect(parse(card).querySelector('b')).toBeNull();
  });

  test('each builder keeps its own language, whichever was made or used last', () => {
    const other = structuredClone(locale);
    other.feelings['angry']!.label = 'Enojo';
    const spanish = createPageText({ ...data, locale: other }, table);
    const route = { kind: 'wheel', wheel: 'core', path: 'angry' } as const;
    expect(parse(pageText(route).card).querySelector('h1')!.textContent).toBe('Angry');
    expect(parse(spanish(route).card).querySelector('h1')!.textContent).toBe('Enojo');
    expect(parse(pageText(route).card).querySelector('h1')!.textContent).toBe('Angry');
  });

  test('on the emoji wheel, screen readers hear only the word', () => {
    for (const e of parse(at('/emoji/happy').card).querySelectorAll('.fw-card-emoji')) expect(e.getAttribute('aria-hidden')).toBe('true');
    expect(parse(at('/emoji/happy').card).querySelectorAll('.fw-card-emoji').length).toBeGreaterThan(1);
  });
});

describe("a wheel's own page", () => {
  test('/ asks its question, and links to the core feelings, the other wheels, and About', () => {
    const el = parse(at('/').start);
    expect(el.localName).toBe('fw-hint');
    expect(el.hidden).toBe(false);
    expect(words(el.querySelector('h1')!)).toBe('How are you feeling?');
    expect(words(el.querySelector('.fw-hint-text')!)).toBe(locale.titles.homeDescription);
    expect(linksOf(el)).toEqual([
      ...wheels[0]!.children.map((n) => [locale.feelings[n.feeling!]!.label, `/${n.feeling}`]),
      ['Body sensations wheel', '/body'],
      ['Emojis wheel', '/emoji'],
      ['About Feels on Wheels', '/about'],
    ]);
    expect(parse(at('/').card).hidden).toBe(true);
  });

  test('/body and /emoji have their own question, description, and center words', () => {
    for (const [path, count] of [['/body', 8], ['/emoji', 6]] as const) {
      const id = path.slice(1);
      const el = parse(at(path).start);
      expect(words(el.querySelector('h1')!)).toBe(locale.wheels[id]!.hintTitle);
      expect(words(el.querySelector('.fw-hint-text')!)).toBe(locale.titles.wheelDescriptions[id]);
      const hrefs = linksOf(el).map(([, href]) => href!);
      expect(hrefs.filter((h) => h.startsWith(`${path}/`))).toHaveLength(count);
      expect(hrefs).toContain('/');
      expect(hrefs).toContain('/about');
      expect(hrefs).not.toContain(path);
    }
  });
});

test('links alone lead from / to every main address, and only to real ones', () => {
  const seen = new Set<string>(['/']);
  for (const path of seen) {
    const text = at(path);
    for (const html of [text.start, text.card]) for (const [, href] of linksOf(parse(html))) seen.add(href!);
  }
  const all = new Set(allPaths(table));
  expect([...seen].filter((p) => !all.has(p))).toEqual([]);
  expect(mainPaths(table).filter((p) => !seen.has(p))).toEqual([]);
});

test.each(['/about', '/nope'])('%s has neither a card nor a start message', (path) => {
  for (const html of Object.values(at(path))) {
    const el = parse(html);
    expect(el.hidden).toBe(true);
    expect(el.childNodes).toHaveLength(0);
  }
});
