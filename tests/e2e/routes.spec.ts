import { expect, test, type Page } from './test';
import { axe, exploreLead, aboutHeading, aboutLink, backToWheel, focused, hint, idle, open, selectedPath, settled, state, tapPath, title } from './helpers';

// URL redesign spec §1, §2, §6, §7: real paths, titles that follow the route, and not found.

const wheelId = (page: Page) => page.evaluate(() => window.__fw.wheel());
const hintTitle = (page: Page) => hint(page).locator('.fw-hint-title');
const hintText = (page: Page) => hint(page).locator('.fw-hint-text');
const notFound = (page: Page) => page.locator('fw-hint[data-variant="not-found"]');

test('deep links open their cells, with the cell in the title', async ({ page }) => {
  await open(page, '/happy/cheerful/playful');
  expect(await wheelId(page)).toBe('core');
  expect(await selectedPath(page)).toBe('happy/cheerful/playful');
  expect((await state(page)).opened).toBe(true);
  await expect(page).toHaveTitle('Playful · Feels on Wheels');
  await open(page, '/body/chest/tight-chest');
  expect(await wheelId(page)).toBe('body');
  expect(await selectedPath(page)).toBe('chest/tight-chest');
  await expect(title(page)).toHaveText('Tight chest');
  await expect(page).toHaveTitle('Tight chest · Feels on Wheels');
});

test('the title follows the route: a word, another wheel, then Back', async ({ page }) => {
  await open(page);
  await expect(page).toHaveTitle('Feels on Wheels: a feelings wheel to find the word for what you feel');
  await tapPath(page, 'angry');
  await tapPath(page, 'angry');
  await expect(page).toHaveTitle('Angry · Feels on Wheels');
  await page.locator('fw-wheel-switch a', { hasText: 'Body' }).click();
  await idle(page);
  expect(new URL(page.url()).pathname).toBe('/body');
  await expect(page).toHaveTitle('Body sensations · Feels on Wheels');
  await page.goBack();
  await idle(page);
  expect(new URL(page.url()).pathname).toBe('/angry');
  expect(await selectedPath(page)).toBe('angry');
  await expect(page).toHaveTitle('Angry · Feels on Wheels');
});

test('Review Focus 3: a query is ignored, and dropped on the first write', async ({ page }) => {
  await open(page, '/happy?fbclid=x');
  expect(await selectedPath(page)).toBe('happy');
  expect((await state(page)).opened).toBe(true);
  await expect(notFound(page)).toHaveCount(0);
  await page.keyboard.press('Escape');
  await idle(page);
  expect(new URL(page.url()).pathname).toBe('/');
  expect(new URL(page.url()).search).toBe('');
});

