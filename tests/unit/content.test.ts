import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { loadData } from '../../src/data/load';
import en from '../../src/data/locales/en.json';
import { headersFile } from '../../build/site';
import { site } from '../../site.config';

const { feelings, locale, wheels } = loadData();
// Sorted: the order under a sensation only spreads repeats and colors around the ring, so these tests check which feelings, not where.
const feelingsUnder = (sensation: string): string[] =>
  wheels.find((w) => w.id === 'body')!.children.flatMap((a) => a.children ?? [])
    .find((s) => s.sensation === sensation)!.children!.map((f) => f.feeling!).sort();

describe('v1 content', () => {
  test('every feeling has a non-empty definition of 1–2 sentences', () => {
    for (const id of Object.keys(feelings)) {
      const def = locale.feelings[id]?.definition ?? '';
      expect(def.trim(), id).not.toBe('');
      const sentences = def.split(/[.!?](?:\s|$)/).filter((s) => s.trim() !== '');
      expect(sentences.length, `${id}: ${def}`).toBeLessThanOrEqual(2);
      expect(def.length, `${id}: ${def}`).toBeLessThanOrEqual(220);
    }
  });

  test('every feeling has 2–4 sensations, all present in en.sensations', () => {
    for (const [id, f] of Object.entries(feelings)) {
      expect(f.sensations.length, id).toBeGreaterThanOrEqual(2);
      expect(f.sensations.length, id).toBeLessThanOrEqual(4);
      expect(new Set(f.sensations).size, `${id} has duplicate sensations`).toBe(f.sensations.length);
      for (const s of f.sensations) expect(locale.sensations[s], `${id} → ${s}`).toBeTruthy();
    }
  });

  test('sensation vocabulary is 40–60 ids and every id is used at least once', () => {
    const vocab = Object.keys(locale.sensations);
    expect(vocab.length).toBeGreaterThanOrEqual(40);
    expect(vocab.length).toBeLessThanOrEqual(60);
    const used = new Set(Object.values(feelings).flatMap((f) => f.sensations));
    for (const s of vocab) expect(used.has(s), `unused sensation ${s}`).toBe(true);
  });
});

describe('body wheel content', () => {
  test('racing heart leads to scared, angry, attracted, and excited', () => {
    expect(feelingsUnder('racing-heart')).toEqual(['angry', 'attracted', 'excited', 'scared']);
  });

  test('urges are bare verbs on the wheel and "The urge to…" on cards', () => {
    expect(locale.sensations['hide']).toBe('Hide');
    expect(locale.sensationPhrases['hide']).toBe('The urge to hide');
    const urges = wheels.find((w) => w.id === 'body')!.children.find((a) => a.area === 'urges')!.children!;
    expect(urges).toHaveLength(12);
    for (const { sensation } of urges) expect(locale.sensationPhrases[sensation!], sensation).toMatch(/^The urge to /);
    expect(locale.sensations['fix-things']).toBe('Fix things');
    expect(locale.sensationPhrases['queasy']).toBe('Feeling queasy');
  });

  test('want to lash out offers hurt, which anger often covers', () => {
    expect(feelingsUnder('lash-out')).toEqual(['furious', 'hurt', 'overwhelmed', 'provoked']);
  });

  test('want to cry leaves out sad', () => {
    expect(feelingsUnder('cry')).toEqual(['frustrated', 'helpless', 'moved', 'overwhelmed']);
  });

  test('nothing much could be content, at peace, or unmotivated', () => {
    expect(feelingsUnder('nothing-much')).toEqual(['at-peace', 'content', 'unmotivated']);
    expect(locale.sensations['nothing-much']).toBe('Nothing much');
    expect(locale.sensationPhrases['nothing-much']).toBe('Not feeling much');
  });

  test('feeling tall is only for You might notice, off the body wheel', () => {
    const onWheel = new Set(wheels.find((w) => w.id === 'body')!.children.flatMap((a) => a.children ?? []).map((s) => s.sensation));
    for (const s of ['feeling-tall']) {
      expect(locale.sensations[s], s).toBeTruthy();
      expect(onWheel.has(s), s).toBe(false);
    }
    expect(feelings['proud']!.sensations).toContain('feeling-tall');
  });

  /** Every outer cell in order, with its area and the core it belongs to on the feelings wheel (its color). */
  const cells = (() => {
    const core = new Map<string, string>();
    const walk = (n: { feeling?: string; children?: unknown[] }, c: string): void => {
      if (!core.has(n.feeling!)) core.set(n.feeling!, c);
      for (const k of (n.children ?? []) as (typeof n)[]) walk(k, c);
    };
    for (const c of wheels.find((w) => w.id === 'core')!.children) walk(c as never, c.feeling!);
    return wheels.find((w) => w.id === 'body')!.children.flatMap((a) =>
      (a.children ?? []).flatMap((s) => (s.children ?? []).map((f) => ({ area: a.area!, feeling: f.feeling!, core: core.get(f.feeling!)! }))));
  })();

  test('each core is reachable from at least 2 areas', () => {
    for (const c of ['happy', 'angry', 'love', 'sad', 'bad', 'scared']) {
      expect(new Set(cells.filter((x) => x.core === c).map((x) => x.area)).size, c).toBeGreaterThanOrEqual(2);
    }
  });

  test('no feeling sits beside itself in the outer ring', () => {
    cells.forEach((x, i) => expect(cells[(i + 1) % cells.length]!.feeling, `after cell ${i}`).not.toBe(x.feeling));
  });

  test('no more than 4 outer cells in a row share a color', () => {
    cells.forEach((x, i) => {
      const run = [0, 1, 2, 3, 4].map((k) => cells[(i + k) % cells.length]!);
      expect(new Set(run.map((r) => r.core)).size, run.map((r) => r.feeling).join(', ')).toBeGreaterThan(1);
      expect(x.core).toBeTruthy();
    });
  });
});

