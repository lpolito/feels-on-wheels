import { expect, test, type Page } from './test';
import { axe, exploreLead, hint, idle, open, ring, selectedPath, settled, state, tapPath, title } from './helpers';

const AREAS = /^(head|throat|shoulders|hands|chest|stomach|whole-body|urges)$/;
const wheelId = (page: Page) => page.evaluate(() => window.__fw.wheel());
const switchLink = (page: Page, label: string) => page.locator('fw-wheel-switch a', { hasText: label });
const hintLink = (page: Page) => page.locator('fw-hint .fw-hint-link');

test.describe('switching wheels (desktop)', () => {
  test.beforeEach(({ isMobile }) => test.skip(Boolean(isMobile), 'desktop flows'));

  test('switch to Body: nothing selected, body message, URL /body, focus stays on the Body link', async ({ page }) => {
    await open(page);
    // From the keyboard: Safari doesn't focus a link on click, so focus is only there to keep when it was put there.
    await switchLink(page, 'Body').focus();
    await page.keyboard.press('Enter');
    await idle(page);
    expect(await wheelId(page)).toBe('body');
    expect((await state(page)).selected).toBeNull();
    expect(new URL(page.url()).pathname).toBe('/body');
    await expect(hint(page).locator('.fw-hint-title')).toHaveText('What do you notice in your body?');
    await expect(hint(page).locator('.fw-hint-text')).toHaveText(`${await exploreLead(page)}, or start from feelings instead.`);
    await expect(switchLink(page, 'Body')).toBeFocused();
    await expect(switchLink(page, 'Body')).toHaveAttribute('aria-current', 'page');
    await expect(switchLink(page, 'Feelings')).not.toHaveAttribute('aria-current');
  });

  test('⌘ or Ctrl-click on a switch link opens that wheel in a new tab and leaves this one (spec 2026-12-10 §3)', async ({ page, context, browserName, isMobile }) => {
    test.skip(browserName !== 'chromium' || Boolean(isMobile), 'new tabs from a modified click: checked in desktop Chromium');
    await open(page);
    const [tab] = await Promise.all([context.waitForEvent('page'), switchLink(page, 'Body').click({ modifiers: ['ControlOrMeta'] })]);
    await tab.waitForLoadState();
    expect(new URL(tab.url()).pathname).toBe('/body');
    expect(await page.evaluate(() => location.pathname)).toBe('/');
    expect(await wheelId(page)).toBe('core');
  });

  test('the switch links point at each wheel at rest, wherever you are (spec 2026-12-10 §3)', async ({ page }) => {
    await open(page, '/happy/satisfied/fulfilled');
    const hrefs = await page.locator('fw-wheel-switch a').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
    expect(hrefs).toEqual(['/', '/body', '/emoji']);
  });

  test('after a click, the new message link has focus but no ring; by keyboard it shows one (keys and focus spec)', async ({ page }) => {
    await open(page);
    await hintLink(page).click();
    await idle(page);
    await expect(hintLink(page)).toBeFocused();
    expect(await ring(hintLink(page))).toBe('none');
    await page.keyboard.press('Enter');
    await idle(page);
    expect(await wheelId(page)).toBe('core');
    await expect(hintLink(page)).toBeFocused();
    expect(await ring(hintLink(page))).toBe('solid');
  });

  test('the message link switches to Body and back', async ({ page }) => {
    await open(page);
    await hintLink(page).click();
    await idle(page);
    expect(await wheelId(page)).toBe('body');
    await expect(hintLink(page)).toBeFocused();
    await expect(hintLink(page)).toHaveText('start from feelings instead');
    await hintLink(page).click();
    await idle(page);
    expect(await wheelId(page)).toBe('core');
    expect(new URL(page.url()).pathname).toBe('/');
  });

  test('Review Focus 1: Back and Forward across wheels', async ({ page }) => {
    await open(page, '/body/chest/racing-heart');
    await switchLink(page, 'Feelings').click();
    await idle(page);
    expect(await wheelId(page)).toBe('core');
    await page.goBack();
    await idle(page);
    expect(await wheelId(page)).toBe('body');
    expect(await selectedPath(page)).toBe('chest/racing-heart');
    expect((await state(page)).opened).toBe(true);
    await page.goForward();
    await idle(page);
    expect(await wheelId(page)).toBe('core');
    expect((await state(page)).selected).toBeNull();
  });

  test('Review Focus 2: fling then switch: the body wheel stays unselected', async ({ page }) => {
    // Opened, so the fling is a ring spin whose settle would dispatch `settled` (final review #4).
    await open(page, '/scared/anxious');
    const box = (await page.locator('#wheel').boundingBox())!;
    const x = box.x + box.width * 0.4;
    await page.mouse.move(x, box.y + box.height * 0.2);
    await page.mouse.down();
    await page.mouse.move(x, box.y + box.height * 0.8, { steps: 4 });
    await page.mouse.up();
    await switchLink(page, 'Body').click();
    await page.waitForTimeout(1500);
    await idle(page);
    expect(await wheelId(page)).toBe('body');
    expect((await state(page)).selected).toBeNull();
    expect(new URL(page.url()).pathname).toBe('/body');
  });

  test('spin preview: Back across wheels mid-drag draws the new wheel\'s opened word lifted', async ({ page }) => {
    await open(page, '/body/chest/racing-heart');
    await switchLink(page, 'Feelings').click();
    await idle(page);
    // In the app, not a reload, so Back below remounts the Body wheel.
    await tapPath(page, 'angry');
    await tapPath(page, 'angry');
    expect(await state(page)).toMatchObject({ opened: true });
    const box = (await page.locator('#wheel').boundingBox())!;
    const x = box.x + box.width * 0.4;
    await page.mouse.move(x, box.y + box.height * 0.3);
    await page.mouse.down();
    await page.mouse.move(x, box.y + box.height * 0.5, { steps: 6 });
    await expect.poll(() => page.evaluate(() => window.__fw.flatT())).toBeGreaterThan(0);
    await page.evaluate(() => { history.go(-2); });
    // The new wheel's first frames: no outline floats, and its opened word is not left easing up from flat.
    const first = await page.waitForFunction(
      () => window.__fw.wheel() === 'body' && { flatT: window.__fw.flatT(), outline: window.__fw.floatingOutline() },
      undefined, { polling: 'raf' },
    );
    expect(await first.jsonValue()).toEqual({ flatT: 0, outline: false });
    await page.mouse.up();
    await idle(page);
    expect(await selectedPath(page)).toBe('chest/racing-heart');
  });

  test('final review #2: Back across wheels keeps keyboard focus in the tree', async ({ page }) => {
    await open(page, '/body/chest/racing-heart');
    await switchLink(page, 'Feelings').click();
    await idle(page);
    await page.locator('#a11y-tree [role="treeitem"][tabindex="0"]').focus();
    await page.goBack();
    await idle(page);
    expect(await wheelId(page)).toBe('body');
    await expect(page.locator('#a11y-tree [role="treeitem"]:focus')).toHaveCount(1);
  });

  test('final review #3: a pinch just before a switch never reaches the new wheel', async ({ page, browserName }) => {
    test.skip(browserName === 'firefox', 'Firefox ctrl+wheel needs synthetic events (see wheel.spec)');
    await open(page, '/body/chest/racing-heart');
    const box = (await page.locator('#wheel').boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    // A strong pinch out on the opened word, which ends (150 ms later) by stepping out to its parent.
    await page.keyboard.down('Control');
    for (let i = 0; i < 4; i++) await page.mouse.wheel(0, 200);
    await page.keyboard.up('Control');
    await switchLink(page, 'Feelings').click();
    // The old controller's ctrl-wheel timer ends its zoom 150 ms later.
    await page.waitForTimeout(400);
    await idle(page);
    expect(await wheelId(page)).toBe('core');
    expect((await state(page)).selected).toBeNull();
    await expect(page.locator('fw-card')).toBeHidden();
    expect(new URL(page.url()).pathname).toBe('/');
  });

  test('Review Focus 3: Tab from the switch, past the toolbar, reaches the tree; arrows move through areas', async ({ page }) => {
    await open(page);
    await switchLink(page, 'Body').click();
    await idle(page);
    // The switch's last option (Emoji), then the toolbar (Share, theme), sit between Body and the wheel; how many of
    // those are Tab stops depends on the browser (Safari skips buttons by default).
    const tree = page.locator('#a11y-tree [role="treeitem"]:focus');
    for (let i = 0; i < 6 && (await tree.count()) === 0; i++) await page.keyboard.press('Tab');
    await expect(tree).toHaveCount(1);
    // Question-first spec §3: reaching the wheel selects nothing; the first arrow does.
    expect((await state(page)).selected).toBeNull();
    await page.keyboard.press('ArrowDown');
    await idle(page);
    expect(await selectedPath(page)).toMatch(AREAS);
  });

  test('Review Focus 4: theme toggled on the body wheel', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text()); });
    page.on('pageerror', (e) => errors.push(e.message));
    await open(page, '/body');
    expect(await wheelId(page)).toBe('body');
    const before = (await page.evaluate(() => window.__fw.drawTimes())).length;
    for (let i = 0; i < 3; i++) await page.locator('.fw-theme-toggle').click();
    await page.waitForTimeout(200);
    expect((await page.evaluate(() => window.__fw.drawTimes())).length).toBeGreaterThan(before);
    expect(errors).toEqual([]);
  });

  for (const [bad, wheel] of [['/body/nowhere', 'body'], ['/nowhere', 'core']] as const) {
    test(`Review Focus 5: ${bad} shows not found on the ${wheel} wheel, at rest`, async ({ page }) => {
      await open(page, bad);
      expect(await wheelId(page)).toBe(wheel);
      expect((await state(page)).selected).toBeNull();
      await expect(hint(page).locator('.fw-hint-title')).toHaveText('Feeling not found!');
      await expect(hint(page).locator('.fw-hint-text')).toContainText('There\'s no “nowhere” on the wheel.');
    });
  }
});