test('Review Focus 3: an old hash link shows the feelings wheel at rest', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await open(page, '/#/core/happy');
  expect(await wheelId(page)).toBe('core');
  expect((await state(page)).selected).toBeNull();
  await expect(hintTitle(page)).toHaveText('How are you feeling?');
  await expect(notFound(page)).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('a misspelled word shows not found on the feelings wheel, and is announced', async ({ page }) => {
  await open(page, '/happy/plaful');
  expect(await wheelId(page)).toBe('core');
  expect((await state(page)).selected).toBeNull();
  await expect(notFound(page)).toBeVisible();
  await expect(hintTitle(page)).toHaveText('Feeling not found!');
  await expect(hintText(page)).toHaveText(
    `There's no “plaful” on the wheel. ${await exploreLead(page)}, or start from body sensations instead.`,
  );
  await expect(page).toHaveTitle('Not found · Feels on Wheels');
  await expect(page.locator('#announcer')).toContainText('Feeling not found!');
  // The address stays as typed until something changes.
  expect(new URL(page.url()).pathname).toBe('/happy/plaful');
});

test('a misspelled cell on the body wheel shows not found there', async ({ page }) => {
  await open(page, '/body/chest/tight-chst');
  expect(await wheelId(page)).toBe('body');
  await expect(notFound(page)).toBeVisible();
  await expect(hintTitle(page)).toHaveText('Feeling not found!');
  await expect(hintText(page)).toHaveText(
    `There's no “tight-chst” on the wheel. ${await exploreLead(page)}, or start from feelings instead.`,
  );
});

test('a typed {link} is shown as typed, with one link', async ({ page }) => {
  await open(page, '/%7Blink%7D');
  await expect(hintText(page)).toHaveText(
    `There's no “{link}” on the wheel. ${await exploreLead(page)}, or start from body sensations instead.`,
  );
  await expect(hintText(page).locator('a.fw-hint-link')).toHaveCount(1);
});

test('on not found, tapping a word opens it at its own path, and the message never comes back', async ({ page }) => {
  await open(page, '/happy/plaful');
  const entries = await page.evaluate(() => history.length);
  await tapPath(page, 'angry');
  await tapPath(page, 'angry');
  expect((await state(page)).opened).toBe(true);
  expect(new URL(page.url()).pathname).toBe('/angry');
  // History rule spec: the first tap only selects, and replaces the mistyped address with the wheel's; opening then
  // adds an entry. Back goes to the wheel, never to the mistyped address.
  expect(await page.evaluate(() => history.length)).toBe(entries + 1);
  await expect(page).toHaveTitle('Angry · Feels on Wheels');
  await page.goBack();
  await idle(page);
  expect(new URL(page.url()).pathname).toBe('/');
  await expect(notFound(page)).toHaveCount(0);
  await page.goForward();
  await idle(page);
  await page.locator('fw-toolbar .fw-start-over').click();
  await idle(page);
  expect((await state(page)).selected).toBeNull();
  expect(new URL(page.url()).pathname).toBe('/');
  await expect(hintTitle(page)).toHaveText('How are you feeling?');
  await expect(notFound(page)).toHaveCount(0);
  await expect(page).toHaveTitle('Feels on Wheels: a feelings wheel to find the word for what you feel');
});


// One-line card spec (2026-12-10) §3: Start over on not found goes to the base of the wheel showing.
for (const [from, to, question] of [
  ['/happy/plaful', '/', 'How are you feeling?'],
  ['/body/chest/tight-chst', '/body', 'What do you notice in your body?'],
  ['/emoji/nope', '/emoji', "What's your emoji right now?"],
] as const) {
  test(`Start over on not found at ${from} goes to ${to}`, async ({ page }) => {
    await open(page, '/about');
    await open(page, from);
    const startOver = page.locator('fw-toolbar .fw-start-over');
    await expect(startOver).toBeVisible();
    await expect(page.locator('fw-toolbar .fw-share')).toBeHidden();
    const before = await page.evaluate(() => history.length);
    await startOver.click();
    await idle(page);
    expect(new URL(page.url()).pathname).toBe(to);
    expect(await page.evaluate(() => history.length), 'the mistyped address is replaced, not added to').toBe(before);
    await expect(notFound(page)).toHaveCount(0);
    await expect(hintTitle(page)).toHaveText(question);
    await expect(startOver).toBeHidden();
    await expect(page.locator('[role="treeitem"][tabindex="0"]')).toBeFocused();
    await expect(page).not.toHaveTitle('Not found · Feels on Wheels');
    await page.goBack();
    await expect(page).toHaveURL((u) => u.pathname === '/about');
  });
}

for (const key of ['Enter', ' '] as const) {
  test(`${key === ' ' ? 'Space' : key} on a focused Start over on not found starts over`, async ({ page }) => {
    await open(page, '/happy/plaful');
    await page.locator('fw-toolbar .fw-start-over').focus();
    await page.keyboard.press(key);
    await idle(page);
    expect(new URL(page.url()).pathname).toBe('/');
    await expect(notFound(page)).toHaveCount(0);
    await expect(page).toHaveTitle('Feels on Wheels: a feelings wheel to find the word for what you feel');
    await expect(page.locator('[role="treeitem"][tabindex="0"]')).toBeFocused();
  });
}

test('Escape on a focused Start over on not found leaves the page as it is', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await open(page, '/happy/plaful');
  await page.locator('fw-toolbar .fw-start-over').focus();
  await page.keyboard.press('Escape');
  await idle(page);
  expect(errors).toEqual([]);
  // Nothing is selected, so Escape has nothing to close or clear: not found stays, at the address as typed.
  expect(new URL(page.url()).pathname).toBe('/happy/plaful');
  await expect(notFound(page)).toBeVisible();
  await expect(page.locator('fw-toolbar .fw-start-over')).toBeFocused();
});
for (const colorScheme of ['light', 'dark'] as const) {
  test(`axe: not found (${colorScheme})`, async ({ page }) => {
    test.setTimeout(60_000);
    await page.emulateMedia({ colorScheme });
    await open(page, '/happy/plaful');
    await expect(notFound(page)).toBeVisible();
    await settled(page);
    expect((await axe(page).analyze()).violations).toEqual([]);
  });
}

