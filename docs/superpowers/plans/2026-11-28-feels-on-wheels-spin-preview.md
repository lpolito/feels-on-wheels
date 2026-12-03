# Show Which Word Will Open After a Spin: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** While a word is open and the user turns the wheel, a floating outline glides to the word at 3 o'clock (the one that opens when the wheel stops), the word you had open drops flat but stays highlighted, and on rest everything becomes today's opened look.

**Architecture:** A pure `glideStep` (`src/model/glide.ts`) moves the outline's two edges, in wheel angles, toward the word at 3 o'clock. The controller reports which word that is while a user turn that will open a word is under way (`preview()`). `main.ts` steps the glide and the lift's ease each frame and passes both to the renderer, which draws the flattened opened word, the bold label at 3 o'clock, and the floating outline. Nothing changes in the store, history, URL, card or screen reader tree.

**Tech Stack:** TypeScript, canvas 2D, Vitest (happy-dom), Playwright.

**Spec:** `docs/superpowers/specs/2026-11-28-feels-on-wheels-spin-preview-design.md`. Read it first; this plan argues from it.

## Global Constraints

- No code paths that exist only for tests. Tests call the pure function, drive the controller with intents, and read the renderer's existing `stats` and the `__fw` probes (read-only, `build:test` only).
- Every frame stays inside the perf tests' 20 ms bar (`npm run test:perf`).
- Reduced motion: the outline jumps to its target every frame (no glide), and the lift switches at once. Fling behavior is unchanged.
- Forced colors (`palette.forced`): the floating outline is today's forced-colors outline, with no shadow. More contrast: as usual, with the shadow.
- The outline color is today's: `palette.outline`, or `palette.focus` when `f.keyboardFocus`.
- It applies in every ring view with a word open, on every device and input. It doesn't apply in the whole-wheel view or to keyboard moves.
- No new app text, so no locale changes. US spelling.
- Starting values (to tune on a real phone, Task 5): leading time constant 22 ms, leading limit 0.08 of the target word, trailing time constant 110 ms, trailing limit 0.35 of the target word, lift ease 150 ms, outline inset 5 px across the ring and 4 px along it.

## Review Focus

