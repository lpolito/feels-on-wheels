# Static Pages and a Plain About Page: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The build writes an HTML file for every address, the Cloudflare Worker goes away, and About becomes an ordinary page with none of the app in it.

**Architecture:** The Worker's page-building code moves into `build/pages.ts`, and the site plugin uses it to write one file per address after Vite has built the home page. Cloudflare serves those files itself, with a `_redirects` file and a `404.html`. About becomes a second Vite page, `about.html`, with its styles and two short scripts inside it. The app drops its About view and asks for `/about` once it has started.

**Tech Stack:** TypeScript, Vite, Cloudflare Workers static assets, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2027-01-01-feels-on-wheels-static-pages-design.md`

## Global Constraints

- Build on `claude/elastic-dijkstra-ab2e7c`, which starts from PR 57's code. Don't change, rebase, or push the branches of PRs 56, 57, and 58, and don't run `gh stack`.
- Push only when Lucas has said so. Open the pull request after PR 58 has merged and this branch is rebased onto `main`. Never push to `main`.
- No AI attribution in commits or the pull request. No `screenshots` label, and no Chromatic run.
- No new wording in the app, no new look for About, no changes to the wheels, and no redrawn `public/og/` images.
- No code in the app or the build that exists only for tests.
- Size limits: app code 30 KB, first load 60 KB, compressed.
- US spelling, Oxford commas. Files in `tests/e2e/` import from `./test`.
- `_redirects` is exactly `/about.html /about 301` and `/*/ /:splat 301`.
- Browsers keep `/about` for `max-age=300`, and `/assets/*` for `max-age=3600`. Each rule starts with `! Cache-Control`.

## Review Focus

- A deploy soon after a visit: the browser may still hold the old `/about`, and the new offline copy must not be made from it. Task 3, Step 1.
- History left by today's app: About refreshed, then Back, must show the wheel, and the wheel refreshed, then Forward, must show About. Without a fix, all three test browsers kept showing About at the wheel's address. Task 2, Steps 1 and 2.
- The app starting at `/about`, which shouldn't happen, must show the wheel, and not reload forever. Task 2, Step 2.
- "Back to the wheel" opened in a new tab must open the wheel there, and leave this tab alone. Task 2, Step 1.
- A shared link with something added (`/angry?fbclid=1`) must still open its page. Task 1, Step 3.

---

### Task 1: The build writes every page, and the Worker goes

About stays as it is today in this task, so each new file can be compared with the Worker's page byte for byte.

**Files:** Create `build/pages.ts`. Modify `build/site-plugin.ts`, `build/site.ts`, `build/sw-plugin.ts`, `wrangler.jsonc`, `package.json`, `playwright.config.ts` (comment), `scripts/check-size.mjs`. Delete `src/worker/`. Tests: `tests/unit/worker.test.ts` becomes `pages.test.ts`, and `tests/e2e/worker.spec.ts` becomes `pages.spec.ts`; modify `site.test.ts`, `sw.test.ts`, `content.test.ts`.

**Interfaces, produces:**
- In `build/pages.ts`:
  - `PageContext = { table: RouteTable; locale: Locale; site: SiteConfig; strings: PageStrings; text: (route: Route) => PageText }`, which is today's `WorkerContext`.
  - `replaceMarked(html, name, replacement): string`, moved as it is, with `build:` in its error instead of `worker:`.
  - `routeHead(route: Route, ctx: PageContext): string`: the head tags `handle()` makes now. It replaces `shellHead` in `site-plugin.ts`, so `/` uses it too.
  - `pageHtml(shell: string, route: Route, ctx: PageContext): string`: the shell with its head, start message, and card replaced, and (until Task 2) `data-route="about"` for About.
  - `sitePages(shell: string, ctx: PageContext): Map<string, string>`: file name to HTML, for every address in `allPaths(table)` but `/`, plus `404.html`. `/happy/cheerful/playful` is `happy/cheerful/playful.html`. `404.html` is the page for `parsePath(table, '/404').route`.
- In `build/site.ts`: `redirectsFile(): string`.

- [ ] **Step 1: Failing unit tests**
  - `pages.test.ts`: move the Worker's tests for titles, descriptions, main addresses, preview images, `noindex`, and "the page's words and links" onto `pageHtml`, and its `replaceMarked` tests as they are. Drop its tests for redirects, methods, headers, and queries: no code of ours answers those now. Add: the file names from `sitePages` are exactly the 450 addresses other than `/`, plus `404.html`; `404.html` says `noindex` even when `indexable` is true, and has neither a card nor a start message.
  - `site.test.ts`: the build writes `_redirects` with the two lines above.
  - `sw.test.ts`: given `angry.html`, `happy/cheerful/playful.html`, `404.html`, and `_redirects`, the offline list and its version don't change.
  - `content.test.ts`: `wrangler.jsonc` has no `main` and no `assets.binding`, `html_handling` is `auto-trailing-slash`, and `not_found_handling` is `404-page`.
- [ ] **Step 2:** `npx vitest run tests/unit/pages.test.ts tests/unit/site.test.ts tests/unit/sw.test.ts tests/unit/content.test.ts` fails on the missing exports and old settings.
- [ ] **Step 3: Failing browser tests,** in `pages.spec.ts`. Keep what `worker.spec.ts` checks, and read `Location` with `new URL(location, res.url())`, since Cloudflare sends only a path. Add:
  - `/angry?fbclid=1` is 200, with Angry's title.
  - `/nope/` is a 301 to `/nope`, which is 404. `/Happy` is 404.
  - `/404` is 200 and says `noindex`.
- [ ] **Step 4:** Write `build/pages.ts`. In the site plugin, emit `_redirects` from `generateBundle`, and write the pages in `writeBundle`, after the `reservedClash` check, from the built `index.html`. In the service worker plugin, skip `_redirects` and every HTML file but `index.html`.
- [ ] **Step 5: Compare with the Worker, before deleting it.** In a throwaway test file that isn't committed, call `handle()` with the built `index.html` as its shell, for all 450 addresses and for `/nope` and `/body/nope`. Each result must equal the built file (`404.html` for the last two). Expected: 452 identical. Delete the test file.
- [ ] **Step 6:** Delete `src/worker/` and its `tsc` call in `npm run build`. Update `wrangler.jsonc` and its comments, and the comment in `playwright.config.ts`. `check-size.mjs` counts `index.html` and every CSS and JS file, and no other HTML.
- [ ] **Step 7:** Run at the same time: `npm test`; `npm run build && npm run size`; `npx playwright test tests/e2e`. All pass, in all five browsers.
- [ ] **Step 8:** Commit: "The build writes a page for every address, and the Worker goes".

### Task 2: About is its own page

**Files:** Create `about.html`, `src/styles/base.css`, `src/styles/about.css`. Modify `index.html`, `vite.config.ts`, `build/site-plugin.ts`, `build/site.ts` (`renderAbout`), `build/pages.ts`, `build/sw-plugin.ts`, `src/main.ts`, `src/styles/app.css`, `src/ui/hint.ts` (comment), `src/state/history.ts` (comment), `src/sw/strategy.ts` (comments). Tests: `tests/e2e/about.spec.ts`, `routes.spec.ts`, `body.spec.ts`, `offline.spec.ts`, `pages.spec.ts`; `tests/unit/pages.test.ts`, `site.test.ts`, `sw.test.ts`, `history.test.ts`.

**Interfaces:**
- Consumes: `routeHead`, `sitePages` (Task 1).
- Produces: `sitePages` leaves out `/about`, since Vite builds that file. The offline list holds `./` and `./about`.

- [ ] **Step 1: Failing browser tests for About.** Rewrite `about.spec.ts`. Delete the tests about focus moving between the views, focus rings on leaving, a word selected behind About, and `data-route`. Keep the ones about links off the site, the sign-off, the chevron, axe, and blocked storage. Add or change:
  - The message's About link opens `/about` with its title, and the page has no `#app`.
  - From `/body`, About, then "Back to the wheel": the address is `/body`, the body wheel shows, and `history.length` hasn't grown. The same with Enter on both links.
  - `/about` opened directly, then "Back to the wheel": `/`, with the wheel. The heading does the same.
  - From the wheel, About, then "Back to the wheel" with `ControlOrMeta` held: a new tab opens at `/`, and the first tab stays on `/about`.
  - Each saved theme sets the page's background and `#theme-color` by the time the page has loaded: `#121114` for dark, and `#fff` or `#ffffff` for light. With none saved, both follow the device, and change when it does.
  - Today's history, refreshed: at `/about`, run `history.replaceState(null, '', '/body')` and `history.pushState(null, '', '/about')`, reload, then go back. The address is `/body`, and the wheel shows.
- [ ] **Step 2: Failing browser tests for the app and the files**
  - `routes.spec.ts`: "no full reloads" keeps its steps but About's. Delete Review Focus 1 and Review Focus 5. "Back from About keeps the wheel it was opened from" and "a word opened by a tap, Start over, About…" stay, without their focus checks. Add: an entry left at `/about` by `history.pushState`, then Back and Forward, loads the About page. Add: with `/about` answered by the home page's HTML (`page.route`), the app shows the wheel at `/`, and the page loads once.
  - `body.spec.ts`, "leaving mid-opening": go to `/emoji` where it goes to `/about`, and rename it "for another wheel".
  - `offline.spec.ts`: About loads offline with no `#app`. Delete "the worker's shell at /about is About before the app runs".
  - `pages.spec.ts`: the first sentence of About's summary is in the HTML of `/about` once, and not in `/`, `/angry`, `/body`, or `/nope`. With JavaScript off, `/about` has no `#app` and no noscript line.
- [ ] **Step 3: Failing unit tests**
  - `pages.test.ts`: `sitePages` has no `about.html`, so 449 pages and `404.html`.
  - `site.test.ts`: About's `<h1>` has no `tabindex`.
  - `sw.test.ts`: `about.html` is saved as `./about`. `navigationResponse` gives a saved `/about` for `https://x/about?ref=a`, and the home page for a word and for `/nope`.
  - `history.test.ts`: the "entry state" test uses `{ fwJump: true }` and a word's address.
- [ ] **Step 4:** Run `npx vitest run` and `npx playwright test tests/e2e/about.spec.ts tests/e2e/pages.spec.ts --project=chromium` at the same time. The new tests fail, and nothing else does.
- [ ] **Step 5: The page.**
  - `base.css` takes what both pages share from `app.css`: the reset, `html` and `body`'s basics, and `.visually-hidden`. `about.css` takes the `#about` rules. `app.css` keeps the rest, with a plain `html, body { overflow: hidden; }`, and loses the view rules and the `#about h1:focus` rule.
  - `about.html` has the same `viewport`, `color-scheme`, `theme-color`, and icon tags as `index.html`, `<!--site:head-->`, and `<!--site:about-->`. Its styles are `<style>` with an `@import` for `tokens.css`, `base.css`, and `about.css`; tried on 2027-01-01, Vite puts all three inside the page, in the build and in dev. It's a second `input` in `vite.config.ts`.
  - A script in its head sets the saved theme, as `index.html`'s does, then sets `#theme-color` from `--bg`, and again when `prefers-color-scheme` changes.
  - A script at the end of its body handles "Back to the wheel": a plain click goes Back when `history.length > 1` and the referrer's origin is this site's. Otherwise the link works as written. It also reloads on `popstate` when the address isn't `/about`.
  - `index.html` loses `<!--site:about-->`, `data-route`, and the `data-route` part of its script, and links `base.css`. The plugin picks the head by page, so `/about.html` gets About's.
- [ ] **Step 6: The app.** Remove `onAbout`, `mountedHidden`, `aboutHeading`, `backLink`, `homeLink`, `IN_APP`, `opener`, `showAbout`, and `remeasure`'s check for a hidden stage, which was only there for About. `applyRoute` takes `Exclude<Route, { kind: 'about' }>`, and its `link` argument becomes the typed path, since `from` was only for About. The click handler leaves About links to the browser. On `popstate` at `/about`, call `location.reload()`. On a first load at `/about`, show the first wheel with `replace`, so the address is `/`.
- [ ] **Step 7:** `npm run build`, then check that `dist/index.html` has one stylesheet link, `dist/assets/` has one CSS file, and `dist/about.html` has no stylesheet link and no module script.
- [ ] **Step 8:** Run at the same time: `npm test`; `npm run size`; `npx playwright test tests/e2e`. All pass. App code is smaller than 26.4 KB.
- [ ] **Step 9:** Commit: "About is its own page, with none of the app in it".

### Task 3: Ask for About early

**Files:** Modify `src/main.ts`, `build/site.ts` (`headersFile`), `src/sw/strategy.ts`, `src/sw/sw.ts`. Tests: `tests/e2e/about.spec.ts`, `pages.spec.ts`, `tests/unit/content.test.ts`, `sw.test.ts`.

**Interfaces, produces:** `precacheResponse(url: string, fetcher: (url: string, init: RequestInit) => Promise<Response>)`, which passes `{ cache: 'no-cache' }`, so the browser checks with the server before using a copy it kept.

- [ ] **Step 1: Failing tests**
  - `sw.test.ts`: `precacheResponse` calls its fetcher with `('https://x/about', { cache: 'no-cache' })`.
  - `content.test.ts`: in `headersFile(site)`, the one rule with `X-Robots-Tag` is the preview rule, and it still never matches the live site. The other rules are exactly `/about` and `/assets/*`, with only the two `Cache-Control` lines each.
  - `pages.spec.ts`: `/about` answers `cache-control: public, max-age=300`, a file in `/assets/` answers `public, max-age=3600`, and `/angry` still answers `public, max-age=0, must-revalidate`.
  - `about.spec.ts`, Chromium only, with `test.use({ serviceWorkers: 'block' })`: open `/`, wait for the `/about` response to finish, then tap the About link. On About, `performance.getEntriesByType('navigation')[0].transferSize` is 0. (Tried on 2027-01-01: 0 in Chromium and Firefox. Safari's engine downloads it again.)
- [ ] **Step 2:** Run those unit files, and `npx playwright test tests/e2e/about.spec.ts tests/e2e/pages.spec.ts --project=chromium`. The new tests fail.
- [ ] **Step 3:** Implement. At the end of `main.ts`'s first load: `fetch('/about')`, read to the end so the browser keeps all of it, with errors ignored.
- [ ] **Step 4:** Run `npm test` and the same two browser files in all five projects at the same time. All pass.
- [ ] **Step 5:** Commit: "Ask for About once the wheel is up, so it's there before you tap".

### Task 4: Docs, and the last checks

**Files:** Modify `AGENTS.md`, `README.md`, `SECURITY.md`, `ACCESSIBILITY.md`, `docs/ROADMAP.md`, and comments in `src/main.ts`, `src/ui/card-model.ts`, `build/site.ts`, `build/site-plugin.ts`, and `src/sw/`. Create the spec's `-changes.md`.

- [ ] **Step 1: Docs**
  - `AGENTS.md`, Shipping changes: the site is only built files, with a page for each address (`build/pages.ts`), and the browser tests run under `wrangler dev` with the same files and rules.
  - `README.md` and `SECURITY.md`: no Worker. Update README's "about 46 KB" from `npm run size`.
  - `ACCESSIBILITY.md`, known limitations: "**Going back from About may start at the top of the wheel's page,** not on the About link, when your browser loads the page again instead of bringing it back as it was."
  - `docs/ROADMAP.md`: both ideas and their table rows go, a Shipped row links the spec, this plan, and the changes file, and links to the removed headings are repointed. The not-found link preview issue says Cloudflare sends `404.html` with a 404, and that answering 200 for some addresses would need a Worker again.
  - `2027-01-01-feels-on-wheels-static-pages-changes.md`: what differs from the spec. Two are known now: offline saves check with the server first, and history left by the old app is handled.
- [ ] **Step 2:** `git grep -nE "\bWorker\b|data-route|About view"` outside `docs/superpowers/` finds only Cloudflare's product name, service workers, and history in the roadmap.
- [ ] **Step 3: Full run,** at the same time: `npm test`; `npm run build && npm run size`; `npx playwright test tests/e2e`. All pass.
- [ ] **Step 4: By hand,** in the built-in browser with the keyboard only: wheel, About, "Back to the wheel", the heading, and a made-up address.
- [ ] **Step 5:** Commit: "Docs: static pages, and About as its own page".
- [ ] **Step 6: Push the branch, if Lucas has said so,** and give him the preview link. Check there: each row of the spec's §2, `X-Robots-Tag: noindex` at both preview addresses, and About and back in Chromium and Safari's engine. A tool like curl gets a bare "Not found" for a made-up address on a preview, so check that row in a browser.
- [ ] **Step 7: After PR 58 merges,** run `git fetch && git rebase --onto origin/main 54b8906`, run Step 3 again, push, and open the pull request. "What and why" says what was checked, and that a screen reader and a real phone weren't.
- [ ] **Step 8: After Lucas merges,** check §2's rows on the live site, and that `/` and `/angry` send no `X-Robots-Tag`. If a word's page fails there, tell Lucas at once: reverting the pull request brings the Worker back.
