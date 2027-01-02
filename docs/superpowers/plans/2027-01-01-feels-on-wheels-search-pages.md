# Search Pages Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every page's HTML carries its own words and links, each feeling names one main address, and preview links stay out of search, with indexing still off.

**Architecture:** One pure builder turns a route into the HTML of its card or start message, from the same card model the app uses. The Worker puts it into every page, and the build puts it into `/`. CSS hides it while JavaScript is on, and the app's own elements replace it when they start.

**Tech Stack:** TypeScript, Vite, a Cloudflare Worker, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2027-01-01-feels-on-wheels-search-pages-design.md`

## Global Constraints

- Branch `claude/search-pages-c66483`. Push it, but open no PR, run no `gh stack` commands, and don't rebase onto the VoiceOver branch. No AI attribution in commits or the PR text.
- `indexable` stays `false` in `site.config.ts`.
- Don't touch `src/a11y/`, `ACCESSIBILITY.md`, the tree's styles in `src/styles/app.css`, or the VoiceOver known issue in `docs/ROADMAP.md`.
- No new wording on the pages, no code that exists only for tests, and no redrawn `public/og/` images.
- Left alone: About's hidden text in every page, and static pages (both on the roadmap).
- Home title: `Feels on Wheels: a feelings wheel to find the word for what you feel`. Every other title stays.
- Body wheel description: `Start from what you notice in your body, like a racing heart or a lump in your throat, to find the word for what you feel.`
- Size limits: app code 30 KB, first load 60 KB, compressed.
- US spelling, Oxford commas. Files in `tests/e2e/` import from `./test`.

## Review Focus

- A slow connection: the HTML's text must never show before the app starts. Task 4, Step 7.
- A repeat visit straight to a word gets the saved home page, whose start text must not show or stay. Task 4, Step 7.
- Labels with special characters ("Warm / full chest", "The urge to…") are escaped and still match the card. Task 4, Step 1.
- A shared link with a query (`/emoji/angry?fbclid=1`) still names `/angry`, with no query. Task 1, Step 1.
- The preview rule matching the live site would hide all of it from search. Task 5, Step 1.

---

### Task 1: One main address per feeling

**Files:** Modify `src/state/url.ts`, `build/site.ts`, `build/site-plugin.ts`, `src/worker/handler.ts`. Test `tests/unit/url.test.ts`, `site.test.ts`, `worker.test.ts`.

**Interfaces, produces:**
- `mainRoute(table: RouteTable, route: RealRoute): RealRoute`, where `RealRoute = Exclude<Route, { kind: 'notFound' }>`. A feeling on any wheel gives its first place on the first wheel; anything else gives itself.
- `mainPaths(table: RouteTable): string[]`: `allPaths` in order, keeping only addresses that are their own main address.
- `HeadMeta.canonical: string`: the main address without its leading `/`. `HeadMeta.path` stays the page's own, and feeds only `og:url`.

- [ ] **Step 1: Failing tests**
  - `url.test.ts`: `/emoji/angry` and `/body/chest/racing-heart/angry` → `/angry`; `/sad/hurt/betrayed` → `/angry/resentful/betrayed`; `/bad/numb/empty` → `/sad/grief/empty`; `/bad/physically-disgusted`, `/body/chest`, `/body/chest/tight-chest`, `/emoji`, and `/about` → themselves. For every feeling, `mainRoute` agrees with `homes(buildLayout(wheel))`. `mainPaths(table)` has 222 entries, all unique.
  - `site.test.ts`: with `path: 'emoji/angry', canonical: 'angry'`, the canonical link ends in `/angry` and `og:url` in `/emoji/angry`. The sitemap test uses `mainPaths`.
  - `worker.test.ts`: `/emoji/angry?fbclid=1` has canonical `${site.url}angry`, `og:url` `${site.url}emoji/angry`, and its own `og:image` (`og/emoji-angry.png`).
- [ ] **Step 2:** `npx vitest run tests/unit/url.test.ts tests/unit/site.test.ts tests/unit/worker.test.ts` fails on the missing exports.
- [ ] **Step 3:** Implement. The sitemap in `site-plugin.ts` uses `mainPaths`. Not found keeps `''` for both.
- [ ] **Step 4:** The same command passes.
- [ ] **Step 5:** Commit: "Each feeling names one main address, and the sitemap lists only those".

### Task 2: The home title, the tagline, and descriptions

**Files:** Modify `src/data/locales/en.json`, `src/data/types.ts` (the `Titles` comment), `src/meta.ts`, `scripts/make-og-image.mjs`. Test `tests/unit/meta.test.ts`, `content.test.ts`, `worker.test.ts`, `tests/e2e/about.spec.ts`, `routes.spec.ts`.

**Interfaces, produces:** `page.tagline` in `en.json`: `Find the word for what you feel`. `titles.sensationDescription`: `{sensation} can come with feelings like {feelings}.`

- [ ] **Step 1: Failing tests**
  - `meta.test.ts`: `/` has the new title. `/body/chest/racing-heart` keeps the title `Racing heart · Feels on Wheels` and has the description `A racing heart can come with feelings like angry, attracted, scared, or excited.` `/body/hands/sweaty-palms`: `Sweaty palms can come with feelings like nervous or excited.` `/body/urges/give-up`: `The urge to give up can come with feelings like hopeless, inadequate, or helpless.`
  - `content.test.ts`: the new home title and body description. The two alt text tests read `en.page.tagline`. No two main addresses share a description.
  - The end-to-end tests that quote the old home title quote the new one.
- [ ] **Step 2:** `npx vitest run tests/unit/meta.test.ts tests/unit/content.test.ts` fails on the old text.
- [ ] **Step 3:** Implement. The description uses the card's phrase (`sensationPhrases`), the labels of the sensation's feelings in wheel order, in lowercase, joined by `Intl.ListFormat(locale.meta.lang, { type: 'disjunction' })`. The image script reads `page.tagline`.
- [ ] **Step 4:** The unit tests pass. Run `node scripts/make-og-image.mjs`, and `git status public/og` shows no change.
- [ ] **Step 5:** Commit: "The home title says feelings wheel, and a sensation's description names its feelings".

### Task 3: A card model the Worker can use

**Files:** Create `src/ui/card-model.ts`. Modify `src/ui/card.ts`, `src/main.ts`, `src/i18n.ts`, `src/boot.ts`. Test `tests/unit/card.test.ts` (imports only).

**Interfaces, produces:** `card-model.ts` exports `Row`, `Section`, `CardModel`, `JumpContext`, and `cardModel(layout, feelings, state, jump?)`, unchanged. `setLocale` no longer touches the page: `boot.ts` sets `<html>`'s `lang` and `dir`.

- [ ] **Step 1:** Move the code, and point the imports at the new file. No behavior changes, so the existing tests are the check.
- [ ] **Step 2:** `npx tsc --noEmit && npx vitest run tests/unit/card.test.ts tests/unit/data.test.ts tests/unit/a11y.test.ts` passes.
- [ ] **Step 3:** Commit: "Move the card's model out of its element, so the Worker can use it".

### Task 4: The words and links in the HTML

**Files:** Create `build/page-text.ts`, `tests/unit/page-text.test.ts`, `tests/e2e/search-pages.spec.ts`. Modify `index.html`, `build/site-plugin.ts`, `src/worker/handler.ts`, `src/worker/worker.ts`, `src/styles/app.css`, `tests/unit/worker.test.ts`.

**Interfaces:**
- Consumes: `cardModel` (Task 3), `stateFor`, `formatRoute`.
- Produces: `createPageText(data: { wheels: Wheel[]; feelings: FeelingsDict; locale: Locale }, table: RouteTable): (route: Route) => PageText`, where `PageText = { start: string; card: string }`. Each string is one element with its markers: `<!--start--><fw-hint>…</fw-hint><!--/start-->` and `<!--card--><fw-card data-open>…</fw-card><!--/card-->`. The unused one is empty with `hidden`; for About and not found, both are.
- `replaceMarked(html: string, name: string, replacement: string): string` in `handler.ts`, which `replaceHead` becomes a use of. `WorkerContext` gains `text: (route: Route) => PageText`.

What each holds, with the app's own classes so it's styled when JavaScript is off:
- **Card:** the breadcrumb links, the name in an `<h1>`, then the model's sections in order. No buttons, dot, or `›` arrows. An emoji is `aria-hidden`, as on the card.
- **Start message:** the wheel's question in an `<h1>`, its description (`homeDescription` or `wheelDescriptions`), links to its center words, then links to the other wheels (by `name`) and About (`ui.about`).

- [ ] **Step 1: Failing unit tests,** `page-text.test.ts` (happy-dom)
  - For every address that names a word, the HTML's heading, paragraphs, list items, and links (text and `href`) equal those of a real `<fw-card>` given the same model, with `›` removed from the card's.
  - `/` links to the six cores, `/body`, `/emoji`, and `/about`. `/body` links to its eight areas.
  - Following only these links from `/` reaches every one of `mainPaths(table)`.
  - `/about` and `/nope` have both elements empty and `hidden`.
- [ ] **Step 2: Failing Worker tests:** `/angry` has its definition once, in `<fw-card data-open>`, and an empty `<fw-hint hidden>`. `/nope` has neither text. A shell with a marker missing throws.
- [ ] **Step 3:** `npx vitest run tests/unit/page-text.test.ts tests/unit/worker.test.ts` fails on the missing module.
- [ ] **Step 4:** Implement. `index.html` gets `<!--site:start-->` and `<!--site:card-->` in place of the two elements, filled by `site-plugin.ts` for `/`. All text goes through `escapeHtml`.
- [ ] **Step 5:** Add the hiding rule to `app.css`, outside the tree's styles: `@media (scripting: enabled) { fw-hint:not(:defined), fw-card:not(:defined) { display: none; } }`.
- [ ] **Step 6:** The unit tests pass, and so do `npm run build && npm run size`.
- [ ] **Step 7: End-to-end tests,** `search-pages.spec.ts`
  - JavaScript off: `/angry` shows its heading, definition, and a link to `/angry/resentful`; `/` shows links to the six cores; `/nope` shows neither.
  - JavaScript on, with the app's script held back: on `/` and `/angry`, `fw-hint` and `fw-card` are hidden. Once it's let go, `/angry` has one `fw-card`, one visible `<h1>`, and one copy of the definition.
  - After a first visit, offline: `/angry` opens with its card, and `fw-hint` is hidden and empty.
- [ ] **Step 8:** `npx playwright test tests/e2e/search-pages.spec.ts` passes in all five projects.
- [ ] **Step 9:** Commit: "Each page's HTML carries its card's words and links".

### Task 5: Preview links stay out of search

**Files:** Modify `site.config.ts`, `build/site.ts`, `build/site-plugin.ts`, `build/sw-plugin.ts`. Test `tests/unit/site.test.ts`, `content.test.ts`, `sw.test.ts`, `worker.test.ts`.

**Interfaces, produces:** `SiteConfig.previewHost: string` (`dev.feelsonwheels.app`). `headersFile(site: SiteConfig): string`, which gives `https://:preview.dev.feelsonwheels.app/*`, then `  X-Robots-Tag: noindex`.

