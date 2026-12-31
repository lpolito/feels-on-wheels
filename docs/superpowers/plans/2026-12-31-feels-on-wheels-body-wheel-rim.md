# The body wheel's closed feelings are a rim: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The body wheel's closed feelings rest as a thin rim of color with no lines, and expand only when their sensation is opened or one of them is picked.

**Architecture:** Each cell gets live inner and outer edges on its `Segment`, beside the live `start` and `end` it already has. `buildLayout` sets them at rest and `unfold.ts` moves them, so drawing, taps, culling, and the outline all read the same numbers. During a spin, the renderer alone works out how far a closed feeling has grown, from how much of it the gliding outline covers.

**Tech Stack:** TypeScript, Vite, canvas, Vitest, Playwright. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-31-feels-on-wheels-body-wheel-rim-design.md`. The rest of the [good feelings spec](../specs/2026-12-13-feels-on-wheels-body-wheel-good-feelings-design.md) §1 still holds.

**Where it lands:** Tasks 1 to 4 on the branch `body-wheel-rim`, pushed to PR 45's branch, `body-wheel-good-feelings`. Then stop: Lucas tries it on their phone. Task 5 is PR 46.

## Global Constraints

- Only the body wheel changes. The feelings and emoji wheels draw, zoom, and rest exactly as they do now.
- Ring edges: **0.12, 0.42, 0.76, 1**. A closed feeling is drawn from **0.92 to 1**, and its sensation from **0.42 to 0.92**.
- Feelings are expanded **while the sensation is opened, or while one of its feelings is picked or opened**. Nothing else expands them. At most one sensation is expanded.
- No lines, in any theme or in forced colors.
- Names keep their resting sizes: in Inter, places 10.5 and sensations 9.5 px at 390 × 844, and 13 and 11.5 px at 1440 × 900.
- No label is fitted again while cells move (`stats.labelFits` stays 0).
- App JS stays under 30 KB gzipped (it's at 25.8).
- Build fresh. The branch `spike/closed-ring` is throwaway: read it if useful, never merge it or copy its flags (`?look=`, `?core=`, `?expand=`).
- No test-only code paths. US spelling, serial commas. No AI attribution in commits or PRs. Use `gh`. Don't add the `screenshots` label or run Chromatic.

**One thing that moves, against the spec's "not goals":** an opened sensation's zoom. Its view is framed around its cell and its feelings, and that cell now starts at 0.42. It zooms in about 8% more on phones (2.94 to 3.19 at 390 × 844), 15% more at 667 × 375, and about 4% less at 1440 × 900 (1.90 to 1.82). An opened place's moves about 2% on laptops, and a feeling's and the resting wheel's not at all. Lucas's trial had these zooms. Record it in the changes file (Task 4).

## Review Focus

- **Pinched or zoomed in until only the wheel's outer part shows.** Cells are skipped by their ring's edges, so a closed sensation, which now reaches 0.92, would leave a blank band. Expect it drawn. Task 1 pins it.
- **A tap while feelings are still folding.** Expect the cell drawn under the finger at that moment. Task 1 pins it.
- **A long sensation name beside a feeling passing 3 o'clock.** On a phone, 5 of the 51 names reach past 0.76 ("Weight on shoulders" to 0.796), under a feeling grown to full depth. Expect the name to slide clear. Task 3 pins it.
- **A spin landing on a closed feeling.** It's at full depth from the spin, but its sensation has only started to expand. Expect it to stay at full depth, not dip to the rim and grow again. Task 3 pins it.
- **A spin from an opened sensation to closed ones.** Their cells are longer than the opened one. Expect the floating outline to reach out to fit them. Task 3 pins it.

## Files

| File | Change |
|---|---|
| `src/data/types.ts`, `src/data/load.ts`, `src/data/wheels/body.json` | `opens.rim`, its check, and the ring edges |
| `src/model/layout.ts`, `src/model/unfold.ts` | Live `inner` and `outer` on each segment; what expands |
| `src/model/geometry.ts` | Taps and culling read those edges |
| `src/model/glide.ts` | How much of a cell the outline covers |
| `src/render/wheel.ts` | Cells, names, and outlines from those edges; lines go; the spin |
| `src/main.ts` | Passing `opened` to the opening, and whether a word was landed on |
| `scripts/make-og-image.mjs` | Draws the rim |

---

### Task 1: The rim, drawn and tapped

**Files:**
- Modify: `src/data/types.ts`, `src/data/load.ts`, `src/data/wheels/body.json`, `src/model/layout.ts`, `src/model/unfold.ts`, `src/model/geometry.ts`, `src/render/wheel.ts`, `src/main.ts` (test hook), `tests/fw-window.d.ts`
- Test: `tests/unit/{data,layout,unfold,geometry,wheel-render}.test.ts`, `tests/e2e/{body,viewports,wheel}.spec.ts`

**Interfaces (produces):**
- `Opens.rim: number`: where a closed outer cell starts, as a share of the wheel's radius. `0.92` in `body.json`.
- `Segment.inner: number`, `Segment.outer: number`: the cell's drawn edges, as shares of the wheel's radius. Its ring's, except on a wheel that opens: a closed outer cell starts at `opens.rim`, and its middle cell reaches there. Live, like `start` and `end`.
- `inWindow(seg: Segment, w: ViewWindow): boolean` (the `ring` parameter goes).
- `stats.lines` and `__fw.lines()` are gone.

- [ ] **Step 1: Pin the names' sizes before changing anything.** In `body.spec.ts`, add `'at rest, names are the size they were before the rim'` (Chromium only, own viewport): `labelSizes().slice(0, 2)` is `[10.5, 9.5]` at 390 × 844 and `[13, 11.5]` at 1440 × 900. Run it with `npm run build:test && npx playwright test tests/e2e/body.spec.ts --project=chromium -g "names are the size"`. Expected: PASS on today's code. If a number differs, pin what today's code gives.

- [ ] **Step 2: Write the failing unit tests.**
  - `data.test.ts`, in the existing bad-`opens` test: give each case `rim: 0.92`, and add cases with `rim` missing, `0.76`, and `1`. Each throws `DataError`.
  - `layout.test.ts`: ring edges are `[0.12, 0.42, 0.76, 1]`. On the body wheel, `[s.inner, s.outer]` is `[0.12, 0.42]` for places, `[0.42, 0.92]` for sensations, and `[0.92, 1]` for feelings. On the other two wheels, every segment's are its ring's.
  - `unfold.test.ts`, `'a sensation shortens as its feelings grow to meet it'`: stepping Chills open 16 ms at a time, on every frame each sensation's `outer` equals each of its feelings' `inner`. Chills' never rises, and ends at 0.76. Every other sensation's stays 0.92. Closed again, all are 0.92.
  - `geometry.test.ts`, `'taps follow the rim'`, on the body wheel at a feeling's middle angle: radius 0.43, 0.80, and 0.919 hit its sensation; 0.921 and 0.99 hit the feeling. With the sensation open, 0.80 hits the feeling and 0.75 the sensation, while 0.80 on a closed neighbor still hits that sensation.
  - `geometry.test.ts`, `'Review Focus: a tap while feelings fold picks what is drawn there'`: five frames into closing, just inside and just outside `feeling.inner` hit the sensation and the feeling.
  - `geometry.test.ts`, `'Review Focus: a closed sensation is in view when only the outer wheel is'`: with `{ rMin: 0.8, rMax: 1.2, full: true, from: 0, to: 0 }`, `inWindow` is true for a closed sensation, and false once it's open. Update the other `inWindow` calls to the new signature.
  - `wheel-render.test.ts`, replacing the tests about lines:
    - `'at rest every feeling is a bare cell on the rim'`: `labelsByRing[2]` is 0, no text is a feeling's, `rec.lines` is empty, and the feelings' filled arcs have radii `0.92 * R` and `R`. The same in forced colors.
    - `"a closed sensation's name sits in the middle of its longer cell"`: `Chills` is drawn `0.67 * R` from the center.
    - `'as a sensation opens, its words fade in and its name slides in'`: part-way, its feelings' alpha is `wordAlpha`, and its name's distance from the center is `(s.inner + s.outer) / 2 * R`.
    - `'a picked sensation is outlined out to the rim'`: the outline's radii are `0.42 * R` and `0.92 * R`.
    - `'an opened sensation shortens as its feelings grow'`: part-way, the lifted cell's outer radius is `s.outer * R + LIFT_RADIAL_PX`, with the label at its middle and the same size on every frame.
  - In the "labels never disappear" test, `labelsDrawn` is `l.segments.length` less the closed feelings. In the names' size test, 390 × 844 expects `9`: the fake font's letters are wider than Inter's, and Step 1's test pins the real size.

- [ ] **Step 3: Run them and see them fail:** `npx vitest run tests/unit/{data,layout,unfold,geometry,wheel-render}.test.ts`

- [ ] **Step 4: Implement.**
  - `validateWheel`: `rim` is a number between the last ring's `inner` and `outer`, exclusive.
  - `Unfold`'s write step sets a middle cell's `outer` and its children's `inner` to `rim + (outerRing.inner - rim) * at`, where `at` is how open it is (what `wordAlpha` gets).
  - `hitTest`: when the point is inside the hit cell's `inner`, return its `parent`.
  - `wheel.ts`: every cell, its name's position, the picked outline, and the opened cell use `s.inner` and `s.outer`. Every fit keeps using the **ring's** edges, so nothing is refitted as cells move. Delete `drawLine`, `LINE_THICKNESS`, `LINE_ALPHA`, and `stats.lines`.
  - `main.ts`: the hook's `pointOf` uses the segment's edges. Drop `lines` from it and from `fw-window.d.ts`.
  - Reword the comments that mention slivers or lines in `types.ts`, `layout.ts`, `unfold.ts`, and `wheel.ts`.

- [ ] **Step 5: Run them and see them pass,** then `npm test`. No camera test should need a new number; if one does, stop and find out why.

- [ ] **Step 6: Update the end-to-end tests.** In `viewports.spec.ts` (at rest) and `wheel.spec.ts` (side view), on `/body` the outer ring has 0 labels and the other two more than 0. In `wheel.spec.ts`, the body wheel's inner edges are `[0.12, 0.42, 0.76]`. In `body.spec.ts`, the context rings test checks for 0 words with a place opened. Run those three files in Chromium and `iphone`: PASS, with Step 1's sizes unchanged.

- [ ] **Step 7: Commit:** `The body wheel's closed feelings are a rim`

