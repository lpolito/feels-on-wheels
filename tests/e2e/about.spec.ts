import { expect, test, type Page } from './test';
import { axe, aboutHeading, aboutLink, backToWheel, open, ready, state } from './helpers';

// Static pages spec §3: About is a page of its own, with none of the app, in the app's theme (going-public spec §8).

const saveTheme = (t: string): void => {
  localStorage.setItem('fw.theme', t);
};
const wheelId = (page: Page) => page.evaluate(() => window.__fw.wheel());
const homeLink = (page: Page) => page.getByRole('heading', { level: 1 }).getByRole('link', { name: 'Feels on Wheels', exact: true });
/** The browser bar's color, which the page sets itself, as the app does on the wheel. */
const bar = (page: Page) => page.evaluate(() => document.querySelector<HTMLMetaElement>('#theme-color')!.content);
const BAR = { dark: '#121114', light: /^#fff(fff)?$/ } as const;
const HOME_TITLE = 'Feels on Wheels: a feelings wheel to find the word for what you feel';

test("the message's About link opens About: its address, title, and heading, and none of the app", async ({ page }) => {
  await open(page);
  await aboutLink(page).click();
  await expect(page).toHaveURL(/\/about$/);
  await expect(page).toHaveTitle('About Feels on Wheels');
  await expect(aboutHeading(page)).toBeVisible();
  await expect(aboutHeading(page)).toHaveText('Feels on Wheels');
  await expect(page.locator('#app')).toHaveCount(0);
  expect(await page.evaluate(() => '__fw' in window)).toBe(false);
});

test('from a word on the body wheel, Start over then About: "Back to the wheel" goes back to the body wheel, with no new entry', async ({ page }) => {
  await open(page, '/body/chest/tight-chest');
  // The message, and its About link, show once nothing is selected.
  await page.locator('fw-toolbar .fw-start-over').click();
  await aboutLink(page).click();
  await expect(aboutHeading(page)).toBeVisible();
  const entries = await page.evaluate(() => history.length);
  await backToWheel(page).click();
  await expect(page).toHaveURL(/\/body$/);
  await ready(page);
  expect(await wheelId(page)).toBe('body');
  expect((await state(page)).selected).toBeNull();
  await expect(page).toHaveTitle('Body sensations · Feels on Wheels');
  expect(await page.evaluate(() => history.length)).toBe(entries);
});

test('the keyboard path: Enter on the About link, then Enter on "Back to the wheel"', async ({ page }) => {
  await open(page);
  await aboutLink(page).focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/about$/);
  await expect(aboutHeading(page)).toBeVisible();
  // The wheel's keys mean nothing here.
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(/\/about$/);
  await backToWheel(page).focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/$/);
  await ready(page);
  expect((await state(page)).selected).toBeNull();
});

test('the heading links home, like a site title', async ({ page }) => {
  await open(page, '/body');
  await aboutLink(page).click();
  await expect(homeLink(page)).toHaveAttribute('href', '/');
  await homeLink(page).click();
  await expect(page).toHaveURL((u) => u.pathname === '/');
  await ready(page);
  expect(await wheelId(page)).toBe('core');
  await expect(page).toHaveTitle(HOME_TITLE);
});

for (const [name, link] of [['"Back to the wheel"', backToWheel], ['the heading', homeLink]] as const) {
  test(`About opened directly: ${name} goes to the wheel`, async ({ page }) => {
    await page.goto('/about');
    await expect(aboutHeading(page)).toBeVisible();
    await expect(page).toHaveTitle('About Feels on Wheels');
    await expect(link(page)).toHaveAttribute('href', '/');
    await link(page).click();
    await expect(page).toHaveURL((u) => u.pathname === '/');
    await ready(page);
    await expect(page.locator('#wheel')).toBeVisible();
    await expect(page).toHaveTitle(HOME_TITLE);
  });
}

