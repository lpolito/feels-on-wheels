# Emoji wheel link previews with the emoji on them

2026-12-10. A small change. Lucas chose emoji on the images, half a wheel, Noto's emoji, the current tagline, and each emoji sized to its own cell; the rest is Claude's call, marked where it isn't obvious.

## Why

The six emoji wheel previews (`public/og/emoji-*.png`) don't look like the emoji wheel. They were drawn before its third ring, they have no emoji on them (the [emoji wheel spec](2026-12-03-feels-on-wheels-emoji-wheel-design.md) §3 left them off, as the other images have no words), and the script cuts each core into even cells rather than the wheel's own. The emoji are what the wheel looks like, so without them a link to it previews as a sparse feelings wheel.

A preview is seen small, in a chat or a feed, for a second, so it can be designed rather than a copy of the app, as store screenshots are: the core's own emoji large (😃 for Happy, 😢 for Sad), so a link to a core reads as that core.

## Approaches

- **Emoji on or off.** Off keeps the rule that the images never need a redraw for content, but still won't look like the wheel. On (chosen): the images need a redraw whenever an emoji pick changes.
- **Framing.** The whole wheel, as the app shows it at rest, reads as the app, but every emoji is small and the six images differ only by their turn. Half a wheel (chosen), framed as the other previews, keeps the family and lets the core's emoji be big.
- **Emoji artwork.** The script renders in Chromium on a Mac, which would draw Apple's emoji, and Apple's artwork isn't licensed for publishing. Twemoji (CC BY 4.0) is flat, farther from what iPhone users see. Noto Color Emoji (chosen) is under the SIL Open Font License 1.1, as Inter is, is what Android and Chromebooks show in the app, has round, shaded faces closest to Apple's, and covers all 65 of the wheel's emoji (checked: none fell back to Apple's).
- **Sizes.** One size per ring, as the app draws them, is calmer, but the middle ring's emoji become specks at chat size and the core's emoji is no longer the focus. Each emoji sized to its own cell (chosen) keeps the core's emoji big and the wider cells' emoji readable.
- **Words.** The tagline stays "Find the word for what you feel", as on the other fourteen images: you tap an emoji and the card names the feeling.

## The change

1. **`scripts/make-og-image.mjs` draws the emoji wheel from its own cells.** For a wheel with `labels: 'emoji'`: every cell as the layout has it (not the even split the other wheels use, which is unchanged), each with its feeling's emoji at the cell's middle, turned like the app's labels (`labelRotation`), with the app's glow (`EMOJI_GLOW`). Each emoji is 0.72 of the smaller of its cell's depth and its width at the middle, up to 120 px (the throwaway's numbers, at the current 590 px radius); a pair such as 😭😭 also fits its cell's depth (Claude's call). Each is centered on its picture, not its line, as the app does (`emojiRise`, Claude's call). The feelings and body images come out byte-for-byte as before.
2. **Noto's font, committed beside Inter.** `scripts/fonts/` gains `Noto-COLRv1-noflags.ttf` (3.0 MB) from the [noto-emoji](https://github.com/googlefonts/noto-emoji) release `v2026-09-24-unicode18_0`, with its license. The script loads it the way it loads Inter, credits it in its header as it credits Inter, and fails if any of the wheel's emoji isn't drawn by it (Claude's call: no fallback to whatever emoji the machine has). Like Inter, it's credited in the script and its license, not in the README's Credits, which list the sources the wheels draw on (Claude's call).
3. **Alt text says what's on them.** The emoji wheel gets its own `imageAlt` in its locale text: "The {wheel} with its {wedge} emoji in front, beside the words "Feels on Wheels: Find the word for what you feel"." Other wheels keep `page.imageAlt` (Claude's call on the wording and on where it lives).
4. **The rules move with it.** AGENTS.md's "Social preview images" says the emoji wheel's images show its emoji, drawn with Noto, so changing an emoji pick (`emoji` in `src/data/feelings.json`) or the emoji wheel's cells needs a redraw. The emoji wheel's [changes](2026-12-03-feels-on-wheels-emoji-wheel-changes.md) note that "swapping an emoji never needs a redraw" no longer holds, pointing here. The roadmap drops the known issue that the previews show two rings and lists this as shipped.
5. **Checks.** `npm test` (the preview tests gain the emoji wheel's alt text); the fourteen other images unchanged; the six new ones looked at, at full size and at about 300 px wide.

## Left to the builder

How the script measures cells and decides that an emoji came from Noto; the exact place the per-wheel alt text lives in the locale types.
