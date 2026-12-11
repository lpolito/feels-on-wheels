# Tagline, page titles, switch links, and the start message beside the wheel: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Name the emoji wheel in the tagline, drop "wheel" from the body wheel's page title, make the wheel switch's options real links, and center the wheel and the start message together with one even 1.5rem space around them.

**Architecture:** Copy changes live in the locale and the README. The switch keeps its custom element and swaps buttons for anchors that handle only plain clicks, as the card already does. For the layout, the camera first learns to work inside a wheel space that can start right of the canvas's left edge (`Viewport.left`, replacing `CameraOpts.insetLeft`), with no visible change; then the stylesheet computes one side margin and `measure()` reads it.

**Tech Stack:** TypeScript, custom elements, CSS container queries, Vitest (happy-dom), Playwright.

**Spec:** `docs/superpowers/specs/2026-12-10-feels-on-wheels-tagline-switch-links-wide-layout-design.md`

## Global Constraints

- US spelling everywhere; Oxford commas in prose.
- No test-only code paths: no hooks, flags, or overrides that change app behavior for tests (`window.__fw` stays read-only inspection).
- The site URL lives only in `site.config.ts`; hrefs are relative, built with `formatRoute`.
- One even space: **1.5rem** between the wheel's drawn edge and the message's box, and the least there is on the outer sides. The switch and toolbar keep their 1rem.
- Keep it simple (Lucas): no new branches in the camera. If a task needs more than its Interfaces block describes, stop and report before adding to it.
- `npm run size` stays within its 60 KB budget.
- Commit messages carry no AI attribution trailer (Lucas's global rule). Work on branch `tagline-switch-links-wide-layout`; never push to `main`.
- Don't add the `screenshots` label or run Chromatic.

## Review Focus

1. **Enter on a focused switch link** switches in place and focus stays on that link, as a button press does today; Space on a link does nothing (links don't take Space, and `routeKey` leaves it to the browser). Pinned in Task 2.
2. **A modified click on any switch link, the current one included,** is left to the browser (not `preventDefault`ed), so Command-click opens a new tab even on the wheel you're on. Pinned in Task 2.
3. **Sideways phones (shorter than 480 px)** keep the side view and get no centering. The one space still applies there: the wheel's space ends 8 px closer to the card (in every sideways view, a ring view's wheel edge, with the opened cell's lift, is then about 1.5rem from the card, as at rest), and without a notch it starts 16 px in from the left. With a notch, the left is the notch, as today. The opened word must still clear the card, the switch, the toolbar, and the notch by 1rem: the existing sweep checks this. Pinned in Tasks 3 and 4.
4. **Resizing the window across the point where the margins hit 1.5rem** moves nothing by more than the resize itself: no jump. Pinned in Task 4.
5. **A larger browser text size** keeps the three spaces equal on a narrow window, since the stylesheet and `measure()` both work in rem. Checked by hand in Task 5 (set the browser's default font size to 20 px).

---

### Task 1: The tagline and the body wheel's page title

**Files:**
- Modify: `src/data/locales/en.json` (`titles.homeDescription`, `page.about.summary`, `wheels.body`)
- Modify: `README.md` (first paragraph)
- Test: `tests/unit/meta.test.ts:15`, `tests/unit/worker.test.ts:109`, `tests/e2e/worker.spec.ts:10`, `tests/e2e/routes.spec.ts:33,155,159,164`, `tests/e2e/about.spec.ts:43`

**Interfaces:** none.

- [ ] **Step 1: Change the expected body title in the tests above** from `'Body sensations wheel · Feels on Wheels'` to `'Body sensations · Feels on Wheels'`.
- [ ] **Step 2: Run** `npx vitest run tests/unit/meta.test.ts tests/unit/worker.test.ts`. Expected: FAIL on the body title.
- [ ] **Step 3: Edit the locale and README.** Exact copy:
  - `wheels.body` gains `"title": "Body sensations"`; `name` stays `"Body sensations wheel"`.
  - `titles.homeDescription`: `A free feelings wheel to find the word for what you feel, starting from a feeling, your body, or an emoji. Fast, accessible, and works offline.`
  - `page.about.summary`: `A free feelings wheel, to help you find the word for what you feel, starting from a feeling, your body, or an emoji.`
  - README first paragraph: `A free feelings wheel, to help you find the word for what you feel. Start from a few core feelings and narrow down, from what you notice in your body, or from an emoji. Open a word to read what it means.`
  - Don't touch `titles.home`, `page.imageAlt`, the emoji wheel's `imageAlt`, or `public/og/`.
- [ ] **Step 4: Run** `npx vitest run`. Expected: PASS (including `content.test.ts`'s 100–160 character check on the home description).
- [ ] **Step 5: Commit** `git add src/data/locales/en.json README.md tests && git commit -m "Tagline names the emoji wheel; the body wheel's page title drops \"wheel\""`

### Task 2: The wheel switch as links

**Files:**
- Modify: `src/ui/wheel-switch.ts`
- Modify: `src/main.ts:80` (pass each wheel's href)
- Modify: `src/styles/app.css:124-170` (`fw-wheel-switch button…` selectors → `fw-wheel-switch a…`; `[aria-pressed="true"]` → `[aria-current="page"]`)
- Test: `tests/unit/wheel-switch.test.ts`; selector updates in `tests/e2e/body.spec.ts:6,24-25,355,562`, `tests/e2e/routes.spec.ts:30,154`, `tests/e2e/emoji.spec.ts:6,170`, `tests/perf/switch.spec.ts:14`

**Interfaces:**
- Consumes: `isPlainClick(c: ClickInfo): boolean` from `src/router.ts`.
- Produces: `FwWheelSwitch.wheels` takes `{ id: string; label: string; name?: string; href: string }[]`. `main.ts` sets `href: formatRoute(table, { kind: 'wheel', wheel: w.id, path: null })`. The `fw-wheel` event and `current` setter are unchanged.

- [ ] **Step 1: Rewrite the unit tests for links.** Replace `buttons(el)` with `links(el)` (`a` elements); every `WHEELS` entry gets an href (`/`, `/body`, `/emoji`). Assertions:
  - `links(el).map((a) => a.getAttribute('href'))` equals `['/', '/body']` (and `['/', '/body', '/emoji']` for three).
  - `aria-current` is `'page'` on the current link and absent (`null`) on the others; no element has `aria-pressed`.
  - `'a plain click on another wheel dispatches fw-wheel and is prevented'`: dispatch `new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 })` on the second link; `got` equals `[{ wheel: 'body' }]` and `event.defaultPrevented` is `true`.
  - `'a plain click on the current wheel is prevented and dispatches nothing'`.
  - `'a modified click is left to the browser'`: for each of `metaKey`, `ctrlKey`, `shiftKey`, `altKey`, and `button: 1`, on both the current and another link, `defaultPrevented` is `false` and `got` stays empty.
  - `'setting current moves aria-current without rebuilding the links'`: same shape as today's aria-pressed test, focus stays on the focused link.
  - Keep the symbol (`fw-switch-symbol`, `aria-label`) and highlight tests, on links.
- [ ] **Step 2: Run** `npx vitest run tests/unit/wheel-switch.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement in `wheel-switch.ts`.** Each option is `<a href>`; its click listener returns early unless `isPlainClick(e)`, then `preventDefault()`s and dispatches `fw-wheel` unless it's the current wheel. `#sync()` sets `aria-current="page"` on the current link and removes it from the others. Keep `role="group"` and its label. Update the file's header comment (spec 2026-12-10). In `app.css`, retarget the switch's rules to `a` and `[aria-current="page"]`, and add what a link needs to look like today's button: `color: inherit; text-decoration: none; display: inline-grid; align-content: center; justify-items: center` (the bold-label trick already uses inline-grid), `border-radius: 999px`, the 44 px minimum height, `cursor: pointer`. The focus ring already covers `a` (`app.css:94`).
- [ ] **Step 4: Pass hrefs from `main.ts:80`.**
- [ ] **Step 5: Run** `npx vitest run`. Expected: PASS.
- [ ] **Step 6: Update the end-to-end selectors** listed above from `fw-wheel-switch button` to `fw-wheel-switch a`, and `aria-pressed` `'true'`/`'false'` to `aria-current` `'page'`/absent (`not.toHaveAttribute('aria-current')`). Add to `tests/e2e/body.spec.ts`, in the switch's describe block:
  - `'Enter on a focused switch link switches in place and keeps focus on it'`: Tab to the Body link, press Enter, expect the URL `/body`, the Body link `aria-current="page"`, and it is `document.activeElement`.
  - `'the switch links point at each wheel at rest'`: from `/happy/satisfied/fulfilled`, the hrefs are `/`, `/body`, `/emoji`.
- [ ] **Step 7: Run** `npm run test:e2e -- tests/e2e/body.spec.ts tests/e2e/routes.spec.ts tests/e2e/emoji.spec.ts` (all five browsers). Expected: PASS. Then check by hand in a browser: Command-click on Body opens `/body` in a new tab; Tab and Enter work; the switch looks exactly as before in light, dark, and forced colors.
- [ ] **Step 8: Commit** `git commit -am "The wheel switch's options are links: a plain click switches in place, any other click is the browser's"`

### Task 3: The camera works inside a wheel space with its own left edge (no visible change)

**Files:**
- Modify: `src/model/geometry.ts` (`Viewport`)
- Modify: `src/camera.ts` (remove `CameraOpts.insetLeft`; shift returned cameras by `vp.left`)
- Modify: `src/controller.ts:343-346`, `src/main.ts:128-141,685-687,738`
- Test: `tests/unit/camera.test.ts:22-75,265-276`; `tests/e2e/viewports.spec.ts:61-63,79-80`

**Interfaces:**
- Produces: `Viewport` gains `left?: number`: the canvas x (CSS px) where the wheel's space starts; absent means 0. `width` becomes the wheel space's own width (from `left` to its right edge); `drawWidth` stays the canvas's width; `radius` stays `min(width, height) / 2 - 8`.
- `CameraOpts.insetLeft` is removed. The notch is folded into `vp.left`.
- Every camera that `camera.ts` returns (`overviewCamera`, `wheelCamera`'s half view, `ringFocusCamera`) computes in the space's own coordinates and adds `vp.left ?? 0` to `cx` once, where it returns. The three `(o.insetLeft ?? 0)` terms (fit width, `keepCore`, `leftClear`) go away.
- `window.__fw.viewport()` keeps returning the whole `vp`, so tests read the space's right edge as `(left ?? 0) + width`.

- [ ] **Step 1: Rewrite the notch tests in `camera.test.ts`** to the new shape: the notched iPhone becomes `{ left: 59, width: 476 - 59, height: 393, radius: 188.5 }` and its expectations stay in canvas coordinates (opened cell starts at ≥ 59 + 16, ends ≤ 476). Replace the `insetLeft: 0` equality test with `'left: 0 is the same as no left'`. Add `'every camera shifts by vp.left and nothing else'`: for `overviewCamera`, and `ringFocusCamera` on every ring with `opts` sideways and `rest: 'whole'`, a viewport `{ left: 200, width: 1000, height: 800, radius: 392 }` gives the same camera as `{ width: 1000, height: 800, radius: 392 }` with `cx` 200 greater.
- [ ] **Step 2: Run** `npx vitest run tests/unit/camera.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** the Interfaces above in `geometry.ts`, `camera.ts`, and `controller.ts` (its "unchanged" check compares `left` in place of `insetLeft`). In `measure()`, today's behavior in the new shape: `left = notch` (the app's `padding-left`), `width = float.left - box.left - CARD_GAP_REM * remPx - left` sideways, `box.width - left` portrait. `main.ts:685-687` compares `vp.left` in place of `opts.insetLeft`.
- [ ] **Step 4: Run** `npx vitest run`. Expected: PASS.
- [ ] **Step 5: Update `viewports.spec.ts`** where it reads `aim = viewport().width`: the aim's right edge is `(left ?? 0) + width`.
- [ ] **Step 6: Run** `npm run test:e2e -- tests/e2e/viewports.spec.ts tests/e2e/wheel.spec.ts`. Expected: PASS with no other test changed. If anything else moved, stop: this task must change nothing on screen.
- [ ] **Step 7: Commit** `git commit -am "The camera works inside the wheel's own space: Viewport.left in place of insetLeft"`

### Task 4: One even space, the wheel and the message centered together

**Files:**
- Modify: `src/styles/app.css:253-266` (the column and `.fw-float`)
- Modify: `src/main.ts:125-141` (`measure()`)
- Test: `tests/e2e/viewports.spec.ts` (new describe block)

**Interfaces:**
- Consumes: `Viewport.left` from Task 3.
- Stylesheet, on `#app`: `--space: 1.5rem`; `--card: min(27rem, calc(var(--column) - 3rem))` (`.fw-float`'s width uses it); `--side: var(--space)`. Inside `@container app (min-height: 480px)`, `--side: max(var(--space), (100cqw - (100cqh - 16px) - var(--space) - var(--card)) / 2)`: half of what's left after the resting wheel (the stage's height less its 8 px inset on each side), the gap, and the box. Under 480 px tall, sideways screens rest on the side view, which has no whole wheel to center, so `--side` stays `--space` (it mirrors `SIDE_BELOW_PX` in `camera.ts`; note that in a comment on both). `.fw-float`'s `right` becomes `max(var(--side), env(safe-area-inset-right))`. Portrait's container query already overrides `.fw-float`'s position, so portrait is untouched.
- `main.ts`: `CARD_GAP_REM` becomes `SPACE_REM = 1.5` (comment: mirrors `--space`), and the 8 px becomes `WHEEL_INSET_PX = 8`, used in `radius` too. Sideways: `margin = box.right - float.right`; `left = max(notch, margin - WHEEL_INSET_PX)`; the space's right edge is `float.left - SPACE_REM * remPx + WHEEL_INSET_PX`. Portrait: `left = notch`, as Task 3. No other branch. Expected visible change beyond the rest view: in sideways ring views (a word opened) the wheel sits 8 px closer to the card, since the space now ends at the wheel's drawn edge plus 8 px; say so in the PR.

- [ ] **Step 1: Write the failing test** in `viewports.spec.ts`, `test.describe('one even space beside the wheel (spec 2026-12-10)')`, Chromium only like the sweep. Helper reads, at `/` at rest: `vp = __fw.viewport()`, `cam = __fw.camera()`, `R = vp.radius * cam.scale`, the wheel's drawn edges `cam.cx ± R`, and the hint's box. For `[1024, 768]` and `[1180, 820]`: left space, gap, and right space are each `24 ± 1`. For `[1440, 900]`, `[1920, 1080]`, and `[2560, 1440]`: gap `24 ± 1`, left and right spaces equal within 1 px and ≥ 23. For `[1920, 1080]` specifically, the left space is `197 ± 2` (the mockup Lucas approved).
- [ ] **Step 2: Add the no-jump test** in the same block: at height 800, for every width from 1200 to 1320 in steps of 4, the hint's x never decreases as the width grows, and the gap stays `24 ± 1`.
- [ ] **Step 3: Add the side-view guard:** at `[844, 390]` and `[932, 430]`, `__fw.viewport().left` is `16 ± 0.5` (no notch in Playwright, so it's the 1.5rem margin less the 8 px inset), the hint's right space is `24 ± 1`, and the camera's scale is still over 1.5 (the side view).
- [ ] **Step 4: Run** `npm run test:e2e -- tests/e2e/viewports.spec.ts --project=chromium`. Expected: the new tests FAIL; the sweep passes.
- [ ] **Step 5: Implement** the stylesheet and `measure()` changes above.
- [ ] **Step 6: Run** `npm run test:e2e -- tests/e2e/viewports.spec.ts tests/e2e/wheel.spec.ts`. Expected: PASS, including the existing sweep's "opened word within the aim area" and "message beside the wheel".
- [ ] **Step 7: Commit** `git commit -am "One even 1.5rem space: the wheel and the start message centered together"`

### Task 5: Check everything, and the docs

**Files:**
- Modify: `docs/ROADMAP.md` (the In progress row → `Shipped 2026-MM-DD`, with the plan link, when the PR merges; until then add the plan link)
- Modify: `docs/superpowers/specs/2026-12-10-feels-on-wheels-tagline-switch-links-wide-layout-changes.md` only if what shipped differs from the spec

- [ ] **Step 1: Run** `npm test`, `npm run test:e2e`, and `npm run size`. Expected: all PASS, size within budget.
- [ ] **Step 2: Check by hand** in a browser (`npm run dev`): at 1024 × 768, 1440 × 900, 1920 × 1080, and 2560 × 1440, the spaces look even at rest; open Happy, then Satisfied, and the opened word sits left of the card with nothing under it; drag the window narrower and wider, nothing jumps; set the browser's default font size to 20 px at 1024 × 768 and the three spaces still match; a phone held sideways (844 × 390) looks as before.
- [ ] **Step 3: Add the plan link to the roadmap's row**, and write the changes file if anything differs from the spec.
- [ ] **Step 4: Commit** `git commit -am "Roadmap: the plan for the tagline, switch links, and even space"`
- [ ] **Step 5: Open the PR** with `gh pr create`. Its "What and why" says how the switch was checked (unit and end-to-end tests, the keyboard in a browser) and that no screen reader or real phone was tried. Then ask Lucas before running `gh repo edit --description "Find the word for what you feel, starting from a feeling, your body, or an emoji. Fast, accessible, and works offline."`.