test('"Back to the wheel" opened in a new tab opens the wheel there, and leaves this tab on About', async ({ page, context }) => {
  await open(page, '/body');
  await aboutLink(page).click();
  await expect(aboutHeading(page)).toBeVisible();
  const [tab] = await Promise.all([context.waitForEvent('page'), backToWheel(page).click({ modifiers: ['ControlOrMeta'] })]);
  await expect(tab).toHaveURL((u) => u.pathname === '/');
  await ready(tab);
  await expect(page).toHaveURL(/\/about$/);
  await expect(aboutHeading(page)).toBeVisible();
});

test('in a tab opened on About, home and back again, "Back to the wheel" still goes to the wheel, with nothing behind About', async ({ page, context }) => {
  await open(page, '/body');
  const [tab] = await Promise.all([context.waitForEvent('page'), aboutLink(page).click({ modifiers: ['ControlOrMeta'] })]);
  await expect(aboutHeading(tab)).toBeVisible();
  // Now there's a page of this site ahead of About, and still none behind it.
  await homeLink(tab).click();
  await ready(tab);
  await tab.goBack();
  await expect(aboutHeading(tab)).toBeVisible();
  await backToWheel(tab).click();
  await expect(tab).toHaveURL((u) => u.pathname === '/');
  await ready(tab);
});

test('"Back to the wheel" still goes back to the same wheel after a refresh', async ({ page }) => {
  await open(page, '/body');
  await aboutLink(page).click();
  await expect(aboutHeading(page)).toBeVisible();
  await page.reload();
  await backToWheel(page).click();
  await expect(page).toHaveURL((u) => u.pathname === '/body');
  await ready(page);
});

/** A browser bringing a page back just as it was. The test browsers never do, so this sends the event they would. */
const broughtBack = (page: Page) => page.evaluate(() => dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));

test('a page brought back as it was takes the theme chosen since: About, and the wheel with its theme button', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/about');
  await page.evaluate(saveTheme, 'dark');
  await broughtBack(page);
  expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(18, 17, 20)');
  expect(await bar(page)).toBe(BAR.dark);
  // Back to following the device.
  await page.evaluate(saveTheme, 'system');
  await broughtBack(page);
  expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(255, 255, 255)');
  expect(await bar(page)).toMatch(BAR.light);

  await open(page);
  const button = page.locator('fw-toolbar .fw-theme-toggle');
  const before = await button.getAttribute('aria-label');
  await page.evaluate(saveTheme, 'dark');
  await broughtBack(page);
  expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(18, 17, 20)');
  expect(await bar(page)).toBe(BAR.dark);
  await expect(button).not.toHaveAttribute('aria-label', before!);
});

test('About refreshed, where the app once opened it without a page load, then Back: the wheel shows, not About at its address', async ({ page }) => {
  await page.goto('/about');
  // What the app used to leave in the history: two entries of one page.
  await page.evaluate(() => {
    history.replaceState(null, '', '/body');
    history.pushState(null, '', '/about');
  });
  await page.reload();
  await expect(aboutHeading(page)).toBeVisible();
  await page.evaluate(() => history.back());
  await expect(page).toHaveURL((u) => u.pathname === '/body');
  await ready(page);
  expect(await wheelId(page)).toBe('body');
});

test('every link off the site opens a new tab and says so; the links home stay in this tab (keys and focus spec)', async ({ page }) => {
  await page.goto('/about');
  await expect(aboutHeading(page)).toBeVisible();
  const external = page.locator('#about a[href^="https://"]');
  expect(await external.count()).toBeGreaterThan(2);
  for (const a of await external.all()) {
    await expect(a).toHaveAttribute('target', '_blank');
    await expect(a).toHaveAccessibleName(/\(opens in a new tab\)$/);
  }
  await expect(page.locator('#about a[target]:not([href^="https://"])')).toHaveCount(0);
  await expect(page.locator('#about .about-home')).not.toHaveAttribute('target', /./);
  await expect(backToWheel(page)).not.toHaveAttribute('target', /./);
});