// ── About and the router's links (URL redesign spec §2–§3; history rule spec) ──
const marker = (page: Page) => page.evaluate(() => (window as unknown as { __noReload?: number }).__noReload);
const path = (page: Page) => new URL(page.url()).pathname;

test('no full reloads: wheel, word, body, About, Back, Back, Forward', async ({ page }) => {
  await open(page);
  await page.evaluate(() => { (window as unknown as { __noReload: number }).__noReload = 1; });
  const step = async (pathname: string, view: 'wheel' | 'about', docTitle: string, wheel?: string): Promise<void> => {
    await expect(page).toHaveURL((u) => u.pathname === pathname);
    await expect(page).toHaveTitle(docTitle);
    await expect(page.locator(view === 'about' ? '#about' : '#app')).toBeVisible();
    await expect(page.locator(view === 'about' ? '#app' : '#about')).toBeHidden();
    if (wheel) {
      await idle(page);
      expect(await wheelId(page)).toBe(wheel);
    }
    expect(await marker(page)).toBe(1);
  };
  await tapPath(page, 'angry');
  await tapPath(page, 'angry');
  await step('/angry', 'wheel', 'Angry · Feels on Wheels', 'core');
  await page.locator('fw-wheel-switch a', { hasText: 'Body' }).click();
  await step('/body', 'wheel', 'Body sensations · Feels on Wheels', 'body');
  await aboutLink(page).click();
  await step('/about', 'about', 'About Feels on Wheels');
  await page.goBack();
  await step('/body', 'wheel', 'Body sensations · Feels on Wheels', 'body');
  await page.goBack();
  await step('/angry', 'wheel', 'Angry · Feels on Wheels', 'core');
  expect(await selectedPath(page)).toBe('angry');
  await page.goForward();
  await step('/body', 'wheel', 'Body sensations · Feels on Wheels', 'body');
});

test('Review Focus 1: a first load at /about, then the wheel, draws it at its full size', async ({ page }) => {
  await page.goto('/about');
  await page.waitForFunction(() => window.__fw !== undefined);
  await expect(aboutHeading(page)).toBeVisible();
  await backToWheel(page).click();
  await expect(page).toHaveURL((u) => u.pathname === '/');
  await page.waitForFunction(() => !window.__fw.moving(), null, { timeout: 1000 });
  const stage = (await page.locator('#stage').boundingBox())!;
  const vp = await page.evaluate(() => window.__fw.viewport());
  expect(vp.height).toBeCloseTo(stage.height, 0);
  expect(vp.drawWidth).toBeCloseTo(stage.width, 0);
  expect((await page.evaluate(() => window.__fw.labelsByRing()))[0]).toBeGreaterThan(0);
  // The same resting view as a fresh load of the wheel.
  const cam = await page.evaluate(() => window.__fw.camera());
  await open(page, '/');
  const fresh = await page.evaluate(() => window.__fw.camera());
  for (const k of ['scale', 'cx', 'cy'] as const) expect(cam[k], k).toBeCloseTo(fresh[k], 3);
  // The same angle; a phone's intro may end a whole turn away.
  const turn = 2 * Math.PI;
  const off = (((cam.rotation - fresh.rotation) % turn) + turn) % turn;
  expect(Math.min(off, turn - off), 'rotation').toBeLessThan(1e-3);
});