test.describe('body wheel cards (desktop)', () => {
  test.beforeEach(({ isMobile }) => test.skip(Boolean(isMobile), 'desktop flows'));
  const headings = (page: Page) => page.locator('fw-card .fw-card-body h2');
  const rowsText = (page: Page) => page.locator('fw-card ul.fw-rows a').allTextContents();

  test('Chest → Racing heart → Scared by taps shows the cards in spec §6.2', async ({ page }) => {
    await open(page, '/body');
    await tapPath(page, 'chest');
    await tapPath(page, 'chest');
    await expect(title(page)).toHaveText('Chest');
    await expect(headings(page)).toHaveText(['Narrow it down']);
    expect(await rowsText(page)).toEqual(['Racing heart\u00A0›', 'Tight chest\u00A0›', 'Aching chest\u00A0›', 'Short breath\u00A0›', 'Hollow chest\u00A0›', 'Warm / full chest\u00A0›', 'Heavy heart\u00A0›']);

    await tapPath(page, 'chest/racing-heart');
    await expect(title(page)).toHaveText('Racing heart');
    await expect(headings(page)).toHaveText(['Could be feeling']);
    expect(await rowsText(page)).toEqual(['Angry\u00A0›', 'Attracted\u00A0›', 'Scared\u00A0›', 'Excited\u00A0›']);

    await tapPath(page, 'chest/racing-heart/scared');
    await expect(title(page)).toHaveText('Scared');
    await expect(page.locator('fw-card .fw-definition')).not.toBeEmpty();
    await expect(headings(page)).toHaveText(['You might notice', 'Could also be feeling']);
    await expect(page.locator('fw-card .fw-close-to a')).toHaveText(['Angry', 'Attracted', 'Excited']);
    await expect(page.locator('fw-card .fw-jump')).toHaveText('See Scared on the feelings wheel\u00A0›');
    // Keys and focus spec: the jump is a link to the word on the feelings wheel, and centers its text like a button did.
    await expect(page.locator('fw-card .fw-jump')).toHaveAttribute('href', '/scared');
    const offset = await page.locator('fw-card .fw-jump').evaluate((a) => {
      const box = a.getBoundingClientRect();
      const range = document.createRange();
      range.selectNodeContents(a);
      const text = range.getBoundingClientRect();
      return Math.abs((text.top + text.bottom) / 2 - (box.top + box.bottom) / 2);
    });
    expect(offset).toBeLessThanOrEqual(2);
    await expect(page.locator('fw-card nav.fw-crumbs a')).toHaveText(['Chest', 'Racing heart']);
  });

  test('the jump link opens Happy › Excited on the feelings wheel; Back returns to the body wheel', async ({ page }) => {
    await open(page, '/body/chest/racing-heart/excited');
    // From the keyboard, so focus is on the link in every browser (Safari doesn't focus buttons on click).
    await page.locator('fw-card .fw-jump').focus();
    await page.keyboard.press('Enter');
    await idle(page);
    expect(await wheelId(page)).toBe('core');
    expect(await selectedPath(page)).toBe('happy/excited');
    expect((await state(page)).opened).toBe(true);
    expect(new URL(page.url()).pathname).toBe('/happy/excited');
    await expect(page.locator('fw-card .fw-card-toggle')).toBeFocused();
    await page.goBack();
    await idle(page);
    expect(await wheelId(page)).toBe('body');
    expect(await selectedPath(page)).toBe('chest/racing-heart/excited');
  });
});