1. **A spin that crosses the wheel's 0/2π seam** (the last word of the ring to the first): the glide must take the short way around, not sweep the whole wheel. *Test: Task 1 `wraps across 0`.*
2. **A tap that stops a spin, far from the word you had open:** the outline must end at once. The wheel springs back with the old word lifting again, and no outline sweeps across the words in between. *Test: Task 2 `a tap ends the preview at once`.*
3. **A tiny drag that settles back on the same word:** no pulse and no pop. The lift eases back and nothing in the store changes. *Test: Task 2 `a drag that settles on the same word ends the preview without a state change`, and Task 3's e2e test.*
4. **The tightest label in a ring (e.g. "Head / face" on the body wheel) turned bold at 3 o'clock:** it must stay inside its cell. *Test: Task 4 `a bold label at 3 o'clock fits its cell`.*
5. **Turning the device or resizing mid-spin:** `setViewport` settles at once, and the preview must end with it, not linger. *Test: Task 2 `a resize mid-spin ends the preview`.*

---

### Task 1: The glide

**Files:**
- Create: `src/model/glide.ts`
- Modify: `src/model/geometry.ts:34` (export `angleDiff`)
- Test: `tests/unit/glide.test.ts`

**Interfaces:**
- Produces:
  - `export interface Edges { a0: number; a1: number }`: wheel-space radians, as in `Segment.start`/`end`. `a1 - a0` is the span (positive). `a0` may fall outside [0, 2π).
  - `export const GLIDE = { leadMs: 22, trailMs: 110, maxLead: 0.08, maxLag: 0.35 } as const`
  - `export function glideStep(cur: Edges, target: Edges, dtMs: number, glide: boolean): Edges`
  - `export function glideDone(cur: Edges, target: Edges): boolean`: both edges within 1e-4 rad.
  - `export function angleDiff(a: number, b: number): number` from geometry (now exported).

- [ ] **Step 1: Write the failing tests** in `tests/unit/glide.test.ts`, using real segments from `buildLayout(loadData().wheel)`'s middle ring (`w(seg) = seg.end - seg.start`):
  - `with glide off it lands on the target`: `glideStep(a, b, 16, false)` deep-equals `{ a0: b.start, a1: b.end }`.
  - `moving to a later word, the far (bottom) edge leads`: from the edges of segment k to those of segment k+1, after one 16 ms step, `angleDiff(b.end, r.a1) <= GLIDE.maxLead * w(b) + 1e-9` and `angleDiff(b.start, r.a0) <= GLIDE.maxLag * w(b) + 1e-9`. Both are ≥ 0, so it never overshoots.
  - `moving to an earlier word, the top edge leads`: the mirror, from k+1 to k: `angleDiff(r.a0, b.start)` ≤ maxLead·w and `angleDiff(r.a1, b.end)` ≤ maxLag·w.
  - `a fast spin stays tight`: jump the target five words ahead every 16 ms frame for 30 frames. After each step, `r.a1 - r.a0 <= w(target) * (1 + GLIDE.maxLag) + 1e-9`, and the target's middle lies within `[r.a0, r.a1]`.
  - `it settles`: holding one target, 40 steps of 16 ms make `glideDone(r, target)` true.
  - `wraps across 0`: from the ring's last segment to its first, after one step `Math.abs(angleDiff(r.a1, b.end)) <= GLIDE.maxLead * w(b) + 1e-9` (r.a1 may equal `b.end + 2π`; compare with `angleDiff`), and `r.a1 - r.a0 < Math.PI`.
  - `dt 0 changes nothing within the limits`: `glideStep(t, t, 0, true)` returns t.
- [ ] **Step 2: Run them to see them fail.** `npx vitest run tests/unit/glide.test.ts`: FAIL, module not found.
- [ ] **Step 3: Implement `glideStep`.** Port the mockup's `glideStep` (`.claude/scratch/spin-mockups/src.html`): direction is the sign of `angleDiff(target.a0, cur.a0) + angleDiff(target.a1, cur.a1)`. The leading edge moves by `1 - exp(-dt / leadMs)` and is clamped to within `maxLead·w` of the target edge. The trailing edge moves by `1 - exp(-dt / trailMs)` and is clamped to within `maxLag·w`. Return the target when `!glide` or when the direction is 0. Express each returned edge as `target edge − signed diff` (not `cur + diff`), so values never accumulate past one turn.
- [ ] **Step 4: Run them to see them pass.** `npx vitest run tests/unit/glide.test.ts tests/unit/geometry.test.ts`: PASS.
- [ ] **Step 5: Commit.** `git add src/model/glide.ts src/model/geometry.ts tests/unit/glide.test.ts && git commit -m "Glide: the floating outline's edges, leading edge first"`

### Task 2: The controller reports the word that will open

**Files:**
- Modify: `src/controller.ts` (interface at lines 10–24, `handleOne`, the store subscriber, `camera.onSettle`, `setViewport`)
- Test: `tests/unit/controller.test.ts` (a new `describe('spin preview (spin preview spec)')`)

**Interfaces:**
- Produces: on `Controller`, `preview(): number | null`, the segment at 3 o'clock in the view ring (`centered(ring)`, from `cam.rotation`) while a user turn is under way with a word open, else `null`.

A turn is under way from the first `rotateBy` that a `drag` (with `dragAxis === 'y'`) or a `scroll` causes while `store.get().opened` and the view is a ring. It ends at the top of `camera.onSettle`, on every `tap` and `doubleTap`, in `startZoom`, on a ring-view `swipe`, in the store subscriber for any action other than `settled`, and in `setViewport`. Keep it as one `let previewing = false` beside `userSpin`.

- [ ] **Step 1: Write the failing tests** (use `setup(opened('angry/annoyed/irritable'))`, `step`, `idx` and `offCenter` as the file already does):
  - `null at rest, opened or not`: `ctl.preview()` is null after setup, and after `opened(...)` setup with `step(1000)`.
  - `a scroll in a ring view previews the word at 3 o'clock`: after `ctl.handle([{ type: 'scroll', dy: 40 }])`, `ctl.preview()` equals `segmentAt(layout, ring, normAngle(-camera.current.rotation))`. After enough more scrolls to pass one word, it's the next word, while `store.get().selected` is unchanged.
  - `it ends when the spin settles, and that word opens`: after `scrollEnd` and `step(1500)`, `ctl.preview()` is null and `store.get().selected` equals the last previewed word.
  - `a drag that settles on the same word ends the preview without a state change`: a `dragStart` (axis 'y') and a 3 px `drag` at the opened word's screen point, then `dragEnd` with zero velocity. While dragging, `preview()` is the opened word. After `step(1000)`, it's null and `store.get()` is the same object as before the drag (`toBe`).
  - `a tap ends the preview at once`: scroll several words, `scrollEnd`, `step(30)` (still moving), then a `tap` at a point off the wheel. `preview()` is null right away, and after `step(1500)` the opened word is unchanged and centered.
  - `swipes, pinches and keys never preview`: an axis-'x' drag and a `swipe`, a `pinch`, and `store.dispatch({ type: 'step', delta: 1 })` each leave `preview()` null.
  - `the whole wheel never previews`: with the initial state, a `scroll` leaves `preview()` null.
  - `a resize mid-spin ends the preview`: scroll, `scrollEnd`, `step(30)`, then `ctl.setViewport(phoneVp, phoneOpts)`. `preview()` is null.
