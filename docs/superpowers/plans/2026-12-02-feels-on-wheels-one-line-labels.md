# One-line labels Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every label on the wheel is one line, shrinking as far as its cell needs; the two body areas become "Throat/mouth" and "Head/face"; the accessibility docs and roadmap say what that costs.

**Architecture:** `fitLabel` (`src/render/labels.ts`) loses two-line fitting and `wrapAt`, and returns one string. The renderer (`src/render/wheel.ts`) drops `wrapAt` from its fits and caches. `wrapAt` was the only thing the renderer read the frame's `mode` and `ring` for, so those leave `Frame` too: label sizes then follow only the cells, never the app's mode, which is what fixes the jump while a word opens. The area names change in the locale file; docs follow.

**Tech Stack:** TypeScript, Canvas 2D, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-02-feels-on-wheels-one-line-labels-design.md`

## Global Constraints

- US spelling; Oxford commas in prose.
- No test-only code paths in the app.
- Specs and plans already approved, and `docs/content-review.md`, keep "Throat / mouth" and "Head / face" as written.
- Don't redraw `public/og/`: the images have no words on them.
- Work on branch `labels-one-line`; `main` is reached only by a PR.

## Review Focus

1. **Opening a word on a phone:** as the camera zooms from the whole wheel into a ring, every label stays one line and its ring's size only grows (the bug being fixed). Pinned in Task 1, Step 1.
2. **Large text settings (root font 24 px):** long labels shrink on one line, never truncated or dropped while they fit at `min`. Pinned in Task 1, Step 1 (rewritten test).
3. **The opened word and the spin preview's flat word** stay one line through the whole ease (`flatT` 0 to 1). Existing test "mid-ease, the flat lines are never drawn larger than they were fitted at" keeps covering it once it reads `text`.
4. **A label in a very thin cell** still draws, smaller, rather than disappearing (labels never disappear). Pinned in Task 1, Step 1.
5. **The renamed areas everywhere:** card title, breadcrumbs, page title, and the screen reader's tree read "Throat/mouth". Pinned in Task 2, Step 1 via the locale test; the e2e suite has no hard-coded area names to update.

---

### Task 1: One-line fitting

**Files:**
- Modify: `src/render/labels.ts`
- Modify: `src/main.ts:198` (the frame's `mode` and `ring`)
- Modify: `src/render/wheel.ts` (`Frame`'s `mode` and `ring` at lines 22–24, types at lines 56–70, caches at 84–88, `fitted`/`flatBold`/`ringSize`/`openedLabel`/`drawLabel` at 160–255, the `wrapAt` comment and function at 324–331, and their call sites at 386–396, 462–487)
- Test: `tests/unit/labels.test.ts`, `tests/unit/wheel-render.test.ts`

**Interfaces:**
- Produces: `Frame` without `mode` or `ring`. `fitLabel(text: string, measure: Measure, box: { width: number; height: number }, size: { min: number; max: number }): { text: string; px: number } | null`. In `wheel.ts`, `type Fit = { text: string; px: number }`, and `drawLabel(text: string, px: number, bold: boolean, x: number, y: number, angle: number, scale: number, color: string): void`.

- [ ] **Step 1: Write the failing tests**

In `tests/unit/labels.test.ts`, update every existing `fitLabel` assertion from `lines` to `text` (e.g. `toEqual({ text: 'Mad', px: 22 })`), delete the three wrapping tests ("wraps \"Out of Control\"…", both "with wrapAt…"), and add:

```ts
test('never wraps: a long label in a narrow, tall box shrinks on one line', () => {
  const r = fitLabel('Out of Control', measure, { width: 75, height: 60 }, { min: 1, max: 24 })!;
  expect(r.text).toBe('Out of Control');
  expect(measure('Out of Control', r.px)).toBeLessThanOrEqual(75);
});

test('a thin cell still gets its label, smaller (labels never disappear)', () => {
  const r = fitLabel('Out of Control', measure, { width: 60, height: 14 }, { min: 1, max: 24 })!;
  expect(r.text).toBe('Out of Control');
  expect(r.px).toBeLessThan(12);
});
```

Rewrite 'large text settings…' to assert `r!.text === word`, `measure(word, r!.px) <= 170`, and `r!.px >= 18` for each word.

In `tests/unit/wheel-render.test.ts`, replace 'a long core label wraps to two lines in a ring view…' with two tests:

```ts
test('labels never wrap: every drawn label is a whole cell label', () => {
  // Same setup as the old test: body wheel, ring view on ring 0 at 393 × 600, Throat at 3 o'clock.
  // ...draw...
  const whole = new Set(body.segments.map((s) => wheelCellLabel(s.node)));
  for (const t of rec.texts) expect(whole.has(t), t).toBe(true);
  expect(rec.texts).toContain(wheelCellLabel(body.segments[throat]!.node));
});