### Task 2: Only opening, or picking a feeling, expands them

**Files:**
- Modify: `src/model/unfold.ts`, `src/main.ts`
- Test: `tests/unit/{unfold,controller,store,wheel-render}.test.ts`, `tests/e2e/body.spec.ts`

**Interfaces (produces):**
- `openFor(layout: Layout, selected: number | null, opened: boolean): number | null`
- `Unfold.open(selected: number | null, opened: boolean): void`

- [ ] **Step 1: Write the failing unit tests.** Pass `opened: true` in the existing calls that open a sensation.
  - `unfold.test.ts`, `openFor`: Chills picked → `null`; Chills opened → Chills; Awe picked → Chills; Awe opened → Chills; Whole body opened → `null`; nothing → `null`.
  - `unfold.test.ts`, `'picking the sensation of a picked feeling folds its feelings'`: after `open(awe, false)` and `finish`, `open(chills, false)` ends with every `wordAlpha` 0 and every cell at its resting angles.
  - `controller.test.ts`: in `'picking sensations never turns the wheel'`, also check that every `wordAlpha` stays 0. Add `'closing a sensation folds its feelings, and the wheel stays put'`: from an opened Chills, dispatch `close` and run 120 frames. Every `wordAlpha` is 0, and Chills is within `SLACK` of 3 o'clock.

