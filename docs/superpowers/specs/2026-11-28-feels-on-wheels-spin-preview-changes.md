# Spin preview: changes from the spec

What shipped differs from [the spec](2026-11-28-feels-on-wheels-spin-preview-design.md) in these ways.

- **The word opens when the wheel looks stopped** (§2.4, Lucas, 2026-12-02). The spec opens the word at 3 o'clock when the wheel stops, which was the camera's exact rest. After a fling, the spring spends the last third or so of its 0.8 to 0.9 seconds easing in the final pixel, long after the outline has reached the word, so opening felt slow. The word now opens once the ring's outer edge is within 1 px of where it stops (`OPEN_WITHIN_PX` in `src/controller.ts`), moving at about 10 px a second. The spring never passes the word it's heading to, so nothing else can open, and it eases in the last pixel afterward. That's about 270 ms sooner. The outline's glide is unchanged: it isn't what the wait was.
- **The word you left keeps its gap lines** (§2.1, Lucas, 2026-12-02). Lying flat with no outline, the word you had open was drawn over its neighbors' gap lines with none of its own, so its edges looked thinner than every other cell's. It now gets the same gap-colored lines as its neighbors.
