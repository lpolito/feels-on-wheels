# One-line card titles and links, and Start over on not found

2026-12-10. A small change. Lucas chose an ellipsis for long titles and links, two columns of links kept everywhere with the "›" never cut, and Start over on the not-found page; the rest is Claude's call, marked where it isn't obvious.

## Why

- **The card's title wraps to two lines on landscape phones** (roadmap known issue, Lucas, 2026-12-04). It looks bad. Measured at 852 × 393 (iPhone 15 held sideways), the card is 293 px wide and the title's text gets 162 px of it, after the dot, the fold arrow, and the 2.75rem kept clear for Share. Nine titles wrap there in Chrome: Knot in stomach, Tense shoulders, Weight on shoulders, Warm / full chest, Sorry for someone, and the emoji wheel's Accomplished, Disconnected, Overwhelmed, and Devastated. The widest, Weight on shoulders, is 206 px.
- **The card's "Narrow it down" links wrap to two lines on landscape phones** (roadmap known issue, Lucas, 2026-11-18). Each of the two columns is 122 px there; the widest link, Weight on shoulders, is 152 px. Found while designing: it also wraps on a 375 px wide portrait phone, where a column is 151 px.
- **Start over on not found** (roadmap idea, Lucas, 2026-11-14). Start over shows only while a word is selected, and not found shows the whole wheel with nothing selected, so the button is hidden; the only ways on are the message's link to another wheel or picking a word.

## Approaches

Lucas saw the link options on the real app at 852 × 393 and 375 × 812.

- **Long titles.** Shrink each title only as much as it needs, down to 16 px; move Share out of the title row; one smaller title size on narrow cards; or an ellipsis (chosen). Lucas: so few words are a problem that it isn't worth code for a few screen sizes, and the full word is already on the opened cell right beside the card.
- **Long links.** One column on landscape phones, with an ellipsis as a backstop elsewhere; one column whenever the card is narrower than about 23rem; or two columns everywhere with an ellipsis (chosen). Lucas didn't like how much room one column takes, or how much scrolling it needs for a word with many narrower words. With a word open, the wheel shows its narrower words in full around it.
- **The arrow.** Lucas wanted the "›" kept after a cut word, so every link ends the same way. The word and the arrow become separate pieces: the word shrinks and ends in "…", the arrow never shrinks.

## The change

1. **Card titles on one line.** `.fw-card-title` in `src/styles/app.css` never wraps: a title too long for its space ends in "…". It keeps its size, and the space kept clear for Share and the fold arrow stays. On the emoji wheel the emoji stays and the word is cut. Screen readers and the accessible name keep the whole title. CSS only.
2. **"Narrow it down" links on one line.** The links in `.fw-rows` (built in `src/ui/card.ts`) keep their two columns on every screen. Each link's word sits in its own element that can shrink and ends in "…" when it doesn't fit; the "›" after it is its own element that never shrinks, so every link ends in the arrow. On the emoji wheel the emoji stays before the word and isn't cut. The columns must be allowed to shrink below their content (they're `1fr 1fr` today, which grows to fit). The accessible name is the same as today.
3. **Start over on not found.** On the not-found page, Start over shows in Share's place, as it does when a word is selected. Tapping it:
   - replaces the mistyped address in history (not a new entry, so Back never returns to it) with the base address of the wheel showing: `/body` or `/emoji` for an address under those wheels, `/` otherwise. Not found already shows that wheel (`parsePath` in `src/state/url.ts`), so nothing new decides which;
   - swaps the not-found message for the wheel's usual start message;
   - moves focus to the wheel's tree, as Start over does today.

   The page title and what a screen reader hears afterward are the wheel at rest's, as after any other way off not found (Claude's call). The state is already the wheel at rest on not found, so a clear that changes nothing must still end not found; how is the builder's call.
4. **Docs.**
   - `docs/ROADMAP.md`: when it ships, a Shipped row; the two wrap issues come off the known issues, and Start over on not found comes off the ideas, with the links to it repointed.
   - `ACCESSIBILITY.md`, known limitations: on small screens a long word on the card can end in "…"; the wheel shows it in full, and screen readers hear it in full.

## Not changing

The title's size, where Share sits, the card's width and height cap, the crumbs (they already shorten their last link), and the jump link to the feelings wheel.

## Checking

- Unit or end-to-end tests: at 852 × 393, a long title (Weight on shoulders) and the Shoulders links each take one line, end in "…", and the links still end in "›"; the accessible names are whole. At 375 × 812 the Shoulders links take one line.
- Start over on not found: it shows on a not-found address under each wheel; tapping it goes to that wheel's base address with a history replace (Back leaves the app's history rather than returning to the mistyped address), shows the start message, and focuses the tree.
- By hand in a browser with the keyboard. Not done by hand: a screen reader and a real phone, unless Lucas tries them.
