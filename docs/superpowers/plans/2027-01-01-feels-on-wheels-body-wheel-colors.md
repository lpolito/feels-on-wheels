# The Body Wheel's Colors Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give the body wheel the Garden palette, with near-black words on places and sensations, and a card dot that shows on it.

**Architecture:** New values for the eight place tokens. `buildFillTable` treats a place's hue differently from a feeling's: near-black words, no darkening to fit white ones, and dimming toward the page. It knows a place by its hue's name, from one exported set that a test ties to the body wheel's data. The card marks a place's dot with an attribute, and CSS does the rest.

**Tech Stack:** TypeScript, CSS, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2027-01-01-feels-on-wheels-body-wheel-colors-design.md`

## Global Constraints

- Branch `body-wheel-colors`; never push to `main`. No AI attribution in commits or the PR.
- As little code as the palette needs. Feelings' colors, words, dimming, and pulses don't change, nor do the card's hover colors or the wheel's lines.
- Words on lit places and sensations: `#1c1b1f`. Dimmed: `#7c7a81` in light mode, `#d9d9db` in dark mode; with more contrast, `#1c1b1f` and `#ffffff`.
- Dimmed fills: 60% of the way to `--bg` in light mode, 72% in dark mode.
- `RING_SHIFT` stays as it is.
- The pulse (`fw-halo`) keeps its size, its 2 s beat, and its easing.
- US spelling; Oxford commas.

## Review Focus

- **A place added to the body wheel but not to the set** would get white words on a pale color. Task 1 tests the set against the data.
- **Happy in dark mode** is nearly as light as a place, but is a feeling: white words. Task 1's test covers every feeling by name.
- **A feeling opened on the body wheel** has a feeling's dot, not a place's. Task 2 tests it.
- **Forced colors:** the card has no `--ink`, so a place's pulse falls back to the dot's own color rather than to nothing. Task 2, Step 5.
- **Changing the theme with the card open:** the dot, its edge, and its pulse all follow. Task 2, Step 5.

---

### Task 1: The palette, words, and dimming

**Files:**
- Modify: `src/styles/tokens.css` (the eight place tokens in all three blocks, and their comments)
- Modify: `src/render/colors.ts`
- Test: `tests/unit/colors.test.ts`

**Interfaces:**
- Produces: `export const PLACE_HUES: ReadonlySet<string>` in `src/render/colors.ts`: head, throat, shoulders, hands, chest, stomach, whole-body, urges. `buildFillTable`'s signature doesn't change.

- [ ] **Step 1: Write the failing tests** in `tests/unit/colors.test.ts`

  - `PLACE_HUES` equals the set of `hue`s on `src/data/wheels/body.json`'s top-level children.
  - Replace "area hues are distinct": for each theme, ring 0 and 1, every place's lit fill is ≥ 0.055 OKLab from every feeling's lit fill at every ring, and ≥ 0.04 from the next place's around the wheel (in the data's order, wrapping).
  - Delete "every area core-ring fill is ≥ 0.055 …" (folded into the test above) and "area tokens are the v2 values at 1.2x chroma".
  - "every hue × ring" becomes: the lit label is `#1c1b1f` for a place and `#ffffff` for a feeling; lit ≥ 4.5, faded ≥ 3.
  - "moreContrast" becomes: the faded label is `#1c1b1f` for a place in light mode, else `#ffffff`; ≥ 4.5.
  - New, "a sensation is drawn in the color Lucas picked": ring 1 lit fills are `#f2dfb8` (chest) and `#cce3e9` (head) in light mode, `#d5c29a` and `#abc7ce` in dark mode.
  - New, "a dimmed place fades toward the page": its faded fill is `mix(lit, bg, 0.6)` in light mode and `mix(lit, bg, 0.72)` in dark mode, and its faded label is `#7c7a81` and `#d9d9db`.

- [ ] **Step 2: Run them to see them fail**

  Run: `npx vitest run tests/unit/colors.test.ts`. Expected: FAIL, `PLACE_HUES` is undefined and places still have white words.

- [ ] **Step 3: Set the tokens** in `src/styles/tokens.css`, from the spec's table, in the light, system-dark, and manual-dark blocks. One comment replaces the v2, v2.1, and Urges ones: the spec, and that the values are 0.035 OKLab lighter than the sensations are drawn.

- [ ] **Step 4: Implement the two rules** in `buildFillTable`: for a hue in `PLACE_HUES`, `lit` is the token with its ring's `RING_SHIFT` (no `fitWhite`), and the faded fill and both labels are as in Global Constraints. Feelings keep the code they have.