- [ ] **Step 1: Failing tests**
  - `content.test.ts`, with the real config and Cloudflare's matching rules (`:name` is one part of a host, `*` is anything): every rule in `headersFile(site)` is a full `https://` address; the rule matches `/`, `/angry`, and `/nope` on `2676ea1b.dev.feelsonwheels.app`; and no rule matches them on `feelsonwheels.app` or `www.feelsonwheels.app`.
  - `sw.test.ts`: `_headers` is left out of the offline save list.
  - `worker.test.ts`: when the home page comes with `x-robots-tag: noindex`, so do a word's page and a 404; when it doesn't, neither does.
- [ ] **Step 2:** `npx vitest run tests/unit` fails on `headersFile` and the save list. The Worker test passes already, and is there to keep it that way.
- [ ] **Step 3:** Implement. The build writes `_headers`.
- [ ] **Step 4:** `npx vitest run tests/unit` passes. Run the build under `wrangler dev --host` as a preview address and as the live one: only the first has the header, on `/`, `/angry`, and `/nope`.
- [ ] **Step 5:** Commit: "Preview links on dev.feelsonwheels.app tell search engines to skip them".

### Task 6: Docs, checks, and hand-over

**Files:** Modify `docs/ROADMAP.md`, `AGENTS.md`, and `docs/superpowers/specs/2027-01-01-feels-on-wheels-search-pages-changes.md` if anything differs from the spec.

- [ ] **Step 1:** Roadmap: add the Shipped row, with the spec and this plan. In "Before launching", delete the draft body description, "Check how search engines see every address", and the question about preview links. Keep the rest.
- [ ] **Step 2:** `AGENTS.md`: the preview host lives in `site.config.ts` and the build writes `_headers` from it; the tagline is `page.tagline`.
- [ ] **Step 3:** By hand in a browser: the keyboard on `/` and `/angry`, a slow connection, and both pages with JavaScript off, at phone and computer sizes.
- [ ] **Step 4:** `npm test`, `npm run build && npm run size`, and `npx playwright test tests/e2e` in all five projects. Report any failure with its output.
- [ ] **Step 5:** One fresh review of the whole branch, and fix what it finds.
- [ ] **Step 6:** Push the branch. Report its name, a suggested PR title, and a description with "What and why".
