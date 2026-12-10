# Emoji Wheel Link Previews Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Redraw the six emoji wheel link previews from the wheel's own cells with Noto's emoji on them, and give them their own alt text.

**Architecture:** `scripts/make-og-image.mjs` keeps its SVG cells and Chromium screenshot; for a wheel with `labels: 'emoji'` it draws every layout cell (no even split) and lays each feeling's emoji over its cell as a positioned element in a bundled Noto font. The alt text gains an optional per-wheel template in the locale, which `ogImage` prefers over `page.imageAlt`.

**Tech Stack:** Node, Vite `ssrLoadModule`, Playwright Chromium, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-10-feels-on-wheels-emoji-previews-design.md`

## Global Constraints

- Branch `emoji-wheel-previews`, stacked on `emoji-wheel-cleanup` (#39) with `gh stack`; never push to `main`. No AI trailer in commits or the PR (Lucas's global instructions override the harness).
- Font: `Noto-COLRv1-noflags.ttf` from noto-emoji release `v2026-09-24-unicode18_0`, path `2D/fonts/`, 3,038,756 bytes, git blob `a88cf77a3b73f883f5c9e860ddc9de5f5de32cf0`. A copy is at `/private/tmp/claude-501/s/086502907697/scratchpad/noto/Noto-COLRv1-noflags.ttf`.
- Tagline unchanged: "Find the word for what you feel". Image size 1200 × 630. Half-wheel framing and geometry unchanged (R 590, center −12.8, 315).
- Emoji size per cell: `min(0.72 × chord, 0.72 × depth, 0.9 × depth / w1, 120)` px, where depth is the cell's ring depth, chord is `2 × rMid × sin(min(Δangle, π) / 2)` at the ring's middle radius, and w1 is the emoji text's measured width at 1 px. The w1 term only binds for pairs.
- Glow: `EMOJI_GLOW` from `src/render/wheel.ts` (color, blur × px). Turn: `labelRotation` from `src/render/labels.ts`.
- The feelings and body images must come out byte-for-byte as committed.
- US spelling; Oxford commas in prose.

## Review Focus

- An emoji Noto can't draw (a future pick): the script stops and names it, rather than publishing the machine's own emoji. Owned by Task 2, Step 3.
- Pairs (😭😭, 😡🖕, 🙏😇) and joined emoji (❤️‍🩹, 😮‍💨): each stays inside its cell, and a joined emoji draws as one picture. Task 2, Step 6.
- Cells on the left of the image: emoji read upright, not upside down. Task 2, Step 6.
- At chat size (about 300 px wide) the core's emoji and the wider cells' emoji still read. Task 2, Step 6.
- The other fourteen images unchanged. Task 2, Step 5.

---

### Task 1: The emoji wheel's own alt text

**Files:**
- Modify: `src/data/types.ts` (`WheelText`), `src/og.ts` (`ogImage`), `src/data/load.ts:119` (the optional-keys loop), `src/data/locales/en.json` (`wheels.emoji`)
- Test: `tests/unit/og.test.ts`, `tests/unit/content.test.ts`

**Interfaces:**
- Produces: `WheelText.imageAlt?: string`, a template with `{wheel}` and `{wedge}`; `ogImage(route, table, locale, altTemplate)` keeps its signature and uses `locale.wheels[w.wheel]?.imageAlt ?? altTemplate`.

- [ ] **Step 1: Write the failing tests**

In `og.test.ts`, the 'alt text names the wheel and the wedge' test's emoji line becomes:

```ts
expect(ogImage(route('/emoji/happy/amazed'), table, locale, ALT).alt).toBe('The emojis wheel with its Happy emoji in front, beside the words "Feels on Wheels: Find the word for what you feel".');
```

In `content.test.ts`, under 'link previews', add `test("the emoji wheel's alt text quotes the same tagline, and names the wheel and wedge")` asserting `en.wheels.emoji.imageAlt` contains `shown`, `'{wheel}'`, and `'{wedge}'` (same derivation of `shown` as the test above it).

- [ ] **Step 2: Run them and see them fail**

Run: `npx vitest run tests/unit/og.test.ts tests/unit/content.test.ts`
Expected: FAIL: the emoji alt still says "wedges"; `imageAlt` is undefined.

- [ ] **Step 3: Implement**

Add `imageAlt?: string` to `WheelText` with a doc comment ("The link preview's alt text for this wheel, when it isn't `page.imageAlt` (emoji previews spec)"). Add `'imageAlt'` to the `['switchName', 'title']` empty-value check in `load.ts`. Set `wheels.emoji.imageAlt` in `en.json` to:

`The {wheel} with its {wedge} emoji in front, beside the words "Feels on Wheels: Find the word for what you feel".`

and use it in `ogImage` as in Interfaces.

- [ ] **Step 4: Run the tests and see them pass**

Run: `npx vitest run`
Expected: all pass.

- [ ] **Step 5: Commit**

```bash
git add src/data/types.ts src/og.ts src/data/load.ts src/data/locales/en.json tests/unit/og.test.ts tests/unit/content.test.ts
git commit -m "Emoji wheel previews: alt text that says the emoji are in front"
```

### Task 2: Draw the emoji on the emoji wheel's previews

**Files:**
- Create: `scripts/fonts/Noto-COLRv1-noflags.ttf`, `scripts/fonts/NotoColorEmoji-OFL.txt`
- Modify: `scripts/make-og-image.mjs`, `public/og/emoji-*.png` (redrawn), `AGENTS.md` ("Social preview images"), `docs/superpowers/specs/2026-12-03-feels-on-wheels-emoji-wheel-changes.md:59`, `docs/ROADMAP.md`

**Interfaces:**
- Consumes: `loadData().feelings[id].emoji`; `layout.segments` (`ring`, `start`, `end`, `hue`, `node`); `EMOJI_GLOW` (`src/render/wheel.ts`); `labelRotation` (`src/render/labels.ts`).

- [ ] **Step 1: Keep the other images to compare against**

Run: `mkdir -p /private/tmp/claude-501/s/086502907697/scratchpad/og-before && cp public/og/core-*.png public/og/body-*.png /private/tmp/claude-501/s/086502907697/scratchpad/og-before/`

- [ ] **Step 2: Add the font**

Copy the font from the Global Constraints path and check `git hash-object` gives the blob there. `NotoColorEmoji-OFL.txt` is the release's `2D/fonts/LICENSE` with a first line `Copyright 2021 Google Inc. (https://github.com/googlefonts/noto-emoji)` and a blank line, laid out like `scripts/fonts/OFL.txt`.

- [ ] **Step 3: Load the font and check it covers the wheel**

In the script, a second `@font-face` (`font-family: NotoEmoji`, the ttf as a base64 data URL, `format('truetype')`, `font-display: block`), loaded with `document.fonts.load('100px NotoEmoji', '😀')`. Then, for every distinct emoji on the emoji wheel, draw it on an `OffscreenCanvas` at 40 px in `NotoEmoji` and in `sans-serif`; if the pixels are identical, throw `Error('Noto does not draw: …')` listing them. Credit Noto in the header comment the way Inter is credited (release, URL, license file). Update the header's "Rerun and commit" line to name `emoji` in `src/data/feelings.json`.

- [ ] **Step 4: Draw the emoji wheel from its cells**

In `wheelSvg` (or a sibling the loop picks when `wheel.labels === 'emoji'`): one cell per layout segment, turned by `-featured.mid`, with the same fills and stroke; the even split stays for the other wheels. For each cell with an emoji: size per Global Constraints (w1 measured in the page at 100 px and divided by 100), centered at the cell's middle radius and angle, rotated by `labelRotation(angle)`, with `filter: drop-shadow(0 0 ${EMOJI_GLOW.blur × px}px ${EMOJI_GLOW.color})`. Center each on its picture, not its line: measure the rise once in the page as `emojiRise` does (draw 😀 at 100 px with `textBaseline: 'middle'`, find the painted rows' middle, alpha > 40) and move each emoji down its own turned "down" by rise × px. Emoji sit in an absolutely positioned layer above the SVG, cleared per image.

