import { expect, test, type Page } from '@playwright/test';
import { axe, exploreLead, hint, idle, open, selectedPath, settled, state, title } from './helpers';

// Emoji wheel spec: a third wheel, the device's own emoji in place of words.
const wheelId = (page: Page) => page.evaluate(() => window.__fw.wheel());
const emojiButton = (page: Page) => page.locator('fw-wheel-switch button', { hasText: '😀' });
const notFound = (page: Page) => page.locator('fw-hint[data-variant="not-found"]');

test.describe('the emoji wheel', () => {
  test('the switch has a third option, 😀, named Emojis, that opens the emoji wheel at rest', async ({ page }) => {
    await open(page);
    await expect(emojiButton(page)).toHaveAccessibleName('Emojis');
    await emojiButton(page).click();
    await idle(page);
    expect(await wheelId(page)).toBe('emoji');
    expect((await state(page)).selected).toBeNull();
    expect(new URL(page.url()).pathname).toBe('/emoji');
    await expect(page).toHaveTitle('Emojis · Feels on Wheels');
  });

  test("the switch keeps its size whichever wheel is pressed, so it never grows or shrinks", async ({ page }) => {
    await open(page);
    const sw = page.locator('fw-wheel-switch');
    const sizes = new Set<number>();
    const widths = new Map<string, Set<number>>();
    for (const name of ['Body', 'Emojis', 'Feelings']) {
      await page.getByRole('button', { name, exact: true }).click();
      await idle(page);
      sizes.add(Math.round((await sw.boundingBox())!.width * 10));
      for (const b of await sw.locator('button').all()) {
        const label = (await b.textContent())!;
        if (!widths.has(label)) widths.set(label, new Set());
        widths.get(label)!.add(Math.round((await b.boundingBox())!.width * 10));
      }
    }
    expect(sizes.size, 'switch width').toBe(1);
    for (const [label, w] of widths) expect(w.size, `${label} width`).toBe(1);
  });

  test("the emoji wheel's start message asks for your emoji and links to the feelings wheel", async ({ page }) => {
    await open(page, '/emoji');
    await expect(hint(page).locator('.fw-hint-title')).toHaveText("What's your emoji right now?");
    await expect(hint(page).locator('.fw-hint-text')).toHaveText(`${await exploreLead(page)}, or start from words instead.`);
    await hint(page).locator('.fw-hint-link').click();
    await idle(page);
    expect(await wheelId(page)).toBe('core');
  });

  test("/emoji/happy/amazed opens Amazed's card: the emoji, then the word", async ({ page }) => {
    await open(page, '/emoji/happy/amazed');
    expect(await wheelId(page)).toBe('emoji');
    expect(await selectedPath(page)).toBe('happy/amazed');
    await expect(title(page)).toHaveText('🤩 Amazed');
    await expect(page).toHaveTitle('Amazed · Feels on Wheels');
    await expect(page.locator('fw-card nav.fw-crumbs a')).toHaveText('😀Happy');
    await expect(page.locator('fw-card nav.fw-crumbs a')).toHaveAccessibleName('Happy');
    await expect(page.locator('fw-card p.fw-close-to a').first()).toHaveText('👀Interested');
    await expect(page.locator('fw-card p.fw-close-to a').first()).toHaveAccessibleName('Interested');
    await expect(page.locator('fw-card .fw-jump')).toHaveCount(0);
  });

  test('a word that is on the feelings wheel but not the emoji wheel is not found there', async ({ page }) => {
    await open(page, '/emoji/sad/inadequate');
    expect(await wheelId(page)).toBe('emoji');
    await expect(notFound(page)).toBeVisible();
  });

  test('keyboard: the tree reads words; arrows move through cores and into their emoji; Enter opens', async ({ page, isMobile }) => {
    test.skip(Boolean(isMobile), 'keyboard');
    await open(page);
    await emojiButton(page).focus();
    await page.keyboard.press('Enter');
    await idle(page);
    // The toolbar (Share, theme) sits between the switch and the wheel; Safari skips buttons by default.
    const item = page.locator('#a11y-tree [role="treeitem"]:focus');
    for (let i = 0; i < 6 && (await item.count()) === 0; i++) await page.keyboard.press('Tab');
    await expect(item).toHaveCount(1);
    await page.keyboard.press('ArrowDown');
    await idle(page);
    expect(await selectedPath(page)).toMatch(/^(happy|angry|love|sad|bad|scared)$/);
    await expect(page.locator('#a11y-tree [role="treeitem"]:focus')).toHaveAccessibleName(/^(Happy|Angry|Love|Sad|Bad|Scared)/);
    await page.keyboard.press('ArrowRight');
    await idle(page);
    expect(await selectedPath(page)).toMatch(/^[a-z]+\/[a-z-]+$/);
    await page.keyboard.press('Enter');
    await idle(page);
    expect((await state(page)).opened).toBe(true);
    await expect(title(page)).toHaveText(/^\S+ [A-Z][a-z]+$/);
  });
});

test.describe('the emoji wheel on a narrow phone', () => {
  test.use({ viewport: { width: 320, height: 568 } });

  test('the switch fits beside the toolbar at 320 px, every button at least 44 px tall', async ({ page }) => {
    await open(page, '/emoji/happy');
    const sw = (await page.locator('fw-wheel-switch').boundingBox())!;
    const startOver = page.locator('fw-toolbar .fw-start-over');
    await expect(startOver).toBeVisible();
    expect(sw.x + sw.width).toBeLessThanOrEqual((await startOver.boundingBox())!.x);
    for (const b of await page.locator('fw-wheel-switch button').all()) expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  });
});

for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(`axe on the emoji wheel (${colorScheme})`, () => {
    test.describe.configure({ timeout: 60_000 });

    test(`axe: emoji wheel at rest, a core opened, a middle emoji opened (${colorScheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme });
      for (const path of ['/emoji', '/emoji/happy', '/emoji/happy/amazed']) {
        await open(page, path);
        await settled(page);
        expect((await axe(page).analyze()).violations, path).toEqual([]);
      }
    });
  });
}

