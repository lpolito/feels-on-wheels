# The body wheel's closed feelings are a rim

Date: 2026-12-31. Status: approved by Lucas, 2026-12-31. A small change to how the body wheel looks and opens, made in [PR 45](https://github.com/lpolito/feels-on-wheels/pull/45) before it merges.

It replaces two parts of the [good feelings spec](2026-12-13-feels-on-wheels-body-wheel-good-feelings-design.md) (§1): the faint lines, and opening a sensation when it's picked. The rest of that spec stands.

## Why

In PR 45, a closed feeling is a sliver with a faint line where its word goes. Lucas, 2026-12-31: "They look like a loading state." A pale line in place of text is how loading screens look, so another style of line wouldn't fix it.

What the closed ring should do instead, in Lucas's words: "The whole point of the body sensations wheel is to focus on body sensations as opposed to the feelings. So by hiding the feelings on a rim like this, you don't come at it from a feelings first. You come at it from your body sensations first." That's also what the wheel was made for: someone who can't yet name what they feel picks where, then what, and the wheel offers the feelings ([v2 spec](2026-11-08-feelings-wheel-v2-body-wheel-design.md) §1).

**Success:** nothing on the wheel looks unfinished, the sensations are what you see first, and a feeling's word is there as soon as you open its sensation.

**Not goals:** changing the feelings or emoji wheels, the body wheel's words, or how far anything zooms.

## Decisions

| Topic | Decision | Whose |
|---|---|---|
| Closed feelings | A thin rim of color at the wheel's edge, with no words and no lines | Lucas, after trying seven looks |
| Center ring | Bigger: its outer edge moves from 0.37 to 0.42 | Lucas, after trying three sizes |
| What expands a sensation's feelings | Opening the sensation, or picking or opening one of its feelings. Picking a sensation expands nothing | Lucas, after trying three rules |
| Tapping the rim | Picks the feeling you touched, as every other cell does | Lucas, after trying it the other way |
| The rim's depth | About a third of the outer ring | Claude, by eye; tried by Lucas |

## Approaches

All built and tried on the real wheel on 2026-12-31, with PR 46's 158 feelings.

**The closed ring:**

- **Small words.** Every feeling's word stays, fitted to its closed cell, and grows when its sensation opens. They fit: 7.5 px on an iPhone 13, against 8 px on the live site. But 158 feelings up front invite you to scan for a word you like, which is the feelings wheel's job.
- **A rim (chosen).** The calmest, and the only one that puts sensations first. It costs seeing any feeling before you expand its sensation.
- **Dropped:** stripes and a rim without gaps (neighbors of one color merge), dots (still placeholders), and a fade (washed out).

**What expands the feelings:**

- **Every pick,** as in PR 45. The quickest way to see feelings, but the wheel moves on each tap.
- **Only opening.** Nothing moves on a pick, but a picked feeling is a tiny outlined sliver whose word is only on the card.
- **Opening, or a picked feeling (chosen).** Calm while you look for a sensation, and any word you pick can be read on the wheel.

**Tapping the rim picks the sensation,** so you always go through the body first. Lucas tried it and would rather keep taps consistent.

## The design

### Closed

- The rings' edges are **0.12, 0.42, 0.76, 1**, the same as the emoji wheel's. The wheel's outer edge, its place on the page, and the card don't move.
- A closed feeling is drawn from **0.92 to 1**, in its feeling's color. Its sensation reaches out to meet it, from 0.42 to 0.92, with its name centered in that longer cell.
- The faint lines go, in every theme and in forced colors, where the rim's cells are outlined like the rest.
- Names keep the sizes they have in PR 45.

### Expanding

- A sensation's feelings are expanded **while the sensation is opened, or while one of its feelings is picked or opened.** Nothing else expands them. At most one sensation is expanded at a time.
- The feelings grow inward from 0.92 to 0.76 as they widen, and their words fade in. The sensation's cell shortens to match, and its name slides in with it. It's all one motion with the zoom, and instant with reduced motion.
- Where the room comes from, how far cells are pushed, and the wheel never turning on a pick all stay as they are in PR 45.
- **Closing a sensation folds its feelings back.** So does picking the sensation while one of its feelings is picked.
- A link to a sensation or a feeling loads with the feelings already expanded.

### Tapping and keys

- Taps follow what's drawn: the rim picks the feeling, and anywhere from 0.42 to 0.92 picks the sensation. Second taps and double taps open, as today.
- The arrow keys still reach every feeling. Stepping outward from a picked sensation picks its middle feeling, which expands them.
- The screen reader's tree doesn't change: every feeling is listed under its sensation, expanded or not.

### Spinning

With a feeling open, a spin shows the word of each closed feeling as it reaches 3 o'clock. That feeling grows to full depth **along with the outline's glide**, and shrinks back as it leaves. In the trial it pops, and its word crowds the outline; the word should fit inside the outline with room to spare.

## Sizes

With 158 feelings:

| | iPhone 13 | 1440 × 900 |
|---|---|---|
| A closed feeling on the rim | 13 × 30 px | 15.5 × 35 px |
| An open feeling's cell, height | 26 px | 31 px |

A closed feeling is as tall as in PR 45 but a third as long, so it's harder to tap, and still under WCAG AA's 24 px. Its sensation is the easy way in: opening it gives each feeling its full cell.

## Known costs

- **From the whole wheel, seeing a sensation's feelings takes a second tap.**
- **Nothing says what the rim is.** The message asks only what you notice in your body, so a first-time visitor may not know feelings are there until they open something. Worth watching someone new use it before merging.
- **On a phone, opening a place puts the rim off the screen's edge.** Its sensations are what you came for there.

## What else it touches

- **PR 46** goes on top as before. Its link previews (`public/og/`) are redrawn with the rim, so `scripts/make-og-image.mjs` learns to draw it.
- **Tests:** the ones about lines, ring edges, and picking a sensation change. New ones cover what expands for each state, taps on either side of 0.92, the spin, and reduced motion.
- **`ACCESSIBILITY.md` and the roadmap's known issues:** the closed cells' new size.
- **The roadmap's row** for this change, and the good feelings spec's *changes* file, link here.

## Left to the build

- How the drawing, the taps, and the outline share one answer for a cell's edges.
- The rim's exact depth, within a pixel or two, if 0.92 looks uneven at some size.

## Checking it

The unit and end-to-end tests in five browsers, the keyboard in a browser, forced colors, dark mode, and reduced motion. By Lucas, on his phone. A screen reader won't be tried, since its tree doesn't change.