- [ ] **Step 5: Run the unit tests**

  Run: `npm test`. Expected: PASS.

- [ ] **Step 6: Commit** "The body wheel's new colors, with near-black words on them"

### Task 2: The card's dot

**Files:**
- Modify: `src/ui/card.ts` (`dot`), `src/styles/app.css` (`.fw-dot`, `fw-halo`, the reduced-motion rule)
- Test: `tests/unit/card.test.ts`, `tests/e2e/wheel.spec.ts` ("the opened dot glows, and is still with reduced motion")

**Interfaces:**
- Consumes: `PLACE_HUES` from `src/render/colors.ts`.
- Produces: `data-place` on a place's or sensation's `.fw-dot`.

- [ ] **Step 1: Write the failing tests**

  - Unit: the dot has `data-place` for `chest` and `chest/racing-heart`, and not for `chest/racing-heart/angry` or the feelings wheel's `angry`.
  - End to end: `dotAnimations` reads `getAnimations({ subtree: true })`. Opened, they're `fw-halo` and `fw-edge`, both 2000 ms; with reduced motion, none.

- [ ] **Step 2: Run the unit test to see it fail**

  Run: `npx vitest run tests/unit/card.test.ts`. Expected: FAIL, no `data-place`.

- [ ] **Step 3: Implement**

  - `dot(hue)` toggles `data-place` by `PLACE_HUES.has(hue)`.
  - `.fw-dot[data-place] { --halo: var(--ink); }`, and `fw-halo` reads `var(--halo, var(--dot-hue))` in place of `var(--dot-hue)`.
  - The edge is `.fw-dot::after`, over the dot, an inset `box-shadow` (a border's width moves in whole pixels) in `color-mix(in srgb, var(--fg) 35%, transparent)`, 1px wide:

  ```css
  @keyframes fw-edge {
    0%, 75% { box-shadow: inset 0 0 0 1px var(--edge); animation-timing-function: ease-in-out; }
    92% { box-shadow: inset 0 0 0 2px var(--edge); animation-timing-function: ease-in; }
    100% { box-shadow: inset 0 0 0 1px var(--edge); }
  }
  fw-card[data-open] .fw-dot::after { animation: fw-edge 2s infinite; }
  ```

  - Reduced motion turns both animations off.

- [ ] **Step 4: Run the tests**

  Run: `npm test`, then `npx playwright test tests/e2e/wheel.spec.ts -g "opened dot" --project=chromium`. Expected: PASS.

- [ ] **Step 5: Look at it in a browser:** a place, a sensation, and a feeling's card, open, in light and dark mode; change the theme with the card open; forced colors (the dot is solid, and nothing is missing).

- [ ] **Step 6: Commit** "The card's dot: a thin edge that sets off its pulse, and a pulse that shows on pale colors"

### Task 3: Previews and docs

**Files:**
- Modify: `public/og/body-*.png` (by script), `ACCESSIBILITY.md`, `docs/ROADMAP.md`

- [ ] **Step 1: Redraw the previews.** Run `node scripts/make-og-image.mjs`. Expected: `git status` shows the eight `body-*.png` and nothing else in `public/`. Look at each.

- [ ] **Step 2: Add the known limitation** to `ACCESSIBILITY.md`, after the one on the body wheel's small names: in light mode its cells are pale, so their edges are soft against the white page; their words are near-black and easy to read; dark mode has stronger edges.

- [ ] **Step 3: Update the roadmap:** a Shipped row with the spec and this plan; delete the idea's subsection, its table row, and "How the wheels look" if it's empty; keep an anchor for the old heading, as other rows do.

- [ ] **Step 4: Commit** "Redraw the body wheel's link previews, and update the docs"

### Task 4: Check and open the PR

- [ ] **Step 1:** `npm test`, `npm run build`, `npm run size`, and `npx playwright test tests/e2e` in all five browsers. Expected: all pass.
- [ ] **Step 2:** In a browser, compare the built app with the approved trial: at rest, a place open, a sensation open, keyboard focus, more contrast, and reduced motion, in light and dark mode. The feelings and emoji wheels look the same as on `main`, apart from the dot's edge.
- [ ] **Step 3:** Reread the whole diff against the spec.
- [ ] **Step 4:** Push the branch and open the PR. "What and why" says how it was checked, and that a screen reader and a real phone weren't tried.