- [ ] **Step 2: Run them to see them fail.** `npx vitest run tests/unit/controller.test.ts -t "spin preview"`: FAIL, `ctl.preview is not a function`.
- [ ] **Step 3: Implement `previewing` and `preview()` in `src/controller.ts`** as described above.
- [ ] **Step 4: Run the whole file to see it pass.** `npx vitest run tests/unit/controller.test.ts`: PASS, existing tests included.
- [ ] **Step 5: Commit.** `git commit -am "Controller: say which word a spin will open while it turns"`

### Task 3: The frame loop steps the glide and the lift

**Files:**
- Modify: `src/main.ts` (constants near `FADE_MS` at line 33, `frame()` at lines 158–176, `onState` at lines 354–368, the `camera.onSettle` subscription at line 416, the `__fw` hook at lines 669–700)
- Modify: `src/render/wheel.ts` (the `Frame` interface only; Task 4 draws it)
- Modify: `tests/fw-window.d.ts`
- Test: `tests/e2e/wheel.spec.ts` (a new `describe` for the spin preview)

**Interfaces:**
- Consumes: `glideStep`, `glideDone`, `Edges`, `GLIDE` (Task 1); `controller.preview()` (Task 2).
- Produces, on `Frame`:
  - `preview: { segment: number; edges: Edges } | null`: the word at 3 o'clock and the floating outline's edges.
  - `flatT: number`: 0 = the opened word fully lifted (today), 1 = flat in its ring. It only applies to `selected` when `opened`.
- Produces, on `__fw` and in `fw-window.d.ts`: `floatingOutline(): boolean` and `flatT(): number` (renderer stats from the last frame; Task 4 sets them).

In `frame()`, keep the previous frame's time. When `controller.preview()` is not null: start the edges at the selected word's `start`/`end` if there are none yet, then `edges = glideStep(edges, target, dt, !reducedMotion.matches)`. Otherwise clear them. Track when previewing starts and stops in `liftStart`, and compute `flatT` from `LIFT_MS = 150` with the existing `easeOut` shape: going flat while previewing, back up after. It's 0 or 1 at once with reduced motion. When `openedKey` changes in `onState`, reset so the newly opened word is fully lifted (`flatT = 0`; the pulse handles its entrance, as today). Keep requesting draws while `!glideDone(...)` or the lift is mid-ease. Add `requestDraw()` to the `camera.onSettle` subscriber, so a spin that ends on the same word redraws with no store change.

