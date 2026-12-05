# Emoji Wheel Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A third wheel, after Feelings and Body, that draws the device's own emoji in place of words: six cores and 29 middle words, each with a soft dark glow, and a card that stays on the emoji wheel.

**Architecture:** The emoji wheel is a wheel file like the others whose nodes are feelings, so paths, routes, the screen reader's tree and the card's sections work unchanged. A new `labels: 'emoji'` field on the wheel (copied onto `Layout`) switches three things: the drawn wheel's cell text (each feeling's `emoji` from `feelings.json`), the renderer's emoji sizing, glow and fade, and the card's emoji links with no jump out.

**Tech Stack:** TypeScript, canvas 2D, custom elements, Vitest (happy-dom), Playwright under `wrangler dev`.

**Spec:** `docs/superpowers/specs/2026-12-03-feels-on-wheels-emoji-wheel-design.md`

## Global Constraints

- Emoji 14.0 (2021) or older; stored fully qualified (❤️ is U+2764 U+FE0F).
- Each emoji is one feelings-wheel word and is used once; the cell draws nothing but the emoji (and its glow).
- Every emoji's spoken name is its feeling's word: tree, card links, breadcrumbs, page title. The switch is spoken "Emoji".
- The emoji wheel's card never links to another wheel: no "A happy feeling." link, no "See … on the feelings wheel".
- The feelings and body wheels look and behave exactly as before, including their shared rest view.
- US spelling. No `Co-Authored-By` or other AI trailer in commits or the PR. Work on branch `emoji-wheel-design` (already holds the spec); open a PR; never push to `main`.
- No test-only code paths (no flags or hooks that change app behavior for tests).
- Don't add the `screenshots` label or run Chromatic unless Lucas asks.
- Don't redraw `public/og/` until Lucas has used the wheel and the emoji are settled (Task 6).

## Review Focus

1. **ZWJ sequences (😮‍💨, 😵‍💫) are one glyph.** They must size like any other emoji, not shrink for their UTF-16 length; the label measure's per-character tracking is for words. Test in Task 2.
2. **Theme change and forced colors.** Sprites must not keep a light-theme glow after a switch to dark, and forced colors (drawn live, no sprites) still draws every emoji. Test in Task 2.
3. **A middle word that's on the feelings wheel but not the emoji wheel** (`/emoji/happy/proud`) gets today's not-found message, and `/emoji` alone rests on Happy. Test in Task 4.
4. **The Back to pill never appears on the emoji wheel**, and switching to it from a body-wheel jump drops the pill. Test in Task 3.
5. **Keyboard on a two-ring wheel:** arrow keys move through cores and middle emoji and Enter opens, with the tree reading words. Test in Task 4.

---

### Task 1: The emoji wheel's data

**Files:**
- Modify: `src/data/types.ts` (Wheel, Feeling comment), `src/model/layout.ts` (Layout, buildLayout), `src/data/load.ts` (validateWheel, validateLocale), `src/data/feelings.json`, `src/data/wheels/index.ts`, `src/data/locales/en.json`
- Create: `src/data/wheels/emoji.json`
- Test: `tests/unit/data.test.ts`, `tests/unit/layout.test.ts`, `tests/unit/camera.test.ts`, new `tests/unit/emoji.test.ts`

**Interfaces:**
- Produces: `Wheel.labels?: 'emoji'`; `Layout.labels: 'words' | 'emoji'` (from `wheel.labels ?? 'words'`); wheel id `'emoji'`, third in `wheelSources` with `suggests: 'core'`; `Feeling.emoji` filled for the 35 feelings below.

- [ ] **Step 1: Write the failing tests**

In `tests/unit/emoji.test.ts`, the version list is the spec's (exact copy):

