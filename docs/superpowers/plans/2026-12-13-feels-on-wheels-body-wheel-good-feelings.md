# Good feelings on the body wheel, and an outer ring that opens: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The body wheel's outer ring rests as slivers and opens under the sensation you pick, without ever turning the wheel; then the wheel gains four sensations and 34 feelings.

**Architecture:** `buildLayout` gives the resting wheel. A new module, `src/model/unfold.ts`, owns the opening: it moves the live angles (`start`, `end`, `mid`, `ring.starts`) and each word's opacity away from that rest and back, and reports how far the camera must turn to make up for it. Sizes and zooms never read the live angles: they come from a reference in `body.json` (today's rings and 124 cells), so they don't follow slivers or the number of feelings.

**Tech Stack:** TypeScript, Vite, canvas, Vitest, Playwright. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-13-feels-on-wheels-body-wheel-good-feelings-design.md`

**Ships as two PRs.** Tasks 1 to 5 are the look, with today's 124 feelings, from the branch `body-wheel-good-feelings`. Tasks 6 to 8 are the words, from a new branch off `main` once the first is merged. Stop after each PR is ready: Lucas tries it on his phone before it merges.

## Global Constraints

- Only the body wheel changes. The feelings and emoji wheels draw, zoom, and rest exactly as they do now.
- Ring edges: **0.12, 0.37, 0.76, 1**. A sliver is **half** an open feeling's width. The line is as long as the word, **0.22** of the text size thick, in the label's color at **35%** (forced colors: full strength).
- Opening uses the camera's spring (`OMEGA` 14). With reduced motion it's instant.
- The push fades to nothing **90°** past the sensation's edges; a sensation opens out from a spot at most **7°** outside itself.
- Feelings per sensation: 2 to 4. "You might notice": 2 to 4 per feeling.
- Build fresh. The branch `spike/and-more-cell` is throwaway: read it if useful, never merge or copy its flags (`VITE_MORE`, `?look=`, `?pick=`).
- No test-only code paths (the existing `__fw` hook and `stats` may report more). US spelling, serial commas. Never add AI attribution to commits or PRs. Use `gh`. Don't add the `screenshots` label or run Chromatic.

**Two numbers the spec left to the build,** measured on the trial with the final list at five screen sizes:

- **The fade is 90°, not 60°.** At 60° and 75°, "Weight on shoulders" and "Lightness" touch their lines at worst. At 90° they just about clear.
- **Sensation names are also capped at 0.71 of their cell's narrowest height,** so they clear on every screen. With the final list that gives 9.5 px on an iPhone 13 and 11.5 px at 1440 × 900: today's sizes, not the 10 and 12 in the spec's table. At 90°, picking in order slides the tapped word about 3° on average and 6.4° at most.

Record both in `docs/superpowers/specs/2026-12-13-feels-on-wheels-body-wheel-good-feelings-changes.md` (Task 5).

## Review Focus

- **Dragging an opened ring while a sensation is still opening.** The cells move after the fling has chosen where to stop, so the word could land off center. Expect it centered. Task 3 pins it.
- **A tap to catch a spinning wheel while it's still opening.** The camera's target shifts under the spin, so the tap could stop counting as "stop here". Expect it to stop the wheel and select nothing. Task 3 pins it.
- **The arrow key outward from a sensation with 2 or 4 feelings.** Its middle is the line between two feelings, so rounding could pick either one. Expect the later one, every time. Task 3 pins it.
- **Leaving for About, or another wheel, mid-opening.** Expect the body wheel fully opened on return from About, and at rest after switching away and back, with no error. Task 5 pins it.
- **Picking another feeling in a sensation that's still closing.** Expect it to reopen from where it is, with no jump. Task 2 pins it.

## Files

| File | Change |
|---|---|
| `src/model/unfold.ts` | New. Which sensation is open, how far each cell is pushed, and the spring |
| `src/model/layout.ts` | Slivers' reference sizes on each segment; `opens` on the layout |
| `src/data/types.ts`, `src/data/load.ts` | The wheel's `opens` reference, and its checks |
| `src/data/wheels/body.json` | Ring edges and `opens` (Task 1); the list (Task 6) |
| `src/camera.ts` | Zooms from the reference; a sensation framed with its feelings; `shift` |
| `src/controller.ts`, `src/state/store.ts`, `src/main.ts` | Holding the word at 3 o'clock, the steady child, the frame loop |
| `src/render/wheel.ts` | Lines, fading words, steady label sizes |

---

## Part 1: the look

### Task 1: The thinner ring, and sizes that don't follow the slivers

**Files:**
- Modify: `src/data/types.ts`, `src/data/load.ts`, `src/data/wheels/body.json`, `src/model/layout.ts`, `src/camera.ts`
- Test: `tests/unit/data.test.ts`, `tests/unit/layout.test.ts`, `tests/unit/camera.test.ts`

**Interfaces (produces):**
- `Wheel.opens?: Opens`, where `interface Opens { cells: number; coreCells: number; rings: RingSpec[] }`: the even outer cells, the typical place's cells, and the rings that word sizes and zooms are worked out from.
- `Layout.opens?: Opens`, copied by `buildLayout`.
- `Segment.sized: number`: the width (radians) words and zooms use. `leafCount * TAU / opens.cells` on a wheel with `opens`, else `end - start`.
- `Segment.openWidth: number`: its width once it's opened. On a wheel with `opens`, twice its resting width for the outer two rings, its resting width for places; on the others, `end - start`.
- `Segment.wordAlpha: number`: 0 for outer cells of a wheel with `opens`, else 1. Nothing reads it until Task 4.

- [ ] **Step 1: Before changing anything, record today's zooms.** In `tests/unit/camera.test.ts`, add `describe('the body wheel keeps its zooms with a thinner outer ring')`. For the viewports 390 × 844, 375 × 667, 820 × 1180, 844 × 390, 1133 × 744, and 1440 × 900 (radius `min(w, h) / 2 - 8`), write as literals what today's code gives for: `sharedSizes(wheels)`; the body wheel's resting camera (`restView` + `wheelCamera`); and `ringFocusCamera(body, 2, …).scale`. Run it: PASS on today's code.

- [ ] **Step 2: Write the failing tests.**
  - `data.test.ts`, `'the loader refuses a bad opens'`: `validateWheel` throws for `cells: 0`, `coreCells: 1.5`, and an `opens.rings` of a different length than `rings`.
  - `layout.test.ts`, `'the body wheel rests as even slivers, sized as today'`: ring edges are `[0.12, 0.37, 0.76, 1]`; every outer cell's width is within 1e-9 of the others'; every outer `sized` is `TAU / 124`; a sensation's `openWidth` is `2 * (end - start)`; a place's is `end - start`.
  - `layout.test.ts`, `'the other wheels have no opens, and sized is the real width'`.
  - `camera.test.ts`, `'upright, an opened sensation is framed with its feelings, 1rem from each side'`: at 390 × 844 and 375 × 667, with `cam = ringFocusCamera(body, 1, vp, 0, half)` and `R = vp.radius * cam.scale`, `cam.cx + body.rings[1].inner * R` ≈ 16 and `cam.cx + R` ≈ `vp.width - 16` (6 digits).

- [ ] **Step 3: Run them and see them fail:** `npx vitest run tests/unit/data.test.ts tests/unit/layout.test.ts tests/unit/camera.test.ts`

- [ ] **Step 4: Implement.**
  - `body.json`: the new edges, and `"opens": { "cells": 124, "coreCells": 13, "rings": [{ "inner": 0.12, "outer": 0.32 }, { "inner": 0.32, "outer": 0.62 }, { "inner": 0.62, "outer": 1 }] }`.
  - `validateWheel`: `cells` and `coreCells` are positive integers; `opens.rings` has as many rings as the wheel.
  - `sharedSizes`: with `opens`, `outerArc` is `TAU / cells` × the middle of `opens.rings`' last ring, and `coreWidth` is `coreCells / cells * TAU`.
  - `typicalWidth`: the median `sized`; with `opens`, ring 0 uses `coreCells / cells * TAU`.
  - `ownScale`: with `opens`, rings 0 and 2 take their middle radius and the depth in `bandClamp` from `opens.rings`. The middle ring uses its real ones. `fit` always uses the real depth.
  - `ringScale`'s rule for an outer ring no deeper than the middle one compares `opens.rings` when there are any, so the body wheel's outer view keeps its own zoom.
  - Framing: with `opens`, upright, on the middle ring, `fit` is `(vp.width - 2 * o.remPx) / ((1 - r.inner) * vp.radius)` and `cx` centers `(r.inner + 1) / 2` instead of the ring's middle.
  - `openedHalfHeight` uses `seg.openWidth`.

- [ ] **Step 5: Run them and see them pass,** then `npm test`. Pinned zooms for the body wheel's opened **place** and **sensation** (`camera.test.ts`, "core view that already zooms further" and "720 × 480") change, since their rings are deeper: update the literals. The portrait "rings stay centered" test now covers ring 1 only on the feelings wheel. Any other failure is a bug, not a number to update.

- [ ] **Step 6: Commit:** `Body wheel: a thinner outer ring, with zooms and word sizes that don't follow it`