- [ ] **Step 1: Write the failing e2e tests** (phone project, using the helpers `open`, `idle`, `state`, `selectedPath`, and the `wheelBox` pattern from `phone: spinning keeps the message`):
  - `phone: while a drag turns the wheel, the outline floats and the word you had open stays open`: open `/angry/annoyed`, `idle`, then mouse down on the opened word and move 3 steps vertically without releasing. `window.__fw.floatingOutline()` is true and `selectedPath` is still `angry/annoyed`. Release, then `idle`: `floatingOutline()` is false and `flatT()` is 0.
  - `phone: a tiny drag that settles back keeps the same word, with no new history entry`: open `/angry/annoyed`, record `history.length`, drag 4 px and release, `idle`. The path and `history.length` are unchanged.
- [ ] **Step 2: Build and run them to see them fail.** `npm run build:test && npx playwright test tests/e2e/wheel.spec.ts -g "outline floats|tiny drag"`: FAIL, `floatingOutline is not a function`.
- [ ] **Step 3: Implement the `Frame` fields, the frame loop, the `onSettle` redraw and the two `__fw` probes** (the renderer's `stats.floatingOutline` and `stats.flatT` are added here as fields, set in Task 4; until then they're `false` and `0`).
- [ ] **Step 4: Run `npm test` and `npx tsc --noEmit`.** Both pass. The e2e tests still fail on `floatingOutline() === true` until Task 4.
- [ ] **Step 5: Commit.** `git commit -am "Frame loop: step the glide and the lift while a spin previews"`

### Task 4: The renderer draws it

**Files:**
- Modify: `src/render/selection.ts` (add `FLOAT_INSET_RADIAL_PX = 5`, `FLOAT_INSET_SIDE_PX = 4`)
- Modify: `src/render/wheel.ts` (`stats`, the label pass at lines 685–702, the opened block at lines 714–760)
- Test: `tests/unit/wheel-render.test.ts` (a new `describe('spin preview')`, using its `fakeCanvas`, `Rec.strokeLog`, `shadowSets`, `fonts` and `textAt`)

**Interfaces:**
- Consumes: `Frame.preview`, `Frame.flatT` (Task 3).
- Produces: `stats.floatingOutline: boolean` and `stats.flatT: number`, set each frame.

How it draws, with `f.opened && f.selected !== null`:
- The opened word: its lift (`LIFT_RADIAL_PX`, `LIFT_SIDE_PX`), shadow blur and offset, and pulse scale are all multiplied by `1 - flatT`. Its label size goes from the opened fit (`openedLabel`) to the flat bold fit (below) by `flatT`, taking its lines from whichever end `flatT` is nearer. Its outline is drawn only when `f.preview === null`.
- The word at 3 o'clock (`f.preview.segment`, when it isn't the selected word): skipped in the regular label pass, then drawn bold with the flat bold fit, after the cells and before the outline.
- **Flat bold fit** `flatBold(i, w, h, regular)`: if every line of the regular fit is no wider than `w` at bold (`measureBold`) at `regular.px`, return `regular`. Otherwise return `fitLabel(text, measureBold, { width: w, height: h }, { min: floor, max: regular.px, wrapAt })`, or `regular` when that's null. Cache it per segment, as `openedFit` is.
- The floating outline, drawn last: the sector of `f.preview.edges` (plus `cam.rotation`) on the selected word's ring, inset `FLOAT_INSET_RADIAL_PX` from the ring's inner and outer edges and `FLOAT_INSET_SIDE_PX / rMid` along it, drawn with the existing `outline()` in the same ink. Use one `SHADOW` set around the ink stroke, except when `palette.forced`. Set `stats.floatingOutline = true`.

