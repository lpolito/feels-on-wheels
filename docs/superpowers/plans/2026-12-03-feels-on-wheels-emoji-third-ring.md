# Emoji wheel third ring Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give the emoji wheel the feelings wheel's three tiers (6 cores, 39 middle and 30 outer emoji), with every emoji chosen again from every word on the feelings wheel.

**Architecture:** The data does most of it: each feeling's `emoji` in `src/data/feelings.json`, and a three-ring `src/data/wheels/emoji.json`. Middle words with no outer emoji leave gaps in the outer ring, so hit-testing finds the cell that covers a point or nothing, spinning settles on the nearest cell, and the layout stops stretching a ring's last cell to 2π. The camera's zoom rules are not touched.

**Tech Stack:** TypeScript, Vite, Vitest, Playwright, canvas rendering.

**Spec:** The [emoji wheel spec](../specs/2026-12-03-feels-on-wheels-emoji-wheel-design.md) and its [changes](../specs/2026-12-03-feels-on-wheels-emoji-wheel-changes.md); this third ring was approved by Lucas in conversation on 2026-12-03 and is recorded in the changes doc in Task 4. Its decisions:

- Three rings, at 0.12 / 0.42 / 0.76 / 1 (Lucas chose this over two rings and over a fuller middle ring at 0.5–0.8).
- An outer word is on the wheel only under its own middle word, at its feelings-wheel path. Apologetic (under Guilty) and Helpless (under Vulnerable) stay off, since their middle words have no emoji. Nervous has no emoji.
- A gap in the outer ring is empty: tapping it does what tapping off the wheel does.
- Objects: only 💡 for Inspired (Lucas: no one uses 🏆 or 🪤). Worried keeps 😟; Uncomfortable is 😬 and Conflicted 🫤.
- **The zoom stays exactly as it is** (Lucas: "I don't want you touching the Zoom at all"). No edits to `src/camera.ts`, not even comments.

## Global Constraints

