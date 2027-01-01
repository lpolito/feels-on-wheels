# The body wheel's colors

Date: 2027-01-01. Status: approved by Lucas, 2027-01-01. A palette change, with as little code as it needs.

It replaces the place colors from [v2](2026-11-08-feelings-wheel-v2-body-wheel-design.md) (§5) and [v2.1](2026-11-08-feelings-wheel-v2.1-design.md) (§7.2), and their later fixes.

## Why

Lucas, 2026-12-31: "I really hate the body sensation colors." White words force every color dark, so yellow turns olive and orange turns brown.

**Success:** Lucas likes looking at it, light and dark mode look like the same wheel, and every word is easy to read.

**Not goals:** anything but the palette and the card's dot. The feelings' colors, the rest of the card, the other wheels, the "more contrast" lines, and the app's icon stay as they are.

## Approaches

All tried on the real wheel on 2027-01-01. Lucas chose the last.

- **Blues and purples.** The blues gathered on one side and the purples on the other, and Lucas doesn't like those tones.
- **Grays and a dark center.** Gray cells look disabled, and a center treated differently felt odd.
- **Garden with white words.** Needs dark colors again: sand turns brown, oat olive, and clay brick.
- **Garden with a deeper dark mode.** Less glare at night, but earthier and harder to read.
- **Garden with tinted words,** each a dark shade of its own cell. Less consistent.
- **Garden with one word color (chosen).** It costs a fairly bright circle on a near-black page in dark mode, and softer edges on a white page in light mode.

## The change

### 1. The palette (`src/styles/tokens.css`)

| Place | Light | Dark |
|---|---|---|
| Head/face | `#d7eff5` | `#b6d2d9` |
| Throat/mouth | `#f5efd8` | `#d7d1ba` |
| Shoulders | `#fdd6c7` | `#dcaf9e` |
| Hands | `#d3edd7` | `#b9d6be` |
| Chest | `#feebc3` | `#e0cda5` |
| Stomach | `#e8ddd3` | `#c8bdb1` |
| Whole body | `#deeed1` | `#c4d6b4` |
| The urge to… | `#ffd7ca` | `#e0b2a2` |

These are a step lighter than what Lucas picked from, because the wheel already draws the two inner rings a step darker than their token. Sensations come out exactly as he saw them.

### 2. Two rules for places and sensations (`src/render/colors.ts`)

The palette doesn't work without these:

- **Words are `#1c1b1f`,** and the color isn't darkened to fit white ones. Without this, the code would turn Garden brown and olive again.
- **Dimmed cells fade toward the page, not toward gray:** 60% of the way in light mode, 72% in dark mode. Their words are `#7c7a81` in light mode and `#d9d9db` in dark mode; with "more contrast" on, `#1c1b1f` and white. Under today's rule, dimmed words in light mode would be 2.2:1, below our 3:1 minimum.

Feelings keep today's rules, white words included.

Measured contrast, average (lowest):

| | Today | Garden |
|---|---|---|
| Light: places | 9.0 (6.5) | 11.0 (10.2) |
| Light: sensations | 7.9 (5.6) | 12.3 (11.4) |
| Dark: places | 6.9 (6.4) | 8.1 (6.8) |
| Dark: sensations | 5.9 (5.6) | 9.1 (7.7) |

### 3. The card's dot (`src/styles/app.css`, and one line in `src/ui/card.ts`)

- **A 1px edge** inside the dot, the text color at 35%. Without it, the pale dots nearly disappear on the card in light mode. It's on every dot, so the feelings' dots get it too, where it barely shows. Coloring the dot like a hovered link would also work, but it makes the dots murky and no longer like the wheel.
- **While the card is open, the edge sets off the pulse** (Lucas). In the last half second of each 2-second beat it thickens to 2px, then snaps back to 1px just as the pulse starts. Only its width changes: the dot stays the same size. The pulse itself keeps today's size and pacing. With reduced motion on, both stay still.
- **The pulse is darker on places and sensations in light mode** (Lucas). Drawn in the dot's own pale color, it nearly disappears on the card. It takes the color a hovered link to that place already has, which in dark mode is the dot's own color, so nothing changes there. Feelings' pulses don't change.

In dark mode the edge is subtle, since it and the dots are both light.

### 4. What has to follow

- **Link previews:** redraw the eight body wheel images in `public/og/`. The other twelve come out the same.
- **Unit tests (`tests/unit/colors.test.ts`):** lit words are white on feelings and `#1c1b1f` on places and sensations. Only neighboring places have to look different, by at least 0.04 OKLab (today all eight do, by 0.055): Shoulders and The urge to… are nearly the same clay, and Hands and Whole body are both greens, but none are neighbors. The test that pins v2.1's values goes. The contrast minimums, and each place's distance from every feeling, stay.
- **Card tests (`tests/unit/card.test.ts`):** a place's or sensation's dot is marked as one, and a feeling's isn't, on any wheel.
- **`ACCESSIBILITY.md`:** a known limitation, that the body wheel's cells are pale against a white page.

## Left alone

Hovering over a place or sensation in the card still shows it in its color, darkened until it's readable: a golden brown for Chest in light mode. Lucas is fine with it (2027-01-01).

## Checks

`npm test`, and a look in a browser at light and dark mode: at rest, with a place open, with a sensation open, with keyboard focus, with more contrast on, and with reduced motion on. Then the eight new previews.

## Left to the builder

How the code tells a place or sensation from a feeling, as long as it goes by what the cell is and not by how light its color is.