### Task 2: Opening a sensation without turning the wheel

**Files:**
- Create: `src/model/unfold.ts`
- Modify: `src/camera.ts` (export `OMEGA` and `MAX_DT`)
- Test: `tests/unit/unfold.test.ts`

**Interfaces:**
- Consumes: `Layout.opens`, `Segment.wordAlpha`, `angleDiff`, `TAU`, `OMEGA`, `MAX_DT`.
- Produces:
  ```ts
  export const FADE = Math.PI / 2;
  export const SLACK = (7 * Math.PI) / 180;
  /** The sensation open for a selection: itself, or the picked feeling's. Null for a place, nothing, or a wheel without `opens`. */
  export function openFor(layout: Layout, selected: number | null): number | null;
  /** The least share of its resting width any cell can be squeezed to: 1 − (widest sensation's resting width + SLACK) / FADE. 1 without `opens`. */
  export function narrowest(layout: Layout): number;
  export interface Unfold {
    readonly moving: boolean;
    /** Heads for `openFor(selected)` being open, and everything else closed. */
    open(selected: number | null): void;
    /**
     * One frame on. Writes the live angles and `wordAlpha`, and returns how far the camera must turn (radians, added to
     * its rotation): to keep the segment `held` where it is on screen, or with null, to keep every resting place still.
     */
    step(dtMs: number, held: number | null): number;
    /** Jumps to the end of the move. Returns the same turn as `step`. */
    finish(held: number | null): number;
  }
  /** `layout` must be at rest, as `buildLayout` returns it. Without `opens`, it never moves. */
  export function createUnfold(layout: Layout): Unfold;
  ```