```ts
const VERSION: Record<string, number> = {
  '😀': 1, '🤩': 5, '🥳': 11, '😊': 1, '😌': 1, '😮‍💨': 13.1, '🥹': 14, '😎': 1,
  '😠': 1, '🙄': 1, '😤': 1, '😡': 1, '😒': 1,
  '❤️': 1, '😍': 1, '🥰': 11, '🫂': 13,
  '😢': 1, '💔': 1, '😭': 1, '🥺': 11, '😞': 1,
  '😖': 1, '😳': 1, '😬': 1, '🤢': 3, '🥱': 12, '🫥': 14, '😕': 1, '😵‍💫': 13.1,
  '😨': 1, '😰': 1, '😟': 1, '😱': 1, '😲': 1,
};
test('the emoji wheel: 6 cores and 29 middle emoji, in the feelings wheel\'s order', () => {
  // paths, center out, in order
  expect(paths(emojiWheel)).toEqual([
    'happy', 'happy/amazed', 'happy/excited', 'happy/satisfied', 'happy/calm', 'happy/relieved', 'happy/grateful', 'happy/confident',
    'angry', 'angry/annoyed', 'angry/frustrated', 'angry/furious', 'angry/jealous',
    'love', 'love/attracted', 'love/affection', 'love/compassion',
    'sad', 'sad/heartache', 'sad/grief', 'sad/hurt', 'sad/disappointed',
    'bad', 'bad/embarrassed', 'bad/uncomfortable', 'bad/physically-disgusted', 'bad/bored', 'bad/numb', 'bad/confused', 'bad/overwhelmed',
    'scared', 'scared/anxious', 'scared/nervous', 'scared/terrified', 'scared/shocked',
  ]);
});
test('each emoji, by feeling', () => {
  expect(emojiByPath(emojiWheel)).toEqual({ happy: '😀', 'happy/amazed': '🤩', 'happy/excited': '🥳', 'happy/satisfied': '😊',
    'happy/calm': '😌', 'happy/relieved': '😮‍💨', 'happy/grateful': '🥹', 'happy/confident': '😎', angry: '😠', 'angry/annoyed': '🙄',
    'angry/frustrated': '😤', 'angry/furious': '😡', 'angry/jealous': '😒', love: '❤️', 'love/attracted': '😍', 'love/affection': '🥰',
    'love/compassion': '🫂', sad: '😢', 'sad/heartache': '💔', 'sad/grief': '😭', 'sad/hurt': '🥺', 'sad/disappointed': '😞', bad: '😖',
    'bad/embarrassed': '😳', 'bad/uncomfortable': '😬', 'bad/physically-disgusted': '🤢', 'bad/bored': '🥱', 'bad/numb': '🫥',
    'bad/confused': '😕', 'bad/overwhelmed': '😵‍💫', scared: '😨', 'scared/anxious': '😰', 'scared/nervous': '😟',
    'scared/terrified': '😱', 'scared/shocked': '😲' });
});
test('every emoji in feelings.json is Emoji 14.0 or older', () => {
  for (const [id, f] of Object.entries(feelings)) if (f.emoji) expect(VERSION[f.emoji], id).toBeLessThanOrEqual(14);
});
```

In `tests/unit/data.test.ts`:
- `validateWheel rejects a feeling with no emoji on an emoji wheel` and `… a repeated emoji` (both throw `DataError`).
- Rename and change `every wheel but the first needs backTo text`: every wheel but the first **whose labels are words** needs `backTo`; the emoji wheel validates without one.
- Update `the wheel list is core then body; each suggests the other` to `core, body, emoji`; emoji suggests `core`.
- `validateLocale` needs `titles.wheelDescriptions.emoji` (already enforced for every wheel but the first: just add the string).

In `tests/unit/layout.test.ts`: `buildLayout copies labels: emoji wheel is 'emoji', the others 'words'`.

In `tests/unit/camera.test.ts`: `adding the emoji wheel doesn't change the shared rest view`: `sharedSizes([core, body, emoji])` equals `sharedSizes([core, body])`.

- [ ] **Step 2: Run them to see them fail**

Run: `npx vitest run tests/unit/emoji.test.ts tests/unit/data.test.ts tests/unit/layout.test.ts tests/unit/camera.test.ts`
Expected: FAIL (no emoji wheel; `labels` undefined).

