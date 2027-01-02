import { readFileSync } from 'node:fs';
import { expect, test } from './test';

// Static pages spec §2: what each address answers, as Cloudflare serves the built files (`wrangler dev`).

const about = (JSON.parse(readFileSync(new URL('../../src/data/locales/en.json', import.meta.url), 'utf8')) as { page: { about: { summary: string } } }).page.about;

const titleOf = (html: string): string | undefined => /<title>([^<]*)<\/title>/.exec(html)?.[1];

test.describe('statuses and titles', () => {
  for (const [path, status, title] of [
    ['/happy/cheerful/playful', 200, 'Playful · Feels on Wheels'],
    ['/body', 200, 'Body sensations · Feels on Wheels'],
    ['/about', 200, 'About Feels on Wheels'],
    ['/angry?fbclid=1', 200, 'Angry · Feels on Wheels'],
    ['/nope', 404, 'Not found · Feels on Wheels'],
    ['/Happy', 404, 'Not found · Feels on Wheels'],
  ] as const) {
    test(`${path} is ${status}, titled "${title}"`, async ({ request }) => {
      const res = await request.get(path);
      expect(res.status()).toBe(status);
      expect(res.headers()['content-type']).toMatch(/^text\/html/);
      expect(titleOf(await res.text())).toBe(title);
    });
  }

  for (const [path, location] of [
    ['/happy/', '/happy'],
    ['/about.html', '/about'],
    ['/nope/', '/nope'],
  ] as const) {
    test(`${path} redirects to ${location} with a 301`, async ({ request }) => {
      const res = await request.get(path, { maxRedirects: 0 });
      expect(res.status()).toBe(301);
      // Cloudflare sends the path alone.
      expect(new URL(res.headers()['location']!, res.url()).pathname).toBe(location);
    });
  }

  test('/404 itself answers 200, and stays out of search', async ({ request }) => {
    const res = await request.get('/404');
    expect(res.status()).toBe(200);
    const html = await res.text();
    expect(titleOf(html)).toBe('Not found · Feels on Wheels');
    expect(html).toContain('<meta name="robots" content="noindex">');
  });
});

test("About's words are only in About's page (static pages spec)", async ({ request }) => {
  const count = async (path: string): Promise<number> => (await (await request.get(path)).text()).split(`<p class="about-summary">${about.summary}</p>`).length - 1;
  expect(await count('/about')).toBe(1);
  for (const path of ['/', '/angry', '/body', '/nope']) expect(await count(path), path).toBe(0);
});

test.describe('with JavaScript off', () => {
  test.use({ javaScriptEnabled: false });

  test('/about shows About, with no wheel and nothing about needing JavaScript', async ({ page }) => {
    await page.goto('/about');
    await expect(page.locator('#about h1')).toBeVisible();
    await expect(page.locator('#about h1')).toHaveText('Feels on Wheels');
    await expect(page.locator('#app')).toHaveCount(0);
    await expect(page.locator('noscript')).toHaveCount(0);
  });

  test('/ shows the noscript line', async ({ page }) => {
    await page.goto('/');
    // Playwright's text locators skip <noscript>, so this finds its paragraph by tag.
    await expect(page.locator('noscript p')).toBeVisible();
    await expect(page.locator('noscript p')).toHaveText(/needs JavaScript to draw the wheel/);
  });
});