- [ ] **Step 1: Write the failing tests:**
  - `a preview draws one inset outline and no outline on the opened word`: opened `angry/annoyed` in its ring camera, `preview: { segment: <next middle word>, edges: <its start/end> }`, `flatT: 1`. Exactly one stroke in `palette.outline` at width `OUTLINE_PX`, whose arcs' radii are the ring's `inner·R + FLOAT_INSET_RADIAL_PX` and `outer·R − FLOAT_INSET_RADIAL_PX`. `stats.floatingOutline` is true.
  - `flat: the opened word is drawn in its ring, with no lift and no shadow on it`: same frame. No fill path reaches past `ring.outer·R` (no `LIFT_RADIAL_PX`), and `shadowSets` is 1 (the outline's only).
  - `the word at 3 o'clock and the word you had open have bold labels`: exactly two `fillText` calls use an `800 ` font, one with each word's text.
  - `a bold label at 3 o'clock fits its cell`: on the body wheel's layout, with each area in turn as the preview segment, the bold label's measured width (`fakeWidth` at its font) is at most the ring's label box length.
  - `forced colors: no shadow on the floating outline`: forced palette. `shadowSets` is 0, and the outline stroke is `Highlight`.
  - `no preview: today's opened drawing, unchanged`: `preview: null, flatT: 0` gives the same `strokeLog` and `fills` as before this change (compare with a frame built without the new fields, which default to `null` and `0`).
  - `half-way lift`: `flatT: 0.5` puts the lifted cell's outer radius at `ring.outer·R + LIFT_RADIAL_PX / 2`.
- [ ] **Step 2: Run them to see them fail.** `npx vitest run tests/unit/wheel-render.test.ts -t "spin preview"`: FAIL.
- [ ] **Step 3: Implement the drawing in `src/render/wheel.ts`** as described above.
- [ ] **Step 4: Run all checks.** `npm test`, `npm run build:test && npx playwright test tests/e2e/wheel.spec.ts`, and `npm run test:perf`: all pass, including Task 3's e2e tests and the 20 ms bar.
- [ ] **Step 5: Commit.** `git commit -am "Renderer: the floating outline, the flat opened word, and the bold word at 3 o'clock"`

### Task 5: Tune it, document it, open the PR

**Files:**
- Modify: `src/model/glide.ts`, `src/render/selection.ts`, `src/main.ts` (only if tuning changes the starting values)
- Modify: `docs/ROADMAP.md` (the Shipped row: plan link, and status once merged; delete the idea's subsection and its Ideas row when it ships, repointing links to `#show-which-word-will-open-after-a-spin` to the Shipped row)
- Modify: `ACCESSIBILITY.md` (only if a known limitation is found)
- Create, if anything differs from the spec: `docs/superpowers/specs/2026-11-28-feels-on-wheels-spin-preview-changes.md`

- [ ] **Step 1: Check by hand in a browser** (`preview_start` with the project's launch config). On a phone-sized viewport and on desktop, with a scroll wheel and a drag: slow and fast spins both ways, a tap mid-spin, a tiny drag, and spinning across the seam. Also emulate reduced motion and dark mode, and forced colors (Chromium `emulateMedia({ forcedColors: 'active' })`). Use the keyboard alone to check that arrow keys never show the floating outline.
- [ ] **Step 2: Ask Lucas to try it on his phone** (a PR preview link), and tune `GLIDE`, `LIFT_MS` and the insets from what he says. Record any changed values in the changes file.
- [ ] **Step 3: Update the roadmap and, if needed, `ACCESSIBILITY.md`.** Write the changes file only if what shipped differs from the spec.
- [ ] **Step 4: Run all checks.** `npm test`, `npm run build`, `npm run test:e2e`, `npm run test:perf`: all pass.
- [ ] **Step 5: Push and open the PR.** In "What and why", say how it was checked: the tests, the keyboard in a browser, and that no screen reader or real-phone check was done beyond what Lucas tried. Don't add the `screenshots` label unless Lucas asks.