- Nothing is committed or pushed until Lucas has seen the wheel in the browser (the `dev` config in `.claude/launch.json`, port 5199) and said so. The work is on branch `emoji-wheel-design` (PR lpolito/feels-on-wheels#37), which already holds an earlier attempt's picks (41 middle emoji, committed with this plan); replace them with "The picks" below.
- No edits to `src/camera.ts`. If a camera test fails, stop and tell Lucas; never change camera code or weaken a camera assertion about the feelings or body wheels.
- No test-only code paths in app code.
- Emoji are Emoji 14.0 or older, stored fully qualified (❤️, not ❤).
- US spelling; serial commas in prose.
- Don't redraw `public/og/` until Lucas has seen the wheel (Task 5).
- Commit messages carry no AI attribution trailer.

## Review Focus

1. A tap in a gap of the outer ring (beside Joy, at rest and with Joy opened): it must not open a neighbor; it closes or clears, as off the wheel. Pinned by Task 1's unit test and Task 3's e2e test.
2. Spinning the outer ring by drag or fling so a gap lands at 3 o'clock: it settles on the nearest outer cell, never a cell elsewhere on the wheel. Pinned by Task 1's `segmentAt` gap tests.
3. A gap at the very start or end of the circle (a wheel whose first middle word, or last, has no outer word): no cell stretched across it, no wrong cell found by wrapping. Pinned by Task 1's synthetic wheel.
4. Old links to a word that's on the feelings wheel but not the emoji wheel (`/emoji/sad/inadequate`, `/emoji/bad/guilty/apologetic`): the not-found hint, not a crash. Pinned in Task 3.
5. The arrow keys in the outer ring step across a gap to the next outer cell; screen readers' tree lists only real cells. Existing `ringNeighbor` and tree tests cover it; Task 3's keyboard test walks into an outer emoji.

## The picks (the data)

Paths in the emoji wheel's order, each with its emoji (75 cells, 75 different emoji):

| Core | Middle (outer) |
|---|---|
| happy 😃 | amazed 🤯 (awe 😲, impressed 👏) · interested 👀 (curious 🤔) · excited 🤩 (thrilled 🥳) · joy 😄 · cheerful 😀 (amused 😂, playful 😛) · satisfied 😊 · calm 😌 (relaxed ☺️, at-peace 🧘) · relieved 😮‍💨 · grateful 🙏 (blessed 😇) · hopeful 🤞 · motivated 💪 (inspired 💡) · proud 🥹 (accomplished 🙌) · confident 😎 (empowered ✊) |
| angry 😠 | annoyed 🙄 (irritable 😾) · frustrated 😤 (fed-up 🤦) · furious 😡 (rage 🤬) · disgusted 🤮 · jealous 😒 |
| love ❤️ | attracted 😍 (desire ❤️‍🔥, aroused 🥵) · affection 🥰 (cared-for 🤗) · connected 🫶 · compassion 🫂 (moved 🥲, sympathy ❤️‍🩹) |
| sad 😢 | heartache 💔 · grief 😭 · lonely 🫥 · hurt 🤕 · disappointed 😞 · down 😔 (defeated 😩) · ashamed 🫠 |
| bad 😖 | embarrassed 😳 (cringe 🫣) · uncomfortable 😬 (out-of-place 👽) · physically-disgusted 🤢 · bored 🥱 · numb 😐 (disconnected 😶‍🌫️) · confused 😕 (conflicted 🫤) · overwhelmed 😵‍💫 (burned-out 😫) |
| scared 😨 | anxious 😰 (worried 😟, suspicious 🤨) · terrified 😱 · shocked 😧 (startled 😦, stunned 😶) |

Emoji newer than Emoji 12.0 (13.0 or later), for the roadmap's boxes list and the version table: 😮‍💨 😶‍🌫️ 😵‍💫 ❤️‍🔥 ❤️‍🩹 (13.1); 🫂 🥲 (13.0); 🥹 🫠 🫥 🫶 🫣 🫤 (14.0). Versions of the rest: 🤯 🤩 🧘 🤬 🤮 🤨 5; 🥳 🥵 🥰 11; 🥱 12; 🤞 🤦 🤢 3; 🤔 😀 😛 😇 😎 🙄 🤗 🤕 😬 😕 😟 😧 😦 😶 1; every other one 0.6 (count it as 1).

---

### Task 1: Gaps in the outer ring

**Files:**
- Modify: `src/model/geometry.ts` (`segmentAt`, `hitTest`; add `cellAt`)
- Modify: `src/model/layout.ts` (the "snap each ring's final end to 2π" loop; the comment on `leaves`)
- Test: `tests/unit/geometry.test.ts`, `tests/unit/layout.test.ts`

**Interfaces:**
- Produces: `cellAt(layout: Layout, ring: number, theta: number): number | null`, the segment on `ring` whose `[start, end)` covers `normAngle(theta)`, or null in a gap. `segmentAt(layout, ring, theta): number` keeps its signature: the covering cell, or in a gap the cell with the nearest edge (angular distance, wrapping around 2π). `hitTest` returns `cellAt`'s answer. `snapRotation` and the controller's callers of `segmentAt` stay as they are.

- [ ] **Step 1: Write the failing tests** with a synthetic gapped wheel, defined once in each test file:

```ts
const gapped: Wheel = {
  id: 'gapped', start: 'happy',
  rings: [{ inner: 0.12, outer: 0.42 }, { inner: 0.42, outer: 0.76 }, { inner: 0.76, outer: 1 }],
  children: [
    { feeling: 'happy', hue: 'happy', children: [{ feeling: 'amazed', children: [{ feeling: 'awe' }] }, { feeling: 'joy' }, { feeling: 'cheerful' }] },
    { feeling: 'sad', hue: 'sad', children: [{ feeling: 'grief', children: [{ feeling: 'empty' }] }] },
  ],
};
// 4 leaves: amazed/awe [0, π/2], joy [π/2, π], cheerful [π, 3π/2], grief/empty [3π/2, 2π]. Ring 2 has awe and empty only.
```

`layout.test.ts`, `describe('a ring with gaps')`:
- `test("the last cell of a ring keeps its own end; it isn't stretched to 2π")`: with sad's child removed (`grief` with no children), awe's `end` is `TAU / 4` (toBeCloseTo, 12), not `TAU`.
- `test('every cell still lies within its parent')`: the existing children-in-parent check, on `buildLayout(gapped)`.

`geometry.test.ts`, `describe('a ring with gaps')`:
- `test('cellAt finds the covering cell, or null in a gap')`: `cellAt(L, 2, awe.mid)` is awe; `cellAt(L, 2, 3π/4)` and `cellAt(L, 2, 5π/4)` are null; `cellAt(L, 1, 3π/4)` is joy.
- `test('segmentAt in a gap settles on the nearest cell, wrapping around')`: `segmentAt(L, 2, 3π/4)` is awe, `segmentAt(L, 2, 5π/4)` is empty, `segmentAt(L, 2, 0.01)` is awe and `segmentAt(L, 2, TAU - 0.01)` is empty.
- `test('hitTest returns null in a gap of the outer ring')`: centered camera, the point at r = 0.88 and θ = 3π/4 hits null; the point at r = 0.59, θ = 3π/4 hits joy.
- `test('snapRotation in a ring with gaps lands on a real cell')`: for rotations −10…10 step 0.137 on ring 2, the returned segment is on ring 2 and its mid is at 3 o'clock.

- [ ] **Step 2: Run them to see them fail**

Run: `npx vitest run tests/unit/geometry.test.ts tests/unit/layout.test.ts`
Expected: FAIL (`cellAt` is not exported; awe's end is 2π; the gap hit returns a cell).

- [ ] **Step 3: Implement** `cellAt` beside `segmentAt` (the binary search, then check `start <= t < end`, also trying the last cell for `t` before the first start); make `segmentAt` fall back to the nearest edge when `cellAt` is null; make `hitTest` use `cellAt`. In `buildLayout`, snap a ring's last cell to `TAU` only when `Math.abs(s.end - TAU) < 1e-9`, and recompute its `mid` only then. Update `leaves`' comment: a leaf is on the outer ring on the wheels of words; on the emoji wheel a middle word with no outer emoji is a leaf on the middle ring.

- [ ] **Step 4: Run the whole unit suite**

Run: `npx vitest run`
Expected: the new tests pass; the existing geometry and layout tests (full rings) still pass. Emoji-wheel tests may fail until Task 2.

### Task 2: The data, three rings, and the unit tests that describe the emoji wheel

**Files:**
- Modify: `src/data/feelings.json` (`emoji` on exactly the 75 feelings in "The picks"; none on any other feeling, Apologetic, Helpless and Nervous included)
- Modify: `src/data/wheels/emoji.json` (rings `[{inner:0.12,outer:0.42},{inner:0.42,outer:0.76},{inner:0.76,outer:1}]`; the tree in "The picks", outer words as `children` of their middle word, in the feelings wheel's order; `start: "happy"`, `labels: "emoji"`, the six cores' `hue` as today)
- Test: `tests/unit/emoji.test.ts`, `tests/unit/card.test.ts`, `tests/unit/wheel-render.test.ts`, and any other unit test that fails only because it describes the old emoji wheel (`camera.test.ts` comments about "two thick rings"; never its assertions on the other wheels)

**Interfaces:**
- Consumes: Task 1's `cellAt`/`segmentAt`.

- [ ] **Step 1: Update the tests to the new wheel**
  - `emoji.test.ts`: the paths test (rename to "6 cores, 39 middle and 30 outer emoji, in the feelings wheel's order") lists the 75 paths in "The picks" order; `emojiByPath` equals the table; `VERSION` holds the 75 emoji with the versions above; `used` has length 75; the rings test (rename "has three rings") expects `[[0.12, 0.42], [0.42, 0.76], [0.76, 1]]`; the path rule test stays as is.
  - `card.test.ts`: Amazed's title `🤯 Amazed`, crumb `😃`; Amazed's Close to is its 12 middle siblings in order (Interested 👀, Excited 🤩, Joy 😄, Cheerful 😀, Satisfied 😊, Calm 😌, Relieved 😮‍💨, Grateful 🙏, Hopeful 🤞, Motivated 💪, Proud 🥹, Confident 😎); Amazed now also has Narrow it down: Awe 😲, Impressed 👏 (follow the card's section order as `cardModel` builds it for a middle word with children on the feelings wheel). Love's Narrow it down: Attracted 😍, Affection 🥰, Connected 🫶, Compassion 🫂.
  - `wheel-render.test.ts`: `EMOJI.size` and `rec.texts.length` are 75; "one size per ring" checks each of the three rings draws at one size, and the outer ring's size at rest on `desk` is over 24 px.

- [ ] **Step 2: Run them to see them fail**

Run: `npx vitest run tests/unit/emoji.test.ts tests/unit/card.test.ts tests/unit/wheel-render.test.ts`
Expected: FAIL against the spike data.

- [ ] **Step 3: Write the data** to match "The picks". Keep `feelings.json`'s formatting (two-space JSON, `emoji` last in each entry, trailing newline).

- [ ] **Step 4: Run the whole unit suite and the build**

Run: `npx vitest run && npm run build`
Expected: all pass. A failing camera assertion: stop and report to Lucas (Global Constraints).

### Task 3: End-to-end tests

**Files:**
- Modify: `tests/e2e/emoji.spec.ts`

- [ ] **Step 1: Update and add tests**
  - `/emoji/happy/amazed`: title `🤯 Amazed`, crumb text `😃Happy` (accessible name `Happy`), first Close to `👀Interested`.
  - New: `/emoji/happy/amazed/awe` opens Awe: title `😲 Awe`, crumbs `😃Happy` then `🤯Amazed`, page title `Awe · Feels on Wheels`.
  - Not found: keep `/emoji/sad/inadequate`; add `/emoji/bad/guilty/apologetic`.
  - New, gaps: open `/emoji/happy/joy`, settle; take the wheel's center from `__fw.camera()` (`cx`, `cy`) and Joy's point from `__fw.segmentScreenPoint('happy/joy')`; tap at `center + (joy − center) × (0.88 / 0.59)` (the outer ring's middle radius over the middle ring's); expect `state.opened` false and `selectedPath` still `happy/joy` (as a tap off the wheel), and the card never shows another word.
  - Keyboard test: after ArrowRight into a middle emoji, ArrowRight again into an outer emoji on a word that has one (start from Happy, step to Amazed); expect a three-part path.
  - axe: add `/emoji/happy/amazed/awe` to the paths.

- [ ] **Step 2: Run them**

Run: `npx playwright test tests/e2e/emoji.spec.ts`
Expected: PASS in all five browsers.

### Task 4: Rules, records, and sources

**Files:**
- Modify: `src/data/README.md` ("The emoji wheel"), `src/data/AGENTS.md`
- Modify: `docs/superpowers/specs/2026-12-03-feels-on-wheels-emoji-wheel-changes.md`
- Modify: `docs/ROADMAP.md` (the boxes known issue), `ACCESSIBILITY.md` (only if a line there is now untrue)
- Create: `docs/reference/dictionary-com-emoji.md`, `docs/reference/leed-emoji-norms.md`, `docs/reference/emoji-dis.md`, `docs/reference/multidimensional-lexicon-of-emojis.md`
- Modify: `docs/reference/emojipedia.md`, `docs/reference/emotag1200.md`, `docs/reference/unicode-cldr-emoji-annotations.md` (takeaways that name old picks), `docs/reference/README.md` (table and Credits), `README.md` (Credits' emoji wheel line)
- Regenerate: `docs/content-review.md`

- [ ] **Step 1: The rules** in `src/data/README.md`. The intro says the cores and the middle and outer words that have a clear one. The bullets become:
  - Each emoji is one word on the feelings wheel, at its place there: a core, a middle word, or an outer word under a middle word that has an emoji; in the feelings wheel's order; each used once. An outer word whose middle word has no emoji stays off, since moving it would change its address (Apologetic, Helpless).
  - A word gets an emoji only when one clearly reads as that word. Evidence: Unicode's names and keywords; how people commonly use it (Emojipedia, Dictionary.com); what people say it means (LEED); which emotions people link to it (Emoji-Dis, the Multidimensional Lexicon of Emojis, EmoTag1200), for the emoji they cover; and that it reads as pleasant under a pleasant core and unpleasant under an unpleasant one. Each source linked to its note.
  - Where two words share the same best emoji, the broader word wins: core over middle, middle over outer. The narrower word takes its next-best emoji or goes without (Heartbroken, since Heartache has 💔).
  - It shows on its cell (unchanged).
  - Faces first, then hearts, hands, eyes, and people where a face doesn't fit, and an object only where it's how people commonly say the feeling (💡 for Inspired; Lucas, 2026-12-03).
  - Emoji 14.0 or older; no count limit (unchanged).
  In `src/data/AGENTS.md`, the emoji wheel line names: one word per emoji at its place, read clearly, the broader word first, visible on its cell, Emoji 14.0 or older.

- [ ] **Step 2: The changes doc.** Replace the "Twelve more middle words" entry with one entry for the redo: every word a candidate, chosen from scratch with the sources above; the broader word wins; a cold check by an agent that never saw the reasons, and what it changed (Awe 😲, Shocked 😧, Stunned 😶, Cringe 🫣, Startled 😦, Burned out 😫; Hopeless, Foolish, Empty, and Protective dropped; Ashamed keeps 🫠 over Mortified); Lucas's calls (third ring over two rings and over a fuller middle ring at 0.5–0.8, with the measured sizes: phone at rest middle 21 px and outer 31 px against two rings' 31 px; 💡 only of the objects; Worried 😟, Nervous without); the gaps and what a tap there does; Apologetic and Helpless left off; that this replaces the earlier picks in "The close calls, settled" and "Numb is 😶"; and the zoom quirk left as is (opening an outer emoji can zoom out a little from its middle word's view, since the outer cells are bigger; Lucas, 2026-12-03, keeps the zoom as tuned). Update the "41 middle cells" sentence in the sideways-screens entry to the new count. Keep "No rule that siblings' emoji look different".

- [ ] **Step 3: The roadmap's boxes issue** lists the 13 emoji above (13.0 or later), in that order.

- [ ] **Step 4: Source notes,** one per new source, in the house format (what it is, author, date, link, usage terms if stated or "not stated", weaknesses, takeaways), read 2026-12-03:
  - Dictionary.com's emoji dictionary (dictionary.com/e/emoji/…): a second editorial description of everyday use; pages for about a third of the emoji.
  - LEED: Rodrigues, Prada, Gaspar, Garrido and Lopes, Behavior Research Methods 50 (2018), doi 10.3758/s13428-017-0878-6, data at osf.io/nua4x: 153 emoji in 2017 Android and iOS designs, rated by 505 Portuguese adults, with free-text meanings coded into categories.
  - Emoji-Dis: Ferré and others, Scientific Data 12:1313 (2025), PMC12307614, data at OSF 10.17605/OSF.IO/WV7UB: 112 faces rated 1–5 on 13 emotions by Spanish speakers.
  - The Multidimensional Lexicon of Emojis: Godard and Holtzman, Frontiers in Psychology 13:921388 (2022), data in its supplementary tables: 359 emoji scored on eight emotions from tweets, positive and negative.
  Then fix takeaways in the existing notes that name superseded picks, add the four to `docs/reference/README.md`'s table and Credits, and to the root README's Credits line. The About page (`page.about`) doesn't change unless it names emoji sources.

- [ ] **Step 5: Regenerate the content review and run the data tests**

Run: `node scripts/make-content-review.mjs && npx vitest run tests/unit/data.test.ts`
Expected: the review rebuilt; tests pass.

### Task 5: Lucas looks, then link previews, checks, and commit

- [ ] **Step 1:** Lucas opens localhost:5199/emoji and says it's good. Fix what he flags, back through the task that owns it.
- [ ] **Step 2:** Redraw the link previews: `node scripts/make-og-image.mjs`; check `public/og/emoji-*.png` show three rings with gaps.
- [ ] **Step 3:** Run everything: `npx vitest run && npm run build && npm run size && npx playwright test tests/e2e`. Expected: all pass.
- [ ] **Step 4:** Commit on `emoji-wheel-design` and push, with a message that says what changed and why; no AI trailer. Update PR lpolito/feels-on-wheels#37's "What and why" with how it was checked (tests, keyboard in a browser, and that no screen reader or real phone check was done).
