# One-line labels: what shipped differently

Differences from the [design](2026-12-02-feels-on-wheels-one-line-labels-design.md).

- **The renderer no longer knows the app's mode.** The wrap sizes were the only thing the drawing read the frame's `mode` and `ring` for, so both left the renderer's `Frame`. A label's size can now follow only its cell, so nothing can tie it to the moment a word opens again.
- **Sizes, measured in Chromium after the change** (the design's were estimates):

  | Where | Before | Shipped |
  |---|---|---|
  | Body wheel's inner ring, another area opened, phones | 14 px | 13 px |
  | Body wheel at rest, 375 × 667 | 9 px | 8 px |
  | Body wheel at rest, 393 × 659 | — | 8.5 px |
  | Body wheel at rest, 1024 × 640 | 8 px | 6.5 px |
  | Body wheel at rest, 1133 × 744 | — | 7.5 px |
  | "Throat/mouth" opened, phones | 27.6 px, two lines | 15 px |

- **Two more spellings outside the app:** the source note on disgust (`docs/reference/rozin-disgust.md`) names the area, so it says "Throat/mouth" too. And `docs/content-review.md` was rebuilt with the new names, against the design's "stays as written": it's generated from the data (`node scripts/make-content-review.mjs`), and `src/data/AGENTS.md` says to rebuild it whenever the data changes.
