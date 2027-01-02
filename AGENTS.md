# Feels on Wheels

## Roadmap

`docs/ROADMAP.md` is the living list of what's shipped, its status, and ideas for later.

- Read it before brainstorming or planning new work.
- Update it in the same change when a spec is approved, a change ships, or Lucas mentions new or later work, so nothing lives only in a chat.
- When an idea ships, delete its entry from Ideas (its subsection and its table row): the Shipped table, with its spec and plan links, is the record. Move anything still open into the idea it belongs to, and repoint links to the removed heading. Delete finished items in Before launching too, rather than marking them done.
- Specs (`docs/superpowers/specs/`) are frozen once approved. Link to them from the roadmap instead of copying the list of shipped changes into each spec.
- When what shipped differs from its spec, write the differences in `<spec name>-changes.md` next to the spec (the spec's file name with `-changes` in place of `-design`), and link it from the roadmap's Shipped row as *changes*, after the spec and plan.

## Wheel content

The rules for what the wheels say live in `src/data/README.md`. They cover `src/data/wheels/*.json`, `src/data/feelings.json`, and the `feelings`, `sensations`, `sensationPhrases`, and `areas` in `src/data/locales/*.json`. `src/data/AGENTS.md` lists the steps to follow when you change any of them, and imports the README so Claude Code loads it whenever a file under `src/data/` is read. When a spec and the README disagree, the README wins.

## Accessibility

- Changes to what people see or do follow the contributor expectations in `ACCESSIBILITY.md`. In the PR's "What and why", say how the change was checked: the tests, the keyboard in a browser, and which hand checks (a screen reader, a real phone) weren't done.
- When a change ships or a known issue is found or fixed, update the known limitations in `ACCESSIBILITY.md` in the same change.

## Shipping changes

`main` is protected: changes reach it only through a pull request, and the `CI` workflow's checks (`checks` and `e2e` in five browsers) must pass to merge. Merging deploys the live site, unless the PR only changes `docs/` or top-level Markdown files: Cloudflare's GitHub integration builds and deploys it (`wrangler.jsonc`, with the build settings in Cloudflare's dashboard) as plain files, with no code of ours running there, and posts a preview link on each PR. The build writes an HTML file for every address (`build/pages.ts`), with its own title, preview tags, and its card's words and links (`build/page-text.ts`), plus `404.html`, `_redirects`, and `_headers`. About (`about.html`) is a page of its own, with none of the app in it. The end-to-end tests run under `wrangler dev`, so they get the same files, redirects, and statuses. Work on a branch, push it, and open a PR; never push to `main`.

## End-to-end tests

Import `test`, `expect` and Playwright's types from `./test` (`tests/e2e/test.ts`) in everything under `tests/e2e/`, never from `@playwright/test`. It draws every page in Inter, so text is as wide on every machine and layout checks pass or fail the same on a Mac and in CI. If a test needs the device's own font, use `test.use({ inter: false })`; if a type is missing, export it from `test.ts`. The performance and screenshot tests don't use it: they run with the device's font.

## Screenshots

`tests/screenshots/` captures every screen on 19 real device sizes for Chromatic (spec: `docs/superpowers/specs/2026-11-18-feels-on-wheels-screenshots-design.md`). To see how a change looks across phones, tablets and computers, use it rather than taking screenshots by hand: run `npm run screenshots && npm run screenshots:check`, then `npx chromatic --playwright` with `CHROMATIC_PROJECT_TOKEN` set (ask Lucas for it; never write it into the repo), and read the build in Chromatic. On a PR, the `screenshots` label does the same in CI, and merging a labeled PR runs it once more on main, which is what later PRs compare against. Each run is 177 of the free plan's 5,000 snapshots a month, so a labeled PR costs at least 354; run it when the look matters, not on every push. Any other Playwright run clears `test-results/`, so capture right before uploading.

## Sources and credits

`docs/reference/` has a note for every outside source the project draws on (wheels, word lists, research), plus the full Credits list.

- When a spec, the roadmap or the content uses a new source, add a note there, add it to the Credits list in `docs/reference/README.md`, and credit it in the Credits section of the root `README.md`.
- The app's About page (`page.about` in `src/data/locales/en.json`) stays brief: it names only the main sources and links to the README's Credits for the rest.
- Never name a source without linking its note.
- Never transcribe a source's word list or layout into the repo, not even in notes. Quote a few words as examples at most.

## Site URL

`site.config.ts` is the only place the public URL lives. Never hard-code it elsewhere; the build fills canonical URLs, preview tags, robots.txt and the sitemap from it. It also holds the preview links' host, which the build turns into Cloudflare's `_headers` rule that keeps them out of search. A rule there that matched the live site would hide all of it.

## Icons

The app's icon (`public/icons/`) and the link icon for lucaspolito.dev (`docs/website-icon/`) are drawn from the feelings wheel by `scripts/make-icons.mjs`: a wedge for each core feeling, in the wheel's order and colors. When the cores, their order, or their colors change, run `node scripts/make-icons.mjs` and commit `public/icons/` and `docs/website-icon/` in the same change. Don't edit the icons by hand.

## Social preview images

`public/og/` holds a link-preview image for each core feeling and body area, drawn by `scripts/make-og-image.mjs` from the app's own wheels, layout and colors: the wheel's shapes and colors with no words on them, beside the app's name and tagline. The emoji wheel's images also show its emoji, one in each of its cells, drawn with Noto Color Emoji (`scripts/fonts/`) so they can be published ([emoji previews spec](docs/superpowers/specs/2026-12-10-feels-on-wheels-emoji-previews-design.md)). Labels and the words in the locale files (other than the name and tagline) don't appear in them, so changing those never needs a redraw. When a wheel file, an emoji (`emoji` in `src/data/feelings.json`), the color tokens (`src/styles/tokens.css`), the color code (`src/render/colors.ts`), the layout code (`src/model/layout.ts`), the app's name or the tagline (`page.tagline` in `src/data/locales/en.json`) changes, run `node scripts/make-og-image.mjs` and commit `public/og/` in the same change. The images' alt text (`page.imageAlt` in `src/data/locales/en.json`, and the emoji wheel's own `imageAlt` in `wheels.emoji`) quotes the app's name and the tagline, so change it with them.

## Spelling

Use US spelling everywhere: app text, docs, code and comments (color, license, center, gray, behavior, toward). Approved specs and plans stay as written.
