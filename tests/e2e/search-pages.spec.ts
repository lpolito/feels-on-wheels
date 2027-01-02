import { readFileSync } from 'node:fs';
import { expect, test, type Page } from './test';
import { hint, settled, title } from './helpers';

// Search pages spec §2: each page's HTML has its card's words and links, which show only with JavaScript off.

const en = JSON.parse(readFileSync(new URL('../../src/data/locales/en.json', import.meta.url), 'utf8')) as {
  feelings: Record<string, { definition: string }>;
  titles: { homeDescription: string };
};
const ANGRY = en.feelings['angry']!.definition;

const card = (page: Page) => page.locator('fw-card');

test.describe('with JavaScript off', () => {
  test.use({ javaScriptEnabled: false });

  test("a word's page shows its card, and its links go to other words' pages", async ({ page }) => {
    await page.goto('/angry');
    await expect(page.getByRole('heading', { level: 1, name: 'Angry', exact: true })).toBeVisible();
    await expect(page.getByText(ANGRY)).toBeVisible();
    await expect(hint(page)).toBeHidden();
    await card(page).getByRole('link', { name: 'Resentful' }).click();
    await expect(page).toHaveURL(/\/angry\/resentful$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Resentful' })).toBeVisible();
    await expect(card(page).getByRole('link', { name: 'Angry', exact: true })).toBeVisible();
  });

  test('/ shows its question, its description, and links to the core feelings, the other wheels, and About', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1, name: 'How are you feeling?' })).toBeVisible();
    await expect(page.getByText(en.titles.homeDescription)).toBeVisible();
    for (const path of ['/angry', '/happy', '/love', '/sad', '/scared', '/bad', '/body', '/emoji', '/about']) {
      await expect(hint(page).locator(`a[href="${path}"]`)).toBeVisible();
    }
    await expect(card(page)).toBeHidden();
  });

  test('on a short screen, the start message scrolls inside its panel, so its last link can be reached', async ({ page }) => {
    await page.setViewportSize({ width: 667, height: 375 });
    await page.goto('/');
    const last = hint(page).locator('a[href="/about"]');
    await last.scrollIntoViewIfNeeded();
    const [link, panel] = [(await last.boundingBox())!, (await hint(page).boundingBox())!];
    expect(link.y + link.height).toBeLessThanOrEqual(panel.y + panel.height);
  });

  test('/nope shows neither', async ({ page }) => {
    await page.goto('/nope');
    await expect(hint(page)).toBeHidden();
    await expect(card(page)).toBeHidden();
  });
});

for (const [path, holder] of [['/', 'fw-hint'], ['/angry', 'fw-card']] as const) {
  test(`${path}: the HTML's text never shows before the app starts, and the app's own takes its place`, async ({ page }) => {
    let release = (): void => {};
    const held = new Promise<void>((resolve) => { release = resolve; });
    await page.route(/\.js$/, async (route) => {
      await held;
      await route.continue();
    });
    await page.goto(path, { waitUntil: 'commit' });
    await page.waitForFunction(() => document.readyState !== 'loading');
    // The page is parsed and styled, as on a slow connection: the text is there, and not shown.
    await expect(page.locator(`${holder} h1`)).toHaveCount(1);
    await expect(page.locator('#stage')).toBeVisible();
    await expect(hint(page)).toBeHidden();
    await expect(card(page)).toBeHidden();
    release();
    await page.waitForFunction(() => window.__fw !== undefined);
    await settled(page);
    await expect(page.locator(holder)).toBeVisible();
    await expect(page.locator(holder === 'fw-hint' ? 'fw-card' : 'fw-hint')).toBeHidden();
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
    await expect(page.getByText(path === '/' ? en.titles.homeDescription : ANGRY)).toHaveCount(path === '/' ? 0 : 1);
  });
}

test("a repeat visit to a word, from the saved home page, shows the word's card and no start message", async ({ page, context, browserName }) => {
  test.skip(browserName === 'webkit', 'Playwright WebKit does not support service worker offline emulation');
  await page.goto('/');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await context.setOffline(true);
  await page.goto('/angry');
  await page.waitForFunction(() => window.__fw !== undefined);
  await expect(title(page)).toHaveText('Angry');
  await expect(hint(page)).toBeHidden();
  await expect(hint(page)).toBeEmpty();
  await context.setOffline(false);
});