for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(`axe on the body wheel (${colorScheme})`, () => {
    test.describe.configure({ timeout: 60_000 });

    test(`axe: body wheel with nothing selected, an area selected, Scared opened (${colorScheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme });
      await open(page, '/body/chest/racing-heart/scared');
      await settled(page);
      expect((await axe(page).analyze()).violations, 'opened').toEqual([]);
      await page.keyboard.press('Escape');
      await idle(page);
      await page.keyboard.press('Escape');
      await expect(page.locator('fw-card')).toBeHidden();
      await settled(page);
      expect((await axe(page).analyze()).violations, 'nothing').toEqual([]);
      await tapPath(page, 'chest');
      await expect(title(page)).toHaveText('Chest');
      await settled(page);
      expect((await axe(page).analyze()).violations, 'area selected').toEqual([]);
    });
  });
}

test.describe('narrow phones (360 px)', () => {
  test.use({ viewport: { width: 360, height: 740 } });


  test('the switch never overlaps Start over or the theme toggle', async ({ page }) => {
    await open(page, '/body/chest');
    const sw = (await page.locator('fw-wheel-switch').boundingBox())!;
    const startOver = page.locator('fw-toolbar .fw-start-over');
    await expect(startOver).toBeVisible();
    const tb = (await startOver.boundingBox())!;
    expect(sw.x + sw.width).toBeLessThanOrEqual(tb.x);
    await expect(startOver).toHaveAccessibleName('Start over');
  });
});

test.describe('v2.1: the wheel switch', () => {
  test.beforeEach(({ isMobile }) => test.skip(Boolean(isMobile), 'desktop flows'));

  const thumb = (page: Page) => page.locator('fw-wheel-switch .fw-switch-thumb');
  async function expectUnder(page: Page, label: string): Promise<void> {
    const t = (await thumb(page).boundingBox())!;
    const b = (await switchLink(page, label).boundingBox())!;
    expect(Math.abs(t.x - b.x)).toBeLessThanOrEqual(1);
    expect(Math.abs(t.width - b.width)).toBeLessThanOrEqual(1);
  }

  test('the switch highlight slides under the current wheel\'s link', async ({ page }) => {
    await open(page);
    await expectUnder(page, 'Feelings');
    await switchLink(page, 'Body').click();
    await idle(page);
    await settled(page);
    await expectUnder(page, 'Body');
  });

  test('the highlight is still sliding two frames after a press (final review #1)', async ({ page }) => {
    await open(page);
    // Drive the switch itself (as main.ts does after a press), so mounting the other wheel's work can't eat the 250 ms
    // slide on a slow headless run; what's under test is the switch's own re-measuring cancelling it.
    const { running, elapsed } = await thumb(page).evaluate(async (el) => {
      const sw = document.querySelector('fw-wheel-switch') as HTMLElement & { current: string };
      const t0 = performance.now();
      sw.current = 'body';
      for (let k = 0; k < 2; k++) await new Promise((r) => requestAnimationFrame(r));
      return { running: el.getAnimations().filter((a) => a.playState === 'running').length, elapsed: performance.now() - t0 };
    });
    // Two frames normally take ~33 ms; past 200 ms the slide may honestly be over, so the sample proves nothing.
    test.skip(elapsed > 200, `two frames took ${Math.round(elapsed)} ms`);
    expect(running).toBeGreaterThan(0);
  });

  test('quick presses end under the last pressed link', async ({ page }) => {
    await open(page);
    await switchLink(page, 'Body').click();
    await switchLink(page, 'Feelings').click();
    await idle(page);
    await settled(page);
    expect(await wheelId(page)).toBe('core');
    await expectUnder(page, 'Feelings');
  });

  test('no slide with reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page);
    await switchLink(page, 'Body').click();
    expect(await thumb(page).evaluate((el) => el.getAnimations().length)).toBe(0);
    await expectUnder(page, 'Body');
  });

  test('forced colors: the pressed option stands out', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'forced-colors emulation is Chromium-only');
    await page.emulateMedia({ forcedColors: 'active' });
    await open(page);
    const bg = (sel: string) => page.locator(sel).evaluate((el) => getComputedStyle(el).backgroundColor);
    const color = (label: string) => switchLink(page, label).evaluate((el) => getComputedStyle(el).color);
    expect(await bg('fw-wheel-switch .fw-switch-thumb')).not.toBe(await bg('fw-wheel-switch'));
    expect(await color('Feelings')).not.toBe(await color('Body'));
  });
});

test.describe('v2.1: the message link', () => {
  test.beforeEach(({ isMobile }) => test.skip(Boolean(isMobile), 'desktop flows'));

  test('Enter on the message link switches in place', async ({ page }) => {
    await open(page);
    const before = await page.evaluate(() => history.length);
    await hintLink(page).focus();
    await page.keyboard.press('Enter');
    await idle(page);
    expect(await wheelId(page)).toBe('body');
    expect(new URL(page.url()).pathname).toBe('/body');
    expect(await page.evaluate(() => history.length)).toBe(before + 1);
  });

  test('the link wraps with the sentence', async ({ page }) => {
    await page.setViewportSize({ width: 851, height: 393 });
    await open(page);
    const { rects, stop } = await hintLink(page).evaluate((a) => {
      const rects = [...a.getClientRects()].map((r) => ({ top: r.top }));
      const after = a.nextSibling!;
      const range = document.createRange();
      range.selectNodeContents(after);
      return { rects, stop: range.getBoundingClientRect().top };
    });
    expect(rects.length).toBeGreaterThan(1);
    expect(Math.abs(stop - rects[rects.length - 1]!.top)).toBeLessThanOrEqual(2);
  });
});

test.describe('v2.1: context rings', () => {
  test.beforeEach(({ isMobile }) => test.skip(Boolean(isMobile), 'sets its own viewport'));
  test.use({ viewport: { width: 393, height: 851 } });

  test('portrait phone: with a place opened the outer ring has no words, and with a sensation opened, its own', async ({ page }) => {
    await open(page, '/body/head');
    expect(await page.evaluate(() => window.__fw.labelsByRing()[2])).toBe(0);
    await open(page, '/body/head/headache');
    expect(await page.evaluate(() => window.__fw.labelsByRing()[2])).toBe(2);
  });
});

test.describe('v2.2: the message heading', () => {
  test.beforeEach(({ isMobile }) => test.skip(Boolean(isMobile), 'sets its own viewport'));

  test('the message opens with its question as a heading', async ({ page }) => {
    await open(page, '/');
    await expect(page.locator('fw-hint h1')).toHaveText('How are you feeling?');
    await open(page, '/body');
    await expect(page.locator('fw-hint h1')).toHaveText('What do you notice in your body?');
  });

  test('320 px: the body heading wraps onto two lines inside the panel', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await open(page, '/body');
    const { h, lh } = await page.locator('fw-hint h1').evaluate((e) => ({
      h: e.getBoundingClientRect().height, lh: Number.parseFloat(getComputedStyle(e).lineHeight),
    }));
    expect(h).toBeGreaterThan(1.5 * lh);
    const panel = (await hint(page).boundingBox())!;
    const head = (await page.locator('fw-hint h1').boundingBox())!;
    expect(head.x >= panel.x && head.x + head.width <= panel.x + panel.width + 0.5).toBe(true);
  });

  test('axe: the body wheel at rest, with its heading', async ({ page }) => {
    await open(page, '/body');
    await settled(page);
    expect((await axe(page).analyze()).violations).toEqual([]);
  });
});

test.describe('v2.2: the core feeling in the definition', () => {
  test.beforeEach(({ isMobile }) => test.skip(Boolean(isMobile), 'desktop flows'));
  const coreLink = (page: Page) => page.locator('fw-card .fw-definition .fw-link');

  test('the core feeling link opens Happy on the feelings wheel; Enter works too', async ({ page }) => {
    await open(page, '/body/whole-body/nothing-much/content');
    await expect(page.locator('fw-card .fw-definition')).toContainText('A happy feeling.');
    await coreLink(page).click();
    await idle(page);
    expect(await wheelId(page)).toBe('core');
    await expect(title(page)).toHaveText('Happy');
    expect(await page.evaluate(() => location.pathname)).toBe('/happy');
    // Review Focus 5: from the keyboard, and focus lands on the new card's toggle.
    await page.goBack();
    await idle(page);
    expect(await wheelId(page)).toBe('body');
    await coreLink(page).focus();
    await page.keyboard.press('Enter');
    await idle(page);
    expect(await wheelId(page)).toBe('core');
    await expect(title(page)).toHaveText('Happy');
    expect(await page.evaluate(() => document.activeElement?.className)).toBe('fw-card-toggle');
  });

  test('axe: a body wheel definition with its core feeling link', async ({ page }) => {
    await open(page, '/body/whole-body/nothing-much/content');
    await settled(page);
    expect((await axe(page).analyze()).violations).toEqual([]);
  });
});

test.describe('v2.2: the card at 320 px', () => {
  test.beforeEach(({ isMobile }) => test.skip(Boolean(isMobile), 'sets its own viewport'));
  test.use({ viewport: { width: 320, height: 568 } });
  const LONGEST = '/body/shoulders/weight-on-shoulders/pressured';

  // Rework: the longest crumb now fits at 320 px, so nothing shortens; the crumbs still sit on one line and stay links.
  test('crumbs stay on one line, fit, and stay focusable links', async ({ page }) => {
    await open(page, LONGEST);
    await settled(page);
    const links = page.locator('fw-card nav.fw-crumbs .fw-link');
    const middles = await page.locator('fw-card nav.fw-crumbs :is(.fw-link, .fw-sep)').evaluateAll((els) =>
      els.map((e) => { const r = e.getBoundingClientRect(); return r.top + r.height / 2; }));
    for (const m of middles) expect(Math.abs(m - middles[0]!)).toBeLessThanOrEqual(2);
    expect(await links.evaluateAll((els) => els.map((e) => e.scrollWidth <= e.clientWidth + 1))).toEqual([true, true]);
    await expect(links.last()).toHaveText('Weight on shoulders');
    // Review Focus 4: the parent crumb keeps its focus ring and still opens the parent.
    // A key press first, so focusing it counts as keyboard focus (WebKit's Tab skips buttons).
    await page.keyboard.press('Shift');
    await links.last().focus();
    await expect(links.last()).toBeFocused();
    expect(await links.last().evaluate((e) => getComputedStyle(e).outlineStyle)).toBe('solid');
    await links.last().click();
    await idle(page);
    await expect(title(page)).toHaveText('Weight on shoulders');
  });

  test('"›" never sits alone on a line', async ({ page }) => {
    await open(page, LONGEST);
    await settled(page);
    const tops = await page.locator('fw-card .fw-jump').evaluate((el) => {
      const text = el.firstChild!;
      const len = text.textContent!.length;
      const topOf = (i: number) => { const r = document.createRange(); r.setStart(text, i); r.setEnd(text, i + 1); return r.getClientRects()[0]!.top; };
      return { arrow: topOf(len - 1), word: topOf(len - 3) };
    });
    expect(Math.abs(tops.arrow - tops.word)).toBeLessThanOrEqual(1);
  });
});

test.describe('body wheel deep link (phone)', () => {
  test.beforeEach(({ isMobile }) => test.skip(!isMobile, 'phone layout'));

  test('deep link /body/chest/racing-heart/scared opens it on load, above the card', async ({ page }) => {
    await open(page, '/body/chest/racing-heart/scared');
    expect(await wheelId(page)).toBe('body');
    expect(await selectedPath(page)).toBe('chest/racing-heart/scared');
    await expect(title(page)).toHaveText('Scared');
    const p = await page.evaluate(() => window.__fw.segmentScreenPoint('chest/racing-heart/scared'));
    const card = (await page.locator('fw-card').boundingBox())!;
    expect(p.y).toBeLessThan(card.y);
  });
});

// Wheel and card spec §1: the body wheel rests with Whole body at 3 o'clock; only phones spin in.
test.describe('body wheel start word', () => {
  const offCenter = (page: Page, path: string) => page.evaluate((p) => window.__fw.offCenter(p), path);

  test.describe('desktop', () => {
    test.use({ viewport: { width: 1280, height: 800 } });
    test.beforeEach(({ isMobile }) => test.skip(Boolean(isMobile), 'desktop window'));

    test("the whole wheel rests with Whole body at 3 o'clock", async ({ page }) => {
      await open(page, '/body');
      expect(await offCenter(page, 'whole-body')).toBeLessThan(1e-6);
      expect(await page.evaluate(() => window.__fw.coreAtThree())).toBe('whole-body');
    });
  });

  test.describe('phone', () => {
    test.use({ viewport: { width: 390, height: 844 } });

    test("the intro lands with Whole body at 3 o'clock", async ({ page }) => {
      await open(page, '/body');
      expect(await offCenter(page, 'whole-body')).toBeLessThan(1e-6);
    });
  });
});

test.describe('Back to the body wheel', () => {
  // Wheel and card spec §2 (and its changes file): after a jump, "Back to the body wheel" above the card.
  const pill = (page: Page) => page.locator('fw-back-to a');
  const jumpFromExcited = async (page: Page) => {
    await open(page, '/body/chest/racing-heart/excited');
    await page.locator('fw-card .fw-jump').focus();
    await page.keyboard.press('Enter');
    await idle(page);
  };

  test('the jump shows Back to the body wheel above the card', async ({ page }) => {
    await jumpFromExcited(page);
    await expect(pill(page)).toBeVisible();
    await expect(pill(page)).toHaveText('Back to the body wheel');
    await expect(pill(page)).toHaveAttribute('href', '/body/chest/racing-heart/excited');
    const p = (await pill(page).boundingBox())!;
    const c = (await page.locator('fw-card').boundingBox())!;
    expect(p.y + p.height).toBeLessThanOrEqual(c.y);
    await expect(page.locator('fw-card .fw-card-toggle')).toBeFocused();
  });

  test('switching to the emoji wheel drops Back to the body wheel, and the emoji wheel never shows it (emoji wheel spec §2)', async ({ page }) => {
    await jumpFromExcited(page);
    await expect(pill(page)).toBeVisible();
    await page.locator('fw-wheel-switch a', { hasText: '😀' }).click();
    await idle(page);
    await expect(page).toHaveURL(/\/emoji$/);
    await expect(pill(page)).toBeHidden();
  });

  test('Back to the body wheel returns to the card you came from', async ({ page }) => {
    await jumpFromExcited(page);
    await pill(page).focus();
    await page.keyboard.press('Enter');
    await idle(page);
    expect(await wheelId(page)).toBe('body');
    expect(await selectedPath(page)).toBe('chest/racing-heart/excited');
    expect((await state(page)).opened).toBe(true);
    expect(new URL(page.url()).pathname).toBe('/body/chest/racing-heart/excited');
    await expect(pill(page)).toBeHidden();
    await expect(page.locator('fw-card .fw-card-toggle')).toBeFocused();
    // It was a Back: Forward goes to the feelings word again.
    await page.goForward();
    await idle(page);
    expect(new URL(page.url()).pathname).toBe('/happy/excited');
  });

  test('a double click goes back only once', async ({ page }) => {
    await jumpFromExcited(page);
    await pill(page).dblclick();
    await idle(page);
    // One Back, to the body word. A second click that lands after the pill has gone may tap the wheel beneath it, so
    // only the body wheel and the word's branch are certain; a second Back would have left the site.
    expect(await wheelId(page)).toBe('body');
    expect(new URL(page.url()).pathname.startsWith('/body/chest/racing-heart')).toBe(true);
  });

  test("a click on it focuses the reopened card's toggle", async ({ page }) => {
    await jumpFromExcited(page);
    await pill(page).click();
    await idle(page);
    expect(new URL(page.url()).pathname).toBe('/body/chest/racing-heart/excited');
    await expect(page.locator('fw-card .fw-card-toggle')).toBeFocused();
  });

  test('the core-feeling link shows it too', async ({ page }) => {
    await open(page, '/body/chest/racing-heart/excited');
    await page.locator('fw-card .fw-definition a').click();
    await idle(page);
    expect(await wheelId(page)).toBe('core');
    expect(new URL(page.url()).pathname).toBe('/happy');
    await expect(pill(page)).toBeVisible();
    await pill(page).click();
    await idle(page);
    expect(new URL(page.url()).pathname).toBe('/body/chest/racing-heart/excited');
  });

  test('moving on hides it', async ({ page }) => {
    const moves: [string, (page: Page) => Promise<void>][] = [
      ['a breadcrumb', (pg) => pg.locator('fw-card nav.fw-crumbs a').first().click()],
      ['Escape', (pg) => pg.keyboard.press('Escape')],
      ['the wheel switch', (pg) => switchLink(pg, 'Body').click()],
      ['Start over', (pg) => pg.locator('fw-toolbar .fw-start-over').click()],
    ];
    for (const [name, move] of moves) {
      await jumpFromExcited(page);
      await expect(pill(page), name).toBeVisible();
      await move(page);
      await idle(page);
      await expect(pill(page), name).toBeHidden();
    }
  });

  test('Back then Forward leaves it hidden', async ({ page }) => {
    await jumpFromExcited(page);
    await page.goBack();
    await idle(page);
    await page.goForward();
    await idle(page);
    expect(new URL(page.url()).pathname).toBe('/happy/excited');
    await expect(pill(page)).toBeHidden();
  });

  test('the theme button leaves it', async ({ page }) => {
    await jumpFromExcited(page);
    await page.locator('fw-toolbar .fw-theme-toggle').click();
    await expect(pill(page)).toBeVisible();
  });
});

// Rim spec: the outer ring rests as a rim with no words, and a sensation's feelings expand while it's opened, or while one
// of them is picked or opened.
test.describe('the outer ring opens', () => {
  const point = (page: Page, path: string) => page.evaluate((p) => window.__fw.segmentScreenPoint(p), path);
  const words = (page: Page) => page.evaluate(() => window.__fw.labelsByRing()[2]);
  const off = (page: Page, path: string) => page.evaluate((p) => window.__fw.offCenter(p), path);
  const apart = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);

  test('at rest, names are as big as the longest sensation and the thinnest cell allow', async ({ page, browserName, isMobile }) => {
    test.skip(browserName !== 'chromium' || Boolean(isMobile), 'one engine, own viewports');
    for (const [width, height, size] of [[390, 844, 11.5], [1440, 900, 13.5]] as const) {
      await page.setViewportSize({ width, height });
      await open(page, '/body');
      const [places, sensations] = await page.evaluate(() => window.__fw.labelSizes()) as [number, number];
      // The longest name sets the size, and Linux draws text about 4% wider than macOS: up to half a pixel smaller.
      expect(Math.abs(sensations - size), `${width}×${height}: ${sensations}`).toBeLessThanOrEqual(0.5);
      expect(places, `places at ${width}×${height}`).toBe(Math.floor(sensations * 1.15 * 2) / 2);
    }
  });

  test('picking sensations never turns the wheel or shows a feeling, and Start over puts every place back', async ({ page }) => {
    await open(page, '/body');
    const places = ['head', 'throat', 'shoulders', 'hands', 'chest', 'stomach', 'whole-body', 'urges'];
    const rest = await Promise.all(places.map((p) => point(page, p)));
    for (const p of ['whole-body/chills', 'whole-body/frozen', 'stomach/queasy', 'whole-body/drained']) {
      const at = await point(page, p);
      await tapPath(page, p);
      expect(await selectedPath(page)).toBe(p);
      expect(await words(page), p).toBe(0);
      expect(apart(await point(page, p), at), `${p} stays where it was tapped`).toBeLessThan(0.5);
    }
    // A feeling expands its sensation, and the wheel still doesn't turn.
    const far = 'throat/dry-mouth';
    const before = await point(page, far);
    await tapPath(page, 'whole-body/chills/awe');
    expect(await words(page)).toBe(3);
    expect(apart(await point(page, far), before), far).toBeLessThan(0.5);
    await page.getByRole('button', { name: 'Start over' }).click();
    await idle(page);
    for (const [i, p] of places.entries()) expect(apart(await point(page, p), rest[i]!), p).toBeLessThan(0.5);
  });

  test('tapping the rim picks the feeling there and shows its sensation\'s words; a second tap opens the word', async ({ page }) => {
    await open(page, '/body');
    expect(await words(page)).toBe(0);
    // Its cell grows inward, so its middle moves in, but never round the wheel.
    const at = await off(page, 'whole-body/frozen/shocked');
    await tapPath(page, 'whole-body/frozen/shocked');
    expect(await selectedPath(page)).toBe('whole-body/frozen/shocked');
    expect((await state(page)).opened).toBe(false);
    await expect(title(page)).toHaveText('Shocked');
    expect(Math.abs((await off(page, 'whole-body/frozen/shocked')) - at)).toBeLessThan(1e-3);
    expect(await words(page)).toBe(3);
    await tapPath(page, 'whole-body/frozen/shocked');
    expect((await state(page)).opened).toBe(true);
    expect(await off(page, 'whole-body/frozen/shocked')).toBeLessThan(1e-3);
  });

  test('opening a sensation shows its feelings, and closing it folds them', async ({ page, isMobile }) => {
    await open(page, '/body');
    await tapPath(page, 'whole-body/chills');
    expect(await words(page)).toBe(0);
    await tapPath(page, 'whole-body/chills');
    expect((await state(page)).opened).toBe(true);
    expect(await words(page)).toBe(3);
    if (isMobile) return; // Escape is a key.
    await page.keyboard.press('Escape');
    await idle(page);
    expect(await words(page)).toBe(0);
    expect(await selectedPath(page)).toBe('whole-body/chills');
    expect((await state(page)).opened).toBe(false);
  });

  test('picking the sensation while one of its feelings is picked folds them', async ({ page }) => {
    await open(page, '/body');
    await tapPath(page, 'whole-body/frozen/shocked');
    expect(await words(page)).toBe(3);
    await tapPath(page, 'whole-body/frozen');
    expect(await selectedPath(page)).toBe('whole-body/frozen');
    expect((await state(page)).opened).toBe(false);
    expect(await words(page)).toBe(0);
  });

  test('the right arrow from a picked sensation picks its middle feeling and shows its words', async ({ page, isMobile }) => {
    test.skip(Boolean(isMobile), 'keys');
    await open(page, '/body');
    await tapPath(page, 'whole-body/chills');
    expect(await words(page)).toBe(0);
    await page.keyboard.press('ArrowRight');
    await idle(page);
    expect(await selectedPath(page)).toBe('whole-body/chills/awe');
    expect((await state(page)).opened).toBe(false);
    expect(await words(page)).toBe(3);
  });

  test('a link loads already expanded: a sensation\'s own feelings, and none for a place', async ({ page }) => {
    await open(page, '/body/whole-body/chills');
    expect(await words(page)).toBe(3);
    await open(page, '/body/whole-body');
    expect(await words(page)).toBe(0);
  });

  test('a link to a feeling loads with its sensation open', async ({ page }) => {
    await open(page, '/body/chest/racing-heart/scared');
    expect(await off(page, 'chest/racing-heart/scared')).toBeLessThan(1e-3);
    expect(await words(page)).toBeGreaterThanOrEqual(2);
    const card = (await page.locator('fw-card').boundingBox())!;
    const word = await point(page, 'chest/racing-heart/scared');
    expect(word.x < card.x || word.y < card.y, 'clear of the card').toBe(true);
  });

  test('Down goes past the last feeling of a sensation to the first of the next', async ({ page, isMobile }) => {
    test.skip(Boolean(isMobile), 'keys');
    await open(page, '/body/whole-body/frozen');
    await page.locator('#a11y-tree [tabindex="0"]').focus();
    await page.keyboard.press('ArrowRight');
    await idle(page);
    for (let i = 0; i < 3 && (await selectedPath(page))!.startsWith('whole-body/frozen'); i++) {
      await page.keyboard.press('ArrowDown');
      await idle(page);
    }
    expect(await selectedPath(page)).toBe('whole-body/skin-crawling/physically-disgusted');
    expect(await off(page, 'whole-body/skin-crawling/physically-disgusted')).toBeLessThan(1e-3);
  });

  test('with reduced motion, feelings expand and fold on the next frame', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page, '/body');
    const twoFramesOn = () => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done([window.__fw.moving(), window.__fw.labelsByRing()[2]])))));
    const at = await off(page, 'whole-body/chills/awe');
    const awe = await point(page, 'whole-body/chills/awe');
    await page.mouse.click(awe.x, awe.y);
    expect(await twoFramesOn()).toEqual([false, 4]);
    expect(Math.abs((await off(page, 'whole-body/chills/awe')) - at)).toBeLessThan(1e-3);
    // Past a double tap's time, so this is a tap of its own.
    await page.waitForTimeout(320);
    const chills = await point(page, 'whole-body/chills');
    await page.mouse.click(chills.x, chills.y);
    expect(await twoFramesOn()).toEqual([false, 0]);
    expect(await selectedPath(page)).toBe('whole-body/chills');
  });

  for (const reducedMotion of ['no-preference', 'reduce'] as const) {
    test(`a spin from an opened feeling to a closed one lands on it, expanded (reduced motion: ${reducedMotion})`, async ({ page }) => {
      const errors: Error[] = [];
      page.on('pageerror', (e) => errors.push(e));
      await page.emulateMedia({ reducedMotion });
      await open(page, '/body/whole-body/frozen/shocked');
      const p = await point(page, 'whole-body/frozen/shocked');
      await page.mouse.move(p.x, p.y);
      await page.mouse.down();
      await page.mouse.move(p.x, p.y - 220, { steps: 12 });
      // While the wheel turns, the outline floats, and the one closed feeling at 3 o'clock grows to full depth (0.76 to 1).
      const grown = () => page.evaluate(() => {
        const { cx, cy, scale } = window.__fw.camera();
        const R = window.__fw.viewport().radius * scale;
        return Array.from(document.querySelectorAll<HTMLElement>('#a11y-tree [data-index]'), (el) => window.__fw.pathOf(Number(el.dataset['index']))!)
          .filter((x) => x.split('/').length === 3 && !x.startsWith('whole-body/frozen/'))
          .filter((x) => {
            const at = window.__fw.segmentScreenPoint(x);
            return Math.hypot(at.x - cx, at.y - cy) / R < 0.885;
          }).map((x) => window.__fw.offCenter(x) < 0.06);
      });
      await expect.poll(grown).toEqual([true]);
      expect(await page.evaluate(() => window.__fw.floatingOutline())).toBe(true);
      await page.mouse.up();
      await idle(page);
      // With reduced motion the wheel jumps to where it will stop, and the word there opens on the next frame.
      await expect.poll(() => selectedPath(page)).not.toMatch(/^whole-body\/frozen\//);
      await idle(page);
      const path = (await selectedPath(page))!;
      expect(path.split('/')).toHaveLength(3);
      expect((await state(page)).opened).toBe(true);
      expect(await off(page, path)).toBeLessThan(1e-3);
      await expect.poll(() => page.evaluate(() => window.__fw.floatingOutline())).toBe(false);
      expect(await words(page)).toBeGreaterThanOrEqual(2);
      expect(errors).toEqual([]);
    });
  }

  test("Review Focus: in a spin, only the feeling at 3 o'clock opens, over its sensation, which makes room once it's landed on", async ({ page }) => {
    await open(page, '/body/whole-body/frozen/shocked');
    // On every frame, how far out each cell's middle is drawn, as a share of the wheel's radius, and the opened word.
    await page.evaluate(() => {
      const paths = Array.from(document.querySelectorAll<HTMLElement>('#a11y-tree [data-index]'), (el) => window.__fw.pathOf(Number(el.dataset['index']))!);
      const log: { opened: string | null; at: Record<string, number> }[] = [];
      Object.assign(window, { __log: log });
      const read = () => {
        const { cx, cy, scale } = window.__fw.camera();
        const R = window.__fw.viewport().radius * scale;
        const at: Record<string, number> = {};
        for (const x of paths) {
          const p = window.__fw.segmentScreenPoint(x);
          at[x] = Math.hypot(p.x - cx, p.y - cy) / R;
        }
        const s = window.__fw.state();
        log.push({ opened: s.opened ? window.__fw.pathOf(s.selected) : null, at });
        requestAnimationFrame(read);
      };
      requestAnimationFrame(read);
    });
    const p = await point(page, 'whole-body/frozen/shocked');
    await page.mouse.move(p.x, p.y);
    await page.mouse.down();
    await page.mouse.move(p.x, p.y - 220, { steps: 30 });
    await page.mouse.up();
    await idle(page);
    const landed = (await selectedPath(page))!;
    expect(landed).not.toMatch(/^whole-body\/frozen\//);
    const sensation = landed.split('/').slice(0, 2).join('/');
    const log = await page.evaluate(() => (window as unknown as { __log: { opened: string | null; at: Record<string, number> }[] }).__log);
    const landing = log.findIndex((f) => f.opened === landed);
    const near = (x: number, y: number): boolean => Math.abs(x - y) < 1e-6;
    /** A feeling's middle: 0.96 on the rim, 0.88 at full depth. A closed sensation's is 0.67, an opened one's 0.59. */
    const spin = log.slice(0, landing).map(({ at }) => {
      const closed = Object.keys(at).filter((x) => x.split('/').length === 3 && !x.startsWith('whole-body/frozen/'));
      return { full: closed.filter((x) => near(at[x]!, 0.88)).length, rim: closed.filter((x) => near(at[x]!, 0.96)).length, of: closed.length, sensation: at[sensation]! };
    });
    expect(spin.filter((f) => f.full + f.rim !== f.of || f.full > 1), 'part-way, or more than one').toEqual([]);
    expect(spin.some((f) => f.full === 1), 'one opens').toBe(true);
    expect(spin.filter((f) => !near(f.sensation, 0.67)), 'its sensation holds still').toEqual([]);
    const after = log.slice(landing);
    expect(after.filter(({ at }) => !near(at[landed]!, 0.88)), 'it stays open').toEqual([]);
    expect(after[0]!.at[sensation]!, 'its sensation has only begun to shrink').toBeGreaterThan(0.64);
    await expect.poll(async () => (await page.evaluate((x) => { const f = (window as unknown as { __log: { at: Record<string, number> }[] }).__log.at(-1)!; return f.at[x]!; }, sensation))).toBeCloseTo(0.59, 6);
  });

  test('Review Focus: leaving mid-opening, for About or another wheel, and coming back', async ({ page }) => {
    const errors: Error[] = [];
    page.on('pageerror', (e) => errors.push(e));
    await open(page, '/body');
    const p = await point(page, 'whole-body/chills/awe');
    await page.mouse.click(p.x, p.y);
    expect(await page.evaluate(() => window.__fw.moving())).toBe(true);
    await page.evaluate(() => { history.pushState(null, '', '/about'); dispatchEvent(new PopStateEvent('popstate')); });
    await expect(page.locator('#about')).toBeVisible();
    await page.goBack();
    await expect(page.locator('#about')).toBeHidden();
    await idle(page);
    expect(await selectedPath(page)).toBe('whole-body/chills/awe');
    expect(await words(page)).toBe(4);
    // Mid-zoom, it lands where it was headed rather than stopping part-way.
    const open2 = await point(page, 'whole-body/chills/awe');
    await page.waitForTimeout(320);
    await page.mouse.click(open2.x, open2.y);
    expect(await page.evaluate(() => window.__fw.moving())).toBe(true);
    await page.evaluate(() => { history.pushState(null, '', '/about'); dispatchEvent(new PopStateEvent('popstate')); });
    await expect(page.locator('#about')).toBeVisible();
    await page.goBack();
    await expect(page.locator('#about')).toBeHidden();
    await idle(page);
    expect(await off(page, 'whole-body/chills/awe')).toBeLessThan(1e-3);
    const { scale } = await page.evaluate(() => window.__fw.camera());
    await open(page, '/body/whole-body/chills/awe');
    expect(scale).toBeCloseTo((await page.evaluate(() => window.__fw.camera())).scale, 3);
    await open(page, '/body');
    const q = await point(page, 'whole-body/frozen/shocked');
    await page.waitForTimeout(320);
    await page.mouse.click(q.x, q.y);
    await switchLink(page, 'Feelings').click();
    await switchLink(page, 'Body').click();
    await idle(page);
    expect(await wheelId(page)).toBe('body');
    expect((await state(page)).selected).toBeNull();
    expect(await words(page)).toBe(0);
    expect(errors).toEqual([]);
  });
});
