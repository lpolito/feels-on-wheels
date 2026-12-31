# Good feelings on the body wheel, and an outer ring that opens: what changed

What shipped differs from the [spec](2026-12-13-feels-on-wheels-body-wheel-good-feelings-design.md) in these ways. It ships in two parts; so far, the first (how the outer ring looks and opens).

## Replaced before it merged

- **The faint lines, and opening a sensation's feelings when you pick it, are gone** (Lucas, 2026-12-31: the lines "look like a loading state"). A closed feeling is now a thin rim of color with nothing on it, and a sensation's feelings expand when you open it, or when you pick one of them. The center ring's outer edge also moved from 0.37 to 0.42. See the [rim's spec](2026-12-31-feels-on-wheels-body-wheel-rim-design.md) and its [changes](2026-12-31-feels-on-wheels-body-wheel-rim-changes.md). Where the notes below talk about picking a sensation or about a line, they describe the version before that; how far cells are pushed hasn't changed.

## Opening

- **An opening sensation's push fades out 90° past its edges, not 60°.** The spec asked for it to widen as far as it takes to keep every name off its cell's line. Measured on the trial with the final list at five screen sizes, "Weight on shoulders" still touched its line at 60° and 75°, and just about cleared it at 90°. Picking sensations in order round the wheel now slides the tapped word about 3° on average and 6.4° at most, not 2° and 5°. Picking the first feeling of each in order slides it more, up to 7°, so from about the fourth, a slow second tap in the same spot can land on the feeling beside it. A double tap always opens the word you tapped.
- **Outward from a sensation, the right arrow opens the later of two middle feelings.** With an even number of feelings, the middle is the line between two, and rounding used to pick either one.
- **Leaving for About mid-zoom no longer strands the wheel.** Found by the review, and older than this change: with Back or Forward to About while a word was opening, the wheel stayed part-way zoomed on return. It now lands where it was headed.

## Sizes

- **Sensations' names stay the size they were:** 9.5 px on an iPhone 13 and 11.5 px at 1440 × 900, not the 10 and 12 in the spec's table. They're sized by the cell they had before the ring got thinner, which also keeps them clear of their lines when the second part makes cells narrower. Places' names are at most 1.15 times as big, which gives the spec's 10.5 and 13 px.
- **On upright phones, an opened sensation's lifted cell starts 1rem from the screen's edge,** rather than its resting edge, as every opened cell does.
- **Until the second part ships,** the wheel has 124 feelings, not 158, so its cells are wider than the spec's table: on an iPhone 13 a sliver is 16.5 px and an open feeling 33 px, and at 1440 × 900, 20 px and 39 px.

## The app's size

- **The app JS budget is 30 KB gzipped, up from 25** (Lucas, 2026-12-13). The opening ring took it from 24.4 to 25.8 KB. The whole first load is about 46 KB, under its own 60 KB budget, which stays.