- [ ] **Step 5: Redraw and compare**

Run: `node scripts/make-og-image.mjs`
Expected: "20 images in public/og/…". Then `for f in /private/tmp/claude-501/s/086502907697/scratchpad/og-before/*.png; do cmp "$f" "public/og/$(basename "$f")"; done` prints nothing, and `git status --short public/og` lists only the six `emoji-*.png`.

- [ ] **Step 6: Look at all six**

Read each `public/og/emoji-*.png` at full size, then a copy scaled to 300 px wide (`sips -Z 300`, into the scratchpad). Check against the approved throwaway (`/private/tmp/claude-501/s/086502907697/scratchpad/og-spike/noto-half-*.png`): the same sizes, Noto's faces, upright on the left, pairs inside their cells, ❤️‍🩹 and 😮‍💨 as single pictures, the core's emoji readable at 300 px.

- [ ] **Step 7: Move the rules with it**

- `AGENTS.md` "Social preview images": the emoji wheel's images show its cells with each feeling's emoji, drawn with Noto Color Emoji (`scripts/fonts/`), so changing an emoji pick (`emoji` in `src/data/feelings.json`) or the emoji wheel's cells also needs a redraw; the other images still have no words. The alt text line names `wheels.emoji.imageAlt` beside `page.imageAlt`.
- The emoji wheel changes doc, line 59: after "Swapping an emoji never needs a redraw", say that stopped holding when the previews gained their emoji, linking `2026-12-10-feels-on-wheels-emoji-previews-design.md`.
- `docs/ROADMAP.md`: delete the "emoji wheel's link previews still show two rings" item under Known issues › Link previews; add a Shipped row after the emoji wheel's: "Emoji wheel link previews with the emoji on them, in Noto's artwork" | Shipped 2026-12-10 | spec, plan links.

- [ ] **Step 8: Run everything**

Run: `npx vitest run && npm run build`
Expected: all pass, build succeeds.

- [ ] **Step 9: Commit**

```bash
git add scripts/ public/og/ AGENTS.md docs/
git commit -m "Emoji wheel previews: the wheel's own cells with Noto's emoji on them"
```

### Finish

- [ ] Run `gh stack submit` to push `emoji-wheel-previews` and open its PR on top of #39, with the repo's PR template: what and why (how it was checked: tests and the images looked at; no screen reader or phone check, and no end-to-end run since nothing in the app changed), and the before and after for Happy.
