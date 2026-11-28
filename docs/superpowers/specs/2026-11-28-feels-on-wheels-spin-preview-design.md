# Show which word will open after a spin

Decided 2026-11-28, from the [roadmap idea](../../ROADMAP.md#show-which-word-will-open-after-a-spin) and eight mocked-up options (Lucas picked option H).

## 1. Why

With a word open, a drag, swipe, scroll or trackpad gesture turns the wheel, and when it stops, the word at 3 o'clock opens (`settled` in `src/controller.ts`). Nothing shows that's about to happen. The opened word's outline turns away with the wheel, and the new word lights up only once the wheel has stopped (Lucas, 2026-11-27).

While the wheel turns, it should say two things at once: "this is still open" and "that is what's next".

**Success:** while you turn the wheel, you can always tell which word will open if it stops now, and the marker never flickers, jumps or smears, however fast the spin.

**Non-goals:**

- The card doesn't change while the wheel turns. It keeps showing the word you had open until the wheel stops. (A card that follows along, or shrinks to a bar, were mocked up and ruled out.)
- Spinning doesn't change what it does: when the wheel stops, the word in the middle still opens. (Spin to browse, tap to open was ruled out.)
- Nothing changes in the whole-wheel view, where a spin opens nothing.

**Anti-goals,** from the rounds of feedback on the mockups:

- An outline that jumps from cell to cell as words pass (option A).
- An outline whose ends follow the wheel's position across two words, so it stretches between them. Lucas: it "felt weird".
- An outline that gets long or drifts off center on a fast spin.

## 2. What you see

All of this applies only while a word is open and the wheel is turning: from the first moment you move it until it comes to rest.

### 2.1 The word you had open

- It keeps its highlight: the same lit cells (its full color, and the colors of its ancestors and the words under it), and a bold label.
- It drops flat into its ring: no lift, no shadow, at its ring's usual size, with the label at the ring's size in bold (Lucas, 2026-11-28). The floating outline is then the only thing with a shadow.
- The drop eases in over about 150 ms as the wheel starts to move, and the lift-back (2.4) eases the same way, so a tiny drag that settles straight back doesn't pop (Lucas, 2026-11-28). With reduced motion, both switch at once.
- Its outline leaves it (2.2).

### 2.2 The floating outline

- As soon as the wheel moves, the outline lifts off the opened word. It's today's outline (`outline()` in `src/render/wheel.ts`: an `OUTLINE_PX` stroke in the outline color with an `OUTLINE_INNER_PX` gap-colored line inside it), drawn a little inside the cell's edges, with a drop shadow, so it reads as a marker floating over the wheel and not as the cell's own border.
- Its color is today's outline color: ink in light mode, white in dark mode, Highlight in forced colors (`palette.outline`). When the screen reader tree has keyboard focus, it takes the focus color, as today's outline does.
- It sits on the word in the middle of the screen (the opened ring's cell at 3 o'clock, the one that would open if the wheel stopped now) and moves with that word.
- That word's label turns bold. Its cell stays muted.
- **Bold labels that don't fit** (my call). The ring's one label size is set by regular-weight fits, so at bold the tightest words can overflow. Each of the two bold labels (this one and the word you had open) is fitted in bold in its own cell, never bigger than the ring's size. When the regular label's line breaks still fit in bold, they stay the same, so a word with room doesn't change as it passes the middle. Only the tightest words shrink a little.

### 2.3 The glide

When the next word reaches the middle, the outline glides to it and never jumps.

- The **leading edge** is the one on the side the wheel is turning toward: the bottom edge when words move up, the top edge when they move down. It goes straight to the far edge of the new word and stays there, within a small distance of it.
- The **trailing edge** catches up, and lags only by a bounded amount.
- So the outline briefly stretches, then settles into the new word's shape. It stays tight and centered on the word in the middle at any speed: never more than about 1.3 words long.

In the mockup (`glideStep`, which works in the wheel's angles so the outline rides with the wheel), the leading edge has a time constant of about 22 ms and stays within 0.08 of a word of its target. The trailing edge has a time constant of about 110 ms and stays within 0.35 of a word. These are starting values, to tune on a real phone, not numbers this spec requires. What it requires is the behavior above.

### 2.4 When the wheel stops

- **On another word:** the outlined word opens as it does today: its colors fade in, it lifts with the open pulse, and the card changes. The floating outline becomes that word's normal outline.
- **On the word you had open** (a short drag, a spin all the way around): nothing changes. The word lifts again, easing up without the pulse (2.1), and its outline is its normal outline.
- **A tap that stops the spin** (my call): today, a tap on the word you had open or off the wheel stops the wheel, which then springs back to center the word you had open, possibly many words away. The floating outline ends at the tap, since nothing else can open now: the word you had open lifts again with its outline and rides back to the middle. The outline doesn't glide across words that will never open. A tap on another word opens it, as today.
- Anything that ends the turn early (a pinch, a swipe in or out, a resize or a turned device that settles the spin at once) ends the floating outline with it. The app then draws whatever the new state is.

## 3. Settings and input

- **Reduced motion** (Lucas, 2026-11-28): the outline still lifts off with its shadow and still rides with the wheel under your finger, but it jumps to the next word as soon as that word reaches the middle, with no glide. A fling already jumps straight to where it stops with reduced motion on (`startSpring` in `src/camera.ts`), so in practice this covers drags and scrolls.
- **More contrast:** as usual, with the shadow.
- **Forced colors** (Lucas, 2026-11-28): drawn exactly like today's outline in forced colors (Highlight, with today's inner line), with no shadow. A gray shadow isn't a system color and can look like a smudge. The inset from the cell's edges still shows it's floating.
- **Where** (Lucas, 2026-11-28): everywhere a word is open and the wheel can be turned: phones, tablets and computers, by touch, mouse drag, scroll wheel or trackpad. It's the same code everywhere, and a trackpad scroll on a computer opens a word just as unexpectedly.
- **Arrow keys** (my call): no change. They open the next word at once, and the wheel turns to show it, so the outline is already on the word that's open. The floating outline is only for turns that open a word when they stop.
- **Screen readers** (my call): no change. The canvas is hidden from them, and the announcer speaks only when the state changes, so today they already hear only the word that opens, not every word that passes.

## 4. Approaches

How it's built (Lucas, 2026-11-28, picked A):

- **A. The controller says when a spin is under way; a small pure module moves the outline** (picked). The controller already knows when you take hold of the wheel and when your spin settles, so it reports whether a turn that will open a word is under way. Each frame, the app finds the word at 3 o'clock and hands it to a new pure function in `src/model/glide.ts`, which takes the outline's edges, the target word's edges, the time since the last frame and whether to glide, and returns the new edges. The renderer draws the floating outline from those edges. Nothing changes in the store, the history, the URL, the card or the screen reader tree, and the glide can be unit-tested on its own.
- **B. Track the word in the middle in the store**, with an action each time a new word reaches the middle. Every one would pass through the store's subscribers (the card, the tree, the history and the announcer), each of which would have to ignore it, and the glide would still have to live outside the store.
- **C. Draw the outline on its own layer over the canvas** (SVG or a second canvas). CSS could style it for forced colors, but it would repeat the wheel's geometry and camera math in a second place that must match every frame, and the canvas already handles forced colors through its palette.

## 5. Constraints

- No code paths that exist only for tests. The glide's tests call the pure function. The renderer's existing `stats` can report what it drew, as they already do for the focus ring.
- Drawing stays inside the perf tests' 20 ms frame bar. The two bold labels are drawn live, not from the sprite cache, as the opened label already is.
- Follow `ACCESSIBILITY.md`: the new animation is off with reduced motion, it's checked in both themes and in forced colors, and the PR says how it was checked.
- US spelling, and no new text in the app (nothing is announced or labeled).

## 6. Left to the builder

- Tuning the glide's time constants and limits on a real phone (2.3).
- How far inside the cell the outline sits, and its shadow. The mockup insets it about 5 px from the ring's edges and 4 px along it, with a shadow about like the lifted cell's (`SHADOW` in `src/render/wheel.ts`). It should clearly sit inside the cell and over the gaps, not on them.
- Where the "turn under way" signal lives in the controller, and how it gets to the frame loop in `src/main.ts`. It should start with the first rotation the user causes in a ring view with a word open (a drag or a scroll, not a swipe or a pinch), and end when the camera comes to rest or the turn is cut short (2.4).
- Keeping frames drawing while the outline is still catching up after the wheel's own last movement, or the lift is easing, as `fadeT` and `pulseT` already do.
- The handoff at the end (2.4). The open pulse starts the lifted cell at 96% of its size, and nothing needs to tween between the floating outline and the lifted cell's outline.
- Which unit and end-to-end tests cover it.