test('Review Focus 5: Back and Forward across About during a spin', async ({ page }) => {
  // About opens from the message, with nothing selected; history can still open it on a ring spin. Entries: the word,
  // then / (Start over), then About. Back twice to the opened word, so the fling is a ring spin whose settle would pick
  // a word, then straight on to About.
  await open(page, '/scared/anxious');
  await page.locator('fw-toolbar .fw-start-over').click();
  await idle(page);
  const homeTitle = await page.title();
  await aboutLink(page).click();
  await expect(aboutHeading(page)).toBeFocused();
  await page.goBack();
  await expect(page).toHaveURL((u) => u.pathname === '/');
  await page.goBack();
  await expect(page).toHaveURL((u) => u.pathname === '/scared/anxious');
  await idle(page);
  expect((await state(page)).opened).toBe(true);
  const box = (await page.locator('#wheel').boundingBox())!;
  const x = box.x + box.width * 0.4;
  await page.mouse.move(x, box.y + box.height * 0.2);
  await page.mouse.down();
  await page.mouse.move(x, box.y + box.height * 0.8, { steps: 4 });
  await page.mouse.up();
  // Read and go in one step, so the spin is known to be still moving when history moves on.
  const movingAtGo = await page.evaluate(() => {
    const moving = window.__fw.moving();
    history.go(2);
    return moving;
  });
  expect(movingAtGo).toBe(true);
  const onAbout = async (): Promise<void> => {
    await expect(page).toHaveURL((u) => u.pathname === '/about');
    await expect(page).toHaveTitle('About Feels on Wheels');
    await expect(aboutHeading(page)).toBeFocused();
    expect(await page.evaluate(() => window.__fw.moving())).toBe(false);
  };
  // The spin lands as About opens: About keeps its address, and its back link is the landed word, still opened.
  await onAbout();
  const landed = `/${await selectedPath(page)}`;
  // A word on the same ring: on phones the spin can carry it under another core feeling.
  expect(landed).toMatch(/^\/[a-z-]+\/[a-z-]+$/);
  expect((await state(page)).opened).toBe(true);
  await expect(backToWheel(page)).toHaveAttribute('href', landed);
  // Back from About is the / entry: the whole wheel, the landed word still selected (spec v1.2 §3.1).
  const onWheel = async (): Promise<void> => {
    await expect(page.locator('#app')).toBeVisible();
    await idle(page);
    expect(path(page)).toBe('/');
    expect((await state(page)).opened).toBe(false);
    expect(`/${await selectedPath(page)}`).toBe(landed);
    await expect(page).toHaveTitle(homeTitle);
    expect(await focused(page)).not.toBe('BODY');
  };
  await page.goBack();
  await onWheel();
  // Forward again: the wheel as Back left it, the landed word selected and closed, so the back link is /.
  await page.goForward();
  await onAbout();
  expect(`/${await selectedPath(page)}`).toBe(landed);
  await expect(backToWheel(page)).toHaveAttribute('href', '/');
  await page.goBack();
  await onWheel();
});

test('Back from About keeps the wheel it was opened from', async ({ page }) => {
  await open(page, '/body');
  await aboutLink(page).click();
  await expect(aboutHeading(page)).toBeFocused();
  await page.goBack();
  await expect(page).toHaveURL((u) => u.pathname === '/body');
  await idle(page);
  expect(await page.evaluate(() => window.__fw.wheel())).toBe('body');
  expect((await state(page)).selected).toBeNull();
  await expect(aboutLink(page)).toBeFocused();
});

test('the start message links to the other wheel by its real path', async ({ page }) => {
  await open(page);
  await expect(hint(page).locator('a.fw-hint-link')).toHaveAttribute('href', '/body');
  await open(page, '/body');
  await expect(hint(page).locator('a.fw-hint-link')).toHaveAttribute('href', '/');
});

test('a link to the address already showing adds no history entry', async ({ page }) => {
  await page.goto('/about');
  await page.waitForFunction(() => window.__fw !== undefined);
  const entries = await page.evaluate(() => history.length);
  // About's own text may link to {about}; clicking a link to where you are changes nothing.
  await page.evaluate(() => {
    const a = document.createElement('a');
    a.href = '/about';
    a.id = 'self-link';
    a.textContent = 'About';
    document.querySelector('#about')!.append(a);
  });
  await page.locator('#self-link').click();
  await expect(page).toHaveURL((u) => u.pathname === '/about');
  expect(await page.evaluate(() => history.length)).toBe(entries);
  await expect(aboutHeading(page)).toBeVisible();
});

