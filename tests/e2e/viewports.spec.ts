import { expect, test, type Locator, type Page } from '@playwright/test';
import { hint, open, state, title } from './helpers';

/**
 * Spec v2.1 §6 and plan Task 7: existing views mustn't break and every odd viewport is accounted for. One sweep pins
 * layout invariants from 320px phones to 1920px desktops, at rest and with a word opened, on both wheels.
 */
const SIZES: [number, number][] = [
  // Portrait phones
  [320, 568], [360, 640], [375, 667], [390, 844], [393, 851], [430, 932],
  // Sideways phones
  [568, 320], [640, 360], [667, 375], [740, 360], [844, 390], [851, 393], [896, 414], [932, 430],
  // Tablets
  [768, 1024], [1024, 768], [820, 1180], [1180, 820],
  // Desktops
  [1280, 800], [1440, 900], [1920, 1080],
  // The edges of the rules
  [600, 500], [700, 700], [719, 480], [720, 479], [1000, 400], [500, 300],
  // Extremes: a folded Galaxy Fold, iPad Pro sideways, a large monitor
  [280, 653], [1366, 1024], [2560, 1440],
  // Small split-screen windows wider than tall, and the sideways width floor (final review #3)
  [400, 350], [470, 460], [360, 340], [559, 320], [560, 320],
];

/** Spec v2.1 §6.1, as camera.ts isPortrait (the app fills the viewport). */
const portrait = (w: number, h: number) => h >= w || (w < 720 && h >= 480) || w < 560;

type Box = { x: number; y: number; width: number; height: number };
const box = async (l: Locator): Promise<Box> => (await l.boundingBox())!;
const overlaps = (a: Box, b: Box) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
const inside = (a: Box, w: number, h: number) => a.x >= -0.5 && a.y >= -0.5 && a.x + a.width <= w + 0.5 && a.y + a.height <= h + 0.5;
const contains = (b: Box, p: { x: number; y: number }) => p.x >= b.x && p.x <= b.x + b.width && p.y >= b.y && p.y <= b.y + b.height;

async function controls(page: Page, w: number, h: number): Promise<void> {
  const sw = await box(page.locator('fw-wheel-switch'));
  const tb = await box(page.locator('fw-toolbar'));
  expect(overlaps(sw, tb), 'switch overlaps toolbar').toBe(false);
  expect(inside(sw, w, h), 'switch inside viewport').toBe(true);
  expect(inside(tb, w, h), 'toolbar inside viewport').toBe(true);
}

test.describe('viewport sweep', () => {
  test.beforeEach(({ browserName, isMobile }) => test.skip(browserName !== 'chromium' || Boolean(isMobile), 'one engine, own viewports'));

  for (const [w, h] of SIZES) {
    for (const url of ['/', '/body']) {
      test(`${w}×${h} ${url} at rest`, async ({ page }) => {
        await page.setViewportSize({ width: w, height: h });
        await open(page, url);
        await controls(page, w, h);
        expect(inside(await box(hint(page)), w, h), 'message inside viewport').toBe(true);
        // Known issues, round two: labels never disappear, so every ring in view draws its labels at any size.
        // The body wheel's outer ring rests as lines in place of words (good feelings spec §1).
        const labels = await page.evaluate(() => window.__fw.labelsByRing());
        if (url === '/body') labels[2] = await page.evaluate(() => window.__fw.lines());
        expect(labels.every((n) => n > 0), `labels on every ring: ${JSON.stringify(labels)}`).toBe(true);
        expect((await state(page)).view.mode).toBe('wheel');
        const app = await box(page.locator('#app'));
        const stage = await box(page.locator('#stage'));
        const scale = (await page.evaluate(() => window.__fw.camera())).scale;
        // Spec v2.2 §3.1: the canvas is the whole app in every layout; sideways, the camera aims left of the column.
        expect(Math.abs(stage.width - app.width), 'the stage is the whole app').toBeLessThanOrEqual(1);
        if (!portrait(w, h)) {
          const aim = await page.evaluate(() => { const v = window.__fw.viewport(); return (v.left ?? 0) + v.width; });
          expect((await box(hint(page))).x, 'sideways: message beside the wheel').toBeGreaterThanOrEqual(aim - 1);
          if (h < 480) expect(scale, 'short sideways: side view').toBeGreaterThan(1.5);
          else expect(scale, 'tall sideways: whole wheel').toBeLessThanOrEqual(1.5);
        }
      });
    }

    for (const [url, path] of [['/happy/satisfied/fulfilled', 'happy/satisfied/fulfilled'], ['/body/head/headache', 'head/headache']] as const) {
      test(`${w}×${h} ${url} opened`, async ({ page }) => {
        await page.setViewportSize({ width: w, height: h });
        await open(page, url);
        await controls(page, w, h);
        const card = await box(page.locator('fw-card'));
        expect(inside(card, w, h), 'card inside viewport').toBe(true);
        const title = page.locator('fw-card .fw-card-title');
        // One-line card spec (2026-12-10): a title too long for its space ends in "…" rather than wrapping.
        expect(await title.evaluate((el) => el.getBoundingClientRect().height < 1.5 * parseFloat(getComputedStyle(el).lineHeight)), 'card title on one line').toBe(true);
        const p = await page.evaluate((x) => window.__fw.segmentScreenPoint(x), path);
        const aim = await page.evaluate(() => { const v = window.__fw.viewport(); return (v.left ?? 0) + v.width; });
        expect(p.x <= aim && p.y >= 0 && p.y <= h, 'opened word within the aim area').toBe(true);
        expect(contains(card, p), 'opened word under the card').toBe(false);
        expect(contains(await box(page.locator('fw-wheel-switch')), p), 'opened word under the switch').toBe(false);
        expect(contains(await box(page.locator('fw-toolbar')), p), 'opened word under the toolbar').toBe(false);
      });
    }
  }
});