- [ ] **Step 1: Write the failing tests.** Use the real body wheel. `rotation` starts at 0 and adds each returned turn; "on screen" means `mid + rotation`.
  - `'openFor'`: a sensation → itself; a feeling → its sensation; a place, null, and any segment of the feelings wheel → null.
  - `'an open sensation: its feelings are twice a sliver, their words show, and every ring still closes'`: after `open(Chills)` and `finish(null)`, each feeling under it is `2 * TAU / 124` wide with `wordAlpha` 1; all other outer cells have `wordAlpha` 0; for every segment with children, its first child starts where it starts and its last ends where it ends (1e-9); each ring covers 0 to 2π in order, with `starts` matching.
  - `'nothing past the fade moves'`: cells whose resting edges are both more than `FADE` from the sensation's edges move less than 1e-9 on screen.
  - `'from rest, the tapped cell stays put on every frame'`: for one sensation, its first feeling, and its last, step 16 ms at a time to the end; the tapped cell's middle never moves more than 1e-9 on screen.
  - `'picking never adds up to a turn'`: 300 picks (a seeded random mix of sensations, feelings, and places, some interrupted after 3 frames), then `open(null)` and `finish(null)`: every segment is back at its resting angle on screen within 1e-9, and `rotation` is within 1e-9 of 0.
  - `'in order round the wheel, a tapped word slides 7° at most'`: every sensation in order, both ways, finishing each.
  - `'no cell is squeezed under narrowest()'`: on that same walk, every closed cell's width ÷ its resting width ≥ `narrowest(layout)` − 1e-9.
  - `'another feeling in the open sensation moves nothing'`.
  - `'reopening a sensation that is still closing starts from where it is'`: open A, finish, open B, 5 frames, open another feeling in A: no segment moves more than 2° on screen in the next 16 ms frame, and it ends fully open.
  - `'held: the word stays put while its sensation and the last one move'`: open A, finish, open a feeling in B with `held` set to it; its middle moves less than 1e-9 on screen each frame.
  - `'the feelings wheel never moves'`: `open` then `moving` is false, and `step` returns 0.