- [ ] **Step 2: Run them and see them fail:** `npx vitest run tests/unit/{unfold,controller,store,wheel-render}.test.ts`

- [ ] **Step 3: Implement.** `openFor` returns a middle cell only when `opened`, and an outer cell's parent either way. `main.ts` passes `s.opened` in `onState` and `initial.opened` in `mount`.

- [ ] **Step 4: Run them and see them pass,** then `npm test`.

- [ ] **Step 5: Update `describe('the outer ring opens')` in `body.spec.ts`.**
  - `'picking sensations never turns the wheel…'`: after each pick, 0 words, and the sensation is within 0.5 px of where it was.
  - `'opening a sensation shows its feelings, and closing it folds them'`: one tap on Chills, 0 words; a second, 3 words; Escape, 0 words, with Chills still picked.
  - `'picking the sensation while one of its feelings is picked folds them'`: tap `whole-body/frozen/shocked`, 3 words; tap `whole-body/frozen`, 0 words.
  - `'the right arrow from a picked sensation picks its middle feeling and shows its words'` (keys only): from Chills picked, ArrowRight selects a feeling of Chills with `opened` false, and 3 words show.
  - `'a link loads already expanded'`: 3 words at `/body/whole-body/chills`, 0 at `/body/whole-body`.
  - Reduced motion: click `whole-body/chills/awe`; two frames later nothing is moving and 3 words show. Click `whole-body/chills`; two frames later, 0 words.
  - `'Review Focus: leaving mid-opening…'`: its first click is on `whole-body/chills/awe`, since picking a sensation no longer moves anything. The word it returns to and opens is Awe.

- [ ] **Step 6: Run `body.spec.ts` in Chromium and `iphone`:** PASS. Then **commit:** `Feelings expand when you open their sensation or pick one of them`