test('the sign-off links the repo with the GitHub icon, named for screen readers, with a big enough target', async ({ page }) => {
  await page.goto('/about');
  await expect(aboutHeading(page)).toBeVisible();
  const github = page.getByRole('link', { name: 'Feels on Wheels on GitHub' });
  await expect(github).toHaveAttribute('href', 'https://github.com/lpolito/feels-on-wheels');
  // Both sign-off links open a new tab and say so (WCAG G201).
  await expect(github).toHaveAccessibleName('Feels on Wheels on GitHub (opens in a new tab)');
  await expect(github).toHaveAttribute('target', '_blank');
  const name = page.getByRole('link', { name: 'Lucas Polito', exact: false });
  await expect(name).toHaveAccessibleName('Lucas Polito (opens in a new tab)');
  await expect(name).toHaveAttribute('target', '_blank');
  await expect(name).toHaveAttribute('rel', 'noopener');
  const box = (await github.boundingBox())!;
  expect(box.width).toBeGreaterThanOrEqual(24);
  expect(box.height).toBeGreaterThanOrEqual(24);
  await expect(backToWheel(page)).toHaveAccessibleName('Back to the wheel');
});

test('the chevron sits on the same line as "Back to the wheel"', async ({ page }) => {
  await page.goto('/about');
  await expect(aboutHeading(page)).toBeVisible();
  const chevron = (await backToWheel(page).locator('svg').boundingBox())!;
  const text = (await page.locator('#about .about-back').boundingBox())!;
  // One line of text is under 2rem tall; a chevron on its own line makes the paragraph two.
  expect(text.height).toBeLessThan(32);
  expect(chevron.y).toBeGreaterThanOrEqual(text.y);
  expect(chevron.y + chevron.height).toBeLessThanOrEqual(text.y + text.height);
});

test('with no theme saved, About and the browser bar follow the device, and change with it', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/about');
  expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(18, 17, 20)');
  expect(await bar(page)).toBe(BAR.dark);
  await page.emulateMedia({ colorScheme: 'light' });
  await expect.poll(() => bar(page)).toMatch(BAR.light);
  expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(255, 255, 255)');
});

for (const [theme, bg, other] of [['dark', 'rgb(18, 17, 20)', 'light'], ['light', 'rgb(255, 255, 255)', 'dark']] as const) {
  test(`About and the browser bar follow the saved theme, whatever the device's: ${theme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: other });
    await page.addInitScript(saveTheme, theme);
    await page.goto('/about');
    expect(await page.evaluate(() => document.documentElement.dataset['theme'])).toBe(theme);
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe(bg);
    expect(await bar(page)).toMatch(BAR[theme]);
  });

  test(`About passes axe: ${theme}`, async ({ page }) => {
    await page.addInitScript(saveTheme, theme);
    await page.goto('/about');
    await expect(aboutHeading(page)).toBeVisible();
    expect((await axe(page).analyze()).violations).toEqual([]);
  });
}

for (const at of ['/', '/body', '/nope']) {
  test(`the browser's Back from About returns to the message it was opened from (${at})`, async ({ page }) => {
    await open(page, at);
    await aboutLink(page).click();
    await expect(aboutHeading(page)).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL((u) => u.pathname === at);
    await ready(page);
    await expect(aboutLink(page)).toBeVisible();
  });
}

test('the not-found message links to About', async ({ page }) => {
  await open(page, '/nope');
  await expect(aboutLink(page)).toBeVisible();
  await expect(aboutLink(page)).toHaveAttribute('href', '/about');
});

test('About renders when storage throws (Review Focus 5)', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('blocked', 'SecurityError'); } });
  });
  await page.goto('/about');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Feels on Wheels');
  expect(await page.evaluate(() => document.documentElement.dataset['theme'] ?? null)).toBeNull();
  expect(errors).toEqual([]);
});