/**
 * Spec 2026-12-10 §4: one even 1.5rem space. Sideways, from 480 px tall, the wheel at rest, the gap, and the start
 * message's box are centered together: the space from the window's left edge to the wheel equals the space from the box
 * to the window's right edge, never under 1.5rem, and the gap from the wheel's drawn edge to the box is 1.5rem.
 */
test.describe('one even space beside the wheel (spec 2026-12-10)', () => {
  test.beforeEach(({ browserName, isMobile }) => test.skip(browserName !== 'chromium' || Boolean(isMobile), 'one engine, own viewports'));

  const spaces = async (page: Page, w: number) => {
    const { cam, vp } = await page.evaluate(() => ({ cam: window.__fw.camera(), vp: window.__fw.viewport() }));
    const R = vp.radius * cam.scale;
    const msg = await box(hint(page));
    return { left: cam.cx - R, gap: msg.x - (cam.cx + R), right: w - (msg.x + msg.width), msg, scale: cam.scale, vp };
  };

  for (const [w, h] of [[1024, 768], [1180, 820]] as const) {
    test(`${w}×${h}: every space is 1.5rem`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await open(page, '/');
      const s = await spaces(page, w);
      expect(s.left, 'window to wheel').toBeCloseTo(24, 0);
      expect(s.gap, 'wheel to box').toBeCloseTo(24, 0);
      expect(s.right, 'box to window').toBeCloseTo(24, 0);
    });
  }

  for (const [w, h] of [[1440, 900], [1920, 1080], [2560, 1440]] as const) {
    test(`${w}×${h}: the wheel and the box are centered together, 1.5rem apart`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await open(page, '/');
      const s = await spaces(page, w);
      expect(Math.abs(s.gap - 24), 'wheel to box').toBeLessThanOrEqual(1);
      expect(Math.abs(s.left - s.right), 'equal outer spaces').toBeLessThanOrEqual(1);
      expect(s.left).toBeGreaterThanOrEqual(23);
      // What's left after the resting wheel (the height less 16 px), the gap, and the box, split in two.
      expect(Math.abs(s.left - (w - (h - 16) - 24 - s.msg.width) / 2), 'half the space left over').toBeLessThanOrEqual(1);
      if (w === 1920) expect(Math.abs(s.left - 200), 'the approved 1920 × 1080 layout').toBeLessThanOrEqual(2);
    });
  }

  test('widening the window across the 1.5rem point moves nothing by more than the resize: no jump', async ({ page }) => {
    let last: { x: number; left: number } | null = null;
    for (let w = 1200; w <= 1320; w += 4) {
      await page.setViewportSize({ width: w, height: 800 });
      if (w === 1200) await open(page, '/');
      // The app has measured the new window, and the wheel has come to rest in it.
      await page.waitForFunction((n) => window.__fw.viewport().drawWidth === n && !window.__fw.moving(), w, { timeout: 2000 });
      const s = await spaces(page, w);
      expect(Math.abs(s.gap - 24), `${w}: wheel to box`).toBeLessThanOrEqual(1);
      if (last) {
        // A 4 px wider window moves the box and the wheel's left space between 0 and 4 px, and never back.
        expect(s.msg.x - last.x, `${w}: the box`).toBeGreaterThanOrEqual(-0.5);
        expect(s.msg.x - last.x, `${w}: the box`).toBeLessThanOrEqual(4.5);
        expect(s.left - last.left, `${w}: the left space`).toBeGreaterThanOrEqual(-0.5);
        expect(s.left - last.left, `${w}: the left space`).toBeLessThanOrEqual(4.5);
      }
      last = { x: s.msg.x, left: s.left };
    }
  });

  for (const [w, h] of [[844, 390], [932, 430]] as const) {
    test(`${w}×${h} sideways phone: no centering, the side view, the box 1.5rem from the edge`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await open(page, '/');
      const s = await spaces(page, w);
      expect(s.vp.left ?? 0, 'the space starts at the 1.5rem margin less the 8 px inset').toBeCloseTo(16, 0);
      expect(s.right, 'box to window').toBeCloseTo(24, 0);
      expect(s.scale, 'side view').toBeGreaterThan(1.5);
    });
  }
});