- [ ] **Step 2: Run and see it fail:** `npx vitest run tests/unit/unfold.test.ts`. Expected: no such module.

- [ ] **Step 3: Implement.** Every group is a middle-ring segment with a resting span `[a, b]`, an amount open `at` (0 to 1, springing with `OMEGA`, done within 0.002), and the resting angle `from` it opens out from. Keep every segment's resting `start` and `end` from creation. The rule the tests can't determine on their own:

  ```ts
  /** How far group g, fully open, pushes the resting angle x. */
  const push = (g, x) => {
    const u = angleDiff(x, g.from), lo = g.a - g.from, hi = g.b - g.from;
    if (u > hi) return hi * Math.max(0, 1 - (u - hi) / FADE);
    if (u < lo) return lo * Math.max(0, 1 - (lo - u) / FADE);
    return u;                                  // doubles the sensation about `from`
  };
  const pushed = (x) => sum over groups of g.at * push(g, x);

  // On open(selected), for a group with at === 0 only (one still closing keeps its `from`):
  const m = resting middle of selected;
  g.from = clamp(m - pushed(m), g.a - SLACK, g.b + SLACK);

  // Live angles are stored from the wheel's own zero, so they stay in [0, 2π] and in order:
  const origin = pushed(0);
  live(x) = x + pushed(x) - origin;            // 0 stays 0, and 2π stays 2π, exactly
  ```

  The turn is the change in `origin`, or with `held`, minus the change in that segment's live `mid`. `wordAlpha` is its group's `at`. Groups all share one spring constant and start from a total of at most 1, so they never overlap.

- [ ] **Step 4: Run and see it pass.** Then `npm test`.

- [ ] **Step 5: Commit:** `A sensation opens into the cells near it, so the wheel never turns`

### Task 3: Wire it to the camera, the keys, and the frame loop

**Files:**
- Modify: `src/camera.ts`, `src/controller.ts`, `src/state/store.ts`, `src/main.ts`
- Test: `tests/unit/camera.test.ts`, `tests/unit/controller.test.ts`, `tests/unit/store.test.ts`

**Interfaces:**
- Consumes: `createUnfold`, `Unfold`.
- Produces:
  - `CameraController.shift(rotation: number): void`: adds to the current and target rotation, without starting, ending, or speeding up a move.
  - `Controller.shift(rotation: number): void`: `camera.shift`, and keeps a spin in flight recognized as that spin.
  - `Controller.held(): number | null`: the selected word, when the camera is headed for it at 3 o'clock (its `mid` and the target rotation cancel within 1e-6); else null.

- [ ] **Step 1: Write the failing tests.** In `controller.test.ts`, a `describe('the body wheel opens')` with its own setup: the body layout, an unfold, and after every store change `unfold.open(selected)`; each 16 ms step runs the camera, then `ctl.shift(unfold.step(16, ctl.held()))`.
  - `camera.test.ts`, `'shift moves where it is and where it is headed, and the move still ends'`: mid-spring, shift by 0.1; it settles 0.1 past the old target. At rest, it doesn't start moving.
  - `'picking sensations never moves the camera target on screen'`: tap six sensations in turn on the whole wheel; a place more than 90° from all of them stays within 1e-9 on screen.
  - `'opening a feeling lands it at 3 o\'clock'`: from rest, from a picked word in another sensation, and from an opened word in another sensation: off center by less than 1e-4.
  - `'Review Focus: dragging while it is still opening lands centered'`: open a sensation, after 3 frames drag the ring by two cells and let go; the word it settles on is off center by less than 1e-4.
  - `'Review Focus: a tap catches a spin while it is still opening'`: pick a sensation, after 2 frames fling the whole wheel, after 2 more tap the selected sensation; the camera stops and the state is unchanged.
  - `store.test.ts`, `'outward from a sensation with an even number of feelings is the later middle one, open or not'`: for a sensation with 2 feelings, `centerChild` is the second, at rest and at every 16 ms step of its opening.

- [ ] **Step 2: Run and see them fail:** `npx vitest run tests/unit/camera.test.ts tests/unit/controller.test.ts tests/unit/store.test.ts`

