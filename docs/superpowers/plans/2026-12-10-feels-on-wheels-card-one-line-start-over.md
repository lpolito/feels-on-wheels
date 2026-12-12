# One-line card titles and links, and Start over on not found: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Card titles and "Narrow it down" links never wrap (they end in "…", the links keep their "›"), and Start over shows on the not-found page.

**Architecture:** The title is CSS only. Each row link gets its word and its arrow as separate flex items, so only the word shrinks. Start over is the toolbar's existing button, shown while not found too; its `clear` already changes the state object, so `onState` already ends not found and replaces the address.

**Tech Stack:** TypeScript, custom elements, CSS container queries, Vitest (happy-dom), Playwright.

**Spec:** `docs/superpowers/specs/2026-12-10-feels-on-wheels-card-one-line-start-over-design.md`

## Global Constraints

- Two columns of links stay on every screen; the card's width, height cap, the title's size (1.35rem), and Share's place don't change.
- Accessible names don't change: a row link's text stays `<word> ›`, the title's stays the word.
- US spelling; no test-only code paths in the app.
- Don't add the `screenshots` label or run Chromatic.

## Review Focus

- **The emoji in a cut title or link is clipped top or bottom** by `overflow: hidden` (the title's line-height is 1.2). Expect the whole emoji drawn. Task 1 and Task 2 check the emoji's box sits inside its clipping box.
- **The focus ring or hover background of a row link is clipped** by the new `overflow: hidden`. Put the overflow on the word's element only, never on the link. Task 2's test checks the link's own `overflow` is `visible`.
- **Escape on a focused Start over on not found.** Today Escape there closes, then clears. On not found nothing is selected; expect Escape to act as Start over's own clear would or to do nothing, never to throw or leave not found half-ended. Task 3 pins it.
- **Start over on not found, then Back.** Expect Back to go to the page before the mistyped address, never to the mistyped address. Task 3 pins it.
- **A not-found address under the emoji wheel** (`/emoji/nope`). Expect `/emoji`, not `/`. Task 3 pins it.

---

### Task 1: Card titles on one line

**Files:**
- Modify: `src/styles/app.css` (`.fw-card-title`, about line 423)
- Test: `tests/e2e/viewports.spec.ts`

**Interfaces:** none.

- [ ] **Step 1: Write the failing test** in a new `test.describe('one-line card: titles and links', …)` in `tests/e2e/viewports.spec.ts`, skipped on mobile projects (`test.beforeEach(({ isMobile }) => test.skip(Boolean(isMobile), 'sets its own viewport'))`), at `{ width: 852, height: 393 }`:

  `test('a long title stays on one line and ends in an ellipsis')`: `open(page, '/body/shoulders/weight-on-shoulders')`; on `title(page)` assert: its height `< 1.5 × parseFloat(lineHeight)`; `scrollWidth > clientWidth`; computed `textOverflow === 'ellipsis'` and `whiteSpace === 'nowrap'`; `toHaveText('Weight on shoulders')`. Then `open(page, '/emoji/bad/numb/disconnected')`: the same one-line check, and the `.fw-card-emoji` inside the title has its top ≥ the title's top − 1 and bottom ≤ the title's bottom + 1.

- [ ] **Step 2: Run it and see it fail**

  Run: `npx playwright test tests/e2e/viewports.spec.ts -g "long title" --project=chromium`
  Expected: FAIL on the height (two lines).

- [ ] **Step 3: Add to `.fw-card-title`:** `min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;` keeping `flex: 1; padding-inline-end: 2.75rem`. Update the comment above it to cite the spec. If the emoji check fails, give the title enough `padding-block` (and the same negative `margin-block`) to clear the emoji, not a new line-height.

- [ ] **Step 4: Run it and see it pass** (same command). Then `npm test` and `npx playwright test tests/e2e --project=chromium`: all pass.

- [ ] **Step 5: Commit** `git commit -m "Card titles stay on one line, ending in … when too long"`

### Task 2: "Narrow it down" links on one line, the arrow kept

**Files:**
- Modify: `src/ui/card.ts` (`#link`, about line 213)
- Modify: `src/styles/app.css` (`.fw-rows`, `.fw-rows .fw-link`, about line 538)
- Test: `tests/unit/card.test.ts`, `tests/e2e/viewports.spec.ts`

**Interfaces:**
- Produces: in a link built with a non-empty `trailing`, the word in `<span class="fw-link-label">` and the trailing text in `<span class="fw-link-arrow">` (so the arrow span holds `" ›"`); an emoji span, if any, stays first. Links with no `trailing` (crumbs, Close to) are built as today.

- [ ] **Step 1: Write the failing unit test** in `tests/unit/card.test.ts`, `test('a Narrow it down link has its word and its arrow as separate pieces')`: mount a card on an opened core (as the share tests do) and for its first `.fw-rows .fw-link` assert `.fw-link-label` text is the row's label, `.fw-link-arrow` text is `' ›'`, and the link's `textContent` is `` `${label} ›` ``. On an emoji-wheel opened word, the link's children are, in order, `.fw-card-emoji`, `.fw-link-label`, `.fw-link-arrow`. A crumb link has no `.fw-link-label`.

- [ ] **Step 2: Write the failing e2e tests** in the Task 1 describe block:
  - `test('long links stay on one line, ending in an ellipsis and their arrow')` at 852 × 393, `open(page, '/body/shoulders')`: every `.fw-rows .fw-link` has height ≤ 45; the "Weight on shoulders" link's `.fw-link-label` has `scrollWidth > clientWidth`; its `.fw-link-arrow` right edge ≤ the link's right edge and its width > 0; the link's computed `overflow` is `visible`; the link `toHaveText('Weight on shoulders ›')`.
  - `test('on a narrow portrait phone the links stay on one line')`: `page.setViewportSize({ width: 375, height: 812 })`, `open(page, '/body/shoulders')`, every `.fw-rows .fw-link` height ≤ 45.

- [ ] **Step 3: Run them and see them fail**

  Run: `npx vitest run tests/unit/card.test.ts` and `npx playwright test tests/e2e/viewports.spec.ts -g "links" --project=chromium`
  Expected: FAIL (no `.fw-link-label`; links two lines tall).

- [ ] **Step 4: Build the pieces in `#link(r: Row, trailing = '')`.** With `trailing`, pass no text to `#anchor` and append the two spans; without it, unchanged.

- [ ] **Step 5: CSS.** `.fw-rows { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }`; `.fw-rows .fw-link-label { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }`; `.fw-rows .fw-link-arrow, .fw-rows .fw-card-emoji { flex: none; }`. The link stays `display: flex`, 44 px tall, with its border and hover as today.

- [ ] **Step 6: Run both and see them pass**, then `npm test` and `npx playwright test tests/e2e --project=chromium`: all pass (tests that read a row link's text still see `<word> ›`).

- [ ] **Step 7: Commit** `git commit -m "Narrow it down links stay on one line: the word ends in …, the arrow stays"`

### Task 3: Start over on not found

**Files:**
- Modify: `src/main.ts` (`renderUi`, about line 366)
- Modify: `src/ui/toolbar.ts` (the `selected` setter's and the class's doc comments)
- Test: `tests/e2e/routes.spec.ts`

**Interfaces:**
- Consumes: `notFound` (module variable in `main.ts`), `FwToolbar.selected`.

- [ ] **Step 1: Write the failing tests** in `tests/e2e/routes.spec.ts`, using its `notFound` and `hintTitle` helpers:
  - For each of `['/happy/plaful', '/', 'How are you feeling?']`, `['/body/chest/tight-chst', '/body', 'What do you notice in your body?']`, `['/emoji/nope', '/emoji', "What's your emoji right now?"]`: `test(\`Start over on not found at ${from} goes to ${to}\`)`: `open(page, '/about')`, then `open(page, from)`; `fw-toolbar .fw-start-over` is visible and `fw-toolbar .fw-share` is hidden; note `history.length`; click Start over; `idle`; pathname is `to`; `history.length` unchanged; `notFound(page)` count 0; `hintTitle` has the third value; Start over is hidden; `[role="treeitem"][tabindex="0"]` is focused. Then `page.goBack()`: pathname is `/about`.
  - `test('Escape on a focused Start over on not found leaves the page whole')`: `open(page, '/happy/plaful')`, focus Start over, press Escape, `idle`; no page errors, and either not found is still shown with the address unchanged or the page is as after Start over (pathname `/`, no not-found message). Record which in the test name once seen.

- [ ] **Step 2: Run them and see them fail**

  Run: `npx playwright test tests/e2e/routes.spec.ts -g "Start over on not found|Escape on a focused Start over on not found" --project=chromium`
  Expected: FAIL: Start over hidden.

- [ ] **Step 3: In `renderUi`, set `toolbar.selected = s.selected !== null || notFound !== null`.** Update the setter's comment ("A word is selected, or the page is not found: Start over shows") and the class comment. `onState` already sets `notFound = null` before `renderUi`, replaces the address, and the button's `fw-focus-lost` moves focus.

- [ ] **Step 4: Run them and see them pass** (same command), then `npm test` and `npx playwright test tests/e2e --project=chromium`: all pass. The existing axe test on not found must still pass with the button showing.

- [ ] **Step 5: Commit** `git commit -m "Start over shows on not found and goes to the wheel's base address"`

### Task 4: Docs

**Files:**
- Modify: `docs/ROADMAP.md`, `ACCESSIBILITY.md`
- Create (only if what shipped differs from the spec): `docs/superpowers/specs/2026-12-10-feels-on-wheels-card-one-line-start-over-changes.md`

- [ ] **Step 1: Roadmap.** Add a Shipped row: "One-line card titles and links, ending in … when too long, and Start over on not found", `Shipped <date>`, with spec and plan links (and *changes* if written). Delete the two known issues ("The card's "Narrow it down" links wrap…", "The card's title wraps…"). Delete the Start over on not found subsection and table row, and repoint links to `#start-over-on-not-found` (the URLs group intro) at the Shipped row or drop them.
- [ ] **Step 2: ACCESSIBILITY.md**, known limitations: "On small screens, a long word on the card can end in "…". The wheel shows it in full beside the card, and screen readers read it in full."
- [ ] **Step 3: Verify** `npm run build` passes and `grep -n "start-over-on-not-found" docs/ROADMAP.md` finds nothing.
- [ ] **Step 4: Commit** `git commit -m "Roadmap and accessibility: one-line card and Start over on not found shipped"`
