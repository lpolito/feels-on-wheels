import { expect, test, type Page } from '@playwright/test';
import { axe, exploreLead, hint, idle, open, selectedPath, settled, state, tapPath, title } from './helpers';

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
    await expect(title(page)).toHaveText('🤯 Amazed');
    await expect(page).toHaveTitle('Amazed · Feels on Wheels');
    await expect(page.locator('fw-card nav.fw-crumbs a')).toHaveText('😃Happy');
    await expect(page.locator('fw-card nav.fw-crumbs a')).toHaveAccessibleName('Happy');
    // Amazed has an outer emoji, so its card narrows down to it; Excited has none, so its card has no links.
    await expect(page.locator('fw-card ul.fw-rows a').first()).toHaveText(/^😮Awe/);
    await expect(page.locator('fw-card .fw-jump')).toHaveCount(0);
    await open(page, '/emoji/happy/excited');
    await expect(title(page)).toHaveText('😆 Excited');
    await expect(page.locator('fw-card p.fw-close-to, fw-card ul.fw-rows')).toHaveCount(0);
  });

  test("/emoji/happy/cheerful/amused opens Amused's card, under Happy and Cheerful", async ({ page }) => {
    await open(page, '/emoji/happy/cheerful/amused');
    expect(await selectedPath(page)).toBe('happy/cheerful/amused');
    await expect(title(page)).toHaveText('😂 Amused');
    await expect(page).toHaveTitle('Amused · Feels on Wheels');
    await expect(page.locator('fw-card nav.fw-crumbs a')).toHaveText(['😃Happy', '😄Cheerful']);
    await expect(page.locator('fw-card p.fw-close-to a')).toHaveText(['🤪Playful']);
    await expect(page.locator('fw-card p.fw-close-to a')).toHaveAccessibleName('Playful');
  });

  test('a word that is on the feelings wheel but not the emoji wheel is not found there', async ({ page }) => {
    for (const path of ['/emoji/sad/inadequate', '/emoji/bad/guilty/apologetic', '/emoji/scared/shocked/startled']) {
      await open(page, path);
      expect(await wheelId(page)).toBe('emoji');
      await expect(notFound(page), path).toBeVisible();
    }
  });

  /** The point on the outer ring straight outward from Excited, which has no outer emoji: a gap. */
  const gapBesideExcited = (page: Page) => page.evaluate(() => {
    const rect = document.getElementById('wheel')!.getBoundingClientRect();
    const cam = window.__fw.camera();
    const mid = window.__fw.segmentScreenPoint('happy/excited');
    // The outer ring's middle radius over the middle ring's.
    const k = 0.88 / 0.59;
    const c = { x: rect.left + cam.cx, y: rect.top + cam.cy };
    return { x: c.x + (mid.x - c.x) * k, y: c.y + (mid.y - c.y) * k };
  });
  const onCanvas = (page: Page, p: { x: number; y: number }) => page.evaluate((q) => document.elementFromPoint(q.x, q.y)?.id, p);

  test('at rest, a tap in a gap of the outer ring, outside Excited, does what a tap off the wheel does', async ({ page }) => {
    await open(page, '/emoji');
    await tapPath(page, 'happy/excited');
    expect(await selectedPath(page)).toBe('happy/excited');
    const gap = await gapBesideExcited(page);
    expect(await onCanvas(page, gap)).toBe('wheel');
    await page.mouse.click(gap.x, gap.y);
    await idle(page);
    expect((await state(page)).selected).toBeNull();
  });

  test('with Excited opened, a tap in the gap outside it closes Excited, as a tap off the wheel does', async ({ page, isMobile }) => {
    // On a phone, the outer ring beside an opened middle emoji is past the screen's edge.
    test.skip(Boolean(isMobile), 'off screen on a phone');
    await open(page, '/emoji/happy/excited');
    await settled(page);
    const gap = await gapBesideExcited(page);
    expect(await onCanvas(page, gap)).toBe('wheel');
    await page.mouse.click(gap.x, gap.y);
    await idle(page);
    expect((await state(page)).opened).toBe(false);
    expect(await selectedPath(page)).toBe('happy/excited');
    await expect(title(page)).toHaveText('😆 Excited');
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
    for (let i = 0; i < 6 && (await selectedPath(page)) !== 'happy'; i++) {
      await page.keyboard.press('ArrowDown');
      await idle(page);
    }
    expect(await selectedPath(page)).toBe('happy');
    await page.keyboard.press('ArrowRight');
    await idle(page);
    expect(await selectedPath(page)).toMatch(/^happy\/[a-z-]+$/);
    // Straight outward from Happy is Calm, which has no outer emoji, so ArrowRight stays there; step around the middle
    // ring to a word that has them (Grateful is two away, Cheerful two the other way).
    const at = async (): Promise<string> => (await selectedPath(page)) ?? '';
    for (let i = 0; i < 5 && !/^happy\/[a-z-]+\/[a-z-]+$/.test(await at()); i++) {
      await page.keyboard.press('ArrowRight');
      await idle(page);
      if (/^happy\/[a-z-]+$/.test(await at())) {
        await page.keyboard.press('ArrowDown');
        await idle(page);
      }
    }
    expect(await selectedPath(page)).toMatch(/^happy\/[a-z-]+\/[a-z-]+$/);
    await page.keyboard.press('Enter');
    await idle(page);
    expect((await state(page)).opened).toBe(true);
    await expect(title(page)).toHaveText(/^\S+ [A-Z][a-z ]+$/);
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

    test(`axe: emoji wheel at rest, a core opened, a middle and an outer emoji opened (${colorScheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme });
      for (const path of ['/emoji', '/emoji/happy', '/emoji/happy/amazed', '/emoji/happy/amazed/impressed']) {
        await open(page, path);
        await settled(page);
        expect((await axe(page).analyze()).violations, path).toEqual([]);
      }
    });
  });
}

