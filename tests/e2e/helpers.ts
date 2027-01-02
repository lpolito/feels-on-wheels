import AxeBuilder from '@axe-core/playwright';
import { expect, type Locator, type Page } from './test';

/**
 * axe with WCAG 2.2 AA's target size (2.5.8, 24 px) turned on: axe 4.14 ships that rule off (Lucas, 2026-11-18). It
 * checks the page's controls; the wheel's cells are drawn on the canvas, which axe can't see (the camera tests cover
 * opened cells).
 */
export const axe = (page: Page): AxeBuilder => new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } });

export async function open(page: Page, path = '/'): Promise<void> {
  await page.goto(path);
  await ready(page);
}

/** Waits until the app has started and come to rest: after a page load, or a Back that may have brought the page back as it was. */
export async function ready(page: Page): Promise<void> {
  await page.waitForFunction(() => window.__fw !== undefined);
  await idle(page);
}

export async function idle(page: Page): Promise<void> {
  await page.waitForFunction(() => !window.__fw.moving());
}

/**
 * Resizes the window while the app is open, and waits until the app has drawn at the new size and come to rest. It
 * takes the size in a moment after the window changes, longer on a busy machine, and nothing is moving until then.
 */
export async function resize(page: Page, width: number, height: number): Promise<void> {
  await page.setViewportSize({ width, height });
  await page.waitForFunction(([w, h]) => {
    const stage = document.querySelector('#stage')!.getBoundingClientRect();
    const drawn = window.__fw.viewport();
    return innerWidth === w && innerHeight === h
      && Math.abs(drawn.drawWidth - stage.width) < 1 && Math.abs(drawn.height - stage.height) < 1;
  }, [width, height] as const);
  await idle(page);
}

/** Taps a segment. Waits out the 300ms double-tap window first so consecutive taps stay single taps. */
export async function tapPath(page: Page, path: string): Promise<void> {
  await page.waitForTimeout(320);
  const p = await page.evaluate((x) => window.__fw.segmentScreenPoint(x), path);
  await page.mouse.click(p.x, p.y);
  await idle(page);
}

export const state = (page: Page) => page.evaluate(() => window.__fw.state());
export const selectedPath = (page: Page) => page.evaluate(() => window.__fw.pathOf(window.__fw.state().selected));
export const head = (page: Page) => page.locator('fw-card .fw-card-toggle');
export const title = (page: Page) => page.locator('fw-card .fw-card-title');
export const hint = (page: Page) => page.locator('fw-hint');

/** The start message's instruction up to "explore", worded for this device (touch or mouse and keyboard). */
export const exploreLead = async (page: Page): Promise<string> =>
  (await page.evaluate(() => matchMedia('(pointer: coarse)').matches))
    ? 'Tap, spin, or zoom to explore'
    : 'Click, spin, zoom, or use the arrow keys to explore';

export async function expectTitle(page: Page, text: string): Promise<void> {
  await expect(title(page)).toHaveText(text);
}

/** Waits until no CSS transition is running (the card's unfold, fades), so checks read settled styles. */
export async function settled(page: Page): Promise<void> {
  await page.waitForFunction(() => !document.getAnimations().some((a) => a instanceof CSSTransition));
}

/** The start message's link to About (share spec 2026-11-15 §4). */
export const aboutLink = (page: Page) => page.locator('fw-hint .fw-hint-about-link');
export const backToWheel = (page: Page) => page.locator('#about .about-back a');
export const aboutHeading = (page: Page) => page.locator('#about h1');
/** The element with focus, as a short description ("BODY", "H1", "A.fw-hint-about-link"). */
export const focused = (page: Page) => page.evaluate(() => {
  const el = document.activeElement;
  return el ? `${el.tagName}${el.classList.length ? `.${[...el.classList].join('.')}` : ''}` : 'none';
});

/** The element's computed outline style: 'none' when its focus ring is hidden (keys and focus spec). */
export const ring = (l: Locator) => l.evaluate((e) => getComputedStyle(e).outlineStyle);

/**
 * The focusable, rendered elements in document order with tabIndex >= 0, described like focused(). Tests Tab order
 * without relying on each browser's Tab-to-links setting.
 */
export const tabStops = (page: Page) => page.evaluate(() => {
  const sel = 'a[href], button, input, select, textarea, [tabindex]';
  const found: string[] = [];
  const visit = (root: Document | ShadowRoot | Element) => {
    for (const el of root.querySelectorAll<HTMLElement>(sel)) {
      if (el.tabIndex < 0 || el.closest('[hidden], [inert]') || !el.getClientRects().length) continue;
      if (getComputedStyle(el).visibility === 'hidden') continue;
      found.push(`${el.tagName}${el.classList.length ? `.${[...el.classList].join('.')}` : ''}`);
    }
  };
  visit(document.body);
  return found;
});