- [ ] **Step 3: Implement**
  - `emoji.json`: `"id": "emoji"`, `"start": "happy"`, `"labels": "emoji"`, rings `[{ "inner": 0.12, "outer": 0.5 }, { "inner": 0.5, "outer": 1 }]` (a starting point; adjust after looking in Task 4 if the cores' emoji look cramped), the six cores with the same `hue` names as `core.json`, each with the middle words above as children.
  - `feelings.json`: an `emoji` on each of the 35 feelings above, nothing else changes.
  - `validateWheel`: for `labels === 'emoji'`, every node is a feeling with an emoji, and no emoji repeats; any other `labels` value fails.
  - `validateLocale`: the `backTo` rule skips wheels with `labels === 'emoji'`.
  - `en.json`: `wheels.emoji` = `{ "switch": "😀", "switchName": "Emoji", "name": "Emoji wheel", "hintTitle": "How are you feeling?", "hintTouch": "Tap, spin, or zoom to explore, or {link}.", "hintPointer": "Click, spin, zoom, or use the arrow keys to explore, or {link}.", "hintLink": "start from words instead" }`; `titles.wheelDescriptions.emoji` = `"The feelings wheel in emoji: find the face for what you feel."`
  - Update the `Feeling.emoji` comment in `types.ts` to point at the emoji wheel.

- [ ] **Step 4: Run the whole unit suite**

Run: `npm test`. Expected: PASS, after updating any count of wheels or routes that existing tests pin (site/sitemap, route tests) to include the 35 emoji paths.

- [ ] **Step 5: Commit**

```bash
git add src/data src/model/layout.ts tests/unit
git commit -m "Emoji wheel: its data, an emoji on 35 feelings, and validation"
```

### Task 2: The drawn wheel shows emoji

**Files:**
- Create: `src/data/emoji.ts`
- Modify: `src/i18n.ts` (`wheelCellLabel`), `src/render/wheel.ts`, `src/render/sprites.ts`
- Test: `tests/unit/wheel-render.test.ts`, `tests/unit/sprites.test.ts`

**Interfaces:**
- Consumes: `Layout.labels`, `Feeling.emoji` (Task 1).
- Produces: `emojiOf(id: FeelingId): string | undefined` in `src/data/emoji.ts` (reads `feelings.json`); `wheelCellLabel(n: NodeRef, labels: Layout['labels'] = 'words'): string`; `SpriteCache.draw(g, text, px, color, x, y, rot, glow?: Glow)` with `type Glow = { color: string; blur: number }` exported from `sprites.ts`.

- [ ] **Step 1: Write the failing tests** (in `wheel-render.test.ts`, with an `emoji` layout from `buildLayout(wheels[2], home)`; extend `Rec` with `alphaAt: number[]` and `shadowAt: { blur: number; color: string }[]`, recorded at each `fillText`)
  - `the emoji wheel draws each cell's emoji and no words`: every entry of `rec.texts` is one of the 35 emoji.
  - `emoji fill their cells: at rest on a phone, outer emoji are bigger than words' 24 px cap`: on `frame(phone)` the outer ring's px (from `sizesByRing`) is `> 24`, and still one size per ring.
  - `a ZWJ emoji fits like any other`: with `fakeWidth` treating a whole emoji (one grapheme) as `px * 1.2` wide, 😮‍💨's ring size equals what 😀's would be (no per-UTF-16-unit tracking).
  - `every emoji has the soft dark glow`: each `shadowAt` entry has `blur > 0` and color `EMOJI_GLOW.color`; the feelings wheel's labels still have `blur === 0`.
  - `a dimmed emoji fades`: with `lit = litMask(emoji, idx('sad'))`, emoji outside Sad are drawn at `alphaAt === EMOJI_DIM_ALPHA` and Sad's at `1`.
  - `forced colors draws every emoji live, with no sprites` (palette `forced: true`).
  - In `sprites.test.ts`: `a glow is part of a sprite's key`: the same text, px and color with two different glows renders twice.

- [ ] **Step 2: Run them to see them fail**

Run: `npx vitest run tests/unit/wheel-render.test.ts tests/unit/sprites.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement**
  - `wheelCellLabel`: on `'emoji'`, a feeling's `emojiOf(id)`; renderer builds `texts` with `layout.labels`.
  - Renderer, when `layout.labels === 'emoji'`:
    - **Size:** `maxPx` isn't capped at 16/24 px; use `Math.floor(R / 2)` (quantized to whole px so pinch frames still reuse fits). `fitLabel`'s height ratio still bounds each ring; one size per ring is unchanged.
    - **Measure:** emoji are measured exactly (`g.measureText` at the size, cached by text and px), without the per-character tracking term.
    - **Glow:** `export const EMOJI_GLOW = { color: 'rgba(0,0,0,.45)', blur: 0.18 }` (blur as a fraction of px; tune by eye on all six cores in both themes); set as the shadow for every emoji draw, live or sprite.
    - **Fade:** `export const EMOJI_DIM_ALPHA = 0.4` (tune by eye against `FADE` 0.72 in `colors.ts`), as `globalAlpha` for unlit emoji, cross-fading with `fadeT` like the fills.
    - The opened emoji, the flat word and the spin preview's bold word follow the same rules (bold has no effect on emoji).
  - Sprites: `render` pads the canvas by the glow's blur and bakes the shadow in; the key includes the glow.

- [ ] **Step 4: Run the unit suite**

Run: `npx vitest run`. Expected: PASS, with every feelings- and body-wheel render test unchanged.

- [ ] **Step 5: Commit**

```bash
git add src/data/emoji.ts src/i18n.ts src/render tests/unit
git commit -m "Emoji wheel: draw each feeling's emoji, as big as its cell, with a soft glow, fading when dimmed"
```

### Task 3: The card on the emoji wheel

**Files:**
- Modify: `src/ui/card.ts`, `src/main.ts` (the `jump` line in `mount`)
- Test: `tests/unit/card.test.ts`, `tests/unit/back-to.test.ts` or `tests/e2e/body.spec.ts` (whichever already covers the pill)

**Interfaces:**
- Consumes: `Layout.labels`, `emojiOf` (Tasks 1–2).
- Produces: `Row.emoji?: string`; `CardModel` `selected` and `opened` gain `emoji?: string`.

- [ ] **Step 1: Write the failing tests** (in `card.test.ts`, `const emoji = buildLayout(wheels[2]!, home)`)
  - `the emoji card: emoji then word in the title, emoji crumbs and rows, no jump`: `cardModel(emoji, feelings, opened('happy/amazed'), undefined)` gives `title: 'Amazed'`, `emoji: '🤩'`, `crumbs: [{ index, label: 'Happy', emoji: '😀', hue: 'happy', path: 'happy' }]`, sections exactly `[text (definition, no core), list (You might notice), links 'Close to' inline with rows Excited 🥳, Satisfied 😊, Calm 😌, …]` and no `jump` section.
  - `a core's emoji card lists its middle emoji under Narrow it down`.
  - `rendered: the title's emoji is aria-hidden; each emoji link shows the emoji and is named by its word`: in `FwCard`, the crumb link's text is `😀` and its `aria-label` is `Happy`; the title reads `Amazed` to assistive tech.
  - `the feelings and body cards are unchanged` (existing tests keep passing; rows there have no `emoji`).
  - Pill: `after a jump from the body wheel to the feelings wheel, switching to the emoji wheel drops Back to`.

- [ ] **Step 2: Run them to see them fail**

Run: `npx vitest run tests/unit/card.test.ts`. Expected: FAIL.

- [ ] **Step 3: Implement**
  - `cardModel`: on an emoji layout, rows, crumbs and the model carry `emoji` from `emojiOf`, and `jump` is ignored.
  - `main.ts` `mount`: `jump` is `undefined` for the first wheel and for any layout with `labels === 'emoji'`.
  - `FwCard`: a row or crumb with `emoji` shows the emoji as its text with `aria-label` = its label; the title shows `<span aria-hidden="true">emoji</span>` and a space before the word. Size and spacing next to the dot are the builder's (spec §9).

- [ ] **Step 4: Run the unit suite**

Run: `npx vitest run`. Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/ui/card.ts src/main.ts tests
git commit -m "Emoji wheel: its card names the feeling, shows emoji for links, and stays on the emoji wheel"
```

### Task 4: The switch, addresses and the keyboard, end to end

**Files:**
- Modify: whatever the tests show needs it (expected: none beyond Tasks 1–3; `wheel-switch.ts` only if 😀 doesn't fit at 320 px)
- Test: `tests/e2e/wheel.spec.ts`, `tests/e2e/routes.spec.ts`, `tests/unit/og.test.ts`, `tests/unit/meta.test.ts`

- [ ] **Step 1: Write the failing tests**
  - e2e `the switch has a third option, 😀, named Emoji, and it fits beside the toolbar at 320 px` (buttons ≥ 44 px tall, no overlap with the toolbar).
  - e2e `/emoji rests on Happy; /emoji/happy/amazed opens Amazed's card; /emoji/happy/proud is not found`.
  - e2e `keyboard on the emoji wheel`: Tab onto the wheel, arrow keys move between cores and into middle emoji, Enter opens; the tree's focused item reads the word.
  - e2e `the emoji wheel's start message links to the feelings wheel`.
  - unit `og: /emoji/happy/amazed previews og/emoji-happy.png, alt naming the emoji wheel and Happy`; `meta: the title is "Amazed · Feels on Wheels"`.

- [ ] **Step 2: Run them**

Run: `npx playwright test tests/e2e/wheel.spec.ts tests/e2e/routes.spec.ts --project=chromium` and `npx vitest run tests/unit/og.test.ts tests/unit/meta.test.ts`
Expected: the new tests fail only where something's missing; fix it in the smallest place.

- [ ] **Step 3: Look at it**

Start the dev server with `preview_start` and check the emoji wheel on a phone size and a computer size, in both themes: emoji size, the glow on all six cores, dimming, the card. Adjust the ring radii (Task 1), `EMOJI_GLOW` and `EMOJI_DIM_ALPHA` (Task 2) by eye if needed.

- [ ] **Step 4: Run every test in every browser**

Run: `npm run build && npm test && npm run size && npm run test:e2e`. Expected: PASS in all five browser projects, and the bundle within its size budget.

- [ ] **Step 5: Commit**

```bash
git add tests src
git commit -m "Emoji wheel: the switch, its addresses and the keyboard, end to end"
```

### Task 5: The rules, sources, and docs

**Files:**
- Modify: `src/data/README.md`, `docs/reference/README.md`, `README.md` (Credits), `ACCESSIBILITY.md`, `docs/ROADMAP.md`, `tests/screenshots/devices.ts`, `AGENTS.md`
- Create: `docs/reference/unicode-cldr-emoji-annotations.md`, `docs/reference/emotag1200.md`

- [ ] **Step 1: Write the content**
  - `src/data/README.md`: a section "The emoji wheel" with the spec §4 rules (one word per emoji, used once; evidence order; siblings told apart at a glance; faces first; Emoji 14.0 or older; fully qualified; no count limit), and the five close calls as open questions for Lucas. List the emoji wheel's files in "Which files these rules cover" (`src/data/wheels/emoji.json`, the `emoji` field in `feelings.json`).
  - Two source notes in the style of the existing ones (what it is, its license, how the project uses it), quoting a few words at most. Add both to the Credits list in `docs/reference/README.md` and the root README's Credits.
  - `ACCESSIBILITY.md` known limitations: the spec §6 text (looks different on each device; empty boxes on older devices, naming them; each card names the feeling in words, and screen readers read words).
  - `docs/ROADMAP.md`: a Shipped row ("Emoji wheel: …", spec and plan links), delete the Emoji wheel idea and its table row, repoint links to `#emoji-wheel`, and add the empty-boxes known issue with the stand-in fix. Keep the five close calls and About's "two wheels" open in the known issues or ideas, since they're still Lucas's.
  - Screenshots: add `{ name: 'emoji wheel', path: '/emoji' }` and `{ name: 'emoji feeling opened', path: '/emoji/happy' }` to `SCREENS`; change AGENTS.md's "120" to "158" and its labeled-PR figure to match.

- [ ] **Step 2: Check**

Run: `npm test`. Expected: PASS. Don't capture screenshots or run Chromatic (`npm run screenshots` clears `test-results/`, and Chromatic is only when Lucas asks).

- [ ] **Step 3: Commit**

```bash
git add src/data/README.md docs README.md ACCESSIBILITY.md tests/screenshots AGENTS.md
git commit -m "Emoji wheel: its rules, two sources, the known issue, and two screenshot screens"
```

### Task 6: Link previews, once the emoji are settled

Only after Lucas has used the wheel on the PR's preview link and settled the close calls.

- [ ] **Step 1:** Run `node scripts/make-og-image.mjs`. Expected: six new `public/og/emoji-<core>.png`, and no change to the existing 14 images (`git status public/og` shows only new files).
- [ ] **Step 2:** Run `npx vitest run tests/unit/og.test.ts`. Expected: PASS.
- [ ] **Step 3: Commit**

```bash
git add public/og
git commit -m "Emoji wheel: link-preview images"
```

### Finishing

Open the PR from `emoji-wheel-design`. Its "What and why" says how it was checked: the tests, the keyboard in a browser, and which hand checks (a screen reader, a real phone, Windows 10) weren't done. Leave out the `screenshots` label.