// History rule spec (2026-11-14): picking a word or a place adds an entry; moving by direction replaces it.
test.describe('history: picking adds an entry, moving by direction replaces it', () => {
  const entries = (page: Page) => page.evaluate(() => history.length);

  test('a double tap on a word on the whole wheel opens it with one new entry', async ({ page }) => {
    await open(page);
    const before = await entries(page);
    await page.waitForTimeout(320);
    const p = await page.evaluate(() => window.__fw.segmentScreenPoint('angry'));
    await page.mouse.dblclick(p.x, p.y);
    await idle(page);
    expect((await state(page)).opened).toBe(true);
    expect(new URL(page.url()).pathname).toBe('/angry');
    expect(await entries(page)).toBe(before + 1);
  });

  test('a shared link, then closing, then Back reopens the word', async ({ page }) => {
    await open(page, '/happy/cheerful/playful');
    await page.keyboard.press('Escape');
    await idle(page);
    expect(new URL(page.url()).pathname).toBe('/');
    await page.goBack();
    await idle(page);
    expect(new URL(page.url()).pathname).toBe('/happy/cheerful/playful');
    expect(await selectedPath(page)).toBe('happy/cheerful/playful');
    expect((await state(page)).opened).toBe(true);
  });

  test('a word opened by a tap, Start over, About, then "Back to the wheel": the whole wheel, and Back again reopens the word', async ({ page }) => {
    await open(page);
    await tapPath(page, 'angry');
    await tapPath(page, 'angry');
    await page.locator('fw-toolbar .fw-start-over').click();
    await idle(page);
    await aboutLink(page).click();
    await expect(aboutHeading(page)).toBeFocused();
    await backToWheel(page).click();
    await expect(page).toHaveURL((u) => u.pathname === '/');
    await idle(page);
    expect((await state(page)).selected).toBeNull();
    await page.goBack();
    await expect(page).toHaveURL((u) => u.pathname === '/angry');
    await idle(page);
    expect((await state(page)).opened).toBe(true);
    expect(await selectedPath(page)).toBe('angry');
  });

  test("following the not-found message's own link replaces the mistyped address, so Back never shows it again", async ({ page }) => {
    await open(page, '/happy/plaful');
    const before = await entries(page);
    await hint(page).locator('a.fw-hint-link').click();
    await idle(page);
    expect(new URL(page.url()).pathname).toBe('/body');
    expect(await page.evaluate(() => window.__fw.wheel())).toBe('body');
    expect(await entries(page)).toBe(before);
    await expect(notFound(page)).toHaveCount(0);
  });

  test('a spin between open words replaces the entry', async ({ page }) => {
    await open(page, '/scared/anxious');
    const before = await entries(page);
    const box = (await page.locator('#wheel').boundingBox())!;
    const x = box.x + box.width * 0.4;
    await page.mouse.move(x, box.y + box.height * 0.2);
    await page.mouse.down();
    await page.mouse.move(x, box.y + box.height * 0.8, { steps: 4 });
    await page.mouse.up();
    await page.waitForTimeout(1500);
    await idle(page);
    expect((await state(page)).opened).toBe(true);
    expect(new URL(page.url()).pathname).not.toBe('/scared/anxious');
    expect(await entries(page)).toBe(before);
  });

  test('Back, then tapping a new word, clears Forward', async ({ page }) => {
    await open(page);
    await tapPath(page, 'angry');
    await tapPath(page, 'angry');
    await page.goBack();
    await idle(page);
    expect(new URL(page.url()).pathname).toBe('/');
    const len = await entries(page);
    // Back leaves the wheel turned to Angry, and Happy sits beside it, so it's on screen on a phone's half-wheel too.
    await tapPath(page, 'happy');
    await tapPath(page, 'happy');
    expect(new URL(page.url()).pathname).toBe('/happy');
    // The push dropped Forward's /sad and added /happy in its place.
    expect(await entries(page)).toBe(len);
    await page.goForward();
    await idle(page);
    expect(new URL(page.url()).pathname).toBe('/happy');
  });

  test('a swipe to the parent word replaces the entry', async ({ page }) => {
    await open(page, '/angry/annoyed');
    const before = await entries(page);
    const p = await page.evaluate(() => window.__fw.segmentScreenPoint('angry/annoyed'));
    // A quick sideways drag on a ring is a swipe: right steps out to the parent (spec v1.2's swipe).
    await page.mouse.move(p.x - 60, p.y);
    await page.mouse.down();
    await page.mouse.move(p.x + 60, p.y, { steps: 3 });
    await page.mouse.up();
    await idle(page);
    expect(new URL(page.url()).pathname).toBe('/angry');
    expect(await entries(page)).toBe(before);
  });

  test('pinching in on a word on the whole wheel opens it with one new entry', async ({ page, browserName, isMobile }) => {
    test.skip(browserName === 'firefox', 'Firefox ctrl+wheel needs synthetic events (see wheel.spec)');
    test.skip(browserName === 'webkit' && Boolean(isMobile), 'Playwright has no mouse wheel in mobile WebKit');
    await open(page);
    const before = await entries(page);
    const p = await page.evaluate(() => window.__fw.segmentScreenPoint('angry'));
    await page.mouse.move(p.x, p.y);
    await page.keyboard.down('Control');
    for (let i = 0; i < 4; i++) await page.mouse.wheel(0, -200);
    await page.keyboard.up('Control');
    await page.waitForTimeout(400);
    await idle(page);
    expect((await state(page)).opened).toBe(true);
    expect(new URL(page.url()).pathname).toBe('/angry');
    expect(await entries(page)).toBe(before + 1);
  });
});
