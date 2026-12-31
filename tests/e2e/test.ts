import { readFileSync } from 'node:fs';
import { test as base } from '@playwright/test';

export { expect, type Locator, type Page } from '@playwright/test';

const INTER = readFileSync(new URL('../../scripts/fonts/InterVariable.woff2', import.meta.url), 'base64');

/**
 * The end-to-end tests' `test`. Layouts depend on how wide text is, and the app uses the device's own font, so every
 * page here is drawn in Inter: text measures the same on every machine. `test.use({ inter: false })` keeps the
 * device's font. Emoji still come from the machine.
 */
export const test = base.extend<{ inter: boolean }>({
  inter: [true, { option: true }],
  context: async ({ context, inter }, use) => {
    if (inter) {
      await context.addInitScript((font) => {
        document.fonts.add(new FontFace('Inter', Uint8Array.from(atob(font), (c) => c.charCodeAt(0)), { weight: '100 900' }));
        const sheet = new CSSStyleSheet();
        sheet.replaceSync('body { font-family: Inter, sans-serif !important; }');
        document.adoptedStyleSheets.push(sheet);
      }, INTER);
    }
    await use(context);
  },
});