### Task 3: Closed feelings grow with the outline in a spin

**Files:**
- Modify: `src/model/glide.ts`, `src/render/wheel.ts`, `src/main.ts`
- Test: `tests/unit/{glide,wheel-render}.test.ts`, `tests/e2e/body.spec.ts`

**Interfaces:**
- Consumes: `Segment.inner`, `Segment.outer`, `Opens.rim` (Task 1); `Unfold.open(selected, opened)` (Task 2).
- Produces:
  - `overlap(e: Edges, s: { start: number; end: number }): number`: the radians the outline and a cell share, across 0 too. With half-widths `h` and centers `d` apart, it's `h1 + h2 - |d|`, held between 0 and twice the smaller.
  - `Frame.landed?: boolean`: the opened word was at 3 o'clock in the spin that opened it.

**The rules,** for an outer cell on a wheel that opens:
- Its **reach** (0 on the rim, 1 at full depth) is the most of: its `wordAlpha`; during a spin on its ring, the share of it the outline covers; and 1 if it's the opened word and `landed`. Its inner edge is `rim + (ring.inner - rim) * reach`.
- **Its word,** while the outline covers it, is bold at an opacity of `reach`, drawn after the opened word. It clears the outline: its size is at most the closed cell's height less `2 * (FLOAT_INSET_SIDE_PX + OUTLINE_PX / 2 + OUTLINE_INNER_PX)`, and its length at most the ring's depth less `2 * (FLOAT_INSET_RADIAL_PX + OUTLINE_INNER_PX + LABEL_PAD)`. With PR 46's 158 feelings that's about 14.5 px on an iPhone 13; on tablets and computers the height doesn't limit it.
- **Its sensation's name** is centered as if the sensation's outer edge were at `rim + (ring.inner - rim) * slide`. `slide` is the most of: its feelings' `wordAlpha`; during a spin on the outer ring, the share of the **outline** that's over the sensation, so the name stays put from one of its feelings to the next; and 1 if the opened word is its feeling and `landed`. Its cell doesn't change.
- **Once opened,** its word grows from that size to its own as its cell widens, by `wordAlpha`, on the 0.25 px grid. Its opacity is `reach`, so a feeling opened straight from the rim fades in.
- **On the middle ring,** the floating outline's outer edge is the average of the `outer` of the cells it covers, weighted by `overlap`.

- [ ] **Step 1: Write the failing unit tests.**
  - `glide.test.ts`, `overlap`: a cell with itself gives its width; half-way to the next, half; two cells apart, 0; an outline from -0.1 to 0.1 and a cell from `TAU - 0.1` to `TAU`, 0.1.
  - `wheel-render.test.ts`, with a feeling opened and expanded, at all five `screens`:
    - `'a closed feeling grows as the outline covers it, and shrinks as it leaves'`: with the outline half on each of two closed neighbors, both start at `0.84 * R`; fully on one, that one starts at `0.76 * R` and the other at `0.92 * R`.
    - `'its word fits inside the outline'`: fully covered, it's bold at alpha 1, within the size and length above. Half covered, alpha is 0.5.
    - `'Review Focus: a long name slides clear of the feeling growing over it'`: at 390 × 844, with each feeling of Weight on shoulders covered in turn, the name's outer end is at most `0.76 * R`.
    - `'Review Focus: a feeling a spin lands on stays at full depth'`: opened with `wordAlpha` 0, its inner radius is `0.76 * R - LIFT_RADIAL_PX` when `landed`, and `0.92 * R - LIFT_RADIAL_PX` when not. Stepping it open, its word never shrinks and is never taller than its cell.
    - `'Review Focus: the floating outline reaches out to a closed sensation'`: from an opened Chills to its closed neighbor, the outline's outer radius is `0.76 * R - FLOAT_INSET_RADIAL_PX` on Chills, `0.92 * R - FLOAT_INSET_RADIAL_PX` on the neighbor, and between the two half-way.

- [ ] **Step 2: Run them and see them fail:** `npx vitest run tests/unit/{glide,wheel-render}.test.ts`

- [ ] **Step 3: Implement the rules.** `main.ts` remembers the last frame's previewed segment. When a different word becomes opened, `landed` is whether it's that one; `mount` clears both. With reduced motion the outline already jumps to its cell, so reach does too.

- [ ] **Step 4: Run them and see them pass,** then `npm test`. The spin tests on the feelings wheel must pass unchanged.

