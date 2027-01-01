# The body wheel's closed feelings are a rim: what changed

What shipped differs from the [spec](2026-12-31-feels-on-wheels-body-wheel-rim-design.md) in these ways.

## Zoom

- **An opened sensation's zoom changes a little.** The spec said nothing would zoom differently. The view is framed around the sensation's cell and its feelings, and that cell now starts further out, at 0.42. It zooms in about 8% more on phones (2.94 to 3.19 at 390 × 844), 15% more at 667 × 375, and about 4% less at 1440 × 900 (1.90 to 1.82). An opened place's zoom changes by about 2% on laptops. An opened feeling's and the resting wheel's don't change. The trial Lucas approved had these zooms.

## Sizes

- **Names are bigger, not the size they were** (Lucas, 2026-12-31, after comparing both). The spec kept sensations' names at the size their cells gave them before the ring got thinner, so adding feelings wouldn't change them. Now each ring's names are as big as the wheel allows: the longest fits its ring, and the thinnest cell holds it even while a neighbor opens. A place's name is still at most 1.15 times as big as a sensation's, and a feeling's word at most as big as one. With the final 158 feelings, places' names go from 10.5 to 11.5 px on an iPhone 13, sensations' from 9.5 to 10, and feelings' from 9 to 10; at 1440 × 900, from 13, 11.5, and 10.5 to 13.5, 12, and 12. The seven sensations with only two feelings are what limits them. The zoom doesn't change.
- **An opened feeling's word is sized by its opened cell,** so it still stands out from its bigger neighbors.
- **A closed feeling is a little taller than the spec's table says.** The table measured its height at the middle of the outer ring, where the cell used to be. Measured at the middle of the rim, with the final 158 feelings, it's 14 × 30 px on an iPhone 13 and 17 × 35 px at 1440 × 900, not 13 × 30 and 15.5 × 35.

## Spinning

- **A closed feeling opens at once when it reaches 3 o'clock, over its sensation** (Lucas, 2026-12-31, after trying both). The spec has it grow along with the outline's glide, and shrink back as it leaves. Growing smoothly, over about 0.2 seconds, it never finished in a quick spin, so its word stayed faint. Now it's a preview: at full depth with its word from the first frame, and back on the rim as soon as another takes over or the spin ends.
- **Its sensation holds still until the spin lands.** It keeps its length and its name doesn't move, so a feeling can cover the end of a long name while it shows: on a phone, the last few letters of "Weight on shoulders". Once the spin lands, the feeling stays open, and the sensation shrinks and its name slides in, in one motion with everything else that opens.
- **A closed feeling's word stays at least 4 px from the outline's inner line at the ends, and is at most as big as the space between the outline's sides.** With 158 feelings, that makes it 13.5 px on an iPhone 13 and 7 px on a 320 px wide phone, until the spin lands and its cell widens. At 1440 × 900 there's room for its full size, 24 px.
- **The outline reaches out to closed sensations.** They're longer than an open one, so on the middle ring the outline's outer edge glides between the two.

## Opening

- **An opened sensation is lifted toward the center, but not out over its feelings** (Lucas, 2026-12-31, after seeing it on an iPhone 15 Pro and comparing three fixes). Every other opened word is lifted 10 px both ways. With bigger names, that put its outline over the start of the longest feelings: 4 px of "Overwhelmed" there. Now its outline reaches 2 px past its edge, and a feeling's word keeps at least 6 px from that edge, so however long the word, there are at least 4 px between them. Its own name sits in the middle of the shorter cell, and the longest are a little smaller ("Tense shoulders" goes from 26.5 to 25 px).
- **Feelings' words fade in where they end up,** in the middle of the ring's full depth, while their cells grow around them. The spec has the sensation's name slide and the words fade. Sliding the words too would push long ones past the wheel's edge.
- **Closing looks like opening in reverse** (Lucas, 2026-12-31). A word shows only inside its cell while the cell grows or shrinks, so the sensation slides off it and back over it. Before, a closing word lay over the sensation like a ghost while it faded. A faster fade alone still left one for the longest words, which start right at the sensation's edge.
