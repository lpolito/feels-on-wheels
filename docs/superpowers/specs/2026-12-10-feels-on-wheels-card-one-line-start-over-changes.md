# One-line card titles and links, and Start over on not found: what changed

What shipped differs from the [spec](2026-12-10-feels-on-wheels-card-one-line-start-over-design.md) in these ways.

## One column of links on small cards

- **Found while building:** the spec's numbers were for an 852 × 393 phone. Sideways, the card is 40% of the screen's width less its margins, so on smaller phones it's much narrower, and the ellipsis cut far more words. Measured in Chrome:

  | Sideways size | Card | Titles cut (of 287) | Link column |
  |---|---|---|---|
  | 852 × 393 (iPhone 15) | 293 px | 5 | 122 px |
  | 740 × 360 (small Androids) | 248 px | 45 | 99 px |
  | 667 × 375 (iPhone SE) | 219 px | 139 | 85 px |
  | 568 × 320 (first iPhone SE) | 179 px | 221 | 65 px |

- **Lucas, 2026-12-10:** on small cards, one column of links, since those screens are really small; titles keep their ellipsis there.
- **What shipped:** on a card at its minimum width or under (17rem, 272 px; below), "Narrow it down" is one column (a container query on `fw-card` in `src/styles/app.css`). The 852 × 393 card keeps two columns; 740 × 360 and smaller get one, where every link fits whole down to 568 × 320.

## A minimum width for the card on small sideways screens

- **Lucas, 2026-12-11,** reviewing the Chromatic screenshots: at 667 × 375 the card is cramped ("Pl…" for Playful). Chromatic's font is wider than a phone's, but the card was cramped in the Mac's font too. The spec said the card's width wouldn't change.
- **What shipped:** sideways, the card is at least 17rem wide, but never over 45% of the screen (`--card` in `src/styles/app.css`). It affects screens under 800 px wide. The wheel aims left of the card as it's measured, so it moves over by itself. Measured in Chrome with the Mac's font, over the 409 words on the three wheels:

  | Sideways size | Card before | Titles cut | Card now | Titles cut |
  |---|---|---|---|---|
  | 740 × 360 | 248 px | 89 | 272 px | 24 |
  | 667 × 375 | 219 px | 229 | 272 px | 24 |
  | 568 × 320 | 179 px | 394 | 256 px | 69 |

- **Why 17rem and not 18:** 18rem cuts 11 titles instead of 24, but covers more of the wheel: on the emoji wheel at 667 × 375, it starts to cover the outer ring's emoji with Happy open.
- **Why the 45% cap:** at 568 × 320 a 272 px card covers the edge of the opened cell on the body wheel (Pressured) and the end of "Weight on shoulders" with Shoulders open. At 45% both are clear.
- **The cost:** the wheel has less room on those screens.
  - The card covers more of the next ring's words. At 667 × 375 with Happy open, the outer words beside the card used to just fit and are now cut ("Rea"); with Satisfied open, the next words were mostly covered and are now hidden. The card lists the opened word's own next words (Satisfied's), but not those two rings out (Happy's outer words).
  - With an outer word open, the wheel's words are smaller: at 667 × 375, Fulfilled goes from 25.7 to 22.2 px and its neighbors from 23.5 to 19.5 px; at 568 × 320, Pressured goes from 19.7 to 15.2 px and its neighbors from 17.5 to 13 px. Cells in the opened ring stay at least 24 px tall; Pressured's, at 568 × 320, are right at 24.
- **Considered and left out:** half the space between the emoji and the title on the emoji wheel (Lucas, 2026-12-11).

## Sensations wrap without a lone last word

The wider card left "chest" alone on the second line of "Warmth or fullness in your chest". Only paragraphs had `text-wrap: pretty`, so the "You might notice" list has it now too. Firefox doesn't support it and still leaves the lone word.

## Escape on Start over on not found

The spec didn't say. Escape on a focused Start over on the not-found page does nothing: nothing is selected, so there's nothing to close or clear, as with Escape anywhere else on not found (Claude's call).

## How Start over ends not found

The spec left this to the builder. A clear on not found changes no state (the wheel is already at rest), so the store doesn't tell `onState`, which is what ends not found on any other first change. `dispatch` in `src/main.ts` sends a clear on not found to the wheel's base address instead, replacing the mistyped one, the way the message's own link to another wheel does.
