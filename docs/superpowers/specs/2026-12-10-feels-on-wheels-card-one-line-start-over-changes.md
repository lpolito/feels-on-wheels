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
- **What shipped:** below a card width of 16rem (256 px), "Narrow it down" is one column (a container query on `fw-card` in `src/styles/app.css`). The 852 × 393 card keeps two columns; 740 × 360 and smaller get one, where every link fits whole down to 667 × 375 (181 px per link; the widest, Weight on shoulders, is 152 px). On 568 × 320 a few long links are still cut.

## Escape on Start over on not found

The spec didn't say. Escape on a focused Start over on the not-found page does nothing: nothing is selected, so there's nothing to close or clear, as with Escape anywhere else on not found (Claude's call).

## How Start over ends not found

The spec left this to the builder. A clear on not found changes no state (the wheel is already at rest), so the store doesn't tell `onState`, which is what ends not found on any other first change. `dispatch` in `src/main.ts` sends a clear on not found to the wheel's base address instead, replacing the mistyped one, the way the message's own link to another wheel does.