test.describe('one-line card: titles and links (spec 2026-12-10)', () => {
  test.beforeEach(({ isMobile }) => test.skip(Boolean(isMobile), 'sets its own viewport'));

  /** The element takes one line: shorter than one and a half of its own line heights. */
  const oneLine = (l: Locator) => l.evaluate((e) => e.getBoundingClientRect().height < 1.5 * parseFloat(getComputedStyle(e).lineHeight));

  test('a long title stays on one line and ends in an ellipsis', async ({ page }) => {
    await page.setViewportSize({ width: 852, height: 393 });
    await open(page, '/body/shoulders/weight-on-shoulders');
    expect(await oneLine(title(page))).toBe(true);
    const cut = await title(page).evaluate((e) => {
      const cs = getComputedStyle(e);
      return { over: e.scrollWidth > e.clientWidth, overflow: cs.textOverflow, wrap: cs.whiteSpace };
    });
    expect(cut).toEqual({ over: true, overflow: 'ellipsis', wrap: 'nowrap' });
    await expect(title(page)).toHaveText('Weight on shoulders');

    await open(page, '/emoji/bad/numb/disconnected');
    expect(await oneLine(title(page))).toBe(true);
    const fits = await title(page).evaluate((e) => {
      const t = e.getBoundingClientRect();
      const m = e.querySelector('.fw-card-emoji')!.getBoundingClientRect();
      return m.top >= t.top - 1 && m.bottom <= t.bottom + 1;
    });
    expect(fits, 'the emoji is drawn whole').toBe(true);
  });

  /** Every Narrow it down link takes one 44 px row. */
  const linkHeights = (page: Page) => page.locator('.fw-rows .fw-link').evaluateAll((as) => as.map((a) => a.getBoundingClientRect().height));

  test('long links stay on one line, ending in an ellipsis and their arrow', async ({ page }) => {
    await page.setViewportSize({ width: 852, height: 393 });
    await open(page, '/body/shoulders');
    for (const h of await linkHeights(page)) expect(h).toBeLessThanOrEqual(45);
    const link = page.locator('.fw-rows .fw-link', { hasText: 'Weight on shoulders' });
    await expect(link).toHaveText('Weight on shoulders\u00A0›');
    const m = await link.evaluate((a) => {
      const label = a.querySelector('.fw-link-label')!;
      const arrow = a.querySelector('.fw-link-arrow')!.getBoundingClientRect();
      return { cut: label.scrollWidth > label.clientWidth, arrowIn: arrow.right <= a.getBoundingClientRect().right + 0.5, arrowW: arrow.width, overflow: getComputedStyle(a).overflow };
    });
    expect(m.cut, 'the word is cut').toBe(true);
    expect(m.arrowIn, 'the arrow stays inside the link').toBe(true);
    expect(m.arrowW).toBeGreaterThan(0);
    expect(m.overflow, "the link itself doesn't clip its focus ring").toBe('visible');
  });

  /** How many columns the Narrow it down list has. */
  const columns = (page: Page) => page.locator('.fw-rows').evaluate((e) => getComputedStyle(e).gridTemplateColumns.split(' ').length);

  test('small sideways phones list the links in one column, every word whole', async ({ page }) => {
    for (const [w, h] of [[740, 360], [667, 375], [568, 320]] as const) {
      await page.setViewportSize({ width: w, height: h });
      await open(page, '/body/shoulders');
      expect(await columns(page), `${w}×${h}`).toBe(1);
      for (const h2 of await linkHeights(page)) expect(h2).toBeLessThanOrEqual(45);
      const cut = await page.locator('.fw-rows .fw-link-label').evaluateAll((ls) => ls.filter((l) => l.scrollWidth > l.clientWidth).length);
      expect(cut, `${w}×${h}: no word cut`).toBe(0);
    }
    await page.setViewportSize({ width: 852, height: 393 });
    await open(page, '/body/shoulders');
    expect(await columns(page), '852×393 keeps two').toBe(2);
  });

  test('on a narrow portrait phone the links stay on one line', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await open(page, '/body/shoulders');
    for (const h of await linkHeights(page)) expect(h).toBeLessThanOrEqual(45);
  });
});