describe('going public (spec 2026-11-09)', () => {
  test('page strings exist and are not empty', () => {
    const page = (en as unknown as { page: Record<string, string | undefined> }).page;
    expect(page.name).toBe('Feels on Wheels');
    expect(page.shortName).toBe('Feels on Wheels');
    const { titles } = en;
    expect(titles.home).toBe('Feels on Wheels: a feelings wheel to find the word for what you feel');
    expect(page.tagline).toBe('Find the word for what you feel');
    expect(titles.wheelDescriptions.body).toBe('Start from what you notice in your body, like a racing heart or a lump in your throat, to find the word for what you feel.');
    expect(titles.homeDescription.length).toBeGreaterThanOrEqual(100);
    expect(titles.homeDescription.length).toBeLessThanOrEqual(160);
    for (const w of loadData().wheels.slice(1)) {
      const d = (titles.wheelDescriptions as Record<string, string>)[w.id];
      expect(d, `wheelDescriptions.${w.id}`).toBeTruthy();
      expect(d!.length).toBeGreaterThanOrEqual(50);
      expect(d!.length).toBeLessThanOrEqual(160);
    }
    expect(page.imageAlt?.trim()).toBeTruthy();
    expect(page.noscript?.trim()).toBeTruthy();
  });

  test('the lockfile carries the package name', () => {
    const pkg = JSON.parse(readFileSync('package.json', 'utf8')) as { name: string };
    const lock = JSON.parse(readFileSync('package-lock.json', 'utf8')) as { name: string; packages: Record<string, { name?: string }> };
    expect(pkg.name).toBe('feels-on-wheels');
    expect(lock.name).toBe(pkg.name);
    expect(lock.packages['']?.name).toBe(pkg.name);
  });

  test('the site lives at feelsonwheels.app and is not indexed yet', () => {
    expect(site.url).toBe('https://feelsonwheels.app/');
    expect(site.indexable).toBe(false);
  });

  // A rule on the live address would hide the whole site from search, so this reads the real file as Cloudflare does:
  // ":name" stands for one part of a host, "*" for anything.
  test('_headers keeps preview links out of search, and never touches the live site (search pages spec §4)', () => {
    const lines = headersFile(site).split('\n').filter((l) => l !== '');
    const rules = lines.filter((l) => !l.startsWith(' '));
    const patterns = rules.map((r) => new RegExp(`^${r.replace(/[\\./]/g, '\\$&').replace(/:[a-z]\w*/gi, '[^./]+').replace(/\*/g, '.*')}$`));
    const matches = (url: string): boolean => patterns.some((p) => p.test(url));
    expect(lines.filter((l) => l.startsWith(' ')).map((l) => l.trim())).toEqual(['X-Robots-Tag: noindex']);
    expect(rules).toHaveLength(1);
    for (const rule of rules) expect(rule).toMatch(/^https:\/\//);
    for (const path of ['/', '/angry', '/nope', '/robots.txt']) {
      expect(matches(`https://2676ea1b.dev.feelsonwheels.app${path}`), path).toBe(true);
      expect(matches(`https://claude-search-pages.dev.feelsonwheels.app${path}`), path).toBe(true);
      for (const live of [new URL(site.url).host, `www.${new URL(site.url).host}`]) expect(matches(`https://${live}${path}`), live + path).toBe(false);
    }
  });

  test("wrangler serves dist/ with Cloudflare's default HTML handling, and the Worker only for paths with no file (URL redesign spec §5)", () => {
    const config = JSON.parse(readFileSync('wrangler.jsonc', 'utf8').replace(/^\s*\/\/.*$/gm, '')) as Record<string, unknown>;
    expect(config['name']).toBe('feels-on-wheels');
    expect(config['main']).toBe('./src/worker/worker.ts');
    expect(config['assets']).toEqual({ directory: './dist/', binding: 'ASSETS', html_handling: 'auto-trailing-slash', not_found_handling: 'none' });
  });

  test('wrangler has a previews block, which Workers Builds needs for pull request previews (`wrangler preview`)', () => {
    const config = JSON.parse(readFileSync('wrangler.jsonc', 'utf8').replace(/^\s*\/\/.*$/gm, '')) as Record<string, unknown>;
    expect(config['previews']).toEqual({});
  });
});

describe('link previews (share and preview spec)', () => {
  test("the preview image's alt text quotes the tagline the image shows, and names the wheel and wedge", () => {
    expect(en.page.imageAlt).toContain(en.page.tagline);
    expect(en.page.imageAlt).toContain('{wheel}');
    expect(en.page.imageAlt).toContain('{wedge}');
  });

  test("the emoji wheel's alt text quotes the same tagline, and names the wheel and wedge", () => {
    expect(en.wheels.emoji.imageAlt).toContain(en.page.tagline);
    expect(en.wheels.emoji.imageAlt).toContain('{wheel}');
    expect(en.wheels.emoji.imageAlt).toContain('{wedge}');
  });
});
