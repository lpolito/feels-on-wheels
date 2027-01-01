# Good feelings on the body wheel, and an outer ring that opens: what changed

What shipped differs from the [spec](2026-12-13-feels-on-wheels-body-wheel-good-feelings-design.md) in these ways. It shipped in two parts: how the outer ring looks and opens, then the new sensations and feelings.

## Replaced before it merged

- **The faint lines, and opening a sensation's feelings when you pick it, are gone** (Lucas, 2026-12-31: the lines "look like a loading state"). A closed feeling is now a thin rim of color with nothing on it, and a sensation's feelings expand when you open it, or when you pick one of them. The center ring's outer edge also moved from 0.37 to 0.42. See the [rim's spec](2026-12-31-feels-on-wheels-body-wheel-rim-design.md) and its [changes](2026-12-31-feels-on-wheels-body-wheel-rim-changes.md). Where the notes below talk about picking a sensation or about a line, they describe the version before that; how far cells are pushed hasn't changed.

## Opening

- **An opening sensation's push fades out 90° past its edges, not 60°.** The spec asked for it to widen as far as it takes to keep every name off its cell's line. Measured on the trial with the final list at five screen sizes, "Weight on shoulders" still touched its line at 60° and 75°, and just about cleared it at 90°. Picking sensations in order round the wheel now slides the tapped word about 3° on average and 6.4° at most, not 2° and 5°. Picking the first feeling of each in order slides it more, up to 7°, so from about the fourth, a slow second tap in the same spot can land on the feeling beside it. A double tap always opens the word you tapped.
- **Outward from a sensation, the right arrow opens the later of two middle feelings.** With an even number of feelings, the middle is the line between two, and rounding used to pick either one.
- **Leaving for About mid-zoom no longer strands the wheel.** Found by the review, and older than this change: with Back or Forward to About while a word was opening, the wheel stayed part-way zoomed on return. It now lands where it was headed.

## Sizes

- **Names are as big as their ring's longest name and thinnest cell allow** (Lucas, 2026-12-31), not the sizes in the spec's table. The [rim's changes](2026-12-31-feels-on-wheels-body-wheel-rim-changes.md#sizes) have the sizes. Places' names are at most 1.15 times as big as sensations'.
- **On upright phones, an opened sensation's lifted cell starts 1rem from the screen's edge,** rather than its resting edge, as every opened cell does.
- **Every name stays off its cell's line,** checked with the final list by walking the wheel in order both ways at seven screen sizes. The rim gives names more room: the tightest is now "Shoulders", whose letters stay at least 1.2 px off their line, on a tablet held sideways while Tight throat opens beside it.

## The app's size

- **The app JS budget is 30 KB gzipped, up from 25** (Lucas, 2026-12-13). The opening ring and its rim took it from 24.4 to 26.2 KB. The whole first load is about 46.5 KB, under its own 60 KB budget, which stays.

## The words

Two sensations have new labels, from a cold read of the whole wheel that Lucas asked for and agreed with (2026-12-31). The feelings under them are the spec's, and so is the rest of the list:

- **Hollow feeling,** not Hollow chest (`hollow-feeling`). "Hollow chest" reads as the shape of a chest more than how one feels right now. The new label matches Sinking feeling.
- **Short of breath,** not Short breath (`short-of-breath`): the words people use.

Warm / full chest stays, after a check. "Full" had rested only on idioms, and a [study of gratitude](../../reference/hlava-elfers-gratitude.md) has people describing warmth and fullness in the chest together.

Urges has one name, and its urges no longer read as orders (Lucas, 2026-12-31):

- **The area is "The urge to…" everywhere people see or hear it,** not only on the wheel: its own card and page title, breadcrumbs ("The urge to… › Be close"), and the screen reader's tree. "Urges" is only its address. `areaWheelLabels`, which held its second name, is gone.
- **Its description is its own,** "What you feel pulled to do, and the feelings it can come with", and the link previews' alt text puts a word in quotes ("with its "Chest" wedges in front"), since the name didn't read in either.
- **Cards say "The urge to hide",** not "Wanting to hide", so an urge has the same words everywhere. People often have an urge they don't want to act on, and noticing it is what the area is for.
- **An urge's page title and description use its card phrase:** "The urge to give up", not "Give up".

Two things the spec left open:

- **"You might notice" changed on 12 cards.** Where the wheel now offers more than 4 sensations for a feeling, its card keeps the best backed. Grateful's card loses "The urge to cry" and Worried's loses "A sinking feeling", to match the two swaps.
- **The README names every path that rests on our own reasoning,** one by one.