- [ ] **Step 3: Implement.**
  - `centerChild`: compare with `seg.mid + 1e-9`.
  - Controller: `shift` also moves `spinTarget` when it's set. On `settled` in a ring view, when the selected word isn't `held()`, animate the rotation to it (today it returns early and trusts the fling's target).
  - `main.ts`: `mount` creates the unfold from the fresh layout, opens the initial state's sensation, and finishes it **before** the camera and controller are made. `onState` calls `open(s.selected)`; with reduced motion it then does `controller.shift(unfold.finish(controller.held()))`. `frame` steps it first, before anything reads an angle, with the time since its last step (one 60 Hz frame for the first), and asks for another draw while it's moving.

- [ ] **Step 4: Run and see them pass.** Then `npm test`, and `npx playwright test tests/e2e --project=chromium`: all pass.

- [ ] **Step 5: Commit:** `Picking or opening a sensation opens its feelings`

### Task 4: Slivers, lines, and steady words

**Files:**
- Modify: `src/render/wheel.ts`
- Test: `tests/unit/wheel-render.test.ts`

**Interfaces:**
- Consumes: `Segment.sized`, `Segment.wordAlpha`, `Layout.opens`, `narrowest`.
- Produces: `stats.sizes: number[]`, the label size drawn per ring; `stats.lines: number`, the lines drawn this frame. `tests/fw-window.d.ts` and the `__fw` hook expose both.

- [ ] **Step 1: Write the failing tests** on the body wheel, with the file's recording context (extend it to record `moveTo`, `lineTo`, `lineWidth`, and `globalAlpha` at each stroke):
  - `'at rest every feeling is a line and no word'`: `labelsByRing[2]` is 0 and `lines` is 124 on the whole wheel; a line plus its round caps is as long as its word measures; its width is 0.22 × the ring's size; its alpha is 0.35, and 1 with a forced-colors palette.
  - `'an open sensation shows its words; half open, both at half'`: at `wordAlpha` 0.5, the word is drawn at alpha 0.5 and the line at 0.175.
  - `'the sliver at 3 o\'clock in a spin shows its word in full'`: with `preview` on a closed feeling, its bold word is drawn at alpha 1 and it has no line.
  - `'no label changes size as sensations open and close'`: for the cameras at rest and with a place, a sensation, and a feeling opened, `stats.sizes` is the same at every frame of opening, and no label is fitted again after the first frame (`labelFits` is 0).
  - `'a feeling\'s word is never bigger than its sensation\'s'`, and `'a sensation\'s name is at most 0.71 of its cell\'s narrowest height'`, at 390 × 844, 375 × 667, 1133 × 744, and 1440 × 900.
  - `'the feelings and emoji wheels draw no lines'`.
  - Update `'labels never disappear: a tiny whole wheel draws every label on both wheels'`: on the body wheel, rings 0 and 1 draw every word, and ring 2 a line for every feeling.

- [ ] **Step 2: Run and see them fail:** `npx vitest run tests/unit/wheel-render.test.ts`

- [ ] **Step 3: Implement.** On a wheel with `opens`:
  - `ringSize`: the outer ring fits each word to its box's length and `sized × rMid` high, and is never more than the middle ring's size. The inner two fit by length alone, capped at `0.71 × (narrowest resting width in the ring) × narrowest(layout) × rMid`.
  - Every other height that today reads `s.end - s.start` for a label (the fit, the bold one at 3 o'clock, and the opened word's) uses `s.sized`. On the other wheels `sized` is that same width, so one expression serves all three; the hit areas, fills, and outlines keep the live angles.
  - The line runs along the label's own direction, centered, with round caps, in `table.label(…)`, at `0.35 × (1 − wordAlpha)`, or `1 − wordAlpha` in forced colors. The word is drawn at `wordAlpha`, and skipped at 0.

- [ ] **Step 4: Run and see them pass.** Then `npm test`, and `npx playwright test tests/e2e --project=chromium`. `body.spec.ts`'s "portrait phone, Head and eyes opened: the outer ring has labels" now expects lines (`stats.lines`), since opening a place opens no feelings; opening Headache shows its two words.

- [ ] **Step 5: Look at it.** Start the `dev` server in the browser pane. At 390 × 844, 375 × 667, 1133 × 744, and 1440 × 900, in light and dark: at rest, a sensation picked, a feeling opened, and forced colors once. No name touches its cell's line.

- [ ] **Step 6: Commit:** `The body wheel's outer ring rests as slivers with a faint line`

### Task 5: End to end, the docs, and the first PR

**Files:**
- Modify: `tests/e2e/body.spec.ts`, `ACCESSIBILITY.md`, `docs/ROADMAP.md`
- Create: `docs/superpowers/specs/2026-12-13-feels-on-wheels-body-wheel-good-feelings-changes.md`

- [ ] **Step 1: Write the end-to-end tests** in a new `test.describe('the outer ring opens')`, using `__fw.segmentScreenPoint` for every position:
  - picking four sensations in turn leaves a place on the far side of the wheel within 0.5 px of where it was, and Start over puts every place back within 0.5 px;
  - tapping a sliver picks that feeling, shows its card, and opens its sensation (`labelsByRing[2]` is its number of feelings); tapping it again opens the word at 3 o'clock;
  - `/body/chest/racing-heart/scared` loads open and centered, above the card;
  - with a feeling opened, Down past the last one opens the next sensation's first feeling, centered;
  - with reduced motion, one frame after a pick the sensation is fully open;
  - Review Focus: tap a sensation, click About at once, come back: it's fully open. Tap one, switch to Feelings and back to Body at once: it's at rest. No page errors in either.

- [ ] **Step 2: Run them in all five browsers:** `npm run build:test && npx playwright test tests/e2e`. All pass, with the whole suite. Also `npm run build`, `npm run size`, and `npm run test:perf`.

- [ ] **Step 3: Measure** place, sensation, and feeling word sizes, slivers, and open cells at 375 × 667, 390 × 844, 1133 × 744, and 1440 × 900.

- [ ] **Step 4: Update the docs** with those numbers.
  - `ACCESSIBILITY.md`: the two body wheel limitations, "Words on the wheel can be small to tap" and "the names of the places can be very small". Say that picking a sensation makes its feelings large enough to tap on phones.
  - `docs/ROADMAP.md`: the matching two known issues, and the Shipped row's status and plan link: "The look shipped <date>; the words are next".
  - The changes file: the fade, the cap on sensation names, and anything else that differs.

- [ ] **Step 5: Commit, push, and open the PR** with `gh pr create`. In "What and why", say how it was checked, and that a screen reader and a real phone weren't. Say that `public/og/` is redrawn in the second PR, as the spec has it. **Stop for Lucas to try it on his phone.**

---

## Part 2: the words

### Task 6: The list, its cards, and its two rules

Read `src/data/README.md` and follow `src/data/AGENTS.md`.

**Files:**
- Modify: `src/data/wheels/body.json`, `src/data/feelings.json`, `src/data/locales/en.json`, `src/data/README.md`, `src/data/AGENTS.md`
- Test: `tests/unit/data.test.ts`, `tests/unit/content.test.ts`, and the tests that pin counts or racing heart's card

- [ ] **Step 1: Change the rule tests first.**
  - `data.test.ts`: every sensation has **2 to 4** feelings. The list of areas and sensations gains `aching-chest`, `warm-chest`, `light-body`, and `relaxed`, in the spec's order; the counts are 50 and 158.
  - `content.test.ts`: delete `'no sensation is pleasant (Happy or Love) and nothing else'`. The happy-only test keeps `feeling-tall` alone as a card-only sensation. Racing heart, Lash out, and Cry get their new feelings.
  - Add `'each core is reachable from at least 2 areas'`, `'no feeling sits beside itself in the outer ring'`, and `'no more than 4 outer cells in a row share a color'` (each wrapping round).

- [ ] **Step 2: Run and see them fail:** `npx vitest run tests/unit/data.test.ts tests/unit/content.test.ts`

- [ ] **Step 3: Edit `body.json`** from the spec's §2 tables, "New sensations" and "Added to sensations already there", with the feelings in the order the tables list them, and its "Order" for where the new sensations go. A label there maps to its id on the feelings wheel (Disgusted is `physically-disgusted`). Nothing else on the wheel moves.

- [ ] **Step 4: Edit `en.json`.** `sensations`: `aching-chest` "Aching chest", `light-body` "Lightness". `sensationPhrases`: `aching-chest` "An ache in your chest", `light-body` "A feeling of lightness". Moved's definition: "Deeply touched, maybe to tears, by someone's kindness or courage, or by suddenly feeling close."

- [ ] **Step 5: Edit `feelings.json`** so each card agrees with the wheel. These change; the rest already agree, or are at the cap of 4 with their best-backed ones:

  | Feeling | `sensations` |
  |---|---|
  | content | nothing-much, relaxed, warm-chest, light-body |
  | grateful | warm-chest, relaxed |
  | grief | lump-in-throat, aching-chest, heaviness, tight-throat |
  | helpless | heaviness, frozen, give-up, cry |
  | hurt | lump-in-throat, aching-chest, cry, lash-out |
  | left-out | sinking-feeling, hollow-chest, lump-in-throat, be-close |
  | lonely | aching-chest, hollow-chest, be-close, numb-out |
  | nostalgic | aching-chest, warm-chest, lump-in-throat |
  | relieved | light-body, relaxed, weak-knees |
  | uncomfortable | tense-shoulders, restless, knot-in-stomach, back-away |
  | uneasy | knot-in-stomach, restless, butterflies, skin-crawling |
  | worried | fix-things, knot-in-stomach, tense-shoulders |

- [ ] **Step 6: Change the two rules,** and only those, wherever they're stated.
  - `src/data/README.md`, "Feelings under a sensation": "2 or 3" becomes "2 to 4". The "Pleasant feelings … only as the other reading" rule becomes: good feelings follow the same rules as the rest, and a sensation may lead only to good ones. "How to check a change": "2 to 4 feelings".
  - `src/data/AGENTS.md`, step 1: "2 to 4 feelings per sensation", and "happy feelings only as the other reading" goes.

- [ ] **Step 7: Run and see them pass,** then `npm test`. Update the remaining pins: the tree has 216 items, and racing heart's card lists Attracted. Task 1's recorded zooms and rests must pass **unchanged**: if one moves, sizes are following the number of feelings, which is a bug.

- [ ] **Step 8: Commit:** `Body wheel: four new sensations, 34 more feelings, and cards that agree`

### Task 7: The research in public, and everything drawn from the list

**Files:**
- Modify: root `README.md` ("Research behind the body wheel"), `docs/content-review.md`, `public/og/`

- [ ] **Step 1: Update "Research behind the body wheel".**
  - "How it's built", One sensation, several feelings: good feelings no longer come in only as the other reading.
  - "What the research found": being moved, with its warmth, tears, and chills ([Zickfeld](../../reference/zickfeld-kama-muta.md)); attraction and a racing heart ([Hughes](../../reference/hughes-attraction.md)); happiness feeling light ([Hartmann](../../reference/hartmann-lightness.md)); and that measured body signals barely differ between good feelings ([Behnke](../../reference/behnke-positive-emotions-body.md)), so the wheel rests on what people say they feel. Read each note before writing its line, and claim no more than it does.
  - "What isn't research": name the sensations and paths the spec marks **Reasoned** or **Speech**.
  - The "What backs each sensation" line also links this spec's §2.
  - Links in the root README start with `docs/reference/`.

- [ ] **Step 2: Rebuild the review:** `node scripts/make-content-review.mjs`. Read the diff: only the changes in Task 6.

- [ ] **Step 3: Redraw the previews:** `node scripts/make-og-image.mjs`. Only the body wheel's images change; open three and look at them. Run `npx vitest run tests/unit/og.test.ts`.

- [ ] **Step 4: Commit:** `The body wheel's research, review, and link previews match its new list`

### Task 8: Check the whole thing, and the second PR

- [ ] **Step 1: Run everything:** `npm test`, `npm run build`, `npm run size`, `npm run build:test`, `npx playwright test tests/e2e` (five browsers), and `npm run test:perf`.

- [ ] **Step 2: Look for names touching lines, with the final list.** At 320 × 568, 390 × 844, 820 × 1180, 1133 × 744, and 1440 × 900, tap every sensation from Tense shoulders through Weak knees in order, then back, and take a screenshot after each. "Weight on shoulders" and "Lightness" are the tightest. If one touches, lower the 0.71 cap; don't widen the fade.

- [ ] **Step 3: Measure again** as in Task 5, Step 3, and correct the numbers in `ACCESSIBILITY.md`, the roadmap's known issues, and the changes file. Sensation names should be 9.5 px at 390 × 844 and 11.5 px at 1440 × 900.

- [ ] **Step 4: Update the roadmap:** the row is Shipped, with links to the spec, this plan, and the changes file.

- [ ] **Step 5: Commit, push, and open the PR** with `gh pr create`, saying what backs the new words (a link to the spec's §2) and how it was checked. **Stop for Lucas to try it on his phone.**