/** One-line card spec's changes file (Lucas, 2026-12-11): sideways, the card is at least 17rem, but never over 45% of the screen. */
test.describe('the card keeps a minimum width on small sideways screens', () => {
  test.beforeEach(({ isMobile }) => test.skip(Boolean(isMobile), 'sets its own viewport'));

  for (const [w, h, width, why] of [
    [667, 375, 272, '17rem'],
    [568, 320, 0.45 * 568, '45% of the screen'],
    [852, 393, 0.4 * 852 - 48, 'its usual share of the screen, which is wider'],
  ] as const) {
    test(`${w}×${h}: ${why}`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await open(page, '/happy/satisfied');
      expect((await box(page.locator('fw-card'))).width).toBeCloseTo(width, 0);
    });
  }

  test('568×320: the card stays clear of the opened cell, and cells in its ring are at least 24 px tall', async ({ page }) => {
    await page.setViewportSize({ width: 568, height: 320 });
    // The body wheel's outer cells are the thinnest, so its outer ring zooms in the furthest past what fits.
    await open(page, '/body/shoulders/weight-on-shoulders/pressured');
    const { edge, cell } = await page.evaluate(() => {
      const fw = window.__fw;
      const c = fw.camera();
      const [a, b] = ['helpless', 'pressured'].map((x) => fw.segmentScreenPoint(`shoulders/weight-on-shoulders/${x}`));
      // The opened cell reaches 10 px past the wheel's edge, and its outline 2 px more (src/render/selection.ts).
      return { edge: c.cx + fw.viewport().radius * c.scale + 12, cell: Math.hypot(a!.x - b!.x, a!.y - b!.y) };
    });
    expect(edge, 'the opened cell ends before the card').toBeLessThanOrEqual((await box(page.locator('fw-card'))).x);
    // Measured straight across, a hair under the 24 px along the ring.
    expect(cell).toBeGreaterThanOrEqual(23.9);
  });
});

test("a sensation that wraps doesn't leave one word on its last line", async ({ page, isMobile }) => {
  test.skip(Boolean(isMobile), 'sets its own viewport');
  await page.setViewportSize({ width: 667, height: 375 });
  await open(page, '/happy');
  test.skip(!(await page.evaluate(() => CSS.supports('text-wrap', 'pretty'))), 'no text-wrap: pretty in this browser');
  const last = await page.locator('.fw-sensations li', { hasText: 'Warmth or fullness in your chest' }).evaluate((li) => {
    const text = li.firstChild as Text;
    const words = [...text.data.matchAll(/\S+/g)].map((m) => {
      const r = document.createRange();
      r.setStart(text, m.index);
      r.setEnd(text, m.index + m[0].length);
      return { word: m[0], top: Math.round(r.getBoundingClientRect().top) };
    });
    const lines = new Set(words.map((x) => x.top)).size;
    return { lines, words: words.filter((x) => x.top === words.at(-1)!.top).map((x) => x.word) };
  });
  expect(last.lines, 'it wraps').toBe(2);
  expect(last.words.length, `last line: ${last.words.join(' ')}`).toBeGreaterThan(1);
});