- [ ] **Step 5: Add to `body.spec.ts`,** `'a spin from an opened feeling to a closed one lands on it, expanded'`: from `/body/whole-body/frozen/shocked`, drag far enough to pass into another sensation, and release. It lands within 1e-3 of 3 o'clock on a feeling of another sensation, with at least 2 words, no floating outline, and no page error. Run it again with reduced motion. PASS in Chromium and `iphone`.

- [ ] **Step 6: Look at it.** Under `npm run dev` at 390 × 844 and 1440 × 900, light and dark, capture frames of a slow drag from an opened feeling across three closed ones, and of the landing. The word sits clear of the outline and nothing pops. If the word looks cramped or too small, tune only its clearance, and say so in the changes file.

- [ ] **Step 7: Commit:** `In a spin, a closed feeling grows with the outline`

### Task 4: Link previews, docs, and the full check

**Files:**
- Modify: `scripts/make-og-image.mjs`, `docs/ROADMAP.md`, `ACCESSIBILITY.md`, `docs/superpowers/specs/2026-12-13-feels-on-wheels-body-wheel-good-feelings-changes.md`
- Create: `docs/superpowers/specs/2026-12-31-feels-on-wheels-body-wheel-rim-changes.md`

- [ ] **Step 1: Teach the preview script the rim.** In `wheelSvg`, a cell's radii are its segment's `inner` and `outer` times `R`, not its ring's. Run `node scripts/make-og-image.mjs`: `git status` shows only `public/og/body-*.png` changed. Look at two of them, then put them back with `git restore public/og`. PR 46 commits the redrawn ones, with its new words.

- [ ] **Step 2: Measure the sizes the docs quote,** with this PR's 124 feelings, at 375 × 667, 390 × 844, 820 × 1180, and 1440 × 900: a closed feeling's height and length, and an open one's height.

- [ ] **Step 3: Update the docs.**
  - `ACCESSIBILITY.md`, "Words on the wheel can be small to tap": on the body wheel, tapping a sensation twice opens it, and its feelings then get full cells. Use Step 2's sizes.
  - `docs/ROADMAP.md`: the Shipped row describes a rim that opens with its sensation, and links this spec, plan, and changes file. The 24 px known issue gets the closed cells' height **and** length, and "picked" becomes "opened".
  - The good feelings changes file: a section saying the lines, and opening on a pick, were replaced before merging, with a link to this spec.
  - The rim's changes file: the opened sensation's zoom (above), the preview word's size, and anything else that differs.

- [ ] **Step 4: Run everything.** At the same time: `npm run build && npm run size` (app JS under 30 KB) and `npm test`. Then `npm run build:test` and `npx playwright test tests/e2e`, all five browsers, then `npm run test:perf` on its own. All pass.

- [ ] **Step 5: Check by hand in a browser:** the keyboard alone from a fresh load (pick, open, step across sensations, close), forced colors, dark mode, and reduced motion. Write down what was checked, and that a real phone and a screen reader weren't.

- [ ] **Step 6: Commit:** `Docs and link previews for the body wheel's rim`

- [ ] **Step 7: Review the whole branch,** and fix what it finds.

- [ ] **Step 8: Push to PR 45,** `git push origin body-wheel-rim:body-wheel-good-feelings` (a plain push, no force). Update its title, which still says feelings open when you pick their sensation, and its description, with Step 5's checks. Wait for CI. **Stop here** with the preview link: Lucas tries it on their phone.

### Task 5: PR 46 on top (once Lucas is happy with PR 45)

**Files:**
- Modify: whatever conflicts in PR 46, its tests' cell counts, `public/og/body-*.png`, the sizes in `ACCESSIBILITY.md` and `docs/ROADMAP.md`

- [ ] **Step 1: Rebase `origin/body-wheel-new-words` (7c00d3f) onto the new PR 45** in its own worktree. The local branch of that name is stale, so don't start from it. The ring edges and `opens.rim` come from PR 45, and the words from PR 46.
- [ ] **Step 2: Measure the sizes again with 158 feelings.** They should match the spec's table: 13 × 30 and 15.5 × 35 px closed, 26 and 31 px open. Update the docs' numbers.
- [ ] **Step 3: Redraw the link previews,** `node scripts/make-og-image.mjs`. Only `body-*.png` change. Look at all eight and commit them: `Link previews for the body wheel's rim and new words`
- [ ] **Step 4: Run everything** as in Task 4, Step 4.
- [ ] **Step 5: Ask Lucas before force-pushing** PR 46's rebased branch (`--force-with-lease`), then update its description and wait for CI. Merging either PR is Lucas's call.