test('opening a word: as the camera zooms in, labels stay one line and only grow (labels jump while a word opens)', () => {
  // Body wheel, 393 × 650. Cameras at t = 0, 0.1, …, 1 between overviewCamera and ringFocusCamera on ring 0 with
  // Whole body at 3 o'clock (lerp cx, cy, scale; rotation fixed at the ring camera's), each drawn by a fresh renderer.
  // At every t: every drawn text is a whole cell label (as in the test above), and ring 0's one size
  // (sizesByRing(body, rec).get(0)) is ≥ the previous t's.
});
```

Simplify `sizesByRing`'s `lines` to `[text]` only. Remove `mode` and `ring` from every frame the file builds (`frame()` and the literal frames).

- [ ] **Step 2: Run them to see them fail**

Run: `npx vitest run tests/unit/labels.test.ts tests/unit/wheel-render.test.ts`
Expected: FAIL. `text` is undefined on fits; "Throat" and "/ mouth" are drawn as separate texts; mid-zoom, ring 0's labels wrap and later shrink back.

- [ ] **Step 3: Implement one-line fitting**

In `labels.ts`: `fitLabel` returns `{ text, px }` from `shrinkToFit([text], …, ideal, size.min)`, or null; `shrinkToFit` takes one string. Delete `twoLinesOf` and `LINE_HEIGHT`, and rewrite the doc comment (one line, shrinking to `min`; never truncates).

In `wheel.ts`:
- Remove `wrapAt` from `LabelCache`, `flatCache`, `ringCache`, `openedFit`, and from `fitted`, `flatBold`, `ringSize`, and every call site.
- `Fit`, `openedLabel`, the preview's `bold` record, and the flat ease use `text`.
- `drawLabel` draws one string. Remove `LINE_HEIGHT` from this file.
- Remove `mode` and `ring` from `Frame` (and the frame built in `main.ts:198`).
- Delete the `wrapAt` function. Replace its comment (the "Known issues, round two…" block) with: labels are the look of the wheel, so they never disappear; every label is one line and shrinks as far as its cell needs (one-line labels spec, 2026-12-02), so a label's size follows its cell, never the app's mode; the 1 px floor only lets the fitting loop end; every label in a ring shares one size (`ringSize`).

- [ ] **Step 4: Run the unit tests and typecheck**

Run: `npm test && npx tsc --noEmit`
Expected: all pass, no type errors.

- [ ] **Step 5: Commit**

```bash
git add src/main.ts src/render/labels.ts src/render/wheel.ts tests/unit/labels.test.ts tests/unit/wheel-render.test.ts
git commit -m "Labels never wrap: one line, shrinking as far as the cell needs, so nothing jumps while a word opens"
```

### Task 2: "Throat/mouth" and "Head/face"

**Files:**
- Modify: `src/data/locales/en.json:791-792`, `src/data/README.md:145-146`, `README.md:72`, the comment at `src/render/wheel.ts:459`
- Test: `tests/unit/data.test.ts:145`

**Interfaces:**
- Consumes: nothing from Task 1.

- [ ] **Step 1: Update the test**

In `tests/unit/data.test.ts:145`, expect `head: 'Head/face'` and `throat: 'Throat/mouth'`.

- [ ] **Step 2: Run it to see it fail**

Run: `npx vitest run tests/unit/data.test.ts`
Expected: FAIL on the `areas` comparison.

- [ ] **Step 3: Rename**

In `en.json`, set `areas.head` to `"Head/face"` and `areas.throat` to `"Throat/mouth"`. In `src/data/README.md`, the area list says "Head/face, Throat/mouth", and the rule reads: an area's label is one word, or "A/B" for two neighboring places you'd point at together ("Head/face"). In `README.md:72`, spell both the new way. In the `wheel.ts:459` comment, `"Head/face"`.

- [ ] **Step 4: Run all tests**

Run: `npm test && npm run test:e2e -- --project=chromium`
Expected: all pass.

- [ ] **Step 5: Commit**

```bash
git add src/data/locales/en.json src/data/README.md README.md src/render/wheel.ts tests/unit/data.test.ts
git commit -m "Throat/mouth and Head/face: no spaces around the slash, everywhere"
```

### Task 3: Accessibility and roadmap

**Files:**
- Modify: `ACCESSIBILITY.md` (Known limitations), `docs/ROADMAP.md` (Shipped table, Known issues › Layout and labels)
- Create, only if what shipped differs from the spec: `docs/superpowers/specs/2026-12-02-feels-on-wheels-one-line-labels-changes.md`

- [ ] **Step 1: Measure the shipped sizes**

Run the dev server (`preview_start` with name `dev-test`) and read the body wheel's inner-ring label sizes at rest on 375 × 667 and 1024 × 640, and with Chest opened on 393 × 659, the way the spec's sweep did. These replace the spec's "about" figures in Step 2.

- [ ] **Step 2: ACCESSIBILITY.md**

After the bullet "Words on the wheel can be small to tap before you've opened anything", add one: on the body sensations wheel, before you've opened anything, the names of the places can be very small on small screens (about N px on a 375 px wide phone, M px on some tablets held sideways), with Step 1's numbers. To read them, open a place (the wheel zooms in and its words grow), or pinch to zoom the wheel.

- [ ] **Step 3: ROADMAP.md**

Delete the known issue "Labels jump while a word opens". Under Layout and labels, add the small body-wheel labels at rest as a known issue (found 2026-12-02 in the one-line labels sweep; the sizes; the place names are as short as they can be without dropping a place; no fix chosen yet). Add a Shipped row: "One-line labels: labels never wrap, so nothing jumps while a word opens; Throat/mouth and Head/face", Shipped 2026-12-02, with spec and plan links (and *changes*, if Step 4 writes one).

- [ ] **Step 4: Changes file, if needed**

If anything shipped differently from the spec (sizes outside its "about" figures, a different `fitLabel` shape), write the differences in the changes file named above.

- [ ] **Step 5: Commit**

```bash
git add ACCESSIBILITY.md docs/ROADMAP.md docs/superpowers
git commit -m "Accessibility and roadmap: the place names can be small at rest; the label jump is fixed"
```
