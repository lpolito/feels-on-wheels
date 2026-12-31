# The body wheel's closed feelings are a rim: what changed

What shipped differs from the [spec](2026-12-31-feels-on-wheels-body-wheel-rim-design.md) in these ways.

## Zoom

- **An opened sensation's zoom changes a little.** The spec said nothing would zoom differently. The view is framed around the sensation's cell and its feelings, and that cell now starts further out, at 0.42. It zooms in about 8% more on phones (2.94 to 3.19 at 390 × 844), 15% more at 667 × 375, and about 4% less at 1440 × 900 (1.90 to 1.82). An opened place's zoom changes by about 2% on laptops. An opened feeling's and the resting wheel's don't change. The trial Lucas approved had these zooms.

## Sizes

- **A closed feeling is a little taller than the spec's table says.** The table measured its height at the middle of the outer ring, where the cell used to be. Measured at the middle of the rim, with the 124 feelings the wheel has until the second part ships, it's 18 × 30 px on an iPhone 13 and 21.5 × 35 px at 1440 × 900.

## Spinning

- **A closed feeling grows on its own, over about 0.2 seconds, once it's at 3 o'clock.** The spec has it grow along with the outline's glide, but the outline covers 92% of the next cell in its first frame, so following it still popped. In a fast spin, feelings only partly grow before the next one takes over.
- **A closed feeling's word stays at least 4 px from the outline's inner line at the ends, and is at most as big as the space between the outline's sides.** With 124 feelings that rarely makes it smaller: the word is about 21 px on an iPhone 13. With 158 it will be about 14.5 px there.
- **Feelings' words fade in where they end up,** in the middle of the ring's full depth, while their cells grow around them. The spec has the sensation's name slide and the words fade. Sliding the words too would push long ones past the wheel's edge and across the outline.
- **The sensation's name makes way in a spin as well,** as soon as one of its feelings grows, and stays put from one feeling to the next. On a phone, "Weight on shoulders" would otherwise run under them.
- **The outline reaches out to closed sensations.** They're longer than an open one, so on the middle ring the outline's outer edge glides between the two.
- **A spin that's cut short lets the feeling shrink back** at the same pace, whether it's closed, pinched, or turned back. If its sensation is opening by then, it stays grown.
